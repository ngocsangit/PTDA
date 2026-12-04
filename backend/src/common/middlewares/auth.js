import { verifyAccessToken } from '../../config/jwt.js';
import { accountRepository } from '../../modules/account/account.repository.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isTokenRevoked } from '../utils/tokenBlacklist.js';
import { ACCOUNT_STATUS } from '../constants/accountStatus.js';
import { ERROR_CODES } from '../constants/errorCodes.js';

/**
 * Xác thực người dùng bằng header "Authorization: Bearer <token>".
 * Thành công: gắn req.user = { accountId, role, fullName, tokenId, tokenExp }.
 *
 * Mỗi request đều đọc lại tài khoản từ DB để:
 *  - khóa/mở khóa của ADMIN có hiệu lực ngay, không phải chờ token hết hạn;
 *  - role luôn lấy từ DB (nguồn tin cậy), không tin hoàn toàn vào nội dung token.
 */
export const auth = asyncHandler(async (req, _res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Vui lòng đăng nhập');
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (error) {
    const expired = error.name === 'TokenExpiredError';
    throw new AppError(
      401,
      expired ? ERROR_CODES.TOKEN_EXPIRED : ERROR_CODES.INVALID_TOKEN,
      expired ? 'Phiên đăng nhập đã hết hạn' : 'Token không hợp lệ',
    );
  }

  if (isTokenRevoked(payload.jti)) {
    throw new AppError(401, ERROR_CODES.TOKEN_REVOKED, 'Phiên đăng nhập đã kết thúc, vui lòng đăng nhập lại');
  }

  const account = await accountRepository.findById(payload.accountId);
  if (!account) {
    throw new AppError(401, ERROR_CODES.INVALID_TOKEN, 'Tài khoản không còn tồn tại');
  }
  if (account.status === ACCOUNT_STATUS.LOCKED) {
    throw new AppError(403, ERROR_CODES.ACCOUNT_LOCKED, 'Tài khoản đã bị khóa');
  }

  req.user = {
    accountId: account.id,
    role: account.role.code,
    fullName: account.fullName,
    tokenId: payload.jti,
    tokenExp: payload.exp,
  };
  return next();
});
