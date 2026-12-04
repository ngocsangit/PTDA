import multer from 'multer';
import { AppError } from '../utils/AppError.js';
import { fail } from '../utils/apiResponse.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { env } from '../../config/env.js';

/** Middleware cho endpoint không tồn tại (đặt sau tất cả route). */
export function notFoundHandler(req, _res, next) {
  next(new AppError(404, ERROR_CODES.NOT_FOUND, `Không tìm thấy API ${req.method} ${req.originalUrl}`));
}

// Đổi lỗi của Prisma / multer / body parser thành AppError tương ứng.
function normalizeError(error) {
  if (error instanceof AppError) return error;

  if (error instanceof multer.MulterError) {
    const message =
      error.code === 'LIMIT_FILE_SIZE' ? 'Dung lượng ảnh vượt quá giới hạn cho phép' : 'Tải tệp lên không hợp lệ';
    return new AppError(400, 'UPLOAD_ERROR', message);
  }

  // JSON sai cú pháp trong body.
  if (error.type === 'entity.parse.failed') {
    return new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Body JSON không hợp lệ');
  }
  if (error.type === 'entity.too.large') {
    return new AppError(413, 'PAYLOAD_TOO_LARGE', 'Dữ liệu gửi lên quá lớn');
  }

  // Lỗi Prisma đã biết (xem https://www.prisma.io/docs/orm/reference/error-reference).
  switch (error.code) {
    case 'P2002':
      return new AppError(409, ERROR_CODES.CONFLICT, 'Dữ liệu bị trùng với bản ghi đã có');
    case 'P2025':
      return new AppError(404, ERROR_CODES.NOT_FOUND, 'Không tìm thấy bản ghi');
    case 'P2003':
      return new AppError(409, ERROR_CODES.CONFLICT, 'Dữ liệu đang được tham chiếu hoặc tham chiếu không tồn tại');
    default:
      return null;
  }
}

export function errorHandler(error, _req, res, _next) {
  const known = normalizeError(error);

  if (known) {
    return res.status(known.status).json(fail(known.errorCode, known.message, known.details));
  }

  // Lỗi không lường trước: ghi log đầy đủ, chỉ trả thông báo chung (không lộ chi tiết nội bộ).
  console.error('[Unhandled error]', error);
  const message = env.isProduction ? 'Lỗi máy chủ, vui lòng thử lại sau' : `Lỗi máy chủ: ${error.message}`;
  return res.status(500).json(fail(ERROR_CODES.INTERNAL_ERROR, message));
}
