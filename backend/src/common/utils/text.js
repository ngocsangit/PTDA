/** Bỏ dấu tiếng Việt: "Thuốc ho Prospan" -> "Thuoc ho Prospan". Dùng cho cột *_khong_dau. */
export function removeVietnameseAccents(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

/** Chuẩn hóa từ khóa tìm kiếm: cắt khoảng trắng thừa. */
export function normalizeKeyword(keyword = '') {
  return String(keyword).trim().replace(/\s+/g, ' ');
}
