// Hàm thuần (không đụng DB) của đơn hàng: dễ viết kiểm thử đơn vị (mục 13.1).
import { randomBytes } from 'node:crypto';
import { ADDRESS_AREA } from '../../common/constants/addressArea.js';
import { ORDER_STATUS } from '../../common/constants/orderStatus.js';

export const DELIVERY_METHOD = Object.freeze({
  DELIVERY: 'DELIVERY',
  PICKUP: 'PICKUP',
});

// Phí giao hàng theo khu vực (khớp dữ liệu mẫu trong database/02_seed.sql).
export const SHIPPING_FEE_BY_AREA = Object.freeze({
  [ADDRESS_AREA.INNER_CITY]: 15000,
  [ADDRESS_AREA.OUTER_CITY]: 25000,
  [ADDRESS_AREA.OTHER_PROVINCE]: 35000,
});

export const DEFAULT_PICKUP_LOCATION = 'Nhận tại Nhà thuốc Pharmacity';

/** Tính phí giao hàng. Nhận tại nhà thuốc (PICKUP) luôn miễn phí. */
export function calculateShippingFee(deliveryMethod, area) {
  if (deliveryMethod === DELIVERY_METHOD.PICKUP) return 0;
  return SHIPPING_FEE_BY_AREA[area] ?? SHIPPING_FEE_BY_AREA[ADDRESS_AREA.INNER_CITY];
}

/**
 * Tính tiền hàng, phí giao, tiền giảm và tổng thanh toán.
 * @param {{ items: Array<{ unitPrice: number, quantity: number }>, deliveryMethod: string, area?: string, discountAmount?: number }} params
 */
export function calculateOrderTotals({ items, deliveryMethod, area, discountAmount = 0 }) {
  const subtotalAmount = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const shippingFee = calculateShippingFee(deliveryMethod, area);
  const appliedDiscount = Math.min(Math.max(Math.round(discountAmount), 0), subtotalAmount);
  const totalAmount = Math.max(0, subtotalAmount + shippingFee - appliedDiscount);

  return {
    subtotalAmount,
    shippingFee,
    discountAmount: appliedDiscount,
    totalAmount,
  };
}

/**
 * Danh sách trạng thái kế tiếp hợp lệ theo đúng quy trình (US10, TC14).
 * - DELIVERY: PENDING -> CONFIRMED -> PROCESSING -> SHIPPING -> COMPLETED
 * - PICKUP:   PENDING -> CONFIRMED -> PROCESSING -> COMPLETED (không qua bước SHIPPING)
 * - ADMIN chỉ được hủy ở PENDING hoặc CONFIRMED.
 */
export function getAllowedNextStatuses(currentStatus, deliveryMethod = DELIVERY_METHOD.DELIVERY) {
  switch (currentStatus) {
    case ORDER_STATUS.PENDING:
      return [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED];
    case ORDER_STATUS.CONFIRMED:
      return [ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED];
    case ORDER_STATUS.PROCESSING:
      return deliveryMethod === DELIVERY_METHOD.PICKUP ? [ORDER_STATUS.COMPLETED] : [ORDER_STATUS.SHIPPING];
    case ORDER_STATUS.SHIPPING:
      return [ORDER_STATUS.COMPLETED];
    case ORDER_STATUS.COMPLETED:
    case ORDER_STATUS.CANCELLED:
    default:
      return [];
  }
}

export function canTransitionOrderStatus(currentStatus, nextStatus, deliveryMethod = DELIVERY_METHOD.DELIVERY) {
  return getAllowedNextStatuses(currentStatus, deliveryMethod).includes(nextStatus);
}

/** Ghép địa chỉ giao hàng đầy đủ để lưu snapshot vào don_hang.dia_chi_giao. */
export function formatFullAddress(address) {
  return [address.streetAddress, address.ward, address.district, address.city]
    .map((part) => (part ? String(part).trim() : ''))
    .filter(Boolean)
    .join(', ');
}

/** Sinh mã đơn hàng duy nhất dạng DHYYYYMMDD-XXXXXX (tối đa 40 ký tự). */
export function generateOrderCode(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `DH${y}${m}${d}-${suffix}`;
}