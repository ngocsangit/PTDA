import { Router } from 'express';
import { medicineController } from './medicine.controller.js';
import {
  createMedicineSchema,
  listAdminMedicinesSchema,
  listMedicinesSchema,
  medicineIdSchema,
  setMedicineVisibilitySchema,
  updateMedicineSchema,
} from './medicine.schema.js';
import { uploadMedicineImage } from '../../config/upload.js';
import { auth } from '../../common/middlewares/auth.js';
import { auditLogger } from '../../common/middlewares/auditLogger.js';
import { authorize } from '../../common/middlewares/authorize.js';
import { validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../common/constants/roles.js';

const router = Router();
const adminOnly = [auth, authorize(ROLES.ADMIN)];

/**
 * @openapi
 * /medicines:
 *   get:
 *     tags: [Medicines]
 *     summary: Danh sách thuốc, tìm kiếm, lọc, phân trang (công khai, US02, US03)
 *     description: Từ khóa so khớp cả có dấu và không dấu (tên thuốc, hoạt chất, mã thuốc). Thuốc/nhóm đã ẩn không xuất hiện.
 *     parameters:
 *       - { in: query, name: keyword, schema: { type: string }, example: paracetamol }
 *       - { in: query, name: categoryId, schema: { type: integer } }
 *       - { in: query, name: brandId, schema: { type: integer } }
 *       - { in: query, name: minPrice, schema: { type: integer } }
 *       - { in: query, name: maxPrice, schema: { type: integer } }
 *       - { in: query, name: isPrescription, schema: { type: boolean } }
 *       - { in: query, name: inStock, schema: { type: boolean } }
 *       - { in: query, name: sort, schema: { type: string, enum: [newest, price_asc, price_desc, name_asc], default: newest } }
 *       - { $ref: '#/components/parameters/Page' }
 *       - { in: query, name: limit, schema: { type: integer, default: 12, maximum: 100 } }
 *     responses:
 *       200: { description: "data: { items, pagination }" }
 *       400: { $ref: '#/components/responses/ValidationError' }
 * /medicines/{id}:
 *   get:
 *     tags: [Medicines]
 *     summary: Chi tiết thuốc (công khai, US02)
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Chi tiết thuốc }
 *       404: { description: Không tìm thấy hoặc thuốc đã ẩn }
 * /brands:
 *   get:
 *     tags: [Medicines]
 *     summary: Danh sách thương hiệu đang hoạt động (công khai, US03)
 *     responses:
 *       200: { description: Danh sách thương hiệu }
 */
router.get('/medicines', validate(listMedicinesSchema), medicineController.listPublic);
router.get('/medicines/:id', validate(medicineIdSchema), medicineController.getPublicDetail);
router.get('/brands', medicineController.listBrands);

/**
 * @openapi
 * /admin/medicines:
 *   get:
 *     tags: [Admin - Medicines]
 *     summary: Danh sách thuốc gồm cả thuốc đã ẩn (ADMIN, US04)
 *     security: [{ bearerAuth: [] }]
 *     description: Nhận các bộ lọc như GET /medicines, thêm isHidden.
 *     parameters:
 *       - { in: query, name: keyword, schema: { type: string } }
 *       - { in: query, name: isHidden, schema: { type: boolean } }
 *       - { $ref: '#/components/parameters/Page' }
 *       - { $ref: '#/components/parameters/Limit' }
 *     responses:
 *       200: { description: Danh sách thuốc }
 *   post:
 *     tags: [Admin - Medicines]
 *     summary: Thêm thuốc (ADMIN, US04)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, name, activeIngredient, categoryId, brandId, price, unit, ingredients, usage, dosage]
 *             properties:
 *               code: { type: string, example: TH999 }
 *               name: { type: string, example: Thuốc thử nghiệm 500mg }
 *               activeIngredient: { type: string, example: Paracetamol }
 *               categoryId: { type: integer, example: 1 }
 *               brandId: { type: integer, example: 1 }
 *               price: { type: integer, example: 25000 }
 *               unit: { type: string, example: Hộp }
 *               ingredients: { type: string }
 *               usage: { type: string }
 *               dosage: { type: string }
 *               notes: { type: string }
 *               isPrescription: { type: boolean }
 *               minStockLevel: { type: integer, example: 10 }
 *     responses:
 *       201: { description: Đã thêm }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       409: { description: Mã thuốc đã tồn tại }
 * /admin/medicines/{id}:
 *   get:
 *     tags: [Admin - Medicines]
 *     summary: Chi tiết thuốc cho ADMIN (ADMIN)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Chi tiết }
 *       404: { description: Không tìm thấy }
 *   put:
 *     tags: [Admin - Medicines]
 *     summary: Sửa thuốc, gửi đủ các trường như khi thêm (ADMIN, US04)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Đã cập nhật (đổi giá được ghi nhật ký riêng) }
 * /admin/medicines/{id}/visibility:
 *   patch:
 *     tags: [Admin - Medicines]
 *     summary: Ẩn hoặc hiện thuốc (ADMIN, US04)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [isHidden], properties: { isHidden: { type: boolean } } }
 *     responses:
 *       200: { description: Đã đổi trạng thái }
 * /admin/medicines/{id}/image:
 *   post:
 *     tags: [Admin - Medicines]
 *     summary: Tải ảnh thuốc (JPG/PNG/WEBP, tối đa 2MB) (ADMIN)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image: { type: string, format: binary }
 *     responses:
 *       200: { description: "Đã tải, imageUrl dạng /uploads/medicines/<tên>" }
 *       400: { description: Sai định dạng hoặc quá dung lượng }
 */
router.get('/admin/medicines', ...adminOnly, validate(listAdminMedicinesSchema), medicineController.listAdmin);
router.post(
  '/admin/medicines',
  ...adminOnly,
  validate(createMedicineSchema),
  auditLogger('CREATE_MEDICINE', 'thuoc'),
  medicineController.create,
);
router.get('/admin/medicines/:id', ...adminOnly, validate(medicineIdSchema), medicineController.getAdminDetail);
router.put('/admin/medicines/:id', ...adminOnly, validate(updateMedicineSchema), medicineController.update);
router.patch(
  '/admin/medicines/:id/visibility',
  ...adminOnly,
  validate(setMedicineVisibilitySchema),
  medicineController.setVisibility,
);
// Thứ tự: xác thực + phân quyền TRƯỚC khi nhận file, tránh người lạ ghi file lên đĩa.
router.post(
  '/admin/medicines/:id/image',
  ...adminOnly,
  uploadMedicineImage,
  validate(medicineIdSchema),
  medicineController.updateImage,
);

export default router;
