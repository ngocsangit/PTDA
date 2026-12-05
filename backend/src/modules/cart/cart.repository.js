import { prisma } from '../../config/db.js';

const medicineInclude = {
  category: { select: { id: true, code: true, name: true, isVisible: true } },
};

const cartInclude = {
  items: {
    orderBy: [{ addedAt: 'asc' }, { id: 'asc' }],
    include: {
      medicine: { include: medicineInclude },
    },
  },
};

export const cartRepository = {
  findCartByUserId: (userId, db = prisma) => db.cart.findUnique({ where: { userId }, include: cartInclude }),

  upsertCartByUserId: (userId, db = prisma) =>
    db.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
      include: cartInclude,
    }),

  findCartItemById: (id, db = prisma) =>
    db.cartItem.findUnique({
      where: { id },
      include: {
        cart: { select: { id: true, userId: true } },
        medicine: { include: medicineInclude },
      },
    }),

  findCartItemByCartAndMedicine: (cartId, medicineId, db = prisma) =>
    db.cartItem.findUnique({ where: { cartId_medicineId: { cartId, medicineId } } }),

  createCartItem: (data, db = prisma) => db.cartItem.create({ data }),

  updateCartItemQuantity: (id, quantity, db = prisma) => db.cartItem.update({ where: { id }, data: { quantity } }),

  deleteCartItem: (id, db = prisma) => db.cartItem.delete({ where: { id } }),

  deleteAllItemsByCartId: (cartId, db = prisma) => db.cartItem.deleteMany({ where: { cartId } }),

  /** Chỉ lấy thuốc chưa bị ẩn và thuộc nhóm đang hiển thị (khớp US02 & TC04). */
  findVisibleMedicineById: (id, db = prisma) =>
    db.medicine.findFirst({
      where: { id, isHidden: false, category: { isVisible: true } },
      select: { id: true, code: true, name: true, price: true, isPrescription: true },
    }),

  /** Dùng cho chức năng mua lại đơn cũ (US16): lấy hàng loạt thuốc để kiểm tra ẩn/hiện và giá hiện hành. */
  findMedicinesByIds: (ids, db = prisma) =>
    db.medicine.findMany({
      where: { id: { in: ids } },
      include: medicineInclude,
    }),
};