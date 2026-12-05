import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  MapPin,
  Phone,
  RotateCcw,
  Upload,
  XCircle,
} from 'lucide-react';
import { orderApi } from '../../api/orderApi';
import { prescriptionApi } from '../../api/prescriptionApi';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState, Loading, StatusBadge } from '../../components/Loading';
import { MedicineImage } from '../../components/MedicineImage';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import {
  DELIVERY_METHOD_LABEL,
  formatCurrency,
  formatDateTime,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_META,
  PRESCRIPTION_STATUS_META,
} from '../../utils/format';
import { buildGoogleMapsDirectionsUrl } from '../../utils/googleMaps';

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { setCart } = useAuth();
  const toast = useToast();

  const [order, setOrder] = useState(null);
  const [rxImageUrl, setRxImageUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [reorderReport, setReorderReport] = useState(null);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const data = await orderApi.getMyDetail(id);
      setOrder(data);
    } catch (err) {
      toast.error(err.message || 'Không tìm thấy đơn hàng');
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    let active = true;
    let objectUrl = null;
    if (order?.prescription?.id) {
      prescriptionApi
        .fetchImageBlobUrl(order.prescription.id)
        .then((url) => {
          if (active) {
            objectUrl = url;
            setRxImageUrl(url);
          } else {
            URL.revokeObjectURL(url);
          }
        })
        .catch(() => {
          if (active) setRxImageUrl(null);
        });
    } else {
      setRxImageUrl(null);
    }
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [order?.prescription?.id]);

  const handleCancelOrder = async (reason) => {
    setCancelling(true);
    try {
      const updated = await orderApi.cancelMyOrder(order.id, reason);
      setOrder(updated);
      setCancelOpen(false);
      toast.success('Đã hủy đơn hàng và hoàn tồn kho');
    } catch (err) {
      toast.error(err.message || 'Không hủy được đơn hàng');
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = async () => {
    setReordering(true);
    try {
      const result = await orderApi.reorder(order.id);
      if (result.cart) setCart(result.cart);
      if (result.skipped?.length > 0 || result.added?.some((a) => a.partial)) {
        setReorderReport(result);
      } else {
        toast.success(`Đã thêm ${result.added?.length || 0} thuốc vào giỏ hàng`);
        navigate('/cart');
      }
    } catch (err) {
      toast.error(err.message || 'Không thể mua lại đơn hàng');
    } finally {
      setReordering(false);
    }
  };

  if (loading) return <Loading fullPage label="Đang tải chi tiết đơn hàng..." />;

  if (!order) {
    return (
      <div className="mx-auto max-w-[960px] px-4 py-12 sm:px-6">
        <EmptyState
          title="Không tìm thấy đơn hàng"
          description="Đơn hàng không tồn tại hoặc không thuộc tài khoản đang đăng nhập."
          action={
            <Link to="/orders">
              <Button variant="secondary">Quay lại lịch sử đơn hàng</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const ordMeta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.PENDING;
  const payMeta = PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.UNPAID;
  const rxMeta = order.prescription ? PRESCRIPTION_STATUS_META[order.prescription.status] : null;
  const canUploadRx =
    order.requiresPrescription &&
    order.status === 'PENDING' &&
    order.prescription?.status !== 'APPROVED';
  const canPay =
    order.paymentStatus !== 'PAID' &&
    order.status !== 'CANCELLED' &&
    order.status !== 'COMPLETED';

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      <div className="mb-4">
        <Link
          to="/orders"
          className="ui-transition inline-flex items-center gap-1.5 text-[13px] text-[#64748b] hover:text-[#0052cc]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại lịch sử đơn hàng</span>
        </Link>
      </div>

      {/* Tiêu đề đơn hàng */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-slate-900/8 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono-code text-[22px] font-semibold text-[#0f172a]">
              {order.orderCode}
            </h1>
            <StatusBadge label={ordMeta.label} tone={ordMeta.tone} />
            <StatusBadge label={payMeta.label} tone={payMeta.tone} />
          </div>
          <p className="tabular-nums mt-1 text-[13px] text-[#64748b]">
            Đặt lúc {formatDateTime(order.createdAt)} ·{' '}
            {DELIVERY_METHOD_LABEL[order.deliveryMethod] || order.deliveryMethod}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canPay && (
            <Link to={`/payment-result?orderId=${order.id}`}>
              <Button variant="subtle" size="sm">
                <CreditCard className="h-3.5 w-3.5" />
                Thanh toán
              </Button>
            </Link>
          )}
          {canUploadRx && (
            <Link to={`/orders/${order.id}/prescription`}>
              <Button variant="primary" size="sm">
                <Upload className="h-3.5 w-3.5" />
                {order.prescription ? 'Tải lại ảnh đơn thuốc' : 'Tải ảnh đơn thuốc'}
              </Button>
            </Link>
          )}
          {order.status === 'PENDING' && (
            <Button variant="dangerOutline" size="sm" onClick={() => setCancelOpen(true)}>
              <XCircle className="h-3.5 w-3.5" />
              Hủy đơn hàng
            </Button>
          )}
          <Button variant="secondary" size="sm" loading={reordering} onClick={handleReorder}>
            <RotateCcw className="h-3.5 w-3.5" />
            Mua lại
          </Button>
        </div>
      </div>

      {order.status === 'CANCELLED' && order.cancelReason && (
        <div className="mb-6 rounded-xl border border-[#dc2626]/20 bg-[#fef2f2] p-4 text-[13px] text-[#991b1b]">
          <span className="font-semibold">Lý do hủy đơn:</span> {order.cancelReason}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Cột trái */}
        <div className="space-y-6 lg:col-span-8">
          {/* Danh sách thuốc */}
          <section className="rounded-xl border border-slate-900/8 bg-white p-5">
            <h2 className="mb-4 text-[16px] font-semibold text-[#0f172a]">
              Sản phẩm trong đơn ({order.items?.length || 0})
            </h2>
            <div className="divide-y divide-slate-900/6">
              {(order.items || []).map((item) => (
                <div key={item.id} className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0">
                  <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-900/8 bg-[#f8fafc]">
                    <MedicineImage
                      imageUrl={item.medicine?.imageUrl}
                      code={item.medicine?.code}
                      name={item.medicineName}
                      unit={item.medicine?.unit}
                      isPrescription={item.medicine?.isPrescription}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/medicines/${item.medicineId}`}
                        className="text-[14px] font-medium text-[#0f172a] hover:text-[#0052cc]"
                      >
                        {item.medicineName}
                      </Link>
                      {item.medicine?.isPrescription && (
                        <StatusBadge label="Kê đơn" tone="danger" />
                      )}
                    </div>
                    <p className="tabular-nums mt-0.5 text-[12px] text-[#64748b]">
                      {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                  <p className="tabular-nums shrink-0 text-[14px] font-semibold text-[#0f172a]">
                    {formatCurrency(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Đơn thuốc kê đơn */}
          {order.requiresPrescription && (
            <section className="rounded-xl border border-slate-900/8 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#0052cc]" strokeWidth={1.75} />
                  <h2 className="text-[16px] font-semibold text-[#0f172a]">Ảnh đơn thuốc bác sĩ</h2>
                </div>
                {rxMeta ? (
                  <StatusBadge label={rxMeta.label} tone={rxMeta.tone} />
                ) : (
                  <StatusBadge label="Chưa tải đơn thuốc" tone="danger" />
                )}
              </div>

              {order.prescription ? (
                <div className="mt-4 space-y-3">
                  {order.prescription.status === 'REJECTED' && order.prescription.rejectionReason && (
                    <div className="rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-3 text-[13px] text-[#991b1b]">
                      <span className="font-semibold">Lý do từ chối:</span>{' '}
                      {order.prescription.rejectionReason}
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
                    <div className="overflow-hidden rounded-xl border border-slate-900/10 bg-[#f8fafc]">
                      {rxImageUrl ? (
                        <img
                          src={rxImageUrl}
                          alt="Ảnh đơn thuốc đã tải"
                          className="h-44 w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-44 items-center justify-center p-3 text-center text-[12px] text-[#64748b]">
                          Ảnh bảo mật hoặc chưa có tệp trên máy chủ
                        </div>
                      )}
                    </div>
                    <div className="space-y-1.5 text-[13px] text-[#475569]">
                      <p>
                        Tệp: <span className="font-medium text-[#0f172a]">{order.prescription.originalName}</span>
                      </p>
                      <p className="tabular-nums">Gửi lúc: {formatDateTime(order.prescription.submittedAt)}</p>
                      {order.prescription.reviewedAt && (
                        <p className="tabular-nums">
                          Duyệt lúc: {formatDateTime(order.prescription.reviewedAt)}
                        </p>
                      )}
                      {canUploadRx && (
                        <div className="pt-2">
                          <Link to={`/orders/${order.id}/prescription`}>
                            <Button variant="subtle" size="sm">
                              <Upload className="h-3.5 w-3.5" />
                              Tải ảnh mới thay thế
                            </Button>
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex flex-col items-start justify-between gap-3 rounded-xl bg-[#f8fafc] p-4 sm:flex-row sm:items-center">
                  <p className="text-[13px] text-[#475569]">
                    Đơn hàng chứa thuốc kê đơn. Vui lòng tải ảnh đơn thuốc JPG/PNG để được xét duyệt.
                  </p>
                  {canUploadRx && (
                    <Link to={`/orders/${order.id}/prescription`}>
                      <Button size="sm">Tải ảnh đơn thuốc</Button>
                    </Link>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Dòng thời gian trạng thái */}
          <section className="rounded-xl border border-slate-900/8 bg-white p-5">
            <h2 className="mb-4 text-[16px] font-semibold text-[#0f172a]">Dòng thời gian đơn hàng</h2>
            <ol className="space-y-4">
              {(order.timeline || []).map((entry, idx) => {
                const meta = ORDER_STATUS_META[entry.status] || ORDER_STATUS_META.PENDING;
                const isLast = idx === order.timeline.length - 1;
                return (
                  <li key={entry.id} className="relative flex gap-3.5">
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className="absolute top-6 bottom-[-18px] left-[9px] w-px bg-slate-900/12"
                      />
                    )}
                    <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#0052cc]/30 bg-[#e8f1ff]">
                      <span className="h-2 w-2 rounded-full bg-[#0052cc]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge label={meta.label} tone={meta.tone} />
                        <span className="tabular-nums text-[12px] text-[#64748b]">
                          {formatDateTime(entry.changedAt)}
                        </span>
                      </div>
                      {entry.note && <p className="mt-1 text-[13px] text-[#475569]">{entry.note}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        {/* Cột phải */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-xl border border-slate-900/8 bg-white p-5">
            <h2 className="text-[15px] font-semibold text-[#0f172a]">Thông tin nhận hàng</h2>
            <div className="mt-3 space-y-2 text-[13px] text-[#475569]">
              <p className="inline-flex items-center rounded-md bg-[#eef4ff] px-2 py-0.5 text-[11px] font-medium text-[#0052cc]">
                {DELIVERY_METHOD_LABEL[order.deliveryMethod] || order.deliveryMethod}
              </p>
              <p className="font-semibold text-[#0f172a]">{order.recipientName}</p>
              <p className="font-mono-code">{order.recipientPhone}</p>
              <p className="flex items-start gap-1.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#64748b]" />
                <span>{order.shippingAddress}</span>
              </p>
              {order.pharmacy && (
                <div className="mt-2 rounded-lg border border-[#0052cc]/18 bg-[#f2f7ff] p-3 text-[12px]">
                  <p className="flex items-center gap-1.5 font-semibold text-[#003a8c]">
                    <Building2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{order.pharmacy.pharmacyName}</span>
                  </p>
                  <p className="mt-1 text-[#475569]">{order.pharmacy.address}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[#475569]">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3 text-[#0052cc]" />
                      <span className="font-mono-code">{order.pharmacy.phone}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#0e8a4d]">
                      <Clock className="h-3 w-3" />
                      <span>{order.pharmacy.openingHours}</span>
                    </span>
                  </div>
                  {order.pharmacy.latitude !== undefined && order.pharmacy.longitude !== undefined && (
                    <a
                      href={buildGoogleMapsDirectionsUrl(
                        order.pharmacy.latitude,
                        order.pharmacy.longitude,
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-medium text-[#0052cc] hover:underline"
                    >
                      <span>Xem vị trí trên Google Maps</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
              {order.notes && (
                <p className="rounded-lg bg-[#f8fafc] p-2.5 text-[12px] text-[#475569]">
                  Ghi chú: {order.notes}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-900/8 bg-white p-5">
            <h2 className="text-[15px] font-semibold text-[#0f172a]">Tổng kết chi phí</h2>
            <dl className="mt-3 space-y-2 text-[14px]">
              <div className="flex justify-between">
                <dt className="text-[#64748b]">Tiền hàng</dt>
                <dd className="tabular-nums font-medium">{formatCurrency(order.subtotalAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748b]">Phí giao hàng</dt>
                <dd className="tabular-nums font-medium">{formatCurrency(order.shippingFee)}</dd>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-[#0e8a4d]">
                  <dt>Giảm giá {order.promotion ? `(${order.promotion.code})` : ''}</dt>
                  <dd className="tabular-nums font-medium">−{formatCurrency(order.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-900/8 pt-3">
                <dt className="font-semibold text-[#0f172a]">Tổng cộng</dt>
                <dd className="tabular-nums text-[18px] font-semibold text-[#0052cc]">
                  {formatCurrency(order.totalAmount)}
                </dd>
              </div>
            </dl>
          </div>

          {order.payments?.length > 0 && (
            <div className="rounded-xl border border-slate-900/8 bg-white p-5">
              <h2 className="text-[15px] font-semibold text-[#0f172a]">Giao dịch thanh toán</h2>
              <div className="mt-3 space-y-2.5">
                {order.payments.map((p) => {
                  const pMeta = PAYMENT_STATUS_META[p.status] || PAYMENT_STATUS_META.UNPAID;
                  return (
                    <div key={p.id} className="rounded-lg border border-slate-900/8 bg-[#f8fafc] p-3 text-[12px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-code font-medium text-[#0f172a]">
                          {p.transactionCode}
                        </span>
                        <StatusBadge label={pMeta.label} tone={pMeta.tone} />
                      </div>
                      <p className="mt-1 text-[#475569]">
                        {PAYMENT_METHOD_LABEL[p.method] || p.method} ·{' '}
                        <span className="tabular-nums font-medium">{formatCurrency(p.amount)}</span>
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancelOrder}
        loading={cancelling}
        title={`Hủy đơn hàng ${order.orderCode}`}
        message="Hệ thống sẽ hoàn tồn kho về đúng các lô đã xuất và hoàn lượt mã giảm giá (nếu có). Thao tác không thể hoàn tác."
        confirmText="Xác nhận hủy đơn"
        reasonLabel="Lý do hủy đơn"
        reasonPlaceholder="Ví dụ: Đổi ý, muốn đặt lại đơn khác"
        reasonMinLength={3}
      />

      <Modal
        open={Boolean(reorderReport)}
        onClose={() => setReorderReport(null)}
        title={`Kết quả mua lại đơn ${reorderReport?.sourceOrderCode || ''}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReorderReport(null)}>
              Đóng
            </Button>
            <Link to="/cart">
              <Button onClick={() => setReorderReport(null)}>Xem giỏ hàng</Button>
            </Link>
          </>
        }
      >
        {reorderReport && (
          <div className="space-y-4 text-[13px]">
            {reorderReport.added?.length > 0 && (
              <div>
                <h3 className="mb-1.5 font-semibold text-[#0e8a4d]">
                  Đã thêm vào giỏ ({reorderReport.added.length})
                </h3>
                <ul className="space-y-1 rounded-lg bg-[#eefaf3] p-3">
                  {reorderReport.added.map((a) => (
                    <li key={a.medicineId} className="flex items-center justify-between gap-2">
                      <div>
                        <span>{a.medicineName}</span>
                        {a.partial && (
                          <span className="ml-1.5 text-[11px] font-medium text-[#b45309]">
                            (Giới hạn tồn kho: {a.addedQuantity}/{a.requestedQuantity})
                          </span>
                        )}
                      </div>
                      <span className="tabular-nums shrink-0 font-medium">+{a.addedQuantity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {reorderReport.skipped?.length > 0 && (
              <div>
                <h3 className="mb-1.5 font-semibold text-[#b45309]">
                  Bỏ qua ({reorderReport.skipped.length})
                </h3>
                <ul className="space-y-1 rounded-lg bg-[#fffbeb] p-3 text-[#92400e]">
                  {reorderReport.skipped.map((s) => (
                    <li key={s.medicineId}>
                      <span className="font-medium">{s.medicineName}:</span> {s.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

