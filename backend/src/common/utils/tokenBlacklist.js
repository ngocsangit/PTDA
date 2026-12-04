/**
 * Danh sách token đã đăng xuất (thu hồi), lưu trong bộ nhớ theo jti đến khi token hết hạn.
 * Giới hạn: mất khi restart server và không chia sẻ giữa nhiều instance — chấp nhận được trong
 * phạm vi đồ án 1 server. Nếu triển khai thật nên chuyển sang Redis hoặc bảng DB.
 */
const revoked = new Map(); // jti -> thời điểm hết hạn (giây, theo chuẩn JWT exp)

export function revokeToken(jti, expSeconds) {
  revoked.set(jti, expSeconds);
}

export function isTokenRevoked(jti) {
  return revoked.has(jti);
}

function purgeExpired() {
  const nowSeconds = Math.floor(Date.now() / 1000);
  for (const [jti, exp] of revoked) {
    if (exp <= nowSeconds) revoked.delete(jti);
  }
}

// unref(): bộ đếm giờ không giữ tiến trình Node sống khi tắt server.
setInterval(purgeExpired, 10 * 60 * 1000).unref();
