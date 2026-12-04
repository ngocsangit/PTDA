import { auditRepository } from './audit.repository.js';
import { diffObjects, maskSensitive, toPlain } from './audit.helper.js';
import { toAuditLogResponse } from './audit.mapper.js';
import { paginated, toSkipTake } from '../../common/utils/pagination.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// Prisma với cột JSON: null phải là Prisma.DbNull; bỏ qua trường (undefined) sẽ lưu NULL.
const jsonOrUndefined = (value) => (value === null || value === undefined ? undefined : maskSensitive(toPlain(value)));

function buildWhere({ userId, action, targetType, from, to }) {
  const where = {};
  if (userId) where.userId = userId;
  if (action) where.action = action;
  if (targetType) where.targetType = targetType;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(`${from}T00:00:00.000Z`);
    // "đến ngày" tính hết ngày đó: lấy < 00:00 của ngày kế tiếp.
    if (to) where.createdAt.lt = new Date(new Date(`${to}T00:00:00.000Z`).getTime() + DAY_MS);
  }
  return where;
}

export const auditService = {
  /**
   * Ghi một dòng nhật ký. KHÔNG BAO GIỜ ném lỗi: ghi nhật ký hỏng không được làm hỏng
   * nghiệp vụ chính (ví dụ đã đổi giá thuốc xong mà vì lỗi log lại trả 500).
   * Mọi giá trị đều được che dữ liệu nhạy cảm trước khi lưu.
   */
  async log({ userId = null, action, targetType, targetId = null, oldValue, newValue, ipAddress = null }) {
    try {
      await auditRepository.create({
        userId,
        action,
        targetType,
        targetId,
        oldValue: jsonOrUndefined(oldValue),
        newValue: jsonOrUndefined(newValue),
        ipAddress,
      });
    } catch (error) {
      console.error('[audit] Không ghi được nhật ký:', error.message);
    }
  },

  /** Ghi nhật ký thay đổi: so sánh before/after và chỉ lưu các trường khác nhau. Không đổi gì thì bỏ qua. */
  async logChange({ userId, action, targetType, targetId, before, after, ipAddress }) {
    const diff = diffObjects(before, after);
    if (!diff) return;
    await auditService.log({ userId, action, targetType, targetId, ...diff, ipAddress });
  },

  /** US17: Quản trị viên xem nhật ký, lọc theo người dùng, hành động, đối tượng, khoảng ngày. */
  async list(query) {
    const paging = toSkipTake(query);
    const where = buildWhere(query);
    const [rows, total] = await Promise.all([
      auditRepository.findMany({ where, skip: paging.skip, take: paging.take }),
      auditRepository.count(where),
    ]);
    return paginated(rows.map(toAuditLogResponse), paging, total);
  },
};
