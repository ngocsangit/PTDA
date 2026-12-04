import { toIso } from '../../common/utils/date.js';

/** Thông tin tài khoản trả cho client. KHÔNG BAO GIỜ trả passwordHash. */
export function toUserResponse(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role.code,
    status: user.status,
    lastLoginAt: toIso(user.lastLoginAt),
    createdAt: toIso(user.createdAt),
  };
}

/** Dòng trong danh sách khách hàng của ADMIN (kèm thông tin khóa tạm). */
export function toCustomerSummary(user) {
  return {
    ...toUserResponse(user),
    failedLoginCount: user.failedAccessCount,
    lockedUntil: toIso(user.lockoutEnd),
  };
}
