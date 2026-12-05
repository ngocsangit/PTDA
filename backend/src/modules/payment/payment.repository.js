import { prisma } from '../../config/db.js';
import { PAYMENT_STATUS } from '../../common/constants/paymentStatus.js';

export const paymentRepository = {
  create: (data, db = prisma) => db.payment.create({ data }),

  findByOrderId: (orderId, db = prisma) =>
    db.payment.findMany({
      where: { orderId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }),

  findByTransactionCode: (transactionCode, db = prisma) =>
    db.payment.findUnique({
      where: { transactionCode },
      include: {
        order: {
          select: { id: true, orderCode: true, userId: true, status: true, paymentStatus: true, totalAmount: true },
        },
      },
    }),

  /** Đánh dấu các giao dịch UNPAID cũ của đơn là FAILED khi khách khởi tạo giao dịch mới. */
  failPendingByOrderId: (orderId, gatewayResponse, db = prisma) =>
    db.payment.updateMany({
      where: { orderId, status: PAYMENT_STATUS.UNPAID },
      data: { status: PAYMENT_STATUS.FAILED, gatewayResponse },
    }),

  /**
   * Cập nhật kết quả thanh toán có điều kiện status = UNPAID để tránh callback xử lý trùng.
   * Trả true nếu cập nhật được đúng 1 bản ghi.
   */
  async updateStatusIfUnpaid(id, data, db = prisma) {
    const result = await db.payment.updateMany({
      where: { id, status: PAYMENT_STATUS.UNPAID },
      data,
    });
    return result.count === 1;
  },

  findById: (id, db = prisma) => db.payment.findUnique({ where: { id } }),
};