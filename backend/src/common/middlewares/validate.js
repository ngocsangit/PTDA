import '../../config/zod.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../constants/errorCodes.js';

/**
 * Kiểm tra dữ liệu client gửi lên bằng Zod. Dữ liệu sai -> 400.
 *
 * Dùng: validate({ params: idParam, query: listQuery, body: createSchema })
 * Sau khi qua middleware, req.params / req.query / req.body đã là dữ liệu ĐÃ ÉP KIỂU và
 * ĐÃ LỌC trường lạ (ví dụ ?page=2 thành số 2).
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const errors = [];

    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part] ?? {});
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({ location: part, field: issue.path.join('.'), message: issue.message });
        }
        continue;
      }

      if (part === 'query') {
        // Express 5: req.query chỉ có getter nên không gán trực tiếp được; định nghĩa lại trên req.
        Object.defineProperty(req, 'query', {
          value: result.data,
          writable: true,
          configurable: true,
          enumerable: true,
        });
      } else {
        req[part] = result.data;
      }
    }

    if (errors.length > 0) {
      const first = errors[0];
      const where = first.field ? `${first.field}: ` : '';
      return next(
        new AppError(400, ERROR_CODES.VALIDATION_ERROR, `Dữ liệu không hợp lệ (${where}${first.message})`, errors),
      );
    }
    return next();
  };
}
