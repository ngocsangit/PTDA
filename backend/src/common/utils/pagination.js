import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../constants/limits.js';

/** Đổi { page, limit } thành tham số skip/take của Prisma. */
export function toSkipTake({ page = 1, limit = DEFAULT_PAGE_SIZE } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);
  const safePage = Math.max(Number(page) || 1, 1);
  return { page: safePage, limit: safeLimit, skip: (safePage - 1) * safeLimit, take: safeLimit };
}

/** Tạo khối phân trang trả về cho client. */
export function buildPagination({ page, limit }, total) {
  return { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) };
}

/** Kết quả danh sách chuẩn: { items, pagination }. */
export function paginated(items, paging, total) {
  return { items, pagination: buildPagination(paging, total) };
}
