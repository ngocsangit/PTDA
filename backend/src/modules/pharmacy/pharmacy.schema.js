import { z } from 'zod';
import { emptyToUndefined, idParam, paginationQuery, positiveInt } from '../../common/utils/zodHelpers.js';

const textField = (label, min, max) =>
  z.string({ message: `${label} là bắt buộc` }).trim().min(min, `${label} tối thiểu ${min} ký tự`).max(max);

const latitudeField = z.coerce
  .number({ message: 'Vĩ độ (Latitude) phải là số' })
  .min(-90, 'Vĩ độ phải từ -90 đến 90')
  .max(90, 'Vĩ độ phải từ -90 đến 90');

const longitudeField = z.coerce
  .number({ message: 'Kinh độ (Longitude) phải là số' })
  .min(-180, 'Kinh độ phải từ -180 đến 180')
  .max(180, 'Kinh độ phải từ -180 đến 180');

const phoneRegex = /^[\d\s+()-]{8,25}$/;

export const listPharmaciesSchema = {
  query: z.object({
    keyword: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
    province: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
    district: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
    isActive: z.preprocess(emptyToUndefined, z.enum(['true', 'false', 'all']).optional()),
    ...paginationQuery(20),
  }),
};

export const pharmacyIdSchema = {
  params: idParam,
};

export const nearbyPharmaciesSchema = {
  query: z.object({
    lat: latitudeField,
    lng: longitudeField,
    province: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
    district: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
    maxDistanceKm: z.preprocess(
      emptyToUndefined,
      z.coerce.number().positive('Bán kính tìm kiếm phải lớn hơn 0').max(2000).optional(),
    ),
    limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(50).default(12)),
  }),
};

export const geocodeSchema = {
  query: z.object({
    address: textField('Địa chỉ', 2, 300),
  }),
};

export const suggestAddressSchema = {
  query: z.object({
    q: textField('Từ khóa địa chỉ', 2, 200),
  }),
};

export const placeDetailsSchema = {
  query: z.object({
    placeId: textField('placeId', 3, 300),
  }),
};

export const reverseGeocodeSchema = {
  query: z.object({
    lat: latitudeField,
    lng: longitudeField,
  }),
};

export const directionsSchema = {
  query: z.object({
    originLat: latitudeField,
    originLng: longitudeField,
    destLat: latitudeField,
    destLng: longitudeField,
  }),
};

export const checkPharmacyStockSchema = {
  params: idParam,
  body: z
    .object({
      items: z
        .array(
          z.object({
            medicineId: positiveInt('medicineId'),
            quantity: positiveInt('quantity'),
          }),
        )
        .min(1)
        .max(50)
        .optional(),
    })
    .default({}),
};

const pharmacyBody = z.object({
  pharmacyName: textField('Tên nhà thuốc', 2, 200),
  address: textField('Địa chỉ', 5, 500),
  province: textField('Tỉnh/Thành phố', 2, 120),
  district: textField('Quận/Huyện', 2, 120),
  phone: z
    .string({ message: 'Số điện thoại là bắt buộc' })
    .trim()
    .regex(phoneRegex, 'Số điện thoại không hợp lệ (8-25 ký tự số)'),
  latitude: latitudeField,
  longitude: longitudeField,
  openingHours: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(3, 'Giờ mở cửa tối thiểu 3 ký tự').max(120).default('07:00 - 22:00'),
  ),
  isActive: z.boolean().default(true),
});

export const createPharmacySchema = { body: pharmacyBody };
export const updatePharmacySchema = { params: idParam, body: pharmacyBody };
export const setPharmacyStatusSchema = {
  params: idParam,
  body: z.object({ isActive: z.boolean({ message: 'isActive phải là true hoặc false' }) }),
};
