const DAY_MS = 24 * 60 * 60 * 1000;

/** Ngày hôm nay (theo giờ máy chủ) ở dạng 00:00 UTC, khớp kiểu DATE của MySQL/Prisma. */
export function todayDate(now = new Date()) {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Số ngày từ `from` đến `to` (âm nếu `to` đã qua). */
export function diffInDays(to, from) {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

/** Date -> chuỗi ISO, giữ null/undefined. */
export function toIso(date) {
  return date ? date.toISOString() : null;
}

/** Date -> 'YYYY-MM-DD' (dùng cho cột DATE như hạn dùng). */
export function toDateOnly(date) {
  return date ? date.toISOString().slice(0, 10) : null;
}

/** Chuỗi 'YYYY-MM-DD' -> Date 00:00 UTC. */
export function parseDateOnly(value) {
  return new Date(`${value}T00:00:00.000Z`);
}
