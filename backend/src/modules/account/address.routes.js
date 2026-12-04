import { Router } from 'express';
import { addressController } from './address.controller.js';
import { addressIdSchema, createAddressSchema, updateAddressSchema } from './address.schema.js';
import { auth } from '../../common/middlewares/auth.js';
import { authorize } from '../../common/middlewares/authorize.js';
import { validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../common/constants/roles.js';

const router = Router();
const customerOnly = [auth, authorize(ROLES.CUSTOMER)];

/**
 * @openapi
 * /addresses:
 *   get:
 *     tags: [Addresses]
 *     summary: Danh sách địa chỉ giao hàng của tôi (US06, US14)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Danh sách địa chỉ, địa chỉ mặc định đứng đầu }
 *   post:
 *     tags: [Addresses]
 *     summary: Thêm địa chỉ giao hàng
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [recipientName, phone, streetAddress, city]
 *             properties:
 *               recipientName: { type: string, example: Nguyễn Văn An }
 *               phone: { type: string, example: "0912345601" }
 *               streetAddress: { type: string, example: 12 Trần Duy Hưng }
 *               ward: { type: string }
 *               district: { type: string, example: Cầu Giấy }
 *               city: { type: string, example: Hà Nội }
 *               area: { type: string, enum: [NOI_THANH, NGOAI_THANH, TINH_KHAC] }
 *               isDefault: { type: boolean }
 *     responses:
 *       201: { description: Đã thêm }
 *       400: { $ref: '#/components/responses/ValidationError' }
 * /addresses/{id}:
 *   put:
 *     tags: [Addresses]
 *     summary: Sửa địa chỉ (gửi đủ các trường như khi thêm)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Đã cập nhật }
 *       404: { description: Không tìm thấy hoặc không phải địa chỉ của bạn }
 *   delete:
 *     tags: [Addresses]
 *     summary: Xóa địa chỉ
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       204: { description: Đã xóa }
 *       404: { description: Không tìm thấy }
 * /addresses/{id}/default:
 *   patch:
 *     tags: [Addresses]
 *     summary: Đặt làm địa chỉ mặc định
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Đã đặt mặc định }
 */
router.get('/addresses', ...customerOnly, addressController.list);
router.post('/addresses', ...customerOnly, validate(createAddressSchema), addressController.create);
router.put('/addresses/:id', ...customerOnly, validate(updateAddressSchema), addressController.update);
router.patch('/addresses/:id/default', ...customerOnly, validate(addressIdSchema), addressController.setDefault);
router.delete('/addresses/:id', ...customerOnly, validate(addressIdSchema), addressController.remove);

export default router;
