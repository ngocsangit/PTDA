import { toIso } from '../../common/utils/date.js';

/** Dạng cho khách hàng: chỉ thông tin cần hiển thị. */
export function toCategoryResponse(category) {
  return {
    id: category.id,
    code: category.code,
    name: category.name,
    description: category.description,
  };
}

/** Dạng cho ADMIN: thêm trạng thái hiển thị và số thuốc thuộc nhóm. */
export function toAdminCategoryResponse(category) {
  return {
    ...toCategoryResponse(category),
    isVisible: category.isVisible,
    medicineCount: category._count?.medicines ?? 0,
    updatedAt: toIso(category.updatedAt),
    createdAt: toIso(category.createdAt),
  };
}
