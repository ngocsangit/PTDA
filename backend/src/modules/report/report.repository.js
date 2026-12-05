import { prisma } from '../../config/db.js';
import { ORDER_STATUS } from '../../common/constants/orderStatus.js';
import { PRESCRIPTION_STATUS } from '../../common/constants/prescriptionStatus.js';

export const reportRepository = {
  /** Lấy các trường tiền và ngày của đơn COMPLETED trong kỳ để gom nhóm day/week/month. */
  findCompletedOrdersForRevenue: (createdAtWhere, db = prisma) =>
    db.order.findMany({
      where: {
        status: ORDER_STATUS.COMPLETED,
        ...(createdAtWhere ? { createdAt: createdAtWhere } : {}),
      },
      select: {
        subtotalAmount: true,
        discountAmount: true,
        shippingFee: true,
        totalAmount: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    }),

  /** Tổng hợp doanh thu và số đơn COMPLETED theo khoảng thời gian. */
  aggregateCompletedOrders: (createdAtWhere, db = prisma) =>
    db.order.aggregate({
      where: {
        status: ORDER_STATUS.COMPLETED,
        ...(createdAtWhere ? { createdAt: createdAtWhere } : {}),
      },
      _count: { _all: true },
      _sum: {
        subtotalAmount: true,
        discountAmount: true,
        shippingFee: true,
        totalAmount: true,
      },
    }),

  /** Thống kê số lượng đơn theo từng trạng thái. */
  countOrdersByStatus: (db = prisma) =>
    db.order.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),

  /**
   * Top thuốc bán chạy từ các đơn COMPLETED (khớp vw_top_10_thuoc_ban_chay).
   * Bảng chi_tiet_don có UNIQUE(don_hang_id, thuoc_id) nên _count._all chính là số đơn chứa thuốc đó.
   */
  groupTopMedicines: ({ createdAtWhere, limit }, db = prisma) =>
    db.orderItem.groupBy({
      by: ['medicineId'],
      where: {
        order: {
          status: ORDER_STATUS.COMPLETED,
          ...(createdAtWhere ? { createdAt: createdAtWhere } : {}),
        },
      },
      _sum: { quantity: true, lineTotal: true },
      _count: { _all: true },
      orderBy: [{ _sum: { quantity: 'desc' } }, { _sum: { lineTotal: 'desc' } }],
      take: limit,
    }),

  findMedicinesByIds: (ids, db = prisma) =>
    db.medicine.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        code: true,
        name: true,
        unit: true,
        price: true,
        imageUrl: true,
        isPrescription: true,
        category: { select: { id: true, code: true, name: true } },
        brand: { select: { id: true, code: true, name: true } },
      },
    }),

  countPendingPrescriptions: (db = prisma) =>
    db.prescription.count({ where: { status: PRESCRIPTION_STATUS.PENDING_REVIEW } }),

  findRecentOrders: (limit = 5, db = prisma) =>
    db.order.findMany({
      take: limit,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        orderCode: true,
        status: true,
        paymentStatus: true,
        totalAmount: true,
        recipientName: true,
        createdAt: true,
      },
    }),
};