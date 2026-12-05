import { prisma } from '../../config/db.js';
import { PRESCRIPTION_STATUS } from '../../common/constants/prescriptionStatus.js';

const baseInclude = {
  reviewer: { select: { id: true, fullName: true } },
  order: {
    select: {
      id: true,
      orderCode: true,
      userId: true,
      status: true,
      paymentStatus: true,
      totalAmount: true,
      user: { select: { id: true, fullName: true, email: true, phone: true } },
    },
  },
};

const detailInclude = {
  ...baseInclude,
  order: {
    select: {
      ...baseInclude.order.select,
      items: {
        orderBy: { id: 'asc' },
        select: {
          id: true,
          medicineId: true,
          medicineNameSnapshot: true,
          quantity: true,
          medicine: { select: { isPrescription: true } },
        },
      },
    },
  },
};

export const prescriptionRepository = {
  findById: (id, db = prisma) => db.prescription.findUnique({ where: { id }, include: detailInclude }),

  findByOrderId: (orderId, db = prisma) => db.prescription.findUnique({ where: { orderId }, include: baseInclude }),

  create: (data, db = prisma) => db.prescription.create({ data, include: detailInclude }),

  update: (id, data, db = prisma) => db.prescription.update({ where: { id }, data, include: detailInclude }),

  findManyWithCount: ({ where, skip, take }, db = prisma) =>
    Promise.all([
      db.prescription.findMany({
        where,
        skip,
        take,
        orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
        include: baseInclude,
      }),
      db.prescription.count({ where }),
    ]),

  /**
   * Cập nhật kết quả duyệt chỉ khi đơn thuốc đang ở trạng thái PENDING_REVIEW
   * để tránh hai quản trị viên duyệt trùng cùng lúc.
   */
  async updateStatusIfPending(id, data, db = prisma) {
    const result = await db.prescription.updateMany({
      where: { id, status: PRESCRIPTION_STATUS.PENDING_REVIEW },
      data,
    });
    return result.count === 1;
  },
};