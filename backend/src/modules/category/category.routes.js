import { Router } from 'express';
import { categoryController } from './category.controller.js';
import {
  createCategorySchema,
  listAdminCategoriesSchema,
  setCategoryVisibilitySchema,
  updateCategorySchema,
} from './category.schema.js';
import { auth } from '../../common/middlewares/auth.js';
import { auditLogger } from '../../common/middlewares/auditLogger.js';
import { authorize } from '../../common/middlewares/authorize.js';
import { validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../common/constants/roles.js';

const router = Router();
const adminOnly = [auth, authorize(ROLES.ADMIN)];

/**
 * @openapi
 * /categories:
 *   get:
 *     tags: [Categories]
 *     summary: Danh sách nhóm thuốc đang hiển thị (công khai, US02)
 *     responses:
 *       200: { description: Danh sách nhóm thuốc }
 */
router.get('/categories', categoryController.listPublic);

/**
 * @openapi
 * /admin/categories:
 *   get:
 *     tags: [Admin - Categories]
 *     summary: Danh sách nhóm thuốc gồm cả nhóm đã ẩn (ADMIN, US04)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: keyword, schema: { type: string } }
 *       - { in: query, name: isVisible, schema: { type: boolean } }
 *     responses:
 *       200: { description: Danh sách nhóm thuốc kèm số thuốc }
 *   post:
 *     tags: [Admin - Categories]
 *     summary: Thêm nhóm thuốc (ADMIN, US04)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, name]
 *             properties:
 *               code: { type: string, example: VITAMIN }
 *               name: { type: string, example: Vitamin và khoáng chất }
 *               description: { type: string }
 *               isVisible: { type: boolean, default: true }
 *     responses:
 *       201: { description: Đã thêm }
 *       409: { description: Mã nhóm đã tồn tại }
 * /admin/categories/{id}:
 *   put:
 *     tags: [Admin - Categories]
 *     summary: Sửa nhóm thuốc (ADMIN, US04)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Đã cập nhật }
 *       404: { description: Không tìm thấy }
 * /admin/categories/{id}/visibility:
 *   patch:
 *     tags: [Admin - Categories]
 *     summary: Ẩn hoặc hiện nhóm thuốc (ADMIN, US04)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [isVisible], properties: { isVisible: { type: boolean } } }
 *     responses:
 *       200: { description: Đã đổi trạng thái hiển thị }
 */
router.get('/admin/categories', ...adminOnly, validate(listAdminCategoriesSchema), categoryController.listAdmin);
router.post(
  '/admin/categories',
  ...adminOnly,
  validate(createCategorySchema),
  auditLogger('CREATE_CATEGORY', 'nhom_thuoc'),
  categoryController.create,
);
router.put('/admin/categories/:id', ...adminOnly, validate(updateCategorySchema), categoryController.update);
router.patch(
  '/admin/categories/:id/visibility',
  ...adminOnly,
  validate(setCategoryVisibilitySchema),
  categoryController.setVisibility,
);

export default router;
