import { Prisma } from '@prisma/client';
import { prisma } from '../../config/db.js';

export const pharmacyRepository = {
  findManyWithCount: ({ where, skip, take }, db = prisma) =>
    Promise.all([
      db.pharmacy.findMany({
        where,
        skip,
        take,
        orderBy: [{ isActive: 'desc' }, { province: 'asc' }, { id: 'asc' }],
      }),
      db.pharmacy.count({ where }),
    ]),

  findById: (id, db = prisma) => db.pharmacy.findUnique({ where: { id } }),

  findAllActiveRegions: (db = prisma) =>
    db.pharmacy.findMany({
      where: { isActive: true },
      select: { province: true, district: true },
      orderBy: [{ province: 'asc' }, { district: 'asc' }],
    }),

  create: (data, db = prisma) => db.pharmacy.create({ data }),

  update: (id, data, db = prisma) => db.pharmacy.update({ where: { id }, data }),

  deleteById: (id, db = prisma) => db.pharmacy.delete({ where: { id } }),

  countOrdersByPharmacyId: (pharmacyId, db = prisma) => db.order.count({ where: { pharmacyId } }),

  /** Tìm nhà thuốc gần tọa độ (lat, lng) trực tiếp bằng công thức Haversine trên MySQL. */
  async findNearby({ lat, lng, province, district, maxDistanceKm, limit }, db = prisma) {
    const conditions = [Prisma.sql`IsActive = 1`];
    if (province) conditions.push(Prisma.sql`Province = ${province}`);
    if (district) conditions.push(Prisma.sql`District = ${district}`);
    const whereSql = Prisma.join(conditions, ' AND ');
    const havingSql =
      maxDistanceKm !== undefined ? Prisma.sql`HAVING distanceKm <= ${maxDistanceKm}` : Prisma.empty;

    return db.$queryRaw`
      SELECT
        PharmacyID AS id,
        PharmacyName AS pharmacyName,
        Address AS address,
        Province AS province,
        District AS district,
        Phone AS phone,
        Latitude AS latitude,
        Longitude AS longitude,
        OpeningHours AS openingHours,
        IsActive AS isActive,
        CreatedAt AS createdAt,
        UpdatedAt AS updatedAt,
        ROUND(
          6371 * ACOS(
            LEAST(
              1.0,
              GREATEST(
                -1.0,
                COS(RADIANS(${lat})) * COS(RADIANS(Latitude)) *
                COS(RADIANS(Longitude) - RADIANS(${lng})) +
                SIN(RADIANS(${lat})) * SIN(RADIANS(Latitude))
              )
            )
          ),
          2
        ) AS distanceKm
      FROM pharmacies
      WHERE ${whereSql}
      ${havingSql}
      ORDER BY distanceKm ASC, PharmacyID ASC
      LIMIT ${limit}
    `;
  },

  findStocksByMedicineIds: (pharmacyId, medicineIds, db = prisma) =>
    db.pharmacyStock.findMany({
      where: {
        pharmacyId,
        medicineId: { in: medicineIds },
      },
      include: {
        medicine: { select: { id: true, code: true, name: true, unit: true } },
      },
    }),

  findMedicinesBasicByIds: (medicineIds, db = prisma) =>
    db.medicine.findMany({
      where: { id: { in: medicineIds } },
      select: { id: true, code: true, name: true, unit: true, isHidden: true },
    }),

  async decrementStoreStock(pharmacyId, medicineId, quantity, db = prisma) {
    const result = await db.pharmacyStock.updateMany({
      where: { pharmacyId, medicineId, quantity: { gte: quantity } },
      data: { quantity: { decrement: quantity } },
    });
    return result.count === 1;
  },

  async incrementStoreStock(pharmacyId, medicineId, quantity, db = prisma) {
    await db.pharmacyStock.upsert({
      where: { pharmacyId_medicineId: { pharmacyId, medicineId } },
      create: { pharmacyId, medicineId, quantity },
      update: { quantity: { increment: quantity } },
    });
  },

  async seedDefaultStocksForNewPharmacy(pharmacyId, db = prisma) {
    const medicines = await db.medicine.findMany({
      where: { isHidden: false },
      select: { id: true },
    });
    if (medicines.length === 0) return;
    await db.pharmacyStock.createMany({
      data: medicines.map((m) => ({ pharmacyId, medicineId: m.id, quantity: 20 })),
      skipDuplicates: true,
    });
  },
};
