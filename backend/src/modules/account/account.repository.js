import { prisma } from '../../config/db.js';

export const accountRepository = {
  // Tất cả hàm nhận tham số cuối `db` để service có thể truyền transaction client (tx).
  findById: (id, db = prisma) => db.user.findUnique({ where: { id }, include: { role: true } }),

  findByEmail: (email, db = prisma) => db.user.findUnique({ where: { email }, include: { role: true } }),

  findByPhone: (phone, db = prisma) => db.user.findUnique({ where: { phone }, include: { role: true } }),

  findRoleByCode: (code, db = prisma) => db.role.findUnique({ where: { code } }),

  create: (data, db = prisma) => db.user.create({ data, include: { role: true } }),

  update: (id, data, db = prisma) => db.user.update({ where: { id }, data, include: { role: true } }),

  /** Danh sách tài khoản theo điều kiện, kèm tổng số bản ghi để phân trang. */
  async findManyWithCount({ where, skip, take }, db = prisma) {
    return Promise.all([
      db.user.findMany({
        where,
        skip,
        take,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: { role: true },
      }),
      db.user.count({ where }),
    ]);
  },
};
