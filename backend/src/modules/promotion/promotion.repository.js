import { prisma } from '../../config/db.js';

export const promotionRepository = {
  findById: (id, db = prisma) => db.promotion.findUnique({ where: { id } }),

  findByCode: (code, db = prisma) => db.promotion.findUnique({ where: { code } }),

  create: (data, db = prisma) => db.promotion.create({ data }),

  update: (id, data, db = prisma) => db.promotion.update({ where: { id }, data }),

  findManyWithCount: ({ where, skip, take }, db = prisma) =>
    Promise.all([
      db.promotion.findMany({ where, skip, take, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }),
      db.promotion.count({ where }),
    ]),

  /**
   * Tăng lượt dùng nguyên tử: chỉ tăng khi chưa hết lượt, nên hai đơn cùng lúc không vượt quá lượt tối đa.
   * (Prisma không so sánh hai cột với nhau trong updateMany nên dùng SQL thuần.) Trả true nếu tăng được.
   */
  async incrementUsedCount(id, db = prisma) {
    const affected = await db.$executeRaw`
      UPDATE ma_giam_gia SET luot_da_dung = luot_da_dung + 1
      WHERE id = ${id} AND dang_hoat_dong = 1 AND luot_da_dung < luot_toi_da`;
    return affected === 1;
  },

  /** Trả lại một lượt dùng (khi hủy đơn). */
  async decrementUsedCount(id, db = prisma) {
    const result = await db.promotion.updateMany({
      where: { id, usedCount: { gt: 0 } },
      data: { usedCount: { decrement: 1 } },
    });
    return result.count === 1;
  },
};
