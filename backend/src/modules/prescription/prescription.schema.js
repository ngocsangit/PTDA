import { z } from 'zod';
import { PRESCRIPTION_STATUS } from '../../common/constants/prescriptionStatus.js';
import { dateOnly, emptyToUndefined, idParam, paginationQuery } from '../../common/utils/zodHelpers.js';

export const prescriptionIdSchema = {
  params: idParam,
};

export const uploadPrescriptionSchema = {
  params: idParam,
};

export const listAdminPrescriptionsSchema = {
  query: z
    .object({
      status: z.preprocess(emptyToUndefined, z.enum(Object.values(PRESCRIPTION_STATUS)).optional()),
      keyword: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
      from: z.preprocess(emptyToUndefined, dateOnly.optional()),
      to: z.preprocess(emptyToUndefined, dateOnly.optional()),
      ...paginationQuery(10),
    })
    .refine((q) => !q.from || !q.to || q.from <= q.to, {
      message: 'Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc',
      path: ['from'],
    }),
};

export const rejectPrescriptionSchema = {
  params: idParam,
  body: z.object({
    reason: z
      .string({ message: 'Lý do từ chối là bắt buộc' })
      .trim()
      .min(5, 'Lý do từ chối cần ít nhất 5 ký tự')
      .max(500, 'Lý do từ chối tối đa 500 ký tự'),
  }),
};