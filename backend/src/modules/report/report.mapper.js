import { REVENUE_GROUP_BY } from './report.schema.js';
import { addDays, toDateOnly, toIso } from '../../common/utils/date.js';
import { toNumber } from '../../common/utils/number.js';

/** Tính khóa nhóm kỳ báo cáo theo chuẩn UTC (khớp ngày lưu từ parseDateOnly). */
export function getPeriodBucket(date, groupBy) {
  const utcDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

  if (groupBy === REVENUE_GROUP_BY.MONTH) {
    const year = utcDay.getUTCFullYear();
    const month = utcDay.getUTCMonth();
    const start = new Date(Date.UTC(year, month, 1));
    const end = new Date(Date.UTC(year, month + 1, 0));
    return {
      period: `${year}-${String(month + 1).padStart(2, '0')}`,
      periodStart: toDateOnly(start),
      periodEnd: toDateOnly(end),
    };
  }

  if (groupBy === REVENUE_GROUP_BY.WEEK) {
    // Tuần ISO (thứ Hai -> Chủ Nhật): xác định năm ISO dựa trên thứ Năm của tuần đó.
    const dayOfWeek = utcDay.getUTCDay() || 7; // Chủ Nhật = 7
    const monday = addDays(utcDay, 1 - dayOfWeek);
    const thursday = addDays(monday, 3);
    const sunday = addDays(monday, 6);

    const isoYear = thursday.getUTCFullYear();
    const firstJan = new Date(Date.UTC(isoYear, 0, 1));
    const weekNumber = Math.ceil(((thursday - firstJan) / 86_400_000 + 1) / 7);

    return {
      period: `${isoYear}-W${String(weekNumber).padStart(2, '0')}`,
      periodStart: toDateOnly(monday),
      periodEnd: toDateOnly(sunday),
    };
  }

  const dayStr = toDateOnly(utcDay);
  return { period: dayStr, periodStart: dayStr, periodEnd: dayStr };
}

/** Gom các đơn hàng COMPLETED thành các mốc thời gian kèm tổng hợp toàn kỳ. */
export function toRevenueReportResponse(orders, { groupBy, from, to }) {
  const buckets = new Map();
  let totalOrders = 0;
  let totalSubtotal = 0;
  let totalDiscount = 0;
  let totalShippingFee = 0;
  let totalRevenue = 0;

  for (const order of orders) {
    const subtotal = toNumber(order.subtotalAmount);
    const discount = toNumber(order.discountAmount);
    const shippingFee = toNumber(order.shippingFee);
    const revenue = toNumber(order.totalAmount);

    totalOrders += 1;
    totalSubtotal += subtotal;
    totalDiscount += discount;
    totalShippingFee += shippingFee;
    totalRevenue += revenue;

    const bucketInfo = getPeriodBucket(order.createdAt, groupBy);
    let bucket = buckets.get(bucketInfo.period);
    if (!bucket) {
      bucket = {
        ...bucketInfo,
        orderCount: 0,
        subtotalAmount: 0,
        discountAmount: 0,
        shippingFee: 0,
        revenue: 0,
      };
      buckets.set(bucketInfo.period, bucket);
    }

    bucket.orderCount += 1;
    bucket.subtotalAmount += subtotal;
    bucket.discountAmount += discount;
    bucket.shippingFee += shippingFee;
    bucket.revenue += revenue;
  }

  const items = [...buckets.values()].sort((a, b) => a.period.localeCompare(b.period));

  return {
    groupBy,
    from: from ?? null,
    to: to ?? null,
    summary: {
      orderCount: totalOrders,
      subtotalAmount: totalSubtotal,
      discountAmount: totalDiscount,
      shippingFee: totalShippingFee,
      revenue: totalRevenue,
      averageOrderValue: totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0,
    },
    items,
  };
}

export function toTopMedicineResponse(row, medicine, rank) {
  return {
    rank,
    medicineId: row.medicineId,
    code: medicine?.code ?? null,
    name: medicine?.name ?? 'Không xác định',
    unit: medicine?.unit ?? null,
    currentPrice: medicine ? toNumber(medicine.price) : null,
    imageUrl: medicine?.imageUrl ?? null,
    isPrescription: medicine?.isPrescription ?? false,
    category: medicine?.category ?? null,
    brand: medicine?.brand ?? null,
    totalQuantitySold: row._sum.quantity ?? 0,
    totalRevenue: toNumber(row._sum.lineTotal ?? 0),
    orderCount: row._count._all ?? 0,
  };
}

export function toRecentOrderResponse(order) {
  return {
    id: order.id,
    orderCode: order.orderCode,
    status: order.status,
    paymentStatus: order.paymentStatus,
    totalAmount: toNumber(order.totalAmount),
    recipientName: order.recipientName,
    createdAt: toIso(order.createdAt),
  };
}