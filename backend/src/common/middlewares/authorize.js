import { AppError } from '../utils/AppError.js';
import { ROLES } from '../constants/roles.js';
import { ERROR_CODES } from '../constants/errorCodes.js';

const VALID_ROLES = new Set(Object.values(ROLES));

/**
 * Chỉ cho phép các role được liệt kê. Phải đặt SAU middleware auth.
 * Dùng: authorize(ROLES.ADMIN) hoặc authorize(ROLES.CUSTOMER, ROLES.ADMIN)
 */
export function authorize(...allowedRoles) {
  // Lỗi lập trình (ví dụ gõ nhầm 'PHARMACIST') phải lộ ra ngay lúc khởi động, không chờ đến lúc gọi API.
  for (const role of allowedRoles) {
    if (!VALID_ROLES.has(role)) throw new Error(`authorize(): role không hợp lệ "${role}"`);
  }

  return (req, _res, next) => {
    if (!req.user) return next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Vui lòng đăng nhập'));
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, ERROR_CODES.FORBIDDEN, 'Bạn không có quyền thực hiện thao tác này'));
    }
    return next();
  };
}
