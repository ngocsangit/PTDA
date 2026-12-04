import { z } from 'zod';
import {
  emptyToUndefined,
  idParam,
  optionalBooleanString,
  optionalMoney,
  optionalPositiveInt,
  paginationQuery,
} from '../../common/utils/zodHelpers.js';

export const MEDICINE_SORTS = ['newest', 'price_asc', 'price_desc', 'name_asc'];
const MAX_PRICE = 100_000_000;

const keywordField = z.preprocess(emptyToUndefined, z.string().trim().max(100).optional());

// Bộ lọc dùng chung cho danh sách khách hàng và danh sách quản trị.
const baseListQuery = {
  keyword: keywordField,
  categoryId: optionalPositiveInt('categoryId'),
  brandId: optionalPositiveInt('brandId'),
  minPrice: optionalMoney('minPrice'),
  maxPrice: optionalMoney('maxPrice'),
  isPrescription: optionalBooleanString,
  inStock: optionalBooleanString,
  sort: z.preprocess(emptyToUndefined, z.enum(MEDICINE_SORTS).default('newest')),
  ...paginationQuery(12),
};

const priceRangeRule = (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice;
const priceRangeError = { message: 'minPrice phải nhỏ hơn hoặc bằng maxPrice', path: ['minPrice'] };

export const listMedicinesSchema = { query: z.object(baseListQuery).refine(priceRangeRule, priceRangeError) };

export const listAdminMedicinesSchema = {
  query: z.object({ ...baseListQuery, isHidden: optionalBooleanString }).refine(priceRangeRule, priceRangeError),
};

export const medicineIdSchema = { params: idParam };

const text = (label, max) =>
  z
    .string({ message: `${label} là bắt buộc` })
    .trim()
    .min(1, `${label} là bắt buộc`)
    .max(max);
const optionalText = (max) =>
  z.preprocess((v) => (v === '' ? null : v), z.string().trim().max(max).nullable().optional());

const medicineBody = z.object({
  code: z
    .string({ message: 'Mã thuốc là bắt buộc' })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{2,50}$/, 'Mã thuốc gồm 2-50 ký tự chữ, số, gạch ngang hoặc gạch dưới'),
  name: text('Tên thuốc', 255),
  activeIngredient: text('Hoạt chất', 255),
  categoryId: z.coerce.number({ message: 'categoryId phải là số' }).int().positive(),
  brandId: z.coerce.number({ message: 'brandId phải là số' }).int().positive(),
  price: z.coerce
    .number({ message: 'Giá bán phải là số' })
    .int('Giá bán phải là số nguyên (VNĐ)')
    .min(0, 'Giá bán không được âm')
    .max(MAX_PRICE),
  unit: text('Đơn vị tính', 50),
  imageUrl: optionalText(500),
  ingredients: text('Thành phần', 5000),
  usage: text('Công dụng', 5000),
  dosage: text('Liều dùng', 5000),
  notes: optionalText(5000),
  isPrescription: z.boolean().default(false),
  minStockLevel: z.coerce.number().int().min(0).max(1_000_000).default(10),
});

export const createMedicineSchema = { body: medicineBody.extend({ isHidden: z.boolean().default(false) }) };
export const updateMedicineSchema = { params: idParam, body: medicineBody };
export const setMedicineVisibilitySchema = {
  params: idParam,
  body: z.object({ isHidden: z.boolean({ message: 'isHidden phải là true hoặc false' }) }),
};
