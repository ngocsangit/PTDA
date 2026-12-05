import { getExpiryStatus } from './inventory.helper.js';
import { diffInDays, toDateOnly, toIso } from '../../common/utils/date.js';
import { toNumber } from '../../common/utils/number.js';

export function toBatchResponse(batch, today) {
  return {
    id: batch.id,
    medicine: {
      id: batch.medicine.id,
      code: batch.medicine.code,
      name: batch.medicine.name,
      unit: batch.medicine.unit,
    },
    batchNumber: batch.batchNumber,
    expiryDate: toDateOnly(batch.expiryDate),
    daysToExpiry: diffInDays(batch.expiryDate, today),
    expiryStatus: batch.remainingQty <= 0 ? 'EMPTY' : getExpiryStatus(batch.expiryDate, today),
    importedQty: batch.importedQty,
    remainingQty: batch.remainingQty,
    importPrice: toNumber(batch.importPrice),
    notes: batch.notes,
    importedAt: toIso(batch.importedAt),
  };
}

export function toLowStockResponse(medicine, availableQty) {
  return {
    medicineId: medicine.id,
    code: medicine.code,
    name: medicine.name,
    availableQty,
    minStockLevel: medicine.minStockLevel,
  };
}
