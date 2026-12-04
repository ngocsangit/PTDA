import { z } from 'zod';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../constants/limits.js';

// Query string rỗng ("?keyword=") coi như không gửi.
export const emptyToUndefined = (value) => (value === '' || value === null ? undefined : value);

export const positiveInt = (label = 'Giá trị') =>
  z.coerce
    .number({ message: `${label} phải là số` })
    .int(`${label} phải là số nguyên`)
    .positive(`${label} phải lớn hơn 0`);

export const optionalPositiveInt = (label) => z.preprocess(emptyToUndefined, positiveInt(label).optional());

export const optionalMoney = (label) =>
  z.preprocess(
    emptyToUndefined,
    z.coerce
      .number({ message: `${label} phải là số` })
      .int()
      .min(0, `${label} không được âm`)
      .optional(),
  );

/** 'true' | 'false' trong query string -> boolean. */
export const optionalBooleanString = z.preprocess(
  emptyToUndefined,
  z
    .enum(['true', 'false'], { message: 'Chỉ nhận true hoặc false' })
    .transform((v) => v === 'true')
    .optional(),
);

export const idParam = z.object({ id: positiveInt('id') });

export const paginationQuery = (defaultLimit = DEFAULT_PAGE_SIZE) => ({
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(defaultLimit)),
});

export const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày phải có dạng YYYY-MM-DD')
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), 'Ngày không hợp lệ');

export const emailField = z
  .string({ message: 'Email là bắt buộc' })
  .trim()
  .toLowerCase()
  .max(150, 'Email tối đa 150 ký tự')
  .pipe(z.email({ message: 'Email không hợp lệ' }));

export const phoneField = z
  .string()
  .trim()
  .regex(/^0\d{9}$/, 'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0');

export const passwordField = z
  .string({ message: 'Mật khẩu là bắt buộc' })
  .min(8, 'Mật khẩu tối thiểu 8 ký tự')
  .max(72, 'Mật khẩu tối đa 72 ký tự')
  .regex(/[A-Za-z]/, 'Mật khẩu phải có ít nhất 1 chữ cái')
  .regex(/\d/, 'Mật khẩu phải có ít nhất 1 chữ số');
