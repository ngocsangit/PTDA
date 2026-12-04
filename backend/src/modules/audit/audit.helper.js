// Hàm thuần (không đụng DB) phục vụ nhật ký: che dữ liệu nhạy cảm, đổi về dạng JSON thường, so sánh thay đổi.

const SENSITIVE_KEY_PATTERN = /pass(word)?|secret|token|hash|authorization|otp|cvv|card/i;
const MASK = '***';

/** Chuyển Decimal/Date/BigInt... thành giá trị JSON thường để lưu vào cột JSON. */
export function toPlain(value) {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return Number(value);
  if (Array.isArray(value)) return value.map(toPlain);
  if (typeof value === 'object') {
    if (typeof value.toNumber === 'function') return value.toNumber(); // Prisma Decimal
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toPlain(item)]));
  }
  return value;
}

/** Thay giá trị của mọi trường nhạy cảm (mật khẩu, token...) bằng "***", đệ quy. */
export function maskSensitive(value) {
  if (Array.isArray(value)) return value.map(maskSensitive);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, SENSITIVE_KEY_PATTERN.test(key) ? MASK : maskSensitive(item)]),
    );
  }
  return value;
}

/**
 * So sánh hai bản ghi, chỉ trả về các trường THAY ĐỔI.
 * @returns {{ oldValue: object, newValue: object } | null} null nếu không có gì khác.
 */
export function diffObjects(before = {}, after = {}) {
  const oldPlain = toPlain(before);
  const newPlain = toPlain(after);
  const oldValue = {};
  const newValue = {};

  for (const key of Object.keys(newPlain)) {
    if (JSON.stringify(oldPlain[key]) !== JSON.stringify(newPlain[key])) {
      oldValue[key] = oldPlain[key] ?? null;
      newValue[key] = newPlain[key];
    }
  }
  return Object.keys(newValue).length > 0 ? { oldValue, newValue } : null;
}
