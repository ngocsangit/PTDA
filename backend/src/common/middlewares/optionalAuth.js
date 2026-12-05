import { verifyAccessToken } from '../../config/jwt.js';
import { accountRepository } from '../../modules/account/account.repository.js';
import { isTokenRevoked } from '../utils/tokenBlacklist.js';
import { ACCOUNT_STATUS } from '../constants/accountStatus.js';

/** Gắn req.user nếu có Bearer token hợp lệ; không ném lỗi nếu khách chưa đăng nhập. */
export async function optionalAuth(req, _res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next();

  try {
    const payload = verifyAccessToken(token);
    if (isTokenRevoked(payload.jti)) return next();
    const account = await accountRepository.findById(payload.accountId);
    if (!account || account.status === ACCOUNT_STATUS.LOCKED) return next();

    req.user = {
      accountId: account.id,
      role: account.role.code,
      fullName: account.fullName,
      tokenId: payload.jti,
      tokenExp: payload.exp,
    };
  } catch {
    // Bỏ qua token lỗi trên route công khai có optionalAuth.
  }
  return next();
}
