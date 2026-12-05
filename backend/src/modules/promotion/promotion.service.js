import { promotionRepository } from './promotion.repository.js';
import { assertPromotionApplicable, calculateDiscount, PROMOTION_STATUS } from './promotion.helper.js';
import { toDiscountResult, toPromotionResponse } from './promotion.mapper.js';
import { auditService } from '../audit/audit.service.js';
import { AppError } from '../../common/utils/AppError.js';
import { paginated, toSkipTake } from '../../common/utils/pagination.js';
import { toNumber } from '../../common/utils/number.js';

async function getOrFail(id) {
  const promotion = await promotionRepository.findById(id);
  if (!promotion) throw new AppError(404, 'PROMOTION_NOT_FOUND', 'Không tìm thấy mã giảm giá');
  return promotion;
}

// Đổi các cột Decimal sang Number để hàm thuần trong helper làm việc với số thường.
const toRules = (p) => ({
  ...p,
  discountValue: toNumber(p.discountValue),
  maxDiscountAmt: toNumber(p.maxDiscountAmt),
  minOrderValue: toNumber(p.minOrderValue),
});

function buildStatusWhere(status, now) {
  switch (status) {
    case PROMOTION_STATUS.INACTIVE:
      return { isActive: false };
    case PROMOTION_STATUS.UPCOMING:
      return { isActive: true, startDate: { gt: now } };
    case PROMOTION_STATUS.EXPIRED:
      return { isActive: true, endDate: { lt: now } };
    case PROMOTION_STATUS.ACTIVE:
      return { isActive: true, startDate: { lte: now }, endDate: { gte: now } };
    default:
      return {}; // USED_UP cần so sánh hai cột nên được lọc ở tầng hiển thị, không lọc trong truy vấn
  }
}

// Phần dữ liệu có ý nghĩa để so sánh khi ghi nhật ký.
const snapshot = (p) => ({
  campaignName: p.campaignName,
  description: p.description,
  discountType: p.discountType,
  discountValue: p.discountValue,
  maxDiscountAmt: p.maxDiscountAmt,
  minOrderValue: p.minOrderValue,
  startDate: p.startDate,
  endDate: p.endDate,
  maxUses: p.maxUses,
  isActive: p.isActive,
});

export const promotionService = {
  // ===== ADMIN (US12) =====

  async list({ keyword, status, ...paging }) {
    const now = new Date();
    const page = toSkipTake(paging);
    const where = buildStatusWhere(status, now);
    if (keyword) where.OR = [{ code: { contains: keyword } }, { campaignName: { contains: keyword } }];

    // ACTIVE và USED_UP phụ thuộc vào so sánh usedCount >= maxUses nên lọc chính xác theo trạng thái tính toán.
    if (status === PROMOTION_STATUS.ACTIVE || status === PROMOTION_STATUS.USED_UP) {
      const [allCandidateRows] = await promotionRepository.findManyWithCount({
        where,
        skip: 0,
        take: 1000,
      });
      const filtered = allCandidateRows
        .map((p) => toPromotionResponse(p, now))
        .filter((p) => p.status === status);
      return paginated(filtered.slice(page.skip, page.skip + page.take), page, filtered.length);
    }

    const [rows, total] = await promotionRepository.findManyWithCount({ where, skip: page.skip, take: page.take });
    return paginated(
      rows.map((p) => toPromotionResponse(p, now)),
      page,
      total,
    );
  },

  async getById(id) {
    return toPromotionResponse(await getOrFail(id));
  },

  async create(admin, data) {
    if (await promotionRepository.findByCode(data.code)) {
      throw new AppError(409, 'PROMOTION_CODE_EXISTS', `Mã giảm giá "${data.code}" đã tồn tại`);
    }
    const created = await promotionRepository.create({ ...data, createdById: admin.accountId });
    return toPromotionResponse(created);
  },

  async update(admin, id, data, { ipAddress } = {}) {
    const before = await getOrFail(id);
    if (data.maxUses < before.usedCount) {
      throw new AppError(
        400,
        'MAX_USES_TOO_LOW',
        `Số lượt tối đa không được nhỏ hơn số lượt đã dùng (${before.usedCount})`,
      );
    }
    const after = await promotionRepository.update(id, data);
    await auditService.logChange({
      userId: admin.accountId,
      action: 'UPDATE_PROMOTION',
      targetType: 'ma_giam_gia',
      targetId: id,
      before: snapshot(before),
      after: snapshot(after),
      ipAddress,
    });
    return toPromotionResponse(after);
  },

  /** Bật/tắt mã giảm giá. */
  async setActive(admin, id, isActive, { ipAddress } = {}) {
    const before = await getOrFail(id);
    const after = await promotionRepository.update(id, { isActive });
    await auditService.logChange({
      userId: admin.accountId,
      action: isActive ? 'ACTIVATE_PROMOTION' : 'DEACTIVATE_PROMOTION',
      targetType: 'ma_giam_gia',
      targetId: id,
      before: { isActive: before.isActive },
      after: { isActive: after.isActive },
      ipAddress,
    });
    return toPromotionResponse(after);
  },

  // ===== CUSTOMER + module Order =====

  /**
   * Kiểm tra mã và tính tiền giảm cho đơn `subtotal`, KHÔNG thay đổi dữ liệu (không trừ lượt).
   * Đây là hàm BE2 (module order) gọi: promotionService.applyCode(code, subtotal).
   * `subtotal` phải do server tự tính từ giỏ hàng, không lấy từ client khi đặt đơn thật.
   * @returns {Promise<{promotionId:number, code:string, discountAmount:number, subtotal:number, totalAfterDiscount:number}>}
   */
  async applyCode(code, subtotal) {
    const promotion = await promotionRepository.findByCode(String(code).trim().toUpperCase());
    if (!promotion) throw new AppError(404, 'PROMOTION_NOT_FOUND', 'Mã giảm giá không tồn tại');

    assertPromotionApplicable(toRules(promotion), subtotal);
    const discountAmount = calculateDiscount(toRules(promotion), subtotal);
    return toDiscountResult(promotion, subtotal, discountAmount);
  },

  /**
   * Ghi nhận ĐÃ DÙNG một lượt khi đơn hàng được tạo thành công. Nguyên tử, chống vượt lượt tối đa.
   * BE2 gọi trong cùng transaction tạo đơn: promotionService.redeem(promotionId, tx)
   */
  async redeem(promotionId, tx) {
    if (!(await promotionRepository.incrementUsedCount(promotionId, tx))) {
      throw new AppError(409, 'PROMOTION_USED_UP', 'Mã giảm giá vừa hết lượt sử dụng');
    }
  },

  /** Trả lại một lượt khi đơn dùng mã bị hủy. BE2 gọi: promotionService.release(promotionId, tx) */
  release: (promotionId, tx) => promotionRepository.decrementUsedCount(promotionId, tx),
};
