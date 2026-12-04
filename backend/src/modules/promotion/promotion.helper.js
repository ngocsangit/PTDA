// Hàm thuần (không đụng DB) của khuyến mãi: dễ viết kiểm thử đơn vị.
import { DISCOUNT_TYPE } from '../../common/constants/discountType.js';
import { AppError } from '../../common/utils/AppError.js';

export const PROMOTION_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  UPCOMING: 'UPCOMING',
  EXPIRED: 'EXPIRED',
  USED_UP: 'USED_UP',
});

/** Trạng thái hiện tại của mã (tính theo thời điểm `now`). */
export function getPromotionStatus(promotion, now = new Date()) {
  if (!promotion.isActive) return PROMOTION_STATUS.INACTIVE;
  if (now < promotion.startDate) return PROMOTION_STATUS.UPCOMING;
  if (now > promotion.endDate) return PROMOTION_STATUS.EXPIRED;
  if (promotion.usedCount >= promotion.maxUses) return PROMOTION_STATUS.USED_UP;
  return PROMOTION_STATUS.ACTIVE;
}

/**
 * Số tiền giảm. Không bao giờ vượt quá giá trị đơn hàng và luôn là số nguyên VNĐ.
 *  - PERCENT: subtotal * giá_trị / 100, bị chặn bởi "giảm tối đa" nếu có (làm tròn xuống)
 *  - AMOUNT : trừ thẳng số tiền cố định
 * @param {{discountType:string, discountValue:number, maxDiscountAmt?:number|null}} promotion Giá trị tiền đã là Number
 */
export function calculateDiscount(promotion, subtotal) {
  let discount;
  if (promotion.discountType === DISCOUNT_TYPE.PERCENT) {
    discount = Math.floor((subtotal * promotion.discountValue) / 100);
    if (promotion.maxDiscountAmt) discount = Math.min(discount, promotion.maxDiscountAmt);
  } else {
    discount = promotion.discountValue;
  }
  return Math.max(0, Math.min(discount, subtotal));
}

/**
 * Kiểm tra mã có áp dụng được cho đơn `subtotal` hay không; không hợp lệ thì ném AppError(400) có errorCode riêng.
 * @param {{isActive:boolean,startDate:Date,endDate:Date,maxUses:number,usedCount:number,minOrderValue:number}} promotion
 */
export function assertPromotionApplicable(promotion, subtotal, now = new Date()) {
  const status = getPromotionStatus(promotion, now);
  const errors = {
    [PROMOTION_STATUS.INACTIVE]: ['PROMOTION_INACTIVE', 'Mã giảm giá hiện không được áp dụng'],
    [PROMOTION_STATUS.UPCOMING]: ['PROMOTION_NOT_STARTED', 'Mã giảm giá chưa đến thời gian áp dụng'],
    [PROMOTION_STATUS.EXPIRED]: ['PROMOTION_EXPIRED', 'Mã giảm giá đã hết hạn'],
    [PROMOTION_STATUS.USED_UP]: ['PROMOTION_USED_UP', 'Mã giảm giá đã hết lượt sử dụng'],
  };
  if (errors[status]) throw new AppError(400, ...errors[status]);

  if (subtotal < promotion.minOrderValue) {
    throw new AppError(
      400,
      'MIN_ORDER_NOT_MET',
      `Đơn hàng cần tối thiểu ${promotion.minOrderValue.toLocaleString('vi-VN')}đ để dùng mã này`,
    );
  }
}
