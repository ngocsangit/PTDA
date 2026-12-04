import { z } from 'zod';
import { ACCOUNT_STATUS } from '../../common/constants/accountStatus.js';
import {
  emailField,
  emptyToUndefined,
  idParam,
  paginationQuery,
  passwordField,
  phoneField,
} from '../../common/utils/zodHelpers.js';

const fullNameField = z.string({ message: 'Họ tên là bắt buộc' }).trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(150);

export const registerSchema = {
  body: z.object({
    fullName: fullNameField,
    email: emailField,
    phone: phoneField.optional(),
    password: passwordField,
    // Không cho client chọn role: mọi tài khoản đăng ký đều là CUSTOMER (SC04).
    role: z.never({ message: 'Không được chỉ định vai trò khi đăng ký' }).optional(),
  }),
};

export const loginSchema = {
  body: z.object({
    email: emailField,
    password: z.string({ message: 'Mật khẩu là bắt buộc' }).min(1, 'Mật khẩu là bắt buộc').max(72),
  }),
};

export const updateProfileSchema = {
  body: z.object({
    fullName: fullNameField,
    phone: z.preprocess((v) => (v === '' ? null : v), phoneField.nullable().optional()),
    // Email là định danh đăng nhập, không cho sửa (TC20).
    email: z.never({ message: 'Không thể thay đổi email' }).optional(),
  }),
};

export const changePasswordSchema = {
  body: z
    .object({
      currentPassword: z.string({ message: 'Mật khẩu hiện tại là bắt buộc' }).min(1, 'Mật khẩu hiện tại là bắt buộc'),
      newPassword: passwordField,
    })
    .refine((b) => b.currentPassword !== b.newPassword, {
      message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
      path: ['newPassword'],
    }),
};

export const listCustomersSchema = {
  query: z.object({
    keyword: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    status: z.preprocess(emptyToUndefined, z.enum(Object.values(ACCOUNT_STATUS)).optional()),
    ...paginationQuery(10),
  }),
};

export const customerIdSchema = { params: idParam };

export const lockCustomerSchema = {
  params: idParam,
  body: z.object({ reason: z.string().trim().max(255).optional() }),
};
