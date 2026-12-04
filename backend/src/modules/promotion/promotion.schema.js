import { z } from 'zod';
import { DISCOUNT_TYPE } from '../../common/constants/discountType.js';
import { emptyToUndefined, idParam, paginationQuery } from '../../common/utils/zodHelpers.js';
import { PROMOTION_STATUS } from './promotion.helper.js';

const money = (label, min = 0) =>
  z.coerce
    .number({ message: `${label} phải là số` })
    .int(`${label} phải là số nguyên`)
    .min(min, `${label} không hợp lệ`)
    .max(999_999_999_999);

const dateTime = (label) =>
  z.coerce.date({ message: `${label} không hợp lệ (dùng định dạng ISO, ví dụ 2026-12-01T00:00:00Z)` });

const codeField = z
  .string({ message: 'Mã giảm giá là bắt buộc' })
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{3,50}$/, 'Mã giảm giá gồm 3-50 ký tự chữ, số, gạch ngang hoặc gạch dưới');

const promotionFields = {
  campaignName: z.string({ message: 'Tên chương trình là bắt buộc' }).trim().min(2).max(200),
  description: z.preprocess((v) => (v === '' ? null : v), z.string().trim().max(2000).nullable().optional()),
  discountType: z.enum(Object.values(DISCOUNT_TYPE), { message: 'discountType chỉ nhận PERCENT hoặc AMOUNT' }),
  discountValue: money('Giá trị giảm', 1),
  maxDiscountAmt: z.preprocess((v) => (v === '' ? null : v), money('Giảm tối đa', 1).nullable().optional()),
  minOrderValue: money('Đơn tối thiểu').default(0),
  startDate: dateTime('Ngày bắt đầu'),
  endDate: dateTime('Ngày kết thúc'),
  maxUses: z.coerce
    .number({ message: 'Số lượt phải là số' })
    .int()
    .min(1, 'Số lượt tối đa phải từ 1 trở lên')
    .max(1_000_000),
  isActive: z.boolean().default(true),
};

// Quy tắc liên trường dùng chung cho tạo mới và cập nhật.
function applyRules(schema) {
  return schema
    .refine((p) => p.discountType !== DISCOUNT_TYPE.PERCENT || p.discountValue <= 100, {
      message: 'Giảm theo phần trăm phải từ 1 đến 100',
      path: ['discountValue'],
    })
    .refine((p) => p.endDate > p.startDate, { message: 'Ngày kết thúc phải sau ngày bắt đầu', path: ['endDate'] })
    .transform((p) => ({
      ...p,
      // "Giảm tối đa" chỉ có nghĩa với giảm theo phần trăm.
      maxDiscountAmt: p.discountType === DISCOUNT_TYPE.PERCENT ? (p.maxDiscountAmt ?? null) : null,
    }));
}

export const createPromotionSchema = { body: applyRules(z.object({ code: codeField, ...promotionFields })) };

// Mã (code) không đổi sau khi tạo vì khách có thể đã nhận mã.
export const updatePromotionSchema = { params: idParam, body: applyRules(z.object(promotionFields)) };

export const promotionIdSchema = { params: idParam };

export const setPromotionStatusSchema = {
  params: idParam,
  body: z.object({ isActive: z.boolean({ message: 'isActive phải là true hoặc false' }) }),
};

export const listPromotionsSchema = {
  query: z.object({
    keyword: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    status: z.preprocess(emptyToUndefined, z.enum(Object.values(PROMOTION_STATUS)).optional()),
    ...paginationQuery(10),
  }),
};

export const validatePromotionSchema = {
  body: z.object({
    code: z
      .string({ message: 'Vui lòng nhập mã giảm giá' })
      .trim()
      .toUpperCase()
      .min(1, 'Vui lòng nhập mã giảm giá')
      .max(50),
    subtotal: money('Tiền hàng'),
  }),
};
