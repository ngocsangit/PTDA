// Hàm thuần (không đụng DB) của kho: dễ viết kiểm thử đơn vị.
import { EXPIRY_WARNING_DAYS } from '../../common/constants/limits.js';
import { diffInDays } from '../../common/utils/date.js';

export const EXPIRY_STATUS = Object.freeze({ EXPIRED: 'EXPIRED', EXPIRING_SOON: 'EXPIRING_SOON', OK: 'OK' });

/** Phân loại hạn dùng của một lô. Lô có hạn dùng <= hôm nay coi là đã hết hạn (khớp view vw_canh_bao_lo_thuoc). */
export function getExpiryStatus(expiryDate, today, warningDays = EXPIRY_WARNING_DAYS) {
  const daysLeft = diffInDays(expiryDate, today);
  if (daysLeft <= 0) return EXPIRY_STATUS.EXPIRED;
  if (daysLeft < warningDays) return EXPIRY_STATUS.EXPIRING_SOON;
  return EXPIRY_STATUS.OK;
}

/** Gộp các dòng cùng thuốc: [{medicineId:1,quantity:2},{medicineId:1,quantity:3}] -> [{medicineId:1,quantity:5}]. */
export function mergeItems(items) {
  const totals = new Map();
  for (const { medicineId, quantity } of items) {
    totals.set(medicineId, (totals.get(medicineId) ?? 0) + quantity);
  }
  return [...totals].map(([medicineId, quantity]) => ({ medicineId, quantity }));
}

/**
 * FEFO (First Expired, First Out): lấy từ lô hết hạn sớm nhất trước.
 * @param {Array<{id:number, expiryDate:Date, remainingQty:number}>} batches Các lô còn bán được (còn hạn, còn hàng)
 * @param {number} quantity Số lượng cần xuất
 * @returns {Array<{batchId:number, quantity:number}> | null} Kế hoạch xuất, hoặc null nếu không đủ hàng
 */
export function allocateFefo(batches, quantity) {
  const sorted = [...batches].sort((a, b) => a.expiryDate - b.expiryDate || a.id - b.id);
  const allocations = [];
  let remaining = quantity;

  for (const batch of sorted) {
    if (remaining === 0) break;
    if (batch.remainingQty <= 0) continue;
    const taken = Math.min(batch.remainingQty, remaining);
    allocations.push({ batchId: batch.id, quantity: taken });
    remaining -= taken;
  }
  return remaining === 0 ? allocations : null;
}
