import { prisma } from '../../config/db.js';

export const addressRepository = {
  findAllByUser: (userId, db = prisma) =>
    db.address.findMany({ where: { userId }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }] }),

  findById: (id, db = prisma) => db.address.findUnique({ where: { id } }),

  countByUser: (userId, db = prisma) => db.address.count({ where: { userId } }),

  findLatestByUser: (userId, db = prisma) =>
    db.address.findFirst({ where: { userId }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }),

  create: (data, db = prisma) => db.address.create({ data }),

  update: (id, data, db = prisma) => db.address.update({ where: { id }, data }),

  delete: (id, db = prisma) => db.address.delete({ where: { id } }),

  /** Bỏ cờ mặc định của mọi địa chỉ của người dùng (trừ địa chỉ `exceptId` nếu có). */
  clearDefault: (userId, exceptId, db = prisma) =>
    db.address.updateMany({
      where: { userId, isDefault: true, ...(exceptId ? { id: { not: exceptId } } : {}) },
      data: { isDefault: false },
    }),
};
