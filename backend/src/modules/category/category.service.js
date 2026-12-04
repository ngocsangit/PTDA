import { categoryRepository } from './category.repository.js';
import { toAdminCategoryResponse, toCategoryResponse } from './category.mapper.js';
import { auditService } from '../audit/audit.service.js';
import { AppError } from '../../common/utils/AppError.js';

async function getOrFail(id) {
  const category = await categoryRepository.findById(id);
  if (!category) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Không tìm thấy nhóm thuốc');
  return category;
}

async function assertCodeAvailable(code, exceptId) {
  const existing = await categoryRepository.findByCode(code);
  if (existing && existing.id !== exceptId) {
    throw new AppError(409, 'CATEGORY_CODE_EXISTS', `Mã nhóm "${code}" đã tồn tại`);
  }
}

// Phần dữ liệu có ý nghĩa để so sánh trước/sau khi ghi nhật ký.
const snapshot = (c) => ({ code: c.code, name: c.name, description: c.description, isVisible: c.isVisible });

export const categoryService = {
  /** US02: Khách hàng chỉ thấy nhóm đang hiển thị. */
  async listPublic() {
    const categories = await categoryRepository.findMany({ isVisible: true });
    return categories.map(toCategoryResponse);
  },

  /** US04: ADMIN thấy tất cả, kể cả nhóm đã ẩn. */
  async listAdmin({ keyword, isVisible }) {
    const where = {};
    if (isVisible !== undefined) where.isVisible = isVisible;
    if (keyword) where.OR = [{ name: { contains: keyword } }, { code: { contains: keyword } }];
    const categories = await categoryRepository.findMany(where);
    return categories.map(toAdminCategoryResponse);
  },

  async create(admin, data) {
    await assertCodeAvailable(data.code);
    const created = await categoryRepository.create({ ...data, updatedById: admin.accountId });
    return toAdminCategoryResponse(created);
  },

  async update(admin, id, data, { ipAddress } = {}) {
    const before = await getOrFail(id);
    await assertCodeAvailable(data.code, id);

    const after = await categoryRepository.update(id, { ...data, updatedById: admin.accountId });
    await auditService.logChange({
      userId: admin.accountId,
      action: 'UPDATE_CATEGORY',
      targetType: 'nhom_thuoc',
      targetId: id,
      before: snapshot(before),
      after: snapshot(after),
      ipAddress,
    });
    return toAdminCategoryResponse(after);
  },

  /** "Ẩn" nhóm thuốc: các thuốc thuộc nhóm cũng không hiện với khách hàng (xem medicine.service). */
  async setVisibility(admin, id, isVisible, { ipAddress } = {}) {
    const before = await getOrFail(id);
    const after = await categoryRepository.update(id, { isVisible, updatedById: admin.accountId });
    await auditService.logChange({
      userId: admin.accountId,
      action: isVisible ? 'SHOW_CATEGORY' : 'HIDE_CATEGORY',
      targetType: 'nhom_thuoc',
      targetId: id,
      before: { isVisible: before.isVisible },
      after: { isVisible: after.isVisible },
      ipAddress,
    });
    return toAdminCategoryResponse(after);
  },
};
