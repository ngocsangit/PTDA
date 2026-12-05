import { prisma } from '../../config/db.js';

// Dùng chung để mapper luôn nhận đủ category/brand.
const listInclude = {
  category: { select: { id: true, code: true, name: true } },
  brand: { select: { id: true, code: true, name: true, country: true } },
};

export const medicineRepository = {
  findManyWithCount: ({ where, orderBy, skip, take }, db = prisma) =>
    Promise.all([
      db.medicine.findMany({ where, orderBy, skip, take, include: listInclude }),
      db.medicine.count({ where }),
    ]),

  findById: (id, db = prisma) => db.medicine.findUnique({ where: { id }, include: listInclude }),

  /** Chi tiết cho khách hàng: chỉ thuốc không bị ẩn và thuộc nhóm đang hiển thị. */
  findVisibleById: (id, db = prisma) =>
    db.medicine.findFirst({ where: { id, isHidden: false, category: { isVisible: true } }, include: listInclude }),

  findByCode: (code, db = prisma) => db.medicine.findUnique({ where: { code } }),

  create: (data, db = prisma) => db.medicine.create({ data, include: listInclude }),

  update: (id, data, db = prisma) => db.medicine.update({ where: { id }, data, include: listInclude }),

  findCategoryById: (id, db = prisma) => db.category.findUnique({ where: { id } }),

  findBrandById: (id, db = prisma) => db.brand.findUnique({ where: { id } }),

  findActiveBrands: (db = prisma) =>
    db.brand.findMany({ where: { isActive: true }, orderBy: [{ name: 'asc' }, { id: 'asc' }] }),
};
