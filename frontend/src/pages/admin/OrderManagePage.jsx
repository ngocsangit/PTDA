import { useCallback, useEffect, useState } from 'react';
import { Building2, Clock, Eye, MapPin, Phone, Search } from 'lucide-react';
import { orderApi } from '../../api/orderApi';
import { Button } from '../../components/Button';
import { Input, Select, Textarea } from '../../components/Input';
import { Loading, StatusBadge } from '../../components/Loading';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../components/Toast';
import {
  DELIVERY_METHOD_LABEL,
  formatCurrency,
  formatDateTime,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  PRESCRIPTION_STATUS_META,
} from '../../utils/format';

function getAllowedNextStatuses(currentStatus, deliveryMethod) {
  switch (currentStatus) {
    case 'PENDING':
      return ['CONFIRMED', 'CANCELLED'];
    case 'CONFIRMED':
      return ['PROCESSING', 'CANCELLED'];
    case 'PROCESSING':
      return deliveryMethod === 'PICKUP' ? ['COMPLETED'] : ['SHIPPING'];
    case 'SHIPPING':
      return ['COMPLETED'];
    default:
      return [];
  }
}

export default function OrderManagePage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    keyword: '',
    status: '',
    paymentStatus: '',
    deliveryMethod: '',
    requiresPrescription: '',
  });
  const [page, setPage] = useState(1);

  const [detailModal, setDetailModal] = useState({ open: false, order: null });
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 12 };
      if (filters.keyword.trim()) params.keyword = filters.keyword.trim();
      if (filters.status) params.status = filters.status;
      if (filters.paymentStatus) params.paymentStatus = filters.paymentStatus;
      if (filters.deliveryMethod) params.deliveryMethod = filters.deliveryMethod;
      if (filters.requiresPrescription) params.requiresPrescription = filters.requiresPrescription;

      const data = await orderApi.listAdmin(params);
      setItems(data?.items || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Không tải được đơn hàng');
    } finally {
      setLoading(false);
    }
  }, [page, filters, toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openOrderDetail = async (id) => {
    try {
      const detail = await orderApi.getAdminDetail(id);
      const allowed = getAllowedNextStatuses(detail.status, detail.deliveryMethod);
      setDetailModal({ open: true, order: detail });
      setNextStatus(allowed[0] || '');
      setStatusNote('');
    } catch (err) {
      toast.error(err.message || 'Không tải được chi tiết đơn');
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!detailModal.order || !nextStatus) return;
    setUpdating(true);
    try {
      const updated = await orderApi.updateAdminStatus(detailModal.order.id, {
        status: nextStatus,
        ...(nextStatus === 'CANCELLED'
          ? { cancelReason: statusNote.trim() || undefined }
          : { note: statusNote.trim() || undefined }),
      });
      toast.success(`Đã chuyển trạng thái đơn sang ${ORDER_STATUS_META[nextStatus]?.label || nextStatus}`);
      setDetailModal({ open: true, order: updated });
      const allowed = getAllowedNextStatuses(updated.status, updated.deliveryMethod);
      setNextStatus(allowed[0] || '');
      setStatusNote('');
      await loadOrders();
    } catch (err) {
      toast.error(err.message || 'Cập nhật trạng thái thất bại');
    } finally {
      setUpdating(false);
    }
  };

  const detailOrder = detailModal.order;
  const allowedNext = detailOrder
    ? getAllowedNextStatuses(detailOrder.status, detailOrder.deliveryMethod)
    : [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          Quản lý đơn hàng
        </h1>
        <p className="mt-1 text-[13px] text-[#64748b]">
          Theo dõi toàn bộ đơn hàng và chuyển trạng thái theo đúng quy trình xử lý
        </p>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-900/8 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <Input
          label="Tìm kiếm"
          leftIcon={<Search className="h-4 w-4" />}
          value={filters.keyword}
          onChange={(e) => {
            setFilters((f) => ({ ...f, keyword: e.target.value }));
            setPage(1);
          }}
          placeholder="Mã đơn, tên, SĐT..."
        />
        <Select
          label="Trạng thái đơn"
          value={filters.status}
          onChange={(e) => {
            setFilters((f) => ({ ...f, status: e.target.value }));
            setPage(1);
          }}
        >
          <option value="">Tất cả</option>
          {Object.entries(ORDER_STATUS_META).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </Select>
        <Select
          label="Thanh toán"
          value={filters.paymentStatus}
          onChange={(e) => {
            setFilters((f) => ({ ...f, paymentStatus: e.target.value }));
            setPage(1);
          }}
        >
          <option value="">Tất cả</option>
          {Object.entries(PAYMENT_STATUS_META).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </Select>
        <Select
          label="Hình thức nhận"
          value={filters.deliveryMethod}
          onChange={(e) => {
            setFilters((f) => ({ ...f, deliveryMethod: e.target.value }));
            setPage(1);
          }}
        >
          <option value="">Tất cả</option>
          <option value="DELIVERY">Giao tận nơi</option>
          <option value="PICKUP">Nhận tại nhà thuốc</option>
        </Select>
        <Select
          label="Loại đơn thuốc"
          value={filters.requiresPrescription}
          onChange={(e) => {
            setFilters((f) => ({ ...f, requiresPrescription: e.target.value }));
            setPage(1);
          }}
        >
          <option value="">Tất cả</option>
          <option value="true">Có thuốc kê đơn</option>
          <option value="false">Không kê đơn</option>
        </Select>
      </div>

      {loading ? (
        <Loading label="Đang tải đơn hàng..." />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-900/8 bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-900/8 bg-[#f8fafc] text-[#64748b]">
                <tr>
                  <th className="px-4 py-3 font-medium">Mã đơn</th>
                  <th className="px-4 py-3 font-medium">Khách hàng / Người nhận</th>
                  <th className="px-4 py-3 font-medium">Hình thức / Đơn thuốc</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 font-medium">Thanh toán</th>
                  <th className="px-4 py-3 text-right font-medium">Tổng tiền</th>
                  <th className="px-4 py-3 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6">
                {items.map((ord) => {
                  const oMeta = ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.PENDING;
                  const pMeta = PAYMENT_STATUS_META[ord.paymentStatus] || PAYMENT_STATUS_META.UNPAID;
                  const rxMeta = ord.prescriptionStatus
                    ? PRESCRIPTION_STATUS_META[ord.prescriptionStatus]
                    : null;
                  return (
                    <tr key={ord.id} className="hover:bg-[#f8fafc]">
                      <td className="px-4 py-3">
                        <span className="font-mono-code font-medium text-[#0052cc]">
                          {ord.orderCode}
                        </span>
                        <span className="tabular-nums block text-[11px] text-[#64748b]">
                          {formatDateTime(ord.createdAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0f172a]">{ord.recipientName}</p>
                        <p className="font-mono-code text-[12px] text-[#64748b]">{ord.recipientPhone}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-[#475569]">
                          {DELIVERY_METHOD_LABEL[ord.deliveryMethod] || ord.deliveryMethod}
                        </p>
                        {ord.pharmacy?.pharmacyName && (
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[#0052cc]">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span>{ord.pharmacy.pharmacyName}</span>
                          </p>
                        )}
                        {ord.requiresPrescription && (
                          <span className="mt-1 inline-block">
                            <StatusBadge
                              label={rxMeta ? rxMeta.label : 'Chưa tải đơn'}
                              tone={rxMeta ? rxMeta.tone : 'danger'}
                            />
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={oMeta.label} tone={oMeta.tone} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={pMeta.label} tone={pMeta.tone} />
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right font-semibold text-[#0f172a]">
                        {formatCurrency(ord.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="subtle"
                          size="sm"
                          onClick={() => openOrderDetail(ord.id)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Xử lý
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <Modal
        open={detailModal.open}
        onClose={() => setDetailModal({ open: false, order: null })}
        title={`Chi tiết đơn hàng ${detailOrder?.orderCode || ''}`}
        size="lg"
      >
        {detailOrder && (
          <div className="space-y-5 text-[13px]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/8 pb-3">
              <div className="flex flex-wrap gap-2">
                <StatusBadge
                  label={ORDER_STATUS_META[detailOrder.status]?.label || detailOrder.status}
                  tone={ORDER_STATUS_META[detailOrder.status]?.tone || 'neutral'}
                />
                <StatusBadge
                  label={PAYMENT_STATUS_META[detailOrder.paymentStatus]?.label || detailOrder.paymentStatus}
                  tone={PAYMENT_STATUS_META[detailOrder.paymentStatus]?.tone || 'neutral'}
                />
                {detailOrder.requiresPrescription && (
                  <StatusBadge
                    label={
                      detailOrder.prescription
                        ? PRESCRIPTION_STATUS_META[detailOrder.prescription.status]?.label
                        : 'Chưa có ảnh đơn thuốc'
                    }
                    tone={
                      detailOrder.prescription
                        ? PRESCRIPTION_STATUS_META[detailOrder.prescription.status]?.tone
                        : 'danger'
                    }
                  />
                )}
              </div>
              <span className="tabular-nums text-[12px] text-[#64748b]">
                {formatDateTime(detailOrder.createdAt)}
              </span>
            </div>

            <div className="grid gap-4 rounded-xl bg-[#f8fafc] p-4 sm:grid-cols-2">
              <div>
                <p className="text-[12px] text-[#64748b]">Khách hàng & Nhận hàng</p>
                <p className="mt-1 inline-flex items-center rounded bg-[#e8f1ff] px-2 py-0.5 text-[11px] font-medium text-[#0052cc]">
                  {DELIVERY_METHOD_LABEL[detailOrder.deliveryMethod] || detailOrder.deliveryMethod}
                </p>
                <p className="mt-1 font-semibold text-[#0f172a]">{detailOrder.recipientName}</p>
                <p className="font-mono-code text-[#475569]">{detailOrder.recipientPhone}</p>
                <p className="mt-1 text-[#475569]">{detailOrder.shippingAddress}</p>
                {detailOrder.customer?.email && (
                  <p className="mt-1 text-[12px] text-[#64748b]">
                    Tài khoản: {detailOrder.customer.fullName} ({detailOrder.customer.email})
                  </p>
                )}
                {detailOrder.notes && (
                  <p className="mt-1.5 rounded-md bg-white px-2 py-1 text-[12px] text-[#475569]">
                    Ghi chú khách: {detailOrder.notes}
                  </p>
                )}
                {detailOrder.cancelReason && (
                  <p className="mt-1.5 rounded-md bg-[#fef2f2] px-2 py-1 text-[12px] text-[#991b1b]">
                    Lý do hủy: {detailOrder.cancelReason}
                  </p>
                )}
                {detailOrder.pharmacy && (
                  <div className="mt-2.5 rounded-lg border border-[#0052cc]/18 bg-white p-2.5 text-[12px]">
                    <p className="flex items-center gap-1.5 font-semibold text-[#003a8c]">
                      <Building2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{detailOrder.pharmacy.pharmacyName}</span>
                    </p>
                    <p className="mt-0.5 text-[#475569]">{detailOrder.pharmacy.address}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[11px] text-[#64748b]">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3 text-[#0052cc]" />
                        {detailOrder.pharmacy.phone}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#0e8a4d]">
                        <Clock className="h-3 w-3" />
                        {detailOrder.pharmacy.openingHours}
                      </span>
                    </p>
                  </div>
                )}
              </div>
              <div className="space-y-1">
                <p className="text-[12px] text-[#64748b]">Chi phí</p>
                <p className="tabular-nums">Tiền hàng: {formatCurrency(detailOrder.subtotalAmount)}</p>
                <p className="tabular-nums">Phí giao: {formatCurrency(detailOrder.shippingFee)}</p>
                <p className="tabular-nums">Giảm giá: {formatCurrency(detailOrder.discountAmount)}</p>
                <p className="tabular-nums font-semibold text-[#0052cc]">
                  Tổng: {formatCurrency(detailOrder.totalAmount)}
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-semibold text-[#0f172a]">Danh sách thuốc</h3>
              <div className="divide-y divide-slate-900/6 rounded-xl border border-slate-900/8">
                {(detailOrder.items || []).map((item) => (
                  <div key={item.id} className="flex items-center justify-between px-3.5 py-2.5">
                    <div>
                      <span className="font-medium text-[#0f172a]">{item.medicineName}</span>
                      <span className="tabular-nums ml-2 text-[#64748b]">
                        ({item.quantity} × {formatCurrency(item.unitPrice)})
                      </span>
                    </div>
                    <span className="tabular-nums font-medium">{formatCurrency(item.lineTotal)}</span>
                  </div>
                ))}
              </div>
            </div>

            {detailOrder.timeline?.length > 0 && (
              <div>
                <h3 className="mb-2 font-semibold text-[#0f172a]">Lịch sử trạng thái</h3>
                <div className="space-y-1.5 rounded-xl bg-[#f8fafc] p-3 text-[12px]">
                  {detailOrder.timeline.map((t) => (
                    <div key={t.id} className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-medium text-[#0f172a]">
                          {ORDER_STATUS_META[t.status]?.label || t.status}
                        </span>
                        {t.note && <span className="ml-2 text-[#475569]">— {t.note}</span>}
                      </div>
                      <span className="tabular-nums text-[#64748b]">
                        {formatDateTime(t.changedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {allowedNext.length > 0 && (
              <form
                onSubmit={handleUpdateStatus}
                className="space-y-3 rounded-xl border border-[#0052cc]/20 bg-[#f2f7ff] p-4"
              >
                <h3 className="font-semibold text-[#003a8c]">Chuyển trạng thái đơn hàng</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    label="Trạng thái kế tiếp"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                  >
                    {allowedNext.map((s) => (
                      <option key={s} value={s}>
                        {ORDER_STATUS_META[s]?.label || s} ({s})
                      </option>
                    ))}
                  </Select>
                  <Textarea
                    label={nextStatus === 'CANCELLED' ? 'Lý do hủy đơn' : 'Ghi chú xử lý'}
                    rows={1}
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Ghi chú lưu vào lịch sử trạng thái..."
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant={nextStatus === 'CANCELLED' ? 'danger' : 'primary'}
                    loading={updating}
                  >
                    Cập nhật trạng thái
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
