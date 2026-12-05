import { toIso } from '../../common/utils/date.js';
import { toNumber } from '../../common/utils/number.js';

export function toCartItemResponse(item, stockQuantity) {
  const unitPrice = toNumber(item.medicine.price);
  const lineTotal = unitPrice * item.quantity;
  const isMedicineActive = !item.medicine.isHidden && Boolean(item.medicine.category?.isVisible);

  return {
    id: item.id,
    medicineId: item.medicineId,
    quantity: item.quantity,
    unitPrice,
    lineTotal,
    stockQuantity,
    inStock: stockQuantity > 0,
    isAvailable: isMedicineActive && stockQuantity >= item.quantity,
    medicine: {
      id: item.medicine.id,
      code: item.medicine.code,
      name: item.medicine.name,
      unit: item.medicine.unit,
      imageUrl: item.medicine.imageUrl,
      price: unitPrice,
      isPrescription: item.medicine.isPrescription,
      isHidden: item.medicine.isHidden,
      category: item.medicine.category
        ? {
            id: item.medicine.category.id,
            code: item.medicine.category.code,
            name: item.medicine.category.name,
            isVisible: Boolean(item.medicine.category.isVisible),
          }
        : null,
    },
    addedAt: toIso(item.addedAt),
    updatedAt: toIso(item.updatedAt),
  };
}

/**
 * Chuyển giỏ hàng thành JSON chuẩn.
 * Nếu khách hàng chưa có bản ghi gio_hang, trả giỏ rỗng để FE hiển thị nhất quán.
 */
export function toCartResponse(cart, stockMap = new Map()) {
  if (!cart) {
    return {
      id: null,
      items: [],
      totalItems: 0,
      totalQuantity: 0,
      subtotalAmount: 0,
      requiresPrescription: false,
      updatedAt: null,
    };
  }

  const items = cart.items.map((item) => toCartItemResponse(item, stockMap.get(item.medicineId) ?? 0));
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const requiresPrescription = items.some((item) => item.medicine.isPrescription);

  return {
    id: cart.id,
    items,
    totalItems: items.length,
    totalQuantity,
    subtotalAmount,
    requiresPrescription,
    updatedAt: toIso(cart.updatedAt),
  };
}