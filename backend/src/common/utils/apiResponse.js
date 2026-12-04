// Định dạng phản hồi chung: { success, message, data } hoặc { success:false, message, errorCode }.
export const ok = (data, message = 'OK') => ({ success: true, message, data });

export const fail = (errorCode, message, details) => ({
  success: false,
  message,
  errorCode,
  ...(details ? { details } : {}),
});

export const sendOk = (res, data, message = 'OK') => res.status(200).json(ok(data, message));
export const sendCreated = (res, data, message = 'Tạo thành công') => res.status(201).json(ok(data, message));
export const sendNoContent = (res) => res.status(204).end();
