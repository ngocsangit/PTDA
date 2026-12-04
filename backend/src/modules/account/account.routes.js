import { Router } from 'express';
import { accountController } from './account.controller.js';
import {
  changePasswordSchema,
  customerIdSchema,
  listCustomersSchema,
  lockCustomerSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from './account.schema.js';
import { auth } from '../../common/middlewares/auth.js';
import { authorize } from '../../common/middlewares/authorize.js';
import { validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../common/constants/roles.js';

const router = Router();
const adminOnly = [auth, authorize(ROLES.ADMIN)];
const customerOnly = [auth, authorize(ROLES.CUSTOMER)];

/**
 * @openapi
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Đăng ký tài khoản khách hàng (US01)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName, email, password]
 *             properties:
 *               fullName: { type: string, example: Nguyễn Văn B }
 *               email: { type: string, example: b.nguyen@gmail.com }
 *               phone: { type: string, example: "0987654321" }
 *               password: { type: string, example: Matkhau@123 }
 *     responses:
 *       201: { description: Đăng ký thành công }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       409: { description: Email hoặc số điện thoại đã tồn tại }
 */
router.post('/auth/register', validate(registerSchema), accountController.register);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Đăng nhập, nhận JWT (US01)
 *     description: Sai mật khẩu 5 lần liên tiếp thì khóa tạm 15 phút.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: admin@pharmacity.vn }
 *               password: { type: string, example: Admin@123 }
 *     responses:
 *       200: { description: "data: { token, tokenType, expiresIn, user }" }
 *       401: { description: Sai email hoặc mật khẩu }
 *       403: { description: Tài khoản bị khóa }
 */
router.post('/auth/login', validate(loginSchema), accountController.login);

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Đăng xuất, thu hồi token hiện tại (US01)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Đăng xuất thành công }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.post('/auth/logout', auth, accountController.logout);

/**
 * @openapi
 * /customers/me:
 *   get:
 *     tags: [Profile]
 *     summary: Xem hồ sơ cá nhân (US14)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Hồ sơ }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *   put:
 *     tags: [Profile]
 *     summary: Cập nhật hồ sơ, không đổi được email (US14)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName]
 *             properties:
 *               fullName: { type: string, example: Nguyễn Văn An }
 *               phone: { type: string, nullable: true, example: "0912345601" }
 *     responses:
 *       200: { description: Cập nhật thành công }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       409: { description: Số điện thoại đã được dùng }
 */
router.get('/customers/me', ...customerOnly, accountController.getMe);
router.put('/customers/me', ...customerOnly, validate(updateProfileSchema), accountController.updateMe);

/**
 * @openapi
 * /accounts/me/password:
 *   patch:
 *     tags: [Profile]
 *     summary: Đổi mật khẩu (US14)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword: { type: string }
 *     responses:
 *       200: { description: Đổi mật khẩu thành công }
 *       400: { description: Sai mật khẩu hiện tại hoặc mật khẩu mới không hợp lệ }
 */
router.patch('/accounts/me/password', auth, validate(changePasswordSchema), accountController.changePassword);

/**
 * @openapi
 * /admin/customers:
 *   get:
 *     tags: [Admin - Customers]
 *     summary: Danh sách khách hàng (ADMIN)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: keyword, schema: { type: string } }
 *       - { in: query, name: status, schema: { type: string, enum: [ACTIVE, LOCKED] } }
 *       - { $ref: '#/components/parameters/Page' }
 *       - { $ref: '#/components/parameters/Limit' }
 *     responses:
 *       200: { description: Danh sách khách hàng }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */
router.get('/admin/customers', ...adminOnly, validate(listCustomersSchema), accountController.listCustomers);

/**
 * @openapi
 * /admin/customers/{id}/lock:
 *   patch:
 *     tags: [Admin - Customers]
 *     summary: Khóa tài khoản khách hàng (ADMIN)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema: { type: object, properties: { reason: { type: string } } }
 *     responses:
 *       200: { description: Đã khóa }
 *       404: { description: Không tìm thấy khách hàng }
 *       409: { description: Đã bị khóa trước đó }
 * /admin/customers/{id}/unlock:
 *   patch:
 *     tags: [Admin - Customers]
 *     summary: Mở khóa tài khoản khách hàng (ADMIN)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Đã mở khóa }
 *       409: { description: Tài khoản không bị khóa }
 */
router.patch('/admin/customers/:id/lock', ...adminOnly, validate(lockCustomerSchema), accountController.lockCustomer);
router.patch('/admin/customers/:id/unlock', ...adminOnly, validate(customerIdSchema), accountController.unlockCustomer);

export default router;
