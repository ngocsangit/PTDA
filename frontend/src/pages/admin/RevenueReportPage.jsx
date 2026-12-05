import { useCallback, useEffect, useState } from 'react';
import { reportApi } from '../../api/reportApi';
import { Button } from '../../components/Button';
import { Input, Select } from '../../components/Input';
import { Loading } from '../../components/Loading';
import { useToast } from '../../components/Toast';
import { formatCurrency, formatNumber } from '../../utils/format';

function RevenueSvgChart({ items }) {
  if (!items || items.length === 0) {
    return (
      <div className="flex h-[280px] items-center justify-center text-[13px] text-[#64748b]">
        Chưa có đơn hàng hoàn tất trong khoảng thời gian này
      </div>
    );
  }

  const width = 680;
  const height = 270;
  const pad = { top: 18, right: 20, bottom: 38, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxRev = Math.max(1, ...items.map((d) => Number(d.revenue || 0)));
  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const barWidth = Math.max(14, Math.min(44, (plotW / items.length) * 0.55));

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[270px] w-full min-w-[520px]">
        {yTicks.map((ratio) => {
          const y = pad.top + plotH * (1 - ratio);
          const val = Math.round(maxRev * ratio);
          return (
            <g key={ratio}>
              <line
                x1={pad.left}
                y1={y}
                x2={width - pad.right}
                y2={y}
                stroke="rgba(15, 23, 42, 0.08)"
                strokeDasharray={ratio === 0 ? undefined : '3 3'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fill="#64748b"
              >
                {val >= 1000000
                  ? `${(val / 1000000).toFixed(1)}tr`
                  : val >= 1000
                    ? `${Math.round(val / 1000)}k`
                    : val}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const slotW = plotW / items.length;
          const x = pad.left + slotW * idx + (slotW - barWidth) / 2;
          const barH = Math.max(2, (Number(item.revenue || 0) / maxRev) * plotH);
          const y = pad.top + plotH - barH;
          const label = item.period.length > 7 ? item.period.slice(5) : item.period;
          return (
            <g key={item.period}>
              <rect x={x} y={y} width={barWidth} height={barH} rx="4" fill="#0052cc">
                <title>
                  {item.period}: {formatCurrency(item.revenue)} ({item.orderCount} đơn)
                </title>
              </rect>
              <text
                x={x + barWidth / 2}
                y={height - 14}
                textAnchor="middle"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fill="#64748b"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function RevenueReportPage() {
  const toast = useToast();
  const [groupBy, setGroupBy] = useState('day');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [revenueData, setRevenueData] = useState(null);
  const [topMedicines, setTopMedicines] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    if (from && to && from > to) {
      toast.error('Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc');
      return;
    }
    setLoading(true);
    try {
      const range = {
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
      };
      const [rev, top] = await Promise.all([
        reportApi.getRevenue({ groupBy, ...range }),
        reportApi.getTopMedicines({ ...range, limit: 10 }),
      ]);
      setRevenueData(rev);
      setTopMedicines(top?.items || []);
    } catch (err) {
      toast.error(err.message || 'Không tải được báo cáo');
    } finally {
      setLoading(false);
    }
  }, [groupBy, from, to, toast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const summary = revenueData?.summary || {};
  const maxTopRevenue = Math.max(1, ...topMedicines.map((m) => Number(m.totalRevenue || 0)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          Báo cáo doanh thu & Thuốc bán chạy
        </h1>
        <p className="mt-1 text-[13px] text-[#64748b]">
          Chỉ tổng hợp từ các đơn hàng đã hoàn tất (COMPLETED) theo ngày, tuần hoặc tháng
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-900/8 bg-white p-4">
        <Select
          label="Nhóm theo kỳ"
          value={groupBy}
          onChange={(e) => setGroupBy(e.target.value)}
          className="w-44"
        >
          <option value="day">Theo ngày</option>
          <option value="week">Theo tuần</option>
          <option value="month">Theo tháng</option>
        </Select>
        <Input
          label="Từ ngày"
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="w-44"
        />
        <Input
          label="Đến ngày"
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="w-44"
        />
        {(from || to) && (
          <Button
            variant="secondary"
            onClick={() => {
              setFrom('');
              setTo('');
            }}
          >
            Xóa lọc ngày
          </Button>
        )}
      </div>

      {loading ? (
        <Loading label="Đang tổng hợp báo cáo..." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-900/8 bg-white p-5">
              <p className="text-[13px] text-[#64748b]">Tổng doanh thu</p>
              <p className="tabular-nums mt-2 text-[28px] leading-none font-medium text-[#0052cc]">
                {formatCurrency(summary.revenue)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-900/8 bg-white p-5">
              <p className="text-[13px] text-[#64748b]">Đơn hàng hoàn tất</p>
              <p className="tabular-nums mt-2 text-[28px] leading-none font-medium text-[#0f172a]">
                {formatNumber(summary.orderCount)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-900/8 bg-white p-5">
              <p className="text-[13px] text-[#64748b]">Giá trị đơn trung bình</p>
              <p className="tabular-nums mt-2 text-[28px] leading-none font-medium text-[#0f172a]">
                {formatCurrency(summary.averageOrderValue)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-900/8 bg-white p-5">
              <p className="text-[13px] text-[#64748b]">Tổng tiền khuyến mãi</p>
              <p className="tabular-nums mt-2 text-[28px] leading-none font-medium text-[#0e8a4d]">
                {formatCurrency(summary.discountAmount)}
              </p>
            </div>
          </div>

          <div className="grid gap-5 xl:grid-cols-12">
            {/* Biểu đồ chính 2/3 */}
            <section className="rounded-xl border border-slate-900/8 bg-white p-5 xl:col-span-8">
              <h2 className="mb-3 text-[16px] font-semibold text-[#0f172a]">Biểu đồ doanh thu</h2>
              <RevenueSvgChart items={revenueData?.items || []} />
            </section>

            {/* Top bán chạy 1/3 */}
            <section className="rounded-xl border border-slate-900/8 bg-white p-5 xl:col-span-4">
              <h2 className="mb-3 text-[16px] font-semibold text-[#0f172a]">Top thuốc bán chạy</h2>
              {topMedicines.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-[#64748b]">Không có dữ liệu</p>
              ) : (
                <div className="space-y-3.5">
                  {topMedicines.map((item) => (
                    <div key={item.medicineId} className="space-y-1">
                      <div className="flex justify-between gap-2 text-[13px]">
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
                          style={{
                            width: `${Math.max(8, Math.round((item.totalRevenue / maxTopRevenue) * 100))}%`,
                          }}
                        />
                      </div>
                      <p className="tabular-nums text-[11px] text-[#64748b]">
                        SL bán: {formatNumber(item.totalQuantitySold)} · {formatNumber(item.orderCount)} đơn
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Bảng chi tiết theo kỳ */}
          <section className="overflow-x-auto rounded-xl border border-slate-900/8 bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-900/8 bg-[#f8fafc] text-[#64748b]">
                <tr>
                  <th className="px-4 py-3 font-medium">Kỳ báo cáo</th>
                  <th className="px-4 py-3 text-right font-medium">Số đơn</th>
                  <th className="px-4 py-3 text-right font-medium">Tiền hàng</th>
                  <th className="px-4 py-3 text-right font-medium">Phí giao</th>
                  <th className="px-4 py-3 text-right font-medium">Giảm giá</th>
                  <th className="px-4 py-3 text-right font-medium">Doanh thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6">
                {(revenueData?.items || []).map((row) => (
                  <tr key={row.period} className="hover:bg-[#f8fafc]">
                    <td className="font-mono-code px-4 py-3 font-medium text-[#0f172a]">
                      {row.period}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right">{row.orderCount}</td>
                    <td className="tabular-nums px-4 py-3 text-right">
                      {formatCurrency(row.subtotalAmount)}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right">
                      {formatCurrency(row.shippingFee)}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right text-[#0e8a4d]">
                      −{formatCurrency(row.discountAmount)}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right font-semibold text-[#0052cc]">
                      {formatCurrency(row.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
