import { inventoryRepository } from './inventory.repository.js';
import { allocateFefo, getExpiryStatus, EXPIRY_STATUS, mergeItems } from './inventory.helper.js';
import { toBatchResponse, toLowStockResponse } from './inventory.mapper.js';
import { auditService } from '../audit/audit.service.js';
import { withTransaction } from '../../config/db.js';
import { AppError } from '../../common/utils/AppError.js';
import { addDays, parseDateOnly, todayDate } from '../../common/utils/date.js';
import { paginated, toSkipTake } from '../../common/utils/pagination.js';
import { EXPIRY_WARNING_DAYS } from '../../common/constants/limits.js';

// Điều kiện lọc lô theo trạng thái, dựa trên ngày hôm nay.
function buildBatchWhere({ medicineId, keyword, status }, today) {
  const where = {};
  if (medicineId) where.medicineId = medicineId;
  if (keyword) where.medicine = { OR: [{ name: { contains: keyword } }, { code: { contains: keyword } }] };

  const warningLimit = addDays(today, EXPIRY_WARNING_DAYS);
  if (status === 'EMPTY') where.remainingQty = 0;
  if (status === 'EXPIRED') Object.assign(where, { remainingQty: { gt: 0 }, expiryDate: { lte: today } });
  if (status === 'EXPIRING_SOON')
    Object.assign(where, { remainingQty: { gt: 0 }, expiryDate: { gt: today, lt: warningLimit } });
  if (status === 'VALID') Object.assign(where, { remainingQty: { gt: 0 }, expiryDate: { gte: warningLimit } });
  return where;
}

export const inventoryService = {
  /** US11: Nhập kho theo lô. */
  async createBatch(admin, data) {
    const medicine = await inventoryRepository.findMedicineById(data.medicineId);
    if (!medicine) throw new AppError(404, 'MEDICINE_NOT_FOUND', 'Không tìm thấy thuốc');

    const today = todayDate();
    const expiryDate = parseDateOnly(data.expiryDate);
    if (expiryDate <= today) {
      throw new AppError(400, 'EXPIRY_DATE_INVALID', 'Hạn dùng phải sau ngày hôm nay, không thể nhập lô đã hết hạn');
    }
    if (await inventoryRepository.findBatchByNumber(data.medicineId, data.batchNumber)) {
      throw new AppError(409, 'BATCH_ALREADY_EXISTS', `Số lô "${data.batchNumber}" của thuốc này đã tồn tại`);
    }

    const batch = await inventoryRepository.createBatch({
      medicineId: data.medicineId,
      batchNumber: data.batchNumber,
      expiryDate,
      importedQty: data.quantity,
      remainingQty: data.quantity,
      importPrice: data.importPrice ?? null,
      notes: data.notes ?? null,
      importedById: admin.accountId,
    });
    return toBatchResponse(batch, today);
  },

  /** Điều chỉnh số lượng tồn còn lại của một lô và ghi nhật ký thao tác. */
  async updateBatchStock(admin, batchId, data, { ipAddress } = {}) {
    const before = await inventoryRepository.findBatchById(batchId);
    if (!before) throw new AppError(404, 'BATCH_NOT_FOUND', 'Không tìm thấy lô thuốc');

    const nextImportedQty = Math.max(before.importedQty, data.remainingQty);
    const after = await inventoryRepository.updateBatch(batchId, {
      remainingQty: data.remainingQty,
      importedQty: nextImportedQty,
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
    });

    await auditService.logChange({
      userId: admin.accountId,
      action: 'ADJUST_BATCH_STOCK',
      targetType: 'lo_thuoc',
      targetId: batchId,
      before: { remainingQty: before.remainingQty, importedQty: before.importedQty, notes: before.notes },
      after: { remainingQty: after.remainingQty, importedQty: after.importedQty, notes: after.notes },
      ipAddress,
    });

    return toBatchResponse(after, todayDate());
  },

  /** US11: Danh sách lô, sắp theo hạn dùng gần nhất trước. */
  async listBatches(query) {
    const today = todayDate();
    const paging = toSkipTake(query);
    const [rows, total] = await inventoryRepository.findBatchesWithCount({
      where: buildBatchWhere(query, today),
      skip: paging.skip,
      take: paging.take,
    });
    return paginated(
      rows.map((b) => toBatchResponse(b, today)),
      paging,
      total,
    );
  },

  /** US11: Cảnh báo lô đã hết hạn, sắp hết hạn (< `days` ngày) và thuốc tồn thấp hơn mức tối thiểu. */
  async getAlerts({ days = EXPIRY_WARNING_DAYS } = {}) {
    const today = todayDate();
    const batches = await inventoryRepository.findBatchesExpiringBefore(addDays(today, days));
    const responses = batches.map((b) => ({
      response: toBatchResponse(b, today),
      status: getExpiryStatus(b.expiryDate, today, days),
    }));

    const [medicines, sums] = await Promise.all([
      inventoryRepository.findVisibleMedicinesForStock(),
      inventoryRepository.sumSellableByMedicine(null, today),
    ]);
    const stockByMedicine = new Map(sums.map((row) => [row.medicineId, row._sum.remainingQty ?? 0]));
    const lowStock = medicines
      .map((m) => ({ medicine: m, available: stockByMedicine.get(m.id) ?? 0 }))
      .filter(({ medicine, available }) => available < medicine.minStockLevel)
      .map(({ medicine, available }) => toLowStockResponse(medicine, available));

    return {
      expiryWarningDays: days,
      expired: responses.filter((r) => r.status === EXPIRY_STATUS.EXPIRED).map((r) => r.response),
      expiringSoon: responses.filter((r) => r.status === EXPIRY_STATUS.EXPIRING_SOON).map((r) => r.response),
      lowStock,
    };
  },

  // ===== Hàm dành cho module khác (BE2 gọi qua service, không gọi Prisma/repository của inventory) =====

  /**
   * Tồn có thể bán (lô còn hạn, còn hàng) của nhiều thuốc.
   * @returns {Promise<Map<number, number>>} medicineId -> số lượng; thuốc không có lô hợp lệ -> 0
   */
  async getAvailableStockMap(medicineIds) {
    const ids = [...new Set(medicineIds)];
    if (ids.length === 0) return new Map();
    const sums = await inventoryRepository.sumSellableByMedicine(ids, todayDate());
    const map = new Map(ids.map((id) => [id, 0]));
    for (const row of sums) map.set(row.medicineId, row._sum.remainingQty ?? 0);
    return map;
  },

  /**
   * Trừ tồn kho theo FEFO khi đặt hàng. Không đủ hàng thì ném 409 MEDICINE_OUT_OF_STOCK và
   * toàn bộ thao tác bị hủy (rollback), không trừ dở dang.
   *
   * @param {number} orderId Đơn hàng đã được tạo (cần để ghi bảng xuat_kho)
   * @param {Array<{medicineId:number, quantity:number}>} items
   * @param {object} [tx] Transaction client của BE2. Nên truyền để việc tạo đơn và trừ kho cùng thành công hoặc cùng thất bại.
   *                      Không truyền thì hàm tự mở transaction riêng.
   * @returns {Promise<Array<{medicineId:number, batchId:number, quantity:number}>>} Các lô đã xuất
   */
  async deductStock(orderId, items, tx) {
    if (!tx) return withTransaction((client) => inventoryService.deductStock(orderId, items, client));

    const today = todayDate();
    const exported = [];

    for (const { medicineId, quantity } of mergeItems(items)) {
      const batches = await inventoryRepository.findSellableBatches(medicineId, today, tx);
      const allocations = allocateFefo(batches, quantity);
      if (!allocations) {
        const medicine = await inventoryRepository.findMedicineById(medicineId, tx);
        throw new AppError(409, 'MEDICINE_OUT_OF_STOCK', `Thuốc "${medicine?.name ?? medicineId}" không đủ tồn kho`);
      }

      for (const { batchId, quantity: taken } of allocations) {
        // Có người khác vừa mua mất hàng của lô này giữa lúc ta đọc và ghi.
        if (!(await inventoryRepository.decrementBatch(batchId, taken, tx))) {
          throw new AppError(409, 'STOCK_CHANGED', 'Tồn kho vừa thay đổi, vui lòng thử đặt hàng lại');
        }
        await inventoryRepository.createStockOut({ orderId, batchId, quantity: taken }, tx);
        exported.push({ medicineId, batchId, quantity: taken });
      }
    }
    return exported;
  },

  /**
   * Hoàn tồn kho khi hủy đơn: trả đúng số lượng về đúng lô đã xuất. Gọi lại nhiều lần không hoàn trùng.
   * @returns {Promise<number>} Số dòng xuất kho đã hoàn
   */
  async restoreStock(orderId, tx) {
    if (!tx) return withTransaction((client) => inventoryService.restoreStock(orderId, client));

    const stockOuts = await inventoryRepository.findActiveStockOuts(orderId, tx);
    for (const stockOut of stockOuts) {
      await inventoryRepository.incrementBatch(stockOut.batchId, stockOut.quantity, tx);
      await inventoryRepository.markStockOutRestocked(stockOut.id, tx);
    }
    return stockOuts.length;
  },
};
