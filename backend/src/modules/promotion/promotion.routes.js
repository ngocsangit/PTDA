import { Router } from 'express';
import { promotionController } from './promotion.controller.js';
import {
  createPromotionSchema,
  listPromotionsSchema,
  promotionIdSchema,
  setPromotionStatusSchema,
  updatePromotionSchema,
  validatePromotionSchema,
} from './promotion.schema.js';
import { auth } from '../../common/middlewares/auth.js';
import { auditLogger } from '../../common/middlewares/auditLogger.js';
import { authorize } from '../../common/middlewares/authorize.js';
import { validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../common/constants/roles.js';

const router = Router();
const adminOnly = [auth, authorize(ROLES.ADMIN)];

/**
 * @openapi
 * /admin/promotions:
 *   get:
 *     tags: [Admin - Promotions]
 *     summary: Danh sách mã giảm giá (ADMIN, US12)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: keyword, schema: { type: string } }
 *       - { in: query, name: status, schema: { type: string, enum: [ACTIVE, INACTIVE, UPCOMING, EXPIRED] } }
 *       - { $ref: '#/components/parameters/Page' }
 *       - { $ref: '#/components/parameters/Limit' }
 *     responses:
 *       200: { description: Danh sách mã kèm trạng thái tính sẵn }
 *   post:
 *     tags: [Admin - Promotions]
 *     summary: Tạo mã giảm giá (ADMIN, US12)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, campaignName, discountType, discountValue, startDate, endDate, maxUses]
 *             properties:
 *               code: { type: string, example: SALE15 }
 *               campaignName: { type: string, example: Khuyến mãi cuối năm }
 *               discountType: { type: string, enum: [PERCENT, AMOUNT] }
 *               discountValue: { type: integer, example: 15, description: "PERCENT: 1-100; AMOUNT: số tiền VNĐ" }
 *               maxDiscountAmt: { type: integer, example: 60000, description: Chỉ dùng với PERCENT }
 *               minOrderValue: { type: integer, example: 100000 }
 *               startDate: { type: string, format: date-time }
 *               endDate: { type: string, format: date-time }
 *               maxUses: { type: integer, example: 100 }
 *     responses:
 *       201: { description: Đã tạo }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       409: { description: Mã đã tồn tại }
 * /admin/promotions/{id}:
 *   get:
 *     tags: [Admin - Promotions]
 *     summary: Chi tiết mã giảm giá (ADMIN)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Chi tiết }
 *       404: { description: Không tìm thấy }
 *   put:
 *     tags: [Admin - Promotions]
 *     summary: Sửa mã giảm giá, gửi đủ các trường trừ code (ADMIN, US12)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Đã cập nhật }
 * /admin/promotions/{id}/status:
 *   patch:
 *     tags: [Admin - Promotions]
 *     summary: Bật hoặc tắt mã giảm giá (ADMIN, US12)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [isActive], properties: { isActive: { type: boolean } } }
 *     responses:
 *       200: { description: Đã đổi trạng thái }
 */
router.get('/admin/promotions', ...adminOnly, validate(listPromotionsSchema), promotionController.list);
router.post(
  '/admin/promotions',
  ...adminOnly,
  validate(createPromotionSchema),
  auditLogger('CREATE_PROMOTION', 'ma_giam_gia'),
  promotionController.create,
);
router.get('/admin/promotions/:id', ...adminOnly, validate(promotionIdSchema), promotionController.getById);
router.put('/admin/promotions/:id', ...adminOnly, validate(updatePromotionSchema), promotionController.update);
router.patch(
  '/admin/promotions/:id/status',
  ...adminOnly,
  validate(setPromotionStatusSchema),
  promotionController.setActive,
);

/**
 * @openapi
 * /promotions/validate:
 *   post:
 *     tags: [Promotions]
 *     summary: Kiểm tra mã giảm giá và xem trước số tiền giảm (CUSTOMER, US12)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, subtotal]
 *             properties:
 *               code: { type: string, example: PHARMA10 }
 *               subtotal: { type: integer, example: 250000 }
 *     responses:
 *       200: { description: "data: { promotionId, discountAmount, totalAfterDiscount ... }" }
 *       400: { description: "Mã hết hạn / hết lượt / chưa đủ tiền tối thiểu (errorCode riêng)" }
 *       404: { description: Mã không tồn tại }
 */
router.post(
  '/promotions/validate',
  auth,
  authorize(ROLES.CUSTOMER),
  validate(validatePromotionSchema),
  promotionController.validate,
);

export default router;
