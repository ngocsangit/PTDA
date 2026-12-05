import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { reportApi } from '../../api/reportApi';
import { Button } from '../../components/Button';
import { Loading, StatusBadge } from '../../components/Loading';
import { useToast } from '../../components/Toast';
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '../../utils/format';

export default function AdminDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    reportApi
      .getDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        toast.error(err.message || 'Không tải được số liệu tổng quan');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  if (loading) return <Loading fullPage label="Đang tải bảng điều khiển..." />;
  if (!data) return null;

  const { revenue, orders, pendingPrescriptions, inventoryAlerts, topMedicines, recentOrders } = data;
  const maxTopRevenue = Math.max(1, ...(topMedicines || []).map((m) => Number(m.totalRevenue || 0)));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-[#0f172a]">
            Bảng điều khiển quản trị
          </h1>
          <p className="mt-1 text-[13px] text-[#64748b]">
            Tổng quan doanh thu đơn hoàn tất, đơn thuốc chờ duyệt và cảnh báo lô tồn kho
          </p>
        </div>
        <Link to="/admin/reports">
          <Button variant="secondary" size="sm">
            <span>Xem báo cáo chi tiết</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      {/* 4 thẻ số liệu thuần, tabular-nums */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-900/8 bg-white p-5">
          <p className="text-[13px] text-[#64748b]">Doanh thu tháng này</p>
          <p className="tabular-nums mt-2 text-[28px] leading-none font-medium text-[#0052cc]">
            {formatCurrency(revenue.thisMonth)}
          </p>
          <p className="tabular-nums mt-2.5 text-[12px] text-[#64748b]">
            {formatNumber(revenue.completedOrdersThisMonth)} đơn hoàn tất · Tổng lũy kế{' '}
            {formatCurrency(revenue.total)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-900/8 bg-white p-5">
          <p className="text-[13px] text-[#64748b]">Doanh thu hôm nay</p>
          <p className="tabular-nums mt-2 text-[28px] leading-none font-medium text-[#0f172a]">
            {formatCurrency(revenue.today)}
          </p>
          <p className="tabular-nums mt-2.5 text-[12px] text-[#64748b]">
            {formatNumber(revenue.completedOrdersToday)} đơn hoàn tất trong ngày
          </p>
        </div>

        <Link
          to="/admin/prescriptions?status=PENDING_REVIEW"
          className="ui-transition rounded-xl border border-slate-900/8 bg-white p-5 hover:border-[#0052cc]/30"
        >
          <p className="text-[13px] text-[#64748b]">Đơn thuốc chờ duyệt</p>
          <p className="tabular-nums mt-2 text-[28px] leading-none font-medium text-[#b45309]">
            {formatNumber(pendingPrescriptions)}
          </p>
          <p className="mt-2.5 text-[12px] text-[#0052cc]">Mở danh sách xét duyệt đơn thuốc</p>
        </Link>

        <Link
          to="/admin/inventory"
          className="ui-transition rounded-xl border border-slate-900/8 bg-white p-5 hover:border-[#0052cc]/30"
        >
          <p className="text-[13px] text-[#64748b]">Cảnh báo kho ({inventoryAlerts.expiryWarningDays} ngày)</p>
          <p className="tabular-nums mt-2 text-[28px] leading-none font-medium text-[#dc2626]">
            {formatNumber(
              inventoryAlerts.expiredCount +
                inventoryAlerts.expiringSoonCount +
                inventoryAlerts.lowStockCount,
            )}
          </p>
          <p className="tabular-nums mt-2.5 text-[12px] text-[#64748b]">
            {inventoryAlerts.expiredCount} hết hạn · {inventoryAlerts.expiringSoonCount} sắp hết hạn ·{' '}
            {inventoryAlerts.lowStockCount} tồn thấp
          </p>
        </Link>
      </div>

      {/* Bố cục bất đối xứng 2/3 + 1/3 */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Bên trái (2/3): Trạng thái đơn hàng + Đơn hàng gần đây */}
        <div className="space-y-5 xl:col-span-8">
          <section className="rounded-xl border border-slate-900/8 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[#0f172a]">
                Phân bổ đơn hàng ({formatNumber(orders.total)} đơn)
              </h2>
              <Link to="/admin/orders" className="text-[13px] font-medium text-[#0052cc] hover:underline">
                Quản lý đơn hàng
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {Object.entries(ORDER_STATUS_META).map(([statusKey, meta]) => (
                <div key={statusKey} className="rounded-lg border border-slate-900/8 bg-[#f8fafc] p-3">
                  <StatusBadge label={meta.label} tone={meta.tone} />
                  <p className="tabular-nums mt-2 text-[22px] font-medium text-[#0f172a]">
                    {formatNumber(orders.byStatus?.[statusKey] ?? 0)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-900/8 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[#0f172a]">Đơn hàng gần đây</h2>
              <Link to="/admin/orders" className="text-[13px] font-medium text-[#0052cc] hover:underline">
                Xem tất cả
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-slate-900/8 text-[#64748b]">
                  <tr>
                    <th className="py-2.5 pr-3 font-medium">Mã đơn</th>
                    <th className="py-2.5 pr-3 font-medium">Người nhận</th>
                    <th className="py-2.5 pr-3 font-medium">Trạng thái</th>
                    <th className="py-2.5 pr-3 font-medium">Thanh toán</th>
                    <th className="py-2.5 pr-3 text-right font-medium">Tổng tiền</th>
                    <th className="py-2.5 text-right font-medium">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/6">
                  {(recentOrders || []).map((ord) => {
                    const oMeta = ORDER_STATUS_META[ord.status] || ORDER_STATUS_META.PENDING;
                    const pMeta = PAYMENT_STATUS_META[ord.paymentStatus] || PAYMENT_STATUS_META.UNPAID;
                    return (
                      <tr key={ord.id}>
                        <td className="font-mono-code py-2.5 pr-3 font-medium text-[#0052cc]">
                          {ord.orderCode}
                        </td>
                        <td className="py-2.5 pr-3 text-[#0f172a]">{ord.recipientName}</td>
                        <td className="py-2.5 pr-3">
                          <StatusBadge label={oMeta.label} tone={oMeta.tone} />
                        </td>
                        <td className="py-2.5 pr-3">
                          <StatusBadge label={pMeta.label} tone={pMeta.tone} />
                        </td>
                        <td className="tabular-nums py-2.5 pr-3 text-right font-medium text-[#0f172a]">
                          {formatCurrency(ord.totalAmount)}
                        </td>
                        <td className="tabular-nums py-2.5 text-right text-[#64748b]">
                          {formatDateTime(ord.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Bên phải (1/3): Xếp hạng Top thuốc bán chạy */}
        <section className="h-fit rounded-xl border border-slate-900/8 bg-white p-5 xl:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#0f172a]">Thuốc bán chạy</h2>
            <Link to="/admin/reports" className="text-[13px] font-medium text-[#0052cc] hover:underline">
              Chi tiết
            </Link>
          </div>

          {!topMedicines || topMedicines.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-[#64748b]">Chưa có dữ liệu bán hàng</p>
          ) : (
            <div className="space-y-4">
              {topMedicines.map((item) => {
                const widthPct = Math.max(8, Math.round((item.totalRevenue / maxTopRevenue) * 100));
                return (
                  <div key={item.medicineId} className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2 text-[13px]">
                      <span className="line-clamp-1 font-medium text-[#0f172a]">
                        <span className="font-mono-code mr-1.5 text-[#64748b]">#{item.rank}</span>
                        {item.name}
                      </span>
                      <span className="tabular-nums shrink-0 font-semibold text-[#0f172a]">
                        {formatCurrency(item.totalRevenue)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eef2f7]">
                      <div
                        className="h-full rounded-full bg-[#0052cc]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <p className="tabular-nums text-[11px] text-[#64748b]">
                      Đã bán {formatNumber(item.totalQuantitySold)} {item.unit || 'đơn vị'} ·{' '}
                      {formatNumber(item.orderCount)} đơn
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
