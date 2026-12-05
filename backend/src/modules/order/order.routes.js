import { Router } from 'express';
import { orderController } from './order.controller.js';
import {
  cancelOrderSchema,
  createOrderSchema,
  listAdminOrdersSchema,
  listMyOrdersSchema,
  orderIdSchema,
  updateOrderStatusSchema,
} from './order.schema.js';
import { auth } from '../../common/middlewares/auth.js';
import { auditLogger } from '../../common/middlewares/auditLogger.js';
import { authorize } from '../../common/middlewares/authorize.js';
import { validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../common/constants/roles.js';

const router = Router();
const customerOnly = [auth, authorize(ROLES.CUSTOMER)];
const adminOnly = [auth, authorize(ROLES.ADMIN)];

/**
 * @openapi
 * /orders:
 *   post:
 *     tags: [Orders]
 *     summary: Đặt hàng từ giỏ hàng hiện tại (CUSTOMER, US06)
 *     description: Tạo đơn hàng, trừ tồn kho FEFO, ghi nhận lượt mã giảm giá (nếu có) và làm rỗng giỏ hàng trong một transaction.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               deliveryMethod: { type: string, enum: [DELIVERY, PICKUP], default: DELIVERY }
 *               addressId: { type: integer, example: 1, description: Bắt buộc khi deliveryMethod = DELIVERY }
 *               recipientName: { type: string, description: Tùy chọn khi deliveryMethod = PICKUP }
 *               recipientPhone: { type: string, example: "0912345601", description: Tùy chọn khi PICKUP }
 *               pickupLocation: { type: string, example: Nhận tại Nhà thuốc Pharmacity Cầu Giấy }
 *               promotionCode: { type: string, example: PHARMA10 }
 *               notes: { type: string, example: Giao giờ hành chính }
 *     responses:
 *       201: { description: Đặt hàng thành công, trạng thái PENDING }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       404: { description: Không tìm thấy địa chỉ hoặc mã giảm giá }
 *       409: { description: Không đủ tồn kho hoặc mã giảm giá vừa hết lượt }
 * /orders/my:
 *   get:
 *     tags: [Orders]
 *     summary: Lịch sử đơn hàng của tôi (CUSTOMER, US09, US14)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [PENDING, CONFIRMED, PROCESSING, SHIPPING, COMPLETED, CANCELLED] } }
 *       - { $ref: '#/components/parameters/Page' }
 *       - { $ref: '#/components/parameters/Limit' }
 *     responses:
 *       200: { description: "data: { items, pagination }" }
 * /orders/{id}:
 *   get:
 *     tags: [Orders]
 *     summary: Chi tiết một đơn hàng của tôi (CUSTOMER, US09)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Chi tiết đơn hàng }
 *       404: { description: Không tìm thấy đơn hàng hoặc không thuộc tài khoản hiện tại }
 * /orders/{id}/timeline:
 *   get:
 *     tags: [Orders]
 *     summary: Dòng thời gian trạng thái đơn hàng (CUSTOMER, US09)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Dòng thời gian trạng thái }
 *       404: { description: Không tìm thấy đơn hàng }
 * /orders/{id}/cancel:
 *   patch:
 *     tags: [Orders]
 *     summary: Hủy đơn hàng khi đang ở trạng thái PENDING (CUSTOMER, US09, US11)
 *     description: Hoàn tồn kho đúng lô đã xuất và trả lại lượt mã giảm giá nếu đơn có áp mã.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason: { type: string, example: Đổi ý, muốn đặt lại đơn khác }
 *     responses:
 *       200: { description: Đã hủy đơn hàng }
 *       400: { description: Đơn hàng không còn ở trạng thái PENDING }
 *       404: { description: Không tìm thấy đơn hàng }
 * /orders/{id}/reorder:
 *   post:
 *     tags: [Orders]
 *     summary: Mua lại đơn hàng cũ nhanh (CUSTOMER, US16)
 *     description: Thêm thuốc từ đơn cũ vào giỏ hàng với giá hiện hành; thuốc hết hàng hoặc ngừng kinh doanh được liệt kê trong skipped.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: "data: { sourceOrderId, sourceOrderCode, cart, added, skipped }" }
 *       404: { description: Không tìm thấy đơn hàng }
 */
router.post(
  '/orders',
  ...customerOnly,
  validate(createOrderSchema),
  auditLogger('CREATE_ORDER', 'don_hang'),
  orderController.create,
);
router.get('/orders/my', ...customerOnly, validate(listMyOrdersSchema), orderController.listMine);
router.get('/orders/:id', ...customerOnly, validate(orderIdSchema), orderController.getMyOrderById);
router.get('/orders/:id/timeline', ...customerOnly, validate(orderIdSchema), orderController.getMyOrderTimeline);
router.patch('/orders/:id/cancel', ...customerOnly, validate(cancelOrderSchema), orderController.cancelByCustomer);
router.post('/orders/:id/reorder', ...customerOnly, validate(orderIdSchema), orderController.reorder);

/**
 * @openapi
 * /admin/orders:
 *   get:
 *     tags: [Admin - Orders]
 *     summary: Danh sách toàn bộ đơn hàng có lọc và phân trang (ADMIN, US10)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [PENDING, CONFIRMED, PROCESSING, SHIPPING, COMPLETED, CANCELLED] } }
 *       - { in: query, name: paymentStatus, schema: { type: string, enum: [UNPAID, PAID, FAILED] } }
 *       - { in: query, name: deliveryMethod, schema: { type: string, enum: [DELIVERY, PICKUP] } }
 *       - { in: query, name: requiresPrescription, schema: { type: boolean } }
 *       - { in: query, name: keyword, schema: { type: string } }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *       - { $ref: '#/components/parameters/Page' }
 *       - { $ref: '#/components/parameters/Limit' }
 *     responses:
 *       200: { description: "data: { items, pagination }" }
 * /admin/orders/{id}:
 *   get:
 *     tags: [Admin - Orders]
 *     summary: Chi tiết đơn hàng cho Quản trị viên (ADMIN, US10)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Chi tiết đơn hàng đầy đủ }
 *       404: { description: Không tìm thấy đơn hàng }
 * /admin/orders/{id}/status:
 *   patch:
 *     tags: [Admin - Orders]
 *     summary: Cập nhật trạng thái đơn hàng theo đúng thứ tự (ADMIN, US10)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [PENDING, CONFIRMED, PROCESSING, SHIPPING, COMPLETED, CANCELLED] }
 *               note: { type: string, example: Đã kiểm tra và xác nhận đơn }
 *               cancelReason: { type: string, description: Lý do hủy nếu chuyển sang CANCELLED }
 *     responses:
 *       200: { description: Đã cập nhật trạng thái }
 *       400: { description: Chuyển sai thứ tự trạng thái hoặc chưa duyệt đơn thuốc }
 *       404: { description: Không tìm thấy đơn hàng }
 */
router.get('/admin/orders', ...adminOnly, validate(listAdminOrdersSchema), orderController.listAdmin);
router.get('/admin/orders/:id', ...adminOnly, validate(orderIdSchema), orderController.getAdminById);
router.patch(
  '/admin/orders/:id/status',
  ...adminOnly,
  validate(updateOrderStatusSchema),
  orderController.updateStatusByAdmin,
);

export default router;