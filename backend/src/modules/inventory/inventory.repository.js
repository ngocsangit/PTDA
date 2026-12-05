import { prisma } from '../../config/db.js';

const batchInclude = { medicine: { select: { id: true, code: true, name: true, unit: true } } };

export const inventoryRepository = {
  findMedicineById: (id, db = prisma) =>
    db.medicine.findUnique({ where: { id }, select: { id: true, code: true, name: true, minStockLevel: true } }),

  findBatchByNumber: (medicineId, batchNumber, db = prisma) =>
    db.batch.findUnique({ where: { medicineId_batchNumber: { medicineId, batchNumber } } }),

  findBatchById: (id, db = prisma) =>
    db.batch.findUnique({ where: { id }, include: batchInclude }),

  createBatch: (data, db = prisma) => db.batch.create({ data, include: batchInclude }),

  updateBatch: (id, data, db = prisma) =>
    db.batch.update({ where: { id }, data, include: batchInclude }),

  findBatchesWithCount: async ({ where, skip, take }, db = prisma) =>
    Promise.all([
      db.batch.findMany({ where, skip, take, orderBy: [{ expiryDate: 'asc' }, { id: 'asc' }], include: batchInclude }),
      db.batch.count({ where }),
    ]),

  /** Các lô còn hàng và hạn dùng trước `beforeDate` (dùng cho cảnh báo). */
  findBatchesExpiringBefore: (beforeDate, db = prisma) =>
    db.batch.findMany({
      where: { remainingQty: { gt: 0 }, expiryDate: { lt: beforeDate } },
      orderBy: [{ expiryDate: 'asc' }, { id: 'asc' }],
      include: batchInclude,
    }),

  /** Các lô có thể bán của một thuốc: còn hạn (> hôm nay) và còn hàng, theo thứ tự FEFO. */
  findSellableBatches: (medicineId, today, db = prisma) =>
    db.batch.findMany({
      where: { medicineId, remainingQty: { gt: 0 }, expiryDate: { gt: today } },
      orderBy: [{ expiryDate: 'asc' }, { id: 'asc' }],
    }),

  /** Tổng tồn bán được theo từng thuốc: [{ medicineId, _sum: { remainingQty } }]. */
  sumSellableByMedicine: (medicineIds, today, db = prisma) =>
    db.batch.groupBy({
      by: ['medicineId'],
      where: {
        ...(medicineIds ? { medicineId: { in: medicineIds } } : {}),
        remainingQty: { gt: 0 },
        expiryDate: { gt: today },
      },
      _sum: { remainingQty: true },
    }),

  findVisibleMedicinesForStock: (db = prisma) =>
    db.medicine.findMany({
      where: { isHidden: false },
      select: { id: true, code: true, name: true, minStockLevel: true },
      orderBy: { id: 'asc' },
    }),

  /**
   * Trừ tồn của lô một cách nguyên tử: chỉ trừ nếu lô còn đủ hàng tại thời điểm cập nhật.
   * Nhờ vậy hai đơn đặt cùng lúc không thể làm tồn âm. Trả true nếu trừ được.
   */
  async decrementBatch(batchId, quantity, db = prisma) {
    const result = await db.batch.updateMany({
      where: { id: batchId, remainingQty: { gte: quantity } },
      data: { remainingQty: { decrement: quantity } },
    });
    return result.count === 1;
  },

  incrementBatch: (batchId, quantity, db = prisma) =>
    db.batch.update({ where: { id: batchId }, data: { remainingQty: { increment: quantity } } }),

  createStockOut: (data, db = prisma) => db.stockOut.create({ data }),

  findActiveStockOuts: (orderId, db = prisma) => db.stockOut.findMany({ where: { orderId, isRestocked: false } }),

  markStockOutRestocked: (id, db = prisma) =>
    db.stockOut.update({ where: { id }, data: { isRestocked: true, restockedAt: new Date() } }),
};
