import { reportRepository } from './report.repository.js';
import { toRecentOrderResponse, toRevenueReportResponse, toTopMedicineResponse } from './report.mapper.js';
import { inventoryService } from '../inventory/inventory.service.js';
import { ORDER_STATUS } from '../../common/constants/orderStatus.js';
import { toNumber } from '../../common/utils/number.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function buildCreatedAtRange(from, to) {
  if (!from && !to) return undefined;
  const range = {};
  if (from) range.gte = new Date(`${from}T00:00:00.000Z`);
  if (to) range.lt = new Date(new Date(`${to}T00:00:00.000Z`).getTime() + DAY_MS);
  return range;
}

async function fetchTopMedicines({ createdAtWhere, limit }) {
  const grouped = await reportRepository.groupTopMedicines({ createdAtWhere, limit });
  if (grouped.length === 0) return [];

  const medicineIds = grouped.map((row) => row.medicineId);
  const medicines = await reportRepository.findMedicinesByIds(medicineIds);
  const medicineById = new Map(medicines.map((m) => [m.id, m]));

  return grouped.map((row, index) => toTopMedicineResponse(row, medicineById.get(row.medicineId), index + 1));
}

export const reportService = {
  /** US15 (TC21): Báo cáo doanh thu theo ngày, tuần hoặc tháng (chỉ tính đơn COMPLETED). */
  async getRevenueReport({ groupBy, from, to }) {
    const createdAtWhere = buildCreatedAtRange(from, to);
    const orders = await reportRepository.findCompletedOrdersForRevenue(createdAtWhere);
    return toRevenueReportResponse(orders, { groupBy, from, to });
  },

  /** US15 (TC21): Báo cáo danh sách thuốc bán chạy nhất từ đơn COMPLETED. */
  async getTopMedicines({ from, to, limit }) {
    const createdAtWhere = buildCreatedAtRange(from, to);
    const items = await fetchTopMedicines({ createdAtWhere, limit });
    return {
      from: from ?? null,
      to: to ?? null,
      limit,
      items,
    };
  },

  /** US15: Số liệu tổng quan cho trang AdminDashboardPage. */
  async getDashboard() {
    const now = new Date();
    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const tomorrowStart = new Date(todayStart.getTime() + DAY_MS);
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const nextMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

    const [
      allTimeAgg,
      monthAgg,
      todayAgg,
      statusCounts,
      pendingPrescriptions,
      inventoryAlerts,
      topMedicines,
      recentOrders,
    ] = await Promise.all([
      reportRepository.aggregateCompletedOrders(),
      reportRepository.aggregateCompletedOrders({ gte: monthStart, lt: nextMonthStart }),
      reportRepository.aggregateCompletedOrders({ gte: todayStart, lt: tomorrowStart }),
      reportRepository.countOrdersByStatus(),
      reportRepository.countPendingPrescriptions(),
      inventoryService.getAlerts(),
      fetchTopMedicines({ createdAtWhere: undefined, limit: 5 }),
      reportRepository.findRecentOrders(5),
    ]);

    const byStatus = Object.fromEntries(Object.values(ORDER_STATUS).map((s) => [s, 0]));
    let totalOrders = 0;
    for (const row of statusCounts) {
      byStatus[row.status] = row._count._all;
      totalOrders += row._count._all;
    }

    return {
      revenue: {
        total: toNumber(allTimeAgg._sum.totalAmount ?? 0),
        thisMonth: toNumber(monthAgg._sum.totalAmount ?? 0),
        today: toNumber(todayAgg._sum.totalAmount ?? 0),
        completedOrdersTotal: allTimeAgg._count._all,
        completedOrdersThisMonth: monthAgg._count._all,
        completedOrdersToday: todayAgg._count._all,
      },
      orders: {
        total: totalOrders,
        byStatus,
      },
      pendingPrescriptions,
      inventoryAlerts: {
        expiryWarningDays: inventoryAlerts.expiryWarningDays,
        expiredCount: inventoryAlerts.expired.length,
        expiringSoonCount: inventoryAlerts.expiringSoon.length,
        lowStockCount: inventoryAlerts.lowStock.length,
      },
      topMedicines,
      recentOrders: recentOrders.map(toRecentOrderResponse),
    };
  },
};