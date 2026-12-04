/** Prisma trả cột DECIMAL là kiểu Decimal; đổi sang Number trước khi trả JSON. */
export function toNumber(value) {
  if (value === null || value === undefined) return value;
  return Number(value);
}
