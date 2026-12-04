import { z } from 'zod';
import { emptyToUndefined, idParam, optionalBooleanString } from '../../common/utils/zodHelpers.js';

const codeField = z
  .string({ message: 'Mã nhóm là bắt buộc' })
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{2,50}$/, 'Mã nhóm gồm 2-50 ký tự chữ, số, gạch ngang hoặc gạch dưới');

const nameField = z.string({ message: 'Tên nhóm là bắt buộc' }).trim().min(2, 'Tên nhóm tối thiểu 2 ký tự').max(150);
const descriptionField = z.preprocess((v) => (v === '' ? null : v), z.string().trim().max(2000).nullable().optional());

export const createCategorySchema = {
  body: z.object({
    code: codeField,
    name: nameField,
    description: descriptionField,
    isVisible: z.boolean().default(true),
  }),
};

export const updateCategorySchema = {
  params: idParam,
  body: z.object({ code: codeField, name: nameField, description: descriptionField }),
};

export const setCategoryVisibilitySchema = {
  params: idParam,
  body: z.object({ isVisible: z.boolean({ message: 'isVisible phải là true hoặc false' }) }),
};

export const listAdminCategoriesSchema = {
  query: z.object({
    keyword: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    isVisible: optionalBooleanString,
  }),
};
