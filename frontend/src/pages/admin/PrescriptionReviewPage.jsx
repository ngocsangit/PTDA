import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Eye, Search, XCircle } from 'lucide-react';
import { prescriptionApi } from '../../api/prescriptionApi';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Input, Select } from '../../components/Input';
import { Loading, StatusBadge } from '../../components/Loading';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../components/Toast';
import {
  formatCurrency,
  formatDateTime,
  ORDER_STATUS_META,
  PRESCRIPTION_STATUS_META,
} from '../../utils/format';

export default function PrescriptionReviewPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState(
    () => searchParams.get('status') || 'PENDING_REVIEW',
  );
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);

  const [reviewModal, setReviewModal] = useState({ open: false, item: null });
  const [blobImageUrl, setBlobImageUrl] = useState(null);
  const [approving, setApproving] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  const loadPrescriptions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await prescriptionApi.listAdmin({
        page,
        limit: 10,
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(keyword.trim() ? { keyword: keyword.trim() } : {}),
      });
      setItems(data?.items || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Không tải được danh sách đơn thuốc');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, keyword, toast]);

  useEffect(() => {
    loadPrescriptions();
  }, [loadPrescriptions]);

  const openReview = async (rx) => {
    setReviewModal({ open: true, item: rx });
    setBlobImageUrl(null);
    try {
      const detail = await prescriptionApi.getAdminDetail(rx.id);
      setReviewModal({ open: true, item: detail });
      const url = await prescriptionApi.fetchImageBlobUrl(rx.id);
      setBlobImageUrl(url);
    } catch {
      // Nếu file ảnh mẫu chưa có trên đĩa vẫn cho xem thông tin đơn để duyệt/từ chối
    }
  };

  const closeReview = () => {
    if (blobImageUrl) URL.revokeObjectURL(blobImageUrl);
    setBlobImageUrl(null);
    setReviewModal({ open: false, item: null });
  };

  const handleApprove = async () => {
    if (!reviewModal.item) return;
    setApproving(true);
    try {
      await prescriptionApi.approve(reviewModal.item.id);
      toast.success('Đã duyệt ảnh đơn thuốc');
      closeReview();
      await loadPrescriptions();
    } catch (err) {
      toast.error(err.message || 'Duyệt đơn thuốc thất bại');
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async (reason) => {
    if (!reviewModal.item || !reason) return;
    setRejecting(true);
    try {
      await prescriptionApi.reject(reviewModal.item.id, reason);
      toast.success('Đã từ chối đơn thuốc kèm lý do');
      setRejectOpen(false);
      closeReview();
      await loadPrescriptions();
    } catch (err) {
      toast.error(err.message || 'Từ chối đơn thuốc thất bại');
    } finally {
      setRejecting(false);
    }
  };

  const rxItem = reviewModal.item;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          Duyệt ảnh đơn thuốc kê đơn
        </h1>
        <p className="mt-1 text-[13px] text-[#64748b]">
          Kiểm tra ảnh đơn thuốc do khách hàng gửi trước khi xác nhận giao đơn hàng kê đơn
        </p>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-900/8 bg-white p-4 sm:grid-cols-2">
        <Input
          label="Tìm kiếm"
          leftIcon={<Search className="h-4 w-4" />}
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          placeholder="Mã đơn, tên khách hàng, tên tệp..."
        />
        <Select
          label="Trạng thái duyệt"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả</option>
          <option value="PENDING_REVIEW">Chờ duyệt</option>
          <option value="APPROVED">Đã duyệt</option>
          <option value="REJECTED">Đã từ chối</option>
        </Select>
      </div>

      {loading ? (
        <Loading label="Đang tải đơn thuốc..." />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-900/8 bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-900/8 bg-[#f8fafc] text-[#64748b]">
                <tr>
                  <th className="px-4 py-3 font-medium">Mã đơn hàng</th>
                  <th className="px-4 py-3 font-medium">Khách hàng</th>
                  <th className="px-4 py-3 font-medium">Tệp ảnh</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 font-medium">Ngày gửi</th>
                  <th className="px-4 py-3 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6">
                {items.map((rx) => {
                  const meta = PRESCRIPTION_STATUS_META[rx.status] || PRESCRIPTION_STATUS_META.PENDING_REVIEW;
                  return (
                    <tr key={rx.id} className="hover:bg-[#f8fafc]">
                      <td className="font-mono-code px-4 py-3 font-medium text-[#0052cc]">
                        {rx.order?.orderCode || `#${rx.orderId}`}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0f172a]">{rx.order?.customer?.fullName || '—'}</p>
                        <p className="font-mono-code text-[12px] text-[#64748b]">
                          {rx.order?.customer?.phone || rx.order?.customer?.email || ''}
                        </p>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-[#475569]">
                        {rx.originalName}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={meta.label} tone={meta.tone} />
                      </td>
                      <td className="tabular-nums px-4 py-3 text-[#64748b]">
                        {formatDateTime(rx.submittedAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="subtle" size="sm" onClick={() => openReview(rx)}>
                          <Eye className="h-3.5 w-3.5" />
                          Kiểm tra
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
        open={reviewModal.open}
        onClose={closeReview}
        title={`Xét duyệt đơn thuốc · ${rxItem?.order?.orderCode || ''}`}
        size="lg"
      >
        {rxItem && (
          <div className="grid gap-5 md:grid-cols-12">
            <div className="md:col-span-6">
              <div className="flex h-72 items-center justify-center overflow-hidden rounded-xl border border-slate-900/10 bg-[#f8fafc]">
                {blobImageUrl ? (
                  <img
                    src={blobImageUrl}
                    alt="Ảnh đơn thuốc"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <p className="px-4 text-center text-[13px] text-[#64748b]">
                    Chưa có tệp ảnh vật lý trên máy chủ (hoặc đang tải ảnh bảo mật)
                  </p>
                )}
              </div>
              <p className="mt-2 text-[12px] text-[#64748b]">Tệp: {rxItem.originalName}</p>
            </div>

            <div className="space-y-4 text-[13px] md:col-span-6">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  label={PRESCRIPTION_STATUS_META[rxItem.status]?.label || rxItem.status}
                  tone={PRESCRIPTION_STATUS_META[rxItem.status]?.tone || 'neutral'}
                />
                {rxItem.order?.status && (
                  <StatusBadge
                    label={`Đơn: ${ORDER_STATUS_META[rxItem.order.status]?.label || rxItem.order.status}`}
                    tone={ORDER_STATUS_META[rxItem.order.status]?.tone || 'neutral'}
                  />
                )}
              </div>
              <div>
                <p className="font-medium text-[#0f172a]">
                  Khách hàng: {rxItem.order?.customer?.fullName}
                </p>
                <p className="tabular-nums text-[#64748b]">
                  Tổng đơn: {formatCurrency(rxItem.order?.totalAmount)}
                </p>
              </div>

              <div>
                <h3 className="mb-1.5 font-semibold text-[#0f172a]">Thuốc trong đơn</h3>
                <ul className="space-y-1.5 rounded-lg bg-[#f8fafc] p-3">
                  {(rxItem.order?.items || []).map((item) => (
                    <li key={item.id} className="flex justify-between gap-2">
                      <span>
                        {item.medicineName}
                        {item.isPrescription && (
                          <span className="ml-1.5 text-[11px] font-semibold text-[#dc2626]">(Kê đơn)</span>
                        )}
                      </span>
                      <span className="tabular-nums font-medium">×{item.quantity}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {rxItem.rejectionReason && (
                <div className="rounded-lg bg-[#fef2f2] p-3 text-[#991b1b]">
                  Lý do từ chối: {rxItem.rejectionReason}
                </div>
              )}

              {rxItem.status === 'PENDING_REVIEW' &&
                (rxItem.order?.status === 'CANCELLED' ? (
                  <div className="rounded-lg border border-slate-900/10 bg-[#f8fafc] p-3 text-[12px] text-[#64748b]">
                    Đơn hàng đã bị hủy nên không thể duyệt hoặc từ chối đơn thuốc này.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <Button variant="success" loading={approving} onClick={handleApprove}>
                      <CheckCircle2 className="h-4 w-4" />
                      Duyệt đơn thuốc
                    </Button>
                    <Button variant="dangerOutline" onClick={() => setRejectOpen(true)}>
                      <XCircle className="h-4 w-4" />
                      Từ chối
                    </Button>
                  </div>
                ))}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        onConfirm={handleReject}
        loading={rejecting}
        title="Từ chối ảnh đơn thuốc"
        message="Lý do từ chối sẽ hiển thị cho khách hàng để tải lại ảnh đơn thuốc rõ nét hơn."
        confirmText="Xác nhận từ chối"
        reasonLabel="Lý do từ chối"
        reasonPlaceholder="Ví dụ: Ảnh bị mờ, không đọc rõ chữ ký bác sĩ và tên thuốc"
        reasonRequired
        reasonMinLength={5}
      />
    </div>
  );
}
