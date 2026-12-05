import { cartRepository } from './cart.repository.js';
import { toCartResponse } from './cart.mapper.js';
import { MAX_CART_QUANTITY } from './cart.schema.js';
import { inventoryService } from '../inventory/inventory.service.js';
import { withTransaction } from '../../config/db.js';
import { AppError } from '../../common/utils/AppError.js';
import { toNumber } from '../../common/utils/number.js';

const cartItemNotFound = () => new AppError(404, 'CART_ITEM_NOT_FOUND', 'Không tìm thấy sản phẩm trong giỏ hàng');

async function buildCartView(cart) {
  if (!cart || cart.items.length === 0) return toCartResponse(cart, new Map());
  const medicineIds = cart.items.map((item) => item.medicineId);
  const stockMap = await inventoryService.getAvailableStockMap(medicineIds);
  return toCartResponse(cart, stockMap);
}

export const cartService = {
  /** US05: Xem giỏ hàng hiện tại của khách hàng đang đăng nhập. */
  async getMyCart(userId) {
    const cart = await cartRepository.findCartByUserId(userId);
    return buildCartView(cart);
  },

  /**
   * US05: Thêm thuốc vào giỏ hàng (cộng dồn nếu thuốc đã có trong giỏ).
   * Giới hạn 1..10 mỗi loại (ràng buộc DB & TC07) và không vượt quá tồn kho khả dụng.
   */
  async addItem(userId, { medicineId, quantity }) {
    const medicine = await cartRepository.findVisibleMedicineById(medicineId);
    if (!medicine) {
      throw new AppError(404, 'MEDICINE_NOT_FOUND', 'Thuốc không tồn tại hoặc đã ngừng kinh doanh');
    }

    const stockMap = await inventoryService.getAvailableStockMap([medicineId]);
    const availableStock = stockMap.get(medicineId) ?? 0;
    if (availableStock <= 0) {
      throw new AppError(409, 'MEDICINE_OUT_OF_STOCK', `Thuốc "${medicine.name}" đã hết hàng`);
    }

    const updatedCart = await withTransaction(async (tx) => {
      const cart = await cartRepository.upsertCartByUserId(userId, tx);
      const existing = await cartRepository.findCartItemByCartAndMedicine(cart.id, medicineId, tx);
      const nextQuantity = (existing?.quantity ?? 0) + quantity;

      if (nextQuantity > MAX_CART_QUANTITY) {
        throw new AppError(
          400,
          'CART_QUANTITY_EXCEEDED',
          `Mỗi loại thuốc chỉ được mua tối đa ${MAX_CART_QUANTITY} sản phẩm trong giỏ hàng`,
        );
      }
      if (nextQuantity > availableStock) {
        throw new AppError(
          409,
          'MEDICINE_OUT_OF_STOCK',
          `Thuốc "${medicine.name}" chỉ còn ${availableStock} sản phẩm khả dụng`,
        );
      }

      if (existing) {
        await cartRepository.updateCartItemQuantity(existing.id, nextQuantity, tx);
      } else {
        await cartRepository.createCartItem({ cartId: cart.id, medicineId, quantity: nextQuantity }, tx);
      }

      return cartRepository.findCartByUserId(userId, tx);
    });

    return buildCartView(updatedCart);
  },

  /** US05: Cập nhật số lượng của một dòng trong giỏ (1..10). Chặn sửa giỏ của người khác (SC06). */
  async updateItemQuantity(userId, itemId, { quantity }) {
    const item = await cartRepository.findCartItemById(itemId);
    if (!item || item.cart.userId !== userId) throw cartItemNotFound();

    if (item.medicine.isHidden || !item.medicine.category?.isVisible) {
      throw new AppError(
        400,
        'MEDICINE_UNAVAILABLE',
        `Thuốc "${item.medicine.name}" đã ngừng kinh doanh, vui lòng xóa khỏi giỏ hàng`,
      );
    }

    const stockMap = await inventoryService.getAvailableStockMap([item.medicineId]);
    const availableStock = stockMap.get(item.medicineId) ?? 0;
    if (availableStock <= 0) {
      throw new AppError(409, 'MEDICINE_OUT_OF_STOCK', `Thuốc "${item.medicine.name}" đã hết hàng`);
    }
    if (quantity > availableStock) {
      throw new AppError(
        409,
        'MEDICINE_OUT_OF_STOCK',
        `Thuốc "${item.medicine.name}" chỉ còn ${availableStock} sản phẩm khả dụng`,
      );
    }

    await cartRepository.updateCartItemQuantity(item.id, quantity);
    const updatedCart = await cartRepository.findCartByUserId(userId);
    return buildCartView(updatedCart);
  },

  /** US05: Xóa một sản phẩm khỏi giỏ hàng. Chặn xóa giỏ của người khác (SC06). */
  async removeItem(userId, itemId) {
    const item = await cartRepository.findCartItemById(itemId);
    if (!item || item.cart.userId !== userId) throw cartItemNotFound();
    await cartRepository.deleteCartItem(item.id);
  },

  // ===== Hàm giao tiếp nội bộ BE2 (dùng bởi module order, không gọi chéo repository của cart) =====

  /** Lấy bản ghi giỏ hàng kèm danh sách món (dùng trong luồng đặt hàng US06). */
  getCartEntity: (userId, tx) => cartRepository.findCartByUserId(userId, tx),

  /** Làm rỗng giỏ hàng sau khi đặt đơn thành công (TC08). */
  async clearCart(userId, tx) {
    const cart = await cartRepository.findCartByUserId(userId, tx);
    if (!cart) return;
    await cartRepository.deleteAllItemsByCartId(cart.id, tx);
  },

  /**
   * US16 (TC22): Thêm các thuốc từ đơn cũ vào giỏ với giá hiện hành.
   * Thuốc đã ẩn/ngừng bán hoặc hết hàng không làm hỏng thao tác mà được trả về rõ trong `skipped`.
   */
  async addItemsFromOrder(userId, orderItems) {
    const medicineIds = [...new Set(orderItems.map((item) => item.medicineId))];
    const [medicines, stockMap] = await Promise.all([
      cartRepository.findMedicinesByIds(medicineIds),
      inventoryService.getAvailableStockMap(medicineIds),
    ]);
    const medicineById = new Map(medicines.map((m) => [m.id, m]));

    const added = [];
    const skipped = [];

    const updatedCart = await withTransaction(async (tx) => {
      const cart = await cartRepository.upsertCartByUserId(userId, tx);
      const existingByMedicine = new Map(cart.items.map((item) => [item.medicineId, item]));

      for (const orderItem of orderItems) {
        const medicine = medicineById.get(orderItem.medicineId);
        const displayName = medicine?.name ?? orderItem.medicineNameSnapshot;

        if (!medicine || medicine.isHidden || !medicine.category?.isVisible) {
          skipped.push({
            medicineId: orderItem.medicineId,
            medicineName: displayName,
            requestedQuantity: orderItem.quantity,
            reason: 'DISCONTINUED',
            message: 'Thuốc đã ngừng kinh doanh',
          });
          continue;
        }

        const availableStock = stockMap.get(medicine.id) ?? 0;
        if (availableStock <= 0) {
          skipped.push({
            medicineId: medicine.id,
            medicineName: medicine.name,
            requestedQuantity: orderItem.quantity,
            reason: 'OUT_OF_STOCK',
            message: 'Thuốc hiện đã hết hàng',
          });
          continue;
        }

        const existing = existingByMedicine.get(medicine.id);
        const currentQty = existing?.quantity ?? 0;
        const maxAllowed = Math.min(MAX_CART_QUANTITY, availableStock);

        if (currentQty >= maxAllowed) {
          skipped.push({
            medicineId: medicine.id,
            medicineName: medicine.name,
            requestedQuantity: orderItem.quantity,
            reason: currentQty >= MAX_CART_QUANTITY ? 'MAX_CART_QUANTITY_REACHED' : 'INSUFFICIENT_STOCK',
            message:
              currentQty >= MAX_CART_QUANTITY
                ? `Giỏ hàng đã đạt tối đa ${MAX_CART_QUANTITY} sản phẩm cho thuốc này`
                : `Giỏ hàng đã có ${currentQty} sản phẩm, tồn kho hiện chỉ còn ${availableStock}`,
          });
          continue;
        }

        const targetQty = Math.min(currentQty + orderItem.quantity, maxAllowed);
        const addedQty = targetQty - currentQty;

        if (existing) {
          await cartRepository.updateCartItemQuantity(existing.id, targetQty, tx);
        } else {
          await cartRepository.createCartItem({ cartId: cart.id, medicineId: medicine.id, quantity: targetQty }, tx);
        }

        added.push({
          medicineId: medicine.id,
          medicineName: medicine.name,
          requestedQuantity: orderItem.quantity,
          addedQuantity: addedQty,
          cartQuantity: targetQty,
          currentPrice: toNumber(medicine.price),
          partial: addedQty < orderItem.quantity,
        });
      }

      return cartRepository.findCartByUserId(userId, tx);
    });

    return {
      cart: await buildCartView(updatedCart),
      added,
      skipped,
    };
  },
};