// Bọc controller async để mọi lỗi (throw/reject) được chuyển đến errorHandler.
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
