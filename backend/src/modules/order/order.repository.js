import { prisma } from '../../config/db.js';
import { PAYMENT_STATUS } from '../../common/constants/paymentStatus.js';

const summaryInclude = {
  user: { select: { id: true, fullName: true, email: true } },
  prescription: { select: { status: true } },
  pharmacy: {
    select: {
      id: true,
      pharmacyName: true,
      address: true,
      province: true,
      district: true,
      phone: true,
      openingHours: true,
    },
  },
  _count: { select: { items: true } },
};

const detailInclude = {
  user: { select: { id: true, fullName: true, email: true, phone: true } },
  promotion: { select: { id: true, code: true, campaignName: true } },
  pharmacy: {
    select: {
      id: true,
      pharmacyName: true,
      address: true,
      province: true,
      district: true,
      phone: true,
      latitude: true,
      longitude: true,
      openingHours: true,
    },
  },
  items: {
    orderBy: { id: 'asc' },
    include: {
      medicine: {
        select: { id: true, code: true, name: true, unit: true, imageUrl: true, isPrescription: true },
      },
    },
  },
  statusHistory: {
    orderBy: [{ changedAt: 'asc' }, { id: 'asc' }],
    include: {
      actor: { select: { id: true, fullName: true } },
    },
  },
  payments: {
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  },
  prescription: true,
};

export const orderRepository = {
  findUserContactById: (id, db = prisma) =>
    db.user.findUnique({ where: { id }, select: { id: true, fullName: true, phone: true } }),

  createOrder: (data, db = prisma) => db.order.create({ data, include: detailInclude }),

  findById: (id, db = prisma) => db.order.findUnique({ where: { id }, include: detailInclude }),

  findRawById: (id, db = prisma) =>
    db.order.findUnique({
      where: { id },
      include: {
        prescription: true,
        items: true,
      },
    }),

  findManyWithCount: ({ where, skip, take }, db = prisma) =>
    Promise.all([
      db.order.findMany({
        where,
        skip,
        take,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: summaryInclude,
      }),
      db.order.count({ where }),
    ]),

  findTimelineByOrderId: (orderId, db = prisma) =>
    db.orderStatusHistory.findMany({
      where: { orderId },
      orderBy: [{ changedAt: 'asc' }, { id: 'asc' }],
      include: { actor: { select: { id: true, fullName: true } } },
    }),

  /**
   * Cập nhật trạng thái có điều kiện trạng thái hiện tại để tránh hai thao tác song song
   * (ví dụ hủy cùng lúc hoặc duyệt trùng). Trả true nếu cập nhật được đúng 1 bản ghi.
   */
  async updateStatusIfCurrent(orderId, currentStatus, data, db = prisma) {
    const result = await db.order.updateMany({
      where: { id: orderId, status: currentStatus },
      data,
    });
    return result.count === 1;
  },

  updatePaymentStatus: (orderId, paymentStatus, db = prisma) =>
    db.order.update({ where: { id: orderId }, data: { paymentStatus } }),

  createStatusHistory: (data, db = prisma) => db.orderStatusHistory.create({ data }),

  /** Đánh dấu thanh toán COD đã thu tiền khi ADMIN chuyển đơn sang COMPLETED. */
  async markPendingCodPaymentPaid(orderId, db = prisma) {
    const codPayment = await db.payment.findFirst({
      where: { orderId, method: 'COD', status: PAYMENT_STATUS.UNPAID },
      orderBy: { createdAt: 'desc' },
    });
    if (!codPayment) return false;

    await db.payment.update({
      where: { id: codPayment.id },
      data: {
        status: PAYMENT_STATUS.PAID,
        paidAt: new Date(),
        gatewayResponse: 'Đã thu tiền COD khi hoàn tất đơn hàng',
      },
    });
    return true;
  },
};