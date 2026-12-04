import { prisma } from '../../config/db.js';

const userSelect = { select: { id: true, fullName: true, email: true } };

export const auditRepository = {
  // Nhật ký chỉ ghi thêm: repository cố ý KHÔNG có hàm update/delete.
  create: (data, db = prisma) => db.auditLog.create({ data }),

  findMany: ({ where, skip, take }) =>
    prisma.auditLog.findMany({
      where,
      skip,
      take,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: { user: userSelect },
    }),

  count: (where) => prisma.auditLog.count({ where }),
};
