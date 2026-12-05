import { orderRepository } from './order.repository.js';
import {
  calculateOrderTotals,
  canTransitionOrderStatus,
  DEFAULT_PICKUP_LOCATION,
  DELIVERY_METHOD,
  formatFullAddress,
  generateOrderCode,
} from './order.helper.js';
import { toOrderDetail, toOrderSummary, toOrderTimelineItem } from './order.mapper.js';
import { cartService } from '../cart/cart.service.js';
import { addressService } from '../account/address.service.js';
import { auditService } from '../audit/audit.service.js';
import { inventoryService } from '../inventory/inventory.service.js';
import { pharmacyService } from '../pharmacy/pharmacy.service.js';
import { promotionService } from '../promotion/promotion.service.js';
import { withTransaction } from '../../config/db.js';
import { AppError } from '../../common/utils/AppError.js';
import { toNumber } from '../../common/utils/number.js';
import { paginated, toSkipTake } from '../../common/utils/pagination.js';
import { ORDER_STATUS } from '../../common/constants/orderStatus.js';
import { PAYMENT_STATUS } from '../../common/constants/paymentStatus.js';
import { PRESCRIPTION_STATUS } from '../../common/constants/prescriptionStatus.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const orderNotFound = () => new AppError(404, 'ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng');

function buildAdminWhere({ status, paymentStatus, deliveryMethod, requiresPrescription, keyword, from, to }) {
  const where = {};
  if (status) where.status = status;
  if (paymentStatus) where.paymentStatus = paymentStatus;
  if (deliveryMethod) where.deliveryMethod = deliveryMethod;
  if (requiresPrescription !== undefined) where.requiresPrescription = requiresPrescription;

  if (keyword) {
    where.OR = [
      { orderCode: { contains: keyword } },
      { recipientName: { contains: keyword } },
      { recipientPhone: { contains: keyword } },
      { user: { fullName: { contains: keyword } } },
    ];
  }

  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(`${from}T00:00:00.000Z`);
    if (to) where.createdAt.lt = new Date(new Date(`${to}T00:00:00.000Z`).getTime() + DAY_MS);
  }
  return where;
}

async function resolveShippingInfo(user, data) {
  if (data.deliveryMethod === DELIVERY_METHOD.DELIVERY) {
    const address = await addressService.getOwnedAddress(user.accountId, data.addressId);
    return {
      addressId: address.id,
      pharmacyId: null,
      recipientName: address.recipientName,
      recipientPhone: address.phone,
      shippingAddress: formatFullAddress(address),
      area: address.area,
    };
  }

  const profile = await orderRepository.findUserContactById(user.accountId);
  const recipientName = data.recipientName ?? profile?.fullName ?? user.fullName;
  const recipientPhone = data.recipientPhone ?? profile?.phone;

  if (!recipientPhone) {
    throw new AppError(
      400,
      'RECIPIENT_PHONE_REQUIRED',
      'Vui lòng cung cấp số điện thoại người nhận khi chọn nhận tại nhà thuốc',
    );
  }

  let selectedPharmacy = null;
  if (data.pharmacyId) {
    selectedPharmacy = await pharmacyService.getActivePharmacyOrFail(data.pharmacyId);
  }

  return {
    addressId: null,
    pharmacyId: selectedPharmacy?.id ?? null,
    recipientName,
    recipientPhone,
    shippingAddress: selectedPharmacy
      ? `${selectedPharmacy.pharmacyName} — ${selectedPharmacy.address}`
      : (data.pickupLocation ?? DEFAULT_PICKUP_LOCATION),
    area: null,
  };
}

export const orderService = {
  /**
   * US06: Đặt hàng từ giỏ hàng hiện tại.
   * Toàn bộ tạo đơn + trừ kho FEFO + ghi nhận lượt mã giảm giá + xóa giỏ chạy trong MỘT transaction.
   */
  async create(user, data) {
    const shipping = await resolveShippingInfo(user, data);

    const createdOrder = await withTransaction(async (tx) => {
      const cart = await cartService.getCartEntity(user.accountId, tx);
      if (!cart || cart.items.length === 0) {
        throw new AppError(400, 'CART_EMPTY', 'Giỏ hàng đang trống, không thể đặt hàng');
      }

      const orderItemsData = [];
      const deductItems = [];
      let requiresPrescription = false;

      for (const cartItem of cart.items) {
        const med = cartItem.medicine;
        if (med.isHidden || !med.category?.isVisible) {
          throw new AppError(
            400,
            'MEDICINE_UNAVAILABLE',
            `Thuốc "${med.name}" đã ngừng kinh doanh, vui lòng xóa khỏi giỏ hàng trước khi đặt`,
          );
        }

        const unitPrice = toNumber(med.price);
        orderItemsData.push({
          medicineId: med.id,
          medicineNameSnapshot: med.name,
          quantity: cartItem.quantity,
          unitPrice,
          lineTotal: unitPrice * cartItem.quantity,
        });
        deductItems.push({ medicineId: med.id, quantity: cartItem.quantity });
        if (med.isPrescription) requiresPrescription = true;
      }

      const subtotalAmount = orderItemsData.reduce((sum, item) => sum + item.lineTotal, 0);

      let promotionId = null;
      let discountAmount = 0;
      if (data.promotionCode) {
        const promoResult = await promotionService.applyCode(data.promotionCode, subtotalAmount);
        promotionId = promoResult.promotionId;
        discountAmount = promoResult.discountAmount;
      }

      const totals = calculateOrderTotals({
        items: orderItemsData,
        deliveryMethod: data.deliveryMethod,
        area: shipping.area,
        discountAmount,
      });

      const initialNote = requiresPrescription
        ? 'Khách hàng tạo đơn có thuốc kê đơn (chờ tải và duyệt ảnh đơn thuốc)'
        : data.deliveryMethod === DELIVERY_METHOD.PICKUP
          ? 'Khách hàng đặt nhận tại nhà thuốc'
          : 'Khách hàng tạo đơn hàng mới';

      const order = await orderRepository.createOrder(
        {
          orderCode: generateOrderCode(),
          userId: user.accountId,
          addressId: shipping.addressId,
          pharmacyId: shipping.pharmacyId,
          recipientName: shipping.recipientName,
          recipientPhone: shipping.recipientPhone,
          shippingAddress: shipping.shippingAddress,
          deliveryMethod: data.deliveryMethod,
          shippingFee: totals.shippingFee,
          promotionId,
          subtotalAmount: totals.subtotalAmount,
          discountAmount: totals.discountAmount,
          totalAmount: totals.totalAmount,
          status: ORDER_STATUS.PENDING,
          paymentStatus: PAYMENT_STATUS.UNPAID,
          requiresPrescription,
          notes: data.notes ?? null,
          items: { create: orderItemsData },
          statusHistory: {
            create: {
              status: ORDER_STATUS.PENDING,
              note: initialNote,
              actorId: user.accountId,
            },
          },
        },
        tx,
      );

      // Trừ tồn kho theo FEFO sau khi có order.id; nếu thiếu hàng sẽ rollback cả đơn.
      await inventoryService.deductStock(order.id, deductItems, tx);

      // Nếu khách chọn nhận tại nhà thuốc cụ thể, kiểm tra và giữ tồn kho tại cửa hàng đó.
      if (shipping.pharmacyId) {
        await pharmacyService.reservePickupStock(shipping.pharmacyId, deductItems, tx);
      }

      // Ghi nhận đã dùng 1 lượt mã giảm giá (nguyên tử chống vượt lượt).
      if (promotionId) {
        await promotionService.redeem(promotionId, tx);
      }

      // Làm rỗng giỏ hàng (TC08).
      await cartService.clearCart(user.accountId, tx);

      return order;
    });

    return toOrderDetail(createdOrder);
  },

  /** US09 & US14: Lịch sử đơn hàng của khách hàng đang đăng nhập. */
  async listMine(user, { status, ...paging }) {
    const page = toSkipTake(paging);
    const where = { userId: user.accountId };
    if (status) where.status = status;

    const [rows, total] = await orderRepository.findManyWithCount({
      where,
      skip: page.skip,
      take: page.take,
    });
    return paginated(rows.map(toOrderSummary), page, total);
  },

  /** US09: Xem chi tiết đơn hàng của chính khách hàng (SC06: đơn người khác trả 404). */
  async getMyOrderById(user, orderId) {
    const order = await orderRepository.findById(orderId);
    if (!order || order.userId !== user.accountId) throw orderNotFound();
    return toOrderDetail(order);
  },

  /** US09 (TC13): Dòng thời gian chuyển trạng thái của đơn hàng thuộc khách hàng. */
  async getMyOrderTimeline(user, orderId) {
    const order = await orderRepository.findRawById(orderId);
    if (!order || order.userId !== user.accountId) throw orderNotFound();

    const history = await orderRepository.findTimelineByOrderId(order.id);
    return {
      orderId: order.id,
      orderCode: order.orderCode,
      currentStatus: order.status,
      timeline: history.map(toOrderTimelineItem),
    };
  },

  /**
   * US09 & US11 (TC16): Khách hàng hủy đơn khi đơn còn trạng thái PENDING.
   * Hoàn tồn kho đúng lô đã xuất và trả lại lượt mã giảm giá (nếu có).
   */
  async cancelByCustomer(user, orderId, { reason } = {}, { ipAddress } = {}) {
    const order = await orderRepository.findRawById(orderId);
    if (!order || order.userId !== user.accountId) throw orderNotFound();

    if (order.status !== ORDER_STATUS.PENDING) {
      throw new AppError(
        400,
        'ORDER_CANNOT_CANCEL',
        'Chỉ có thể hủy đơn hàng khi đơn đang ở trạng thái chờ xác nhận (PENDING)',
      );
    }

    const cancelReason = reason ?? 'Khách hàng yêu cầu hủy đơn';

    const updated = await withTransaction(async (tx) => {
      const changed = await orderRepository.updateStatusIfCurrent(
        order.id,
        ORDER_STATUS.PENDING,
        { status: ORDER_STATUS.CANCELLED, cancelReason },
        tx,
      );
      if (!changed) {
        throw new AppError(409, 'ORDER_STATUS_CHANGED', 'Trạng thái đơn hàng vừa thay đổi, vui lòng tải lại');
      }

      await inventoryService.restoreStock(order.id, tx);
      if (order.pharmacyId) {
        await pharmacyService.restorePickupStock(order.pharmacyId, order.items, tx);
      }
      if (order.promotionId) {
        await promotionService.release(order.promotionId, tx);
      }

      await orderRepository.createStatusHistory(
        {
          orderId: order.id,
          status: ORDER_STATUS.CANCELLED,
          note: cancelReason,
          actorId: user.accountId,
        },
        tx,
      );

      return orderRepository.findById(order.id, tx);
    });

    await auditService.log({
      userId: user.accountId,
      action: 'CANCEL_ORDER',
      targetType: 'don_hang',
      targetId: order.id,
      oldValue: { status: ORDER_STATUS.PENDING },
      newValue: { status: ORDER_STATUS.CANCELLED, cancelReason, stockRestored: true },
      ipAddress,
    });

    return toOrderDetail(updated);
  },

  /**
   * US16 (TC22): Mua lại đơn cũ nhanh.
   * Thêm các thuốc từ đơn cũ vào giỏ hàng với giá hiện hành; thuốc hết hàng/ngừng bán được báo rõ.
   */
  async reorder(user, orderId) {
    const order = await orderRepository.findRawById(orderId);
    if (!order || order.userId !== user.accountId) throw orderNotFound();

    const result = await cartService.addItemsFromOrder(user.accountId, order.items);
    return {
      sourceOrderId: order.id,
      sourceOrderCode: order.orderCode,
      ...result,
    };
  },

  // ===== ADMIN (US10) =====

  async listAdmin(query) {
    const page = toSkipTake(query);
    const [rows, total] = await orderRepository.findManyWithCount({
      where: buildAdminWhere(query),
      skip: page.skip,
      take: page.take,
    });
    return paginated(rows.map(toOrderSummary), page, total);
  },

  async getAdminById(orderId) {
    const order = await orderRepository.findById(orderId);
    if (!order) throw orderNotFound();
    return toOrderDetail(order);
  },

  /**
   * US10 (TC14): Quản trị viên chuyển trạng thái đơn hàng theo đúng thứ tự.
   * - Đơn có thuốc kê đơn phải có ảnh đơn thuốc APPROVED trước khi chuyển sang CONFIRMED.
   * - Nếu chuyển sang CANCELLED -> hoàn tồn kho + hoàn lượt mã giảm giá.
   * - Nếu chuyển sang COMPLETED với thanh toán COD chưa thu -> tự đánh dấu PAID.
   */
  async updateStatusByAdmin(admin, orderId, { status: nextStatus, note, cancelReason }, { ipAddress } = {}) {
    const order = await orderRepository.findRawById(orderId);
    if (!order) throw orderNotFound();

    if (!canTransitionOrderStatus(order.status, nextStatus, order.deliveryMethod)) {
      throw new AppError(
        400,
        'INVALID_ORDER_STATUS_TRANSITION',
        `Không thể chuyển đơn hàng từ trạng thái ${order.status} sang ${nextStatus}`,
      );
    }

    if (order.requiresPrescription && nextStatus === ORDER_STATUS.CONFIRMED) {
      if (order.prescription?.status !== PRESCRIPTION_STATUS.APPROVED) {
        throw new AppError(
          400,
          'PRESCRIPTION_NOT_APPROVED',
          'Đơn hàng có thuốc kê đơn cần được duyệt ảnh đơn thuốc trước khi xác nhận',
        );
      }
    }

    const finalCancelReason =
      nextStatus === ORDER_STATUS.CANCELLED ? (cancelReason ?? note ?? 'Quản trị viên hủy đơn hàng') : undefined;

    const updated = await withTransaction(async (tx) => {
      const updateData = { status: nextStatus };
      if (finalCancelReason) updateData.cancelReason = finalCancelReason;

      if (nextStatus === ORDER_STATUS.COMPLETED && order.paymentStatus === PAYMENT_STATUS.UNPAID) {
        const codMarked = await orderRepository.markPendingCodPaymentPaid(order.id, tx);
        if (codMarked) updateData.paymentStatus = PAYMENT_STATUS.PAID;
      }

      const changed = await orderRepository.updateStatusIfCurrent(order.id, order.status, updateData, tx);
      if (!changed) {
        throw new AppError(409, 'ORDER_STATUS_CHANGED', 'Trạng thái đơn hàng vừa thay đổi, vui lòng tải lại');
      }

      if (nextStatus === ORDER_STATUS.CANCELLED) {
        await inventoryService.restoreStock(order.id, tx);
        if (order.pharmacyId) {
          await pharmacyService.restorePickupStock(order.pharmacyId, order.items, tx);
        }
        if (order.promotionId) {
          await promotionService.release(order.promotionId, tx);
        }
      }

      await orderRepository.createStatusHistory(
        {
          orderId: order.id,
          status: nextStatus,
          note: note ?? finalCancelReason ?? `Cập nhật trạng thái sang ${nextStatus}`,
          actorId: admin.accountId,
        },
        tx,
      );

      return orderRepository.findById(order.id, tx);
    });

    await auditService.log({
      userId: admin.accountId,
      action: nextStatus === ORDER_STATUS.CANCELLED ? 'CANCEL_ORDER' : 'UPDATE_ORDER_STATUS',
      targetType: 'don_hang',
      targetId: order.id,
      oldValue: { status: order.status },
      newValue: {
        status: nextStatus,
        ...(finalCancelReason ? { cancelReason: finalCancelReason, stockRestored: true } : {}),
      },
      ipAddress,
    });

    return toOrderDetail(updated);
  },

  // ===== Hàm giao tiếp nội bộ BE2 (dùng bởi module payment và prescription) =====

  async getOwnedOrderEntity(userId, orderId, tx) {
    const order = await orderRepository.findRawById(orderId, tx);
    if (!order || order.userId !== userId) throw orderNotFound();
    return order;
  },

  async getOrderEntityById(orderId, tx) {
    const order = await orderRepository.findRawById(orderId, tx);
    if (!order) throw orderNotFound();
    return order;
  },

  updateOrderPaymentStatus: (orderId, paymentStatus, tx) =>
    orderRepository.updatePaymentStatus(orderId, paymentStatus, tx),
};