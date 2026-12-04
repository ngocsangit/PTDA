/**
 * Lỗi nghiệp vụ có chủ đích. errorHandler biến nó thành response JSON.
 * Dùng: throw new AppError(404, 'MEDICINE_NOT_FOUND', 'Không tìm thấy thuốc');
 */
export class AppError extends Error {
  /**
   * @param {number} status    Mã HTTP (400, 401, 403, 404, 409...)
   * @param {string} errorCode Mã lỗi dạng UPPER_SNAKE_CASE để FE xử lý
   * @param {string} message   Thông báo hiển thị cho người dùng
   * @param {Array}  [details] Chi tiết thêm (ví dụ danh sách lỗi từng trường)
   */
  constructor(status, errorCode, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.errorCode = errorCode;
    this.details = details;
  }
}
