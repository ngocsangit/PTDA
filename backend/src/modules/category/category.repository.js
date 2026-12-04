import { prisma } from '../../config/db.js';

export const categoryRepository = {
  findMany: (where = {}, db = prisma) =>
    db.category.findMany({
      where,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      include: { _count: { select: { medicines: true } } },
    }),

  findById: (id, db = prisma) =>
    db.category.findUnique({ where: { id }, include: { _count: { select: { medicines: true } } } }),

  findByCode: (code, db = prisma) => db.category.findUnique({ where: { code } }),

  create: (data, db = prisma) => db.category.create({ data, include: { _count: { select: { medicines: true } } } }),

  update: (id, data, db = prisma) =>
    db.category.update({ where: { id }, data, include: { _count: { select: { medicines: true } } } }),
};
