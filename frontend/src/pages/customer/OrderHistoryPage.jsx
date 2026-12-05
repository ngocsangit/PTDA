import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClipboardList, FileText, RotateCcw } from 'lucide-react';
import { orderApi } from '../../api/orderApi';
import { Button } from '../../components/Button';
import { EmptyState, Loading, StatusBadge } from '../../components/Loading';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import {
  DELIVERY_METHOD_LABEL,
  formatCurrency,
  formatDateTime,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  PRESCRIPTION_STATUS_META,
} from '../../utils/format';

const STATUS_TABS = [
  { key: '', label: 'Tất cả' },
  { key: 'PENDING', label: 'Chờ xác nhận' },
  { key: 'CONFIRMED', label: 'Đã xác nhận' },
  { key: 'PROCESSING', label: 'Đang chuẩn bị' },
  { key: 'SHIPPING', label: 'Đang giao' },
  { key: 'COMPLETED', label: 'Hoàn tất' },
  { key: 'CANCELLED', label: 'Đã hủy' },
];

export default function OrderHistoryPage() {
  const { setCart } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [reorderingId, setReorderingId] = useState(null);
  const [reorderReport, setReorderReport] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await orderApi.listMine({
        ...(statusFilter ? { status: statusFilter } : {}),
        page,
        limit: 10,
      });
      setItems(data?.items || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Không tải được lịch sử đơn hàng');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page, toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleReorder = async (orderId) => {
    setReorderingId(orderId);
    try {
      const result = await orderApi.reorder(orderId);
      if (result.cart) setCart(result.cart);
      if (result.skipped?.length > 0 || result.added?.some((a) => a.partial)) {
        setReorderReport(result);
      } else {
        toast.success(`Đã thêm ${result.added?.length || 0} thuốc từ đơn cũ vào giỏ hàng`);
        navigate('/cart');
      }
    } catch (err) {
      toast.error(err.message || 'Không thể mua lại đơn hàng');
    } finally {
      setReorderingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      <div className="mb-5">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          Lịch sử đơn hàng
        </h1>
        <p className="mt-1 text-[13px] text-[#64748b]">
          Theo dõi trạng thái xử lý, tải ảnh đơn thuốc và đặt mua lại nhanh các đơn cũ
        </p>
      </div>

      {/* Bộ lọc trạng thái */}
      <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key || 'ALL'}
            type="button"
            onClick={() => {
              setStatusFilter(tab.key);
              setPage(1);
            }}
            className={`ui-transition h-9 shrink-0 rounded-lg px-3.5 text-[13px] font-medium ${
              statusFilter === tab.key
                ? 'bg-[#0052cc] text-white'
                : 'border border-slate-900/10 bg-white text-[#475569] hover:bg-[#eef2f7]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Loading label="Đang tải đơn hàng..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Chưa có đơn hàng nào"
          description="Các đơn hàng bạn đặt sẽ hiển thị đầy đủ tại đây."
          action={
            <Link to="/medicines">
              <Button>Mua sắm ngay</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((order) => {
            const ordMeta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.PENDING;
            const payMeta = PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.UNPAID;
            const rxMeta = order.prescriptionStatus
              ? PRESCRIPTION_STATUS_META[order.prescriptionStatus]
              : null;

            return (
              <div
                key={order.id}
                className="rounded-xl border border-slate-900/8 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-900/8 pb-3.5 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={`/orders/${order.id}`}
                      className="font-mono-code text-[15px] font-semibold text-[#0052cc] hover:underline"
                    >
                      {order.orderCode}
                    </Link>
                    <span className="tabular-nums text-[12px] text-[#64748b]">
                      {formatDateTime(order.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge label={ordMeta.label} tone={ordMeta.tone} />
                    <StatusBadge label={payMeta.label} tone={payMeta.tone} />
                    {order.requiresPrescription && (
                      <StatusBadge
                        label={rxMeta ? rxMeta.label : 'Chưa tải đơn thuốc'}
                        tone={rxMeta ? rxMeta.tone : 'danger'}
                      />
                    )}
                  </div>
                </div>

                <div className="mt-3.5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1 text-[13px] text-[#475569]">
                    <p>
                      Người nhận: <span className="font-medium text-[#0f172a]">{order.recipientName}</span> ·{' '}
                      <span className="font-mono-code">{order.recipientPhone}</span>
                    </p>
                    <p>
                      {DELIVERY_METHOD_LABEL[order.deliveryMethod] || order.deliveryMethod} ·{' '}
                      <span className="tabular-nums">{order.itemCount} mặt hàng</span>
                      {order.pharmacy?.pharmacyName ? ` · ${order.pharmacy.pharmacyName}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-[12px] text-[#64748b]">Tổng thanh toán</p>
                      <p className="tabular-nums text-[18px] font-semibold text-[#0f172a]">
                        {formatCurrency(order.totalAmount)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.requiresPrescription &&
                        order.status === 'PENDING' &&
                        order.prescriptionStatus !== 'APPROVED' && (
                          <Link to={`/orders/${order.id}/prescription`}>
                            <Button variant="dangerOutline" size="sm">
                              <FileText className="h-3.5 w-3.5" />
                              Tải đơn thuốc
                            </Button>
                          </Link>
                        )}
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={reorderingId === order.id}
                        onClick={() => handleReorder(order.id)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Mua lại
                      </Button>
                      <Link to={`/orders/${order.id}`}>
                        <Button variant="subtle" size="sm">
                          Chi tiết
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      {/* Modal kết quả mua lại khi có sản phẩm hết hàng/ngừng bán */}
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
                <ul className="space-y-1 rounded-lg bg-[#eefaf3] p-3 text-[#0f172a]">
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
                  Không thể thêm ({reorderReport.skipped.length})
                </h3>
                <ul className="space-y-1.5 rounded-lg bg-[#fffbeb] p-3 text-[#92400e]">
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
