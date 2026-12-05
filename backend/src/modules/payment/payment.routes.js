import { Router } from 'express';
import { paymentController } from './payment.controller.js';
import { createPaymentSchema, paymentCallbackSchema, paymentOrderIdSchema } from './payment.schema.js';
import { auth } from '../../common/middlewares/auth.js';
import { auditLogger } from '../../common/middlewares/auditLogger.js';
import { authorize } from '../../common/middlewares/authorize.js';
import { validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../common/constants/roles.js';

const router = Router();
const customerOnly = [auth, authorize(ROLES.CUSTOMER)];

/**
 * @openapi
 * /payments:
 *   post:
 *     tags: [Payments]
 *     summary: Khởi tạo thanh toán cho đơn hàng (CUSTOMER, US07)
 *     description: Hỗ trợ COD, BANK_TRANSFER và E_WALLET (môi trường thử nghiệm sandbox). Số tiền tự lấy từ đơn hàng.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId, method]
 *             properties:
 *               orderId: { type: integer, example: 12 }
 *               method: { type: string, enum: [COD, BANK_TRANSFER, E_WALLET], example: E_WALLET }
 *     responses:
 *       201: { description: Đã tạo giao dịch thanh toán ở trạng thái UNPAID }
 *       400: { description: Đơn hàng đã hủy/hoàn tất hoặc dữ liệu sai }
 *       404: { description: Không tìm thấy đơn hàng }
 *       409: { description: Đơn hàng đã được thanh toán }
 * /payments/callback:
 *   post:
 *     tags: [Payments]
 *     summary: Nhận kết quả thanh toán thử nghiệm và cập nhật trạng thái đơn (CUSTOMER/ADMIN, US07)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [transactionCode, status]
 *             properties:
 *               transactionCode: { type: string, example: SBX-EW-20261205-A1B2C3 }
 *               status: { type: string, enum: [PAID, FAILED], example: PAID }
 *               gatewayResponse: { type: string, example: 00 - Giao dịch sandbox thành công }
 *     responses:
 *       200: { description: Đã cập nhật kết quả thanh toán cho giao dịch và đơn hàng }
 *       400: { description: Giao dịch COD hoặc đơn hàng đã hủy }
 *       404: { description: Không tìm thấy giao dịch }
 *       409: { description: Giao dịch đã được xử lý trước đó }
 * /payments/{orderId}:
 *   get:
 *     tags: [Payments]
 *     summary: Xem trạng thái và lịch sử thanh toán của đơn hàng (chủ đơn hoặc ADMIN, US07)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: orderId, required: true, schema: { type: integer, minimum: 1 } }
 *     responses:
 *       200: { description: Thông tin thanh toán của đơn hàng }
 *       404: { description: Không tìm thấy đơn hàng hoặc không có quyền xem }
 */
router.post(
  '/payments',
  ...customerOnly,
  validate(createPaymentSchema),
  auditLogger('CREATE_PAYMENT', 'thanh_toan'),
  paymentController.create,
);
router.post(
  '/payments/callback',
  auth,
  authorize(ROLES.CUSTOMER, ROLES.ADMIN),
  validate(paymentCallbackSchema),
  paymentController.callback,
);
router.get(
  '/payments/:orderId',
  auth,
  authorize(ROLES.CUSTOMER, ROLES.ADMIN),
  validate(paymentOrderIdSchema),
  paymentController.getByOrderId,
);

export default router;