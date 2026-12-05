export function formatCurrency(amount) {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '0đ';
  return `${Math.round(num).toLocaleString('vi-VN')}đ`;
}

export function formatNumber(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '0';
  return num.toLocaleString('vi-VN');
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ORDER_STATUS_META = {
  PENDING: { label: 'Chờ xác nhận', tone: 'warn' },
  CONFIRMED: { label: 'Đã xác nhận', tone: 'blue' },
  PROCESSING: { label: 'Đang chuẩn bị', tone: 'blue' },
  SHIPPING: { label: 'Đang giao hàng', tone: 'blue' },
  COMPLETED: { label: 'Hoàn tất', tone: 'success' },
  CANCELLED: { label: 'Đã hủy', tone: 'danger' },
};

export const PAYMENT_STATUS_META = {
  UNPAID: { label: 'Chưa thanh toán', tone: 'warn' },
  PAID: { label: 'Đã thanh toán', tone: 'success' },
  FAILED: { label: 'Thanh toán lỗi', tone: 'danger' },
};

export const PAYMENT_METHOD_LABEL = {
  COD: 'Thanh toán khi nhận hàng (COD)',
  BANK_TRANSFER: 'Chuyển khoản ngân hàng',
  E_WALLET: 'Ví điện tử (Sandbox)',
};

export const DELIVERY_METHOD_LABEL = {
  DELIVERY: 'Giao hàng tận nơi',
  PICKUP: 'Nhận tại nhà thuốc',
};

export const PRESCRIPTION_STATUS_META = {
  PENDING_REVIEW: { label: 'Chờ duyệt đơn', tone: 'warn' },
  APPROVED: { label: 'Đã duyệt đơn', tone: 'success' },
  REJECTED: { label: 'Từ chối đơn', tone: 'danger' },
};

export const QUESTION_STATUS_META = {
  WAITING: { label: 'Đang chờ trả lời', tone: 'warn' },
  ANSWERED: { label: 'Đã giải đáp', tone: 'success' },
};

export const PROMOTION_STATUS_META = {
  ACTIVE: { label: 'Đang hiệu lực', tone: 'success' },
  UPCOMING: { label: 'Sắp diễn ra', tone: 'blue' },
  USED_UP: { label: 'Đã hết lượt', tone: 'warn' },
  EXPIRED: { label: 'Đã hết hạn', tone: 'neutral' },
  INACTIVE: { label: 'Đã tạm tắt', tone: 'neutral' },
};

export const BATCH_STATUS_META = {
  OK: { label: 'Còn hạn', tone: 'success' },
  VALID: { label: 'Còn hạn', tone: 'success' },
  EXPIRING_SOON: { label: 'Sắp hết hạn', tone: 'warn' },
  EXPIRED: { label: 'Đã hết hạn', tone: 'danger' },
  EMPTY: { label: 'Đã xuất hết', tone: 'neutral' },
};

export const ACCOUNT_STATUS_META = {
  ACTIVE: { label: 'Hoạt động', tone: 'success' },
  LOCKED: { label: 'Đã khóa', tone: 'danger' },
};

export const ADDRESS_AREA_META = {
  NOI_THANH: { label: 'Nội thành', fee: 15000 },
  NGOAI_THANH: { label: 'Ngoại thành', fee: 25000 },
  TINH_KHAC: { label: 'Tỉnh khác', fee: 35000 },
};

export const TONE_CLASSES = {
  blue: 'bg-[#e8f1ff] text-[#0047b3] border border-[#0052cc]/15',
  info: 'bg-[#eff6ff] text-[#1d4ed8] border border-[#1d4ed8]/15',
  success: 'bg-[#eefaf3] text-[#0e8a4d] border border-[#0e8a4d]/15',
  warn: 'bg-[#fffbeb] text-[#b45309] border border-[#b45309]/15',
  danger: 'bg-[#fef2f2] text-[#dc2626] border border-[#dc2626]/15',
  neutral: 'bg-[#eef2f7] text-[#475569] border border-slate-900/10',
};
