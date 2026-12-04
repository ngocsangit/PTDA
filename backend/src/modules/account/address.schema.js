import { z } from 'zod';
import { ADDRESS_AREA } from '../../common/constants/addressArea.js';
import { idParam, phoneField } from '../../common/utils/zodHelpers.js';

const optionalText = (max) =>
  z.preprocess((v) => (v === '' ? null : v), z.string().trim().max(max).nullable().optional());

const addressBody = z.object({
  recipientName: z
    .string({ message: 'Tên người nhận là bắt buộc' })
    .trim()
    .min(2, 'Tên người nhận tối thiểu 2 ký tự')
    .max(150),
  phone: phoneField,
  streetAddress: z
    .string({ message: 'Địa chỉ chi tiết là bắt buộc' })
    .trim()
    .min(3, 'Địa chỉ chi tiết quá ngắn')
    .max(255),
  ward: optionalText(100),
  district: optionalText(100),
  city: z.string({ message: 'Tỉnh/thành là bắt buộc' }).trim().min(2).max(100),
  area: z.enum(Object.values(ADDRESS_AREA), { message: 'Khu vực không hợp lệ' }).default(ADDRESS_AREA.INNER_CITY),
  isDefault: z.boolean().default(false),
});

export const createAddressSchema = { body: addressBody };
export const updateAddressSchema = { params: idParam, body: addressBody };
export const addressIdSchema = { params: idParam };
