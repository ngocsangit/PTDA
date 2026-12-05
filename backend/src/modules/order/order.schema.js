import { z } from 'zod';
import { DELIVERY_METHOD } from './order.helper.js';
import { ORDER_STATUS } from '../../common/constants/orderStatus.js';
import { PAYMENT_STATUS } from '../../common/constants/paymentStatus.js';
import {
  dateOnly,
  emptyToUndefined,
  idParam,
  optionalBooleanString,
  optionalPositiveInt,
  paginationQuery,
  phoneField,
} from '../../common/utils/zodHelpers.js';

const optionalNote = (max = 500) =>
  z.preprocess((v) => (v === '' ? null : v), z.string().trim().max(max).nullable().optional());

export const createOrderSchema = {
  body: z
    .object({
      deliveryMethod: z
        .enum(Object.values(DELIVERY_METHOD), { message: 'Hình thức nhận chỉ chấp nhận DELIVERY hoặc PICKUP' })
        .default(DELIVERY_METHOD.DELIVERY),
      addressId: optionalPositiveInt('addressId'),
      pharmacyId: optionalPositiveInt('pharmacyId'),
      recipientName: z.preprocess(emptyToUndefined, z.string().trim().min(2).max(150).optional()),
      recipientPhone: z.preprocess(emptyToUndefined, phoneField.optional()),
      pickupLocation: z.preprocess(emptyToUndefined, z.string().trim().min(3).max(300).optional()),
      promotionCode: z.preprocess(emptyToUndefined, z.string().trim().toUpperCase().max(50).optional()),
      notes: optionalNote(500),
    })
    .superRefine((data, ctx) => {
      if (data.deliveryMethod === DELIVERY_METHOD.DELIVERY && !data.addressId) {
        ctx.addIssue({
          code: 'custom',
          path: ['addressId'],
          message: 'Vui lòng chọn địa chỉ giao hàng',
        });
      }
    }),
};

export const orderIdSchema = {
  params: idParam,
};

export const listMyOrdersSchema = {
  query: z.object({
    status: z.preprocess(emptyToUndefined, z.enum(Object.values(ORDER_STATUS)).optional()),
    ...paginationQuery(10),
  }),
};

export const cancelOrderSchema = {
  params: idParam,
  body: z
    .object({
      reason: z.preprocess(
        emptyToUndefined,
        z.string().trim().min(3, 'Lý do hủy cần ít nhất 3 ký tự').max(500).optional(),
      ),
    })
    .default({}),
};

export const listAdminOrdersSchema = {
  query: z
    .object({
      status: z.preprocess(emptyToUndefined, z.enum(Object.values(ORDER_STATUS)).optional()),
      paymentStatus: z.preprocess(emptyToUndefined, z.enum(Object.values(PAYMENT_STATUS)).optional()),
      deliveryMethod: z.preprocess(emptyToUndefined, z.enum(Object.values(DELIVERY_METHOD)).optional()),
      requiresPrescription: optionalBooleanString,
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

export const updateOrderStatusSchema = {
  params: idParam,
  body: z.object({
    status: z.enum(Object.values(ORDER_STATUS), { message: 'Trạng thái đơn hàng không hợp lệ' }),
    note: optionalNote(500),
    cancelReason: optionalNote(500),
  }),
};