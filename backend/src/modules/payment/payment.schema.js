import { z } from 'zod';
import { PAYMENT_STATUS } from '../../common/constants/paymentStatus.js';
import { emptyToUndefined, positiveInt } from '../../common/utils/zodHelpers.js';

export const PAYMENT_METHOD = Object.freeze({
  COD: 'COD',
  BANK_TRANSFER: 'BANK_TRANSFER',
  E_WALLET: 'E_WALLET',
});

export const createPaymentSchema = {
  body: z.object({
    orderId: positiveInt('orderId'),
    method: z.enum(Object.values(PAYMENT_METHOD), {
      message: 'Phương thức thanh toán chỉ chấp nhận COD, BANK_TRANSFER hoặc E_WALLET',
    }),
  }),
};

export const paymentCallbackSchema = {
  body: z.object({
    transactionCode: z
      .string({ message: 'Mã giao dịch là bắt buộc' })
      .trim()
      .min(5, 'Mã giao dịch không hợp lệ')
      .max(100, 'Mã giao dịch tối đa 100 ký tự'),
    status: z.enum([PAYMENT_STATUS.PAID, PAYMENT_STATUS.FAILED], {
      message: 'Kết quả thanh toán chỉ chấp nhận PAID hoặc FAILED',
    }),
    gatewayResponse: z.preprocess(emptyToUndefined, z.string().trim().max(255).optional()),
  }),
};

export const paymentOrderIdSchema = {
  params: z.object({
    orderId: positiveInt('orderId'),
  }),
};