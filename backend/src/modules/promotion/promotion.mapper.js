import { getPromotionStatus } from './promotion.helper.js';
import { toIso } from '../../common/utils/date.js';
import { toNumber } from '../../common/utils/number.js';

export function toPromotionResponse(promotion, now = new Date()) {
  return {
    id: promotion.id,
    code: promotion.code,
    campaignName: promotion.campaignName,
    description: promotion.description,
    discountType: promotion.discountType,
    discountValue: toNumber(promotion.discountValue),
    maxDiscountAmt: toNumber(promotion.maxDiscountAmt),
    minOrderValue: toNumber(promotion.minOrderValue),
    startDate: toIso(promotion.startDate),
    endDate: toIso(promotion.endDate),
    maxUses: promotion.maxUses,
    usedCount: promotion.usedCount,
    isActive: promotion.isActive,
    status: getPromotionStatus({ ...promotion, minOrderValue: toNumber(promotion.minOrderValue) }, now),
    createdAt: toIso(promotion.createdAt),
  };
}

/** Kết quả kiểm tra mã trả cho khách hàng ở bước thanh toán. */
export function toDiscountResult(promotion, subtotal, discountAmount) {
  return {
    promotionId: promotion.id,
    code: promotion.code,
    campaignName: promotion.campaignName,
    discountType: promotion.discountType,
    discountValue: toNumber(promotion.discountValue),
    subtotal,
    discountAmount,
    totalAfterDiscount: subtotal - discountAmount,
  };
}
