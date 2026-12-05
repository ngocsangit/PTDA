import { z } from 'zod';
import { idParam, positiveInt } from '../../common/utils/zodHelpers.js';

export const MIN_CART_QUANTITY = 1;
export const MAX_CART_QUANTITY = 10;

const quantityField = z.coerce
  .number({ message: 'Số lượng phải là số' })
  .int('Số lượng phải là số nguyên')
  .min(MIN_CART_QUANTITY, `Số lượng tối thiểu là ${MIN_CART_QUANTITY}`)
  .max(MAX_CART_QUANTITY, `Số lượng tối đa cho mỗi loại thuốc là ${MAX_CART_QUANTITY}`);

export const addCartItemSchema = {
  body: z.object({
    medicineId: positiveInt('medicineId'),
    quantity: quantityField.default(1),
  }),
};

export const updateCartItemSchema = {
  params: idParam,
  body: z.object({
    quantity: quantityField,
  }),
};

export const cartItemIdSchema = {
  params: idParam,
};