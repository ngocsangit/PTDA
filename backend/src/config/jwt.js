import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from './env.js';

const ALGORITHM = 'HS256';

/** Tạo access token. Mỗi token có jti riêng để có thể thu hồi khi đăng xuất. */
export function signAccessToken({ accountId, role }) {
  return jwt.sign({ accountId, role }, env.jwtSecret, {
    algorithm: ALGORITHM,
    expiresIn: env.jwtExpiresIn,
    jwtid: randomUUID(),
  });
}

/** Xác thực token; ném lỗi của jsonwebtoken (TokenExpiredError, JsonWebTokenError) nếu sai. */
export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret, { algorithms: [ALGORITHM] });
}
