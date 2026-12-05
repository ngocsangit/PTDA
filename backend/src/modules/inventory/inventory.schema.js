import { z } from 'zod';
import { EXPIRY_WARNING_DAYS } from '../../common/constants/limits.js';
import {
  dateOnly,
  emptyToUndefined,
  idParam,
  optionalPositiveInt,
  paginationQuery,
  positiveInt,
} from '../../common/utils/zodHelpers.js';

export const BATCH_STATUS_FILTER = ['VALID', 'EXPIRING_SOON', 'EXPIRED', 'EMPTY'];

export const createBatchSchema = {
  body: z.object({
    medicineId: positiveInt('medicineId'),
    batchNumber: z.string({ message: 'Số lô là bắt buộc' }).trim().min(1, 'Số lô là bắt buộc').max(80),
    expiryDate: dateOnly,
    quantity: z.coerce
      .number({ message: 'Số lượng phải là số' })
      .int('Số lượng phải là số nguyên')
      .min(1, 'Số lượng phải lớn hơn 0')
      .max(1_000_000),
    importPrice: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0, 'Giá nhập không được âm').optional()),
    notes: z.preprocess((v) => (v === '' ? undefined : v), z.string().trim().max(255).optional()),
  }),
};

export const listBatchesSchema = {
  query: z.object({
    medicineId: optionalPositiveInt('medicineId'),
    keyword: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    status: z.preprocess(emptyToUndefined, z.enum(BATCH_STATUS_FILTER).optional()),
    ...paginationQuery(10),
  }),
};

export const alertsSchema = {
  query: z.object({
    days: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(730).default(EXPIRY_WARNING_DAYS)),
  }),
};

export const updateBatchStockSchema = {
  params: idParam,
  body: z.object({
    remainingQty: z.coerce
      .number({ message: 'Số lượng tồn phải là số' })
      .int('Số lượng tồn phải là số nguyên')
      .min(0, 'Số lượng tồn không được âm')
      .max(1_000_000, 'Số lượng tồn tối đa 1.000.000'),
    notes: z.preprocess((v) => (v === '' ? null : v), z.string().trim().max(255).nullable().optional()),
  }),
};
