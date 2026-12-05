import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, CreditCard, FileText, RefreshCw, XCircle } from 'lucide-react';
import { orderApi } from '../../api/orderApi';
import { paymentApi } from '../../api/paymentApi';
import { Button } from '../../components/Button';
import { Select } from '../../components/Input';
import { EmptyState, Loading, StatusBadge } from '../../components/Loading';
import { useToast } from '../../components/Toast';
import {
  formatCurrency,
  formatDateTime,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_META,
} from '../../utils/format';

export default function PaymentResultPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const txParam = searchParams.get('transactionCode') || '';
  const toast = useToast();

  const [paymentDetail, setPaymentDetail] = useState(null);
  const [orderDetail, setOrderDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [retryMethod, setRetryMethod] = useState('E_WALLET');

  const loadData = useCallback(async () => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [pay, ord] = await Promise.all([
        paymentApi.getByOrderId(orderId),
        orderApi.getMyDetail(orderId),
      ]);
      setPaymentDetail(pay);
      setOrderDetail(ord);
    } catch (err) {
      toast.error(err.message || 'Không tải được thông tin thanh toán');
    } finally {
      setLoading(false);
    }
  }, [orderId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeTransaction =
    paymentDetail?.payments?.find((p) => p.transactionCode === txParam) || paymentDetail?.latestPayment;

  const canSimulateCallback =
    activeTransaction &&
    activeTransaction.status === 'UNPAID' &&
    activeTransaction.method !== 'COD' &&
    orderDetail?.status !== 'CANCELLED';

  const isCodUnpaid =
    activeTransaction?.status === 'UNPAID' && activeTransaction?.method === 'COD';

  const canRetryPayment =
    paymentDetail &&
    paymentDetail.paymentStatus !== 'PAID' &&
    orderDetail?.status !== 'CANCELLED' &&
    orderDetail?.status !== 'COMPLETED' &&
    (!activeTransaction || activeTransaction.status === 'FAILED' || isCodUnpaid);

  const handleSimulateCallback = async (status) => {
    if (!activeTransaction) return;
    setProcessing(true);
    try {
      await paymentApi.callback({
        transactionCode: activeTransaction.transactionCode,
        status,
        gatewayResponse:
          status === 'PAID' ? '00 - Giao dịch sandbox thành công' : '99 - Khách hàng hủy giao dịch sandbox',
      });
      toast[status === 'PAID' ? 'success' : 'error'](
        status === 'PAID' ? 'Thanh toán thành công' : 'Giao dịch đã ghi nhận thất bại',
      );
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Không xử lý được callback thanh toán');
    } finally {
      setProcessing(false);
    }
  };

  const handleRetryPayment = async () => {
    setProcessing(true);
    try {
      const created = await paymentApi.create({ orderId: Number(orderId), method: retryMethod });
      setSearchParams({ orderId, transactionCode: created.transactionCode });
      toast.success('Đã tạo giao dịch thanh toán mới');
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Không tạo được giao dịch mới');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <Loading fullPage label="Đang kiểm tra trạng thái thanh toán..." />;

  if (!orderId || !paymentDetail) {
    return (
      <div className="mx-auto max-w-[800px] px-4 py-12 sm:px-6">
        <EmptyState
          icon={CreditCard}
          title="Không tìm thấy thông tin thanh toán"
          description="Thiếu mã đơn hàng hoặc giao dịch không thuộc tài khoản hiện tại."
          action={
            <Link to="/orders">
              <Button variant="secondary">Xem lịch sử đơn hàng</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const payStatusMeta = PAYMENT_STATUS_META[paymentDetail.paymentStatus] || PAYMENT_STATUS_META.UNPAID;
  const ordStatusMeta = ORDER_STATUS_META[paymentDetail.orderStatus] || ORDER_STATUS_META.PENDING;

  return (
    <div className="mx-auto max-w-[820px] px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-slate-900/8 bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-8">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-900/8 pb-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                paymentDetail.paymentStatus === 'PAID'
                  ? 'bg-[#eefaf3] text-[#0e8a4d]'
                  : paymentDetail.paymentStatus === 'FAILED'
                    ? 'bg-[#fef2f2] text-[#dc2626]'
                    : 'bg-[#e8f1ff] text-[#0052cc]'
              }`}
            >
              {paymentDetail.paymentStatus === 'PAID' ? (
                <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} />
              ) : paymentDetail.paymentStatus === 'FAILED' ? (
                <XCircle className="h-6 w-6" strokeWidth={1.75} />
              ) : (
                <Clock className="h-6 w-6" strokeWidth={1.75} />
              )}
            </div>
            <div>
              <p className="font-mono-code text-[13px] text-[#64748b]">{paymentDetail.orderCode}</p>
              <h1 className="text-[22px] font-semibold text-[#0f172a]">
                {paymentDetail.paymentStatus === 'PAID'
                  ? 'Thanh toán hoàn tất'
                  : paymentDetail.paymentStatus === 'FAILED'
                    ? 'Thanh toán chưa thành công'
                    : 'Chờ xác nhận thanh toán'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <StatusBadge label={payStatusMeta.label} tone={payStatusMeta.tone} />
            <StatusBadge label={ordStatusMeta.label} tone={ordStatusMeta.tone} />
          </div>
        </div>

        {/* Chi tiết thanh toán */}
        <dl className="mt-5 grid gap-4 rounded-xl bg-[#f8fafc] p-4 text-[14px] sm:grid-cols-3">
          <div>
            <dt className="text-[12px] text-[#64748b]">Số tiền cần thanh toán</dt>
            <dd className="tabular-nums mt-0.5 text-[18px] font-semibold text-[#0052cc]">
              {formatCurrency(paymentDetail.totalAmount)}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-[#64748b]">Mã giao dịch gần nhất</dt>
            <dd className="font-mono-code mt-0.5 text-[13px] font-medium text-[#0f172a]">
              {activeTransaction?.transactionCode || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-[#64748b]">Phương thức</dt>
            <dd className="mt-0.5 text-[13px] font-medium text-[#0f172a]">
              {activeTransaction ? PAYMENT_METHOD_LABEL[activeTransaction.method] || activeTransaction.method : '—'}
            </dd>
          </div>
        </dl>

        {/* Cổng Sandbox mô phỏng kết quả thanh toán */}
        {canSimulateCallback && (
          <div className="mt-6 rounded-xl border border-[#0052cc]/20 bg-[#f2f7ff] p-5">
            <h2 className="text-[15px] font-semibold text-[#003a8c]">
              Cổng thanh toán thử nghiệm (Sandbox)
            </h2>
            <p className="mt-1 text-[13px] text-[#475569]">
              Giao dịch <span className="font-mono-code font-medium">{activeTransaction.transactionCode}</span> đang chờ xác nhận kết quả. Chọn kết quả thử nghiệm:
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button
                variant="success"
                loading={processing}
                onClick={() => handleSimulateCallback('PAID')}
              >
                <CheckCircle2 className="h-4 w-4" />
                Xác nhận thanh toán thành công
              </Button>
              <Button
                variant="dangerOutline"
                loading={processing}
                onClick={() => handleSimulateCallback('FAILED')}
              >
                <XCircle className="h-4 w-4" />
                Giả lập thanh toán thất bại
              </Button>
            </div>
          </div>
        )}

        {/* Cho phép thử thanh toán lại hoặc chuyển phương thức khi đơn đang COD */}
        {canRetryPayment && (
          <div className="mt-6 rounded-xl border border-slate-900/10 bg-[#f8fafc] p-5">
            <h2 className="text-[15px] font-semibold text-[#0f172a]">
              {isCodUnpaid ? 'Đổi sang thanh toán trực tuyến' : 'Thử thanh toán lại'}
            </h2>
            {isCodUnpaid && (
              <p className="mt-1 text-[13px] text-[#475569]">
                Đơn hàng đang chọn thanh toán tiền mặt (COD). Bạn có thể chuyển sang chuyển khoản hoặc ví điện tử ngay bên dưới.
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <Select
                label="Chọn phương thức mới"
                value={retryMethod}
                onChange={(e) => setRetryMethod(e.target.value)}
                className="min-w-[230px]"
              >
                <option value="E_WALLET">Ví điện tử (Sandbox)</option>
                <option value="BANK_TRANSFER">Chuyển khoản (Sandbox)</option>
                {!isCodUnpaid && <option value="COD">Thanh toán khi nhận hàng (COD)</option>}
              </Select>
              <Button loading={processing} onClick={handleRetryPayment}>
                <RefreshCw className="h-4 w-4" />
                {isCodUnpaid ? 'Tạo giao dịch trực tuyến' : 'Khởi tạo giao dịch mới'}
              </Button>
            </div>
          </div>
        )}

        {/* Nhắc tải đơn thuốc nếu đơn cần kê đơn */}
        {orderDetail?.requiresPrescription && !orderDetail?.prescription && orderDetail.status === 'PENDING' && (
          <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#dc2626]/20 bg-[#fef2f2] p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 text-[13px] text-[#991b1b]">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]" />
              <span>Đơn hàng có thuốc kê đơn và chưa tải ảnh đơn thuốc bác sĩ.</span>
            </div>
            <Link to={`/orders/${orderId}/prescription`}>
              <Button variant="danger" size="sm">
                Tải ảnh đơn thuốc
              </Button>
            </Link>
          </div>
        )}

        {/* Lịch sử giao dịch */}
        {paymentDetail.payments?.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-3 text-[14px] font-semibold text-[#0f172a]">Lịch sử giao dịch của đơn</h3>
            <div className="overflow-x-auto rounded-xl border border-slate-900/8">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-slate-900/8 bg-[#f8fafc] text-[#64748b]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-medium">Mã giao dịch</th>
                    <th className="px-3.5 py-2.5 font-medium">Phương thức</th>
                    <th className="px-3.5 py-2.5 font-medium">Số tiền</th>
                    <th className="px-3.5 py-2.5 font-medium">Trạng thái</th>
                    <th className="px-3.5 py-2.5 font-medium">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/6">
                  {paymentDetail.payments.map((p) => {
                    const meta = PAYMENT_STATUS_META[p.status] || PAYMENT_STATUS_META.UNPAID;
                    return (
                      <tr key={p.id}>
                        <td className="font-mono-code px-3.5 py-2.5 text-[12px] text-[#0f172a]">
                          {p.transactionCode}
                        </td>
                        <td className="px-3.5 py-2.5 text-[#475569]">
                          {PAYMENT_METHOD_LABEL[p.method] || p.method}
                        </td>
                        <td className="tabular-nums px-3.5 py-2.5 font-medium text-[#0f172a]">
                          {formatCurrency(p.amount)}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <StatusBadge label={meta.label} tone={meta.tone} />
                        </td>
                        <td className="tabular-nums px-3.5 py-2.5 text-[#64748b]">
                          {formatDateTime(p.paidAt || p.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-900/8 pt-5">
          <Link to={`/orders/${orderId}`}>
            <Button>Xem chi tiết đơn hàng</Button>
          </Link>
          <Link to="/orders">
            <Button variant="secondary">Lịch sử đơn hàng</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
