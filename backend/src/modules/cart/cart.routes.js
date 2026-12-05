import { Router } from 'express';
import { cartController } from './cart.controller.js';
import { addCartItemSchema, cartItemIdSchema, updateCartItemSchema } from './cart.schema.js';
import { auth } from '../../common/middlewares/auth.js';
import { authorize } from '../../common/middlewares/authorize.js';
import { validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../common/constants/roles.js';

const router = Router();
const customerOnly = [auth, authorize(ROLES.CUSTOMER)];

/**
 * @openapi
 * /cart:
 *   get:
 *     tags: [Cart]
 *     summary: Xem giỏ hàng hiện tại (CUSTOMER, US05)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Thông tin giỏ hàng kèm danh sách thuốc và tổng tạm tính }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 * /cart/items:
 *   post:
 *     tags: [Cart]
 *     summary: Thêm thuốc vào giỏ hàng (CUSTOMER, US05)
 *     description: Nếu thuốc đã có trong giỏ thì cộng dồn số lượng. Tổng số lượng mỗi thuốc tối đa 10 và không vượt tồn kho khả dụng.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [medicineId]
 *             properties:
 *               medicineId: { type: integer, example: 1 }
 *               quantity: { type: integer, minimum: 1, maximum: 10, default: 1, example: 2 }
 *     responses:
 *       201: { description: Đã thêm vào giỏ, trả về giỏ hàng mới nhất }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       404: { description: Thuốc không tồn tại hoặc đã ẩn }
 *       409: { description: Thuốc hết hàng hoặc không đủ tồn kho }
 * /cart/items/{id}:
 *   patch:
 *     tags: [Cart]
 *     summary: Đổi số lượng một thuốc trong giỏ (1-10) (CUSTOMER, US05)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [quantity]
 *             properties:
 *               quantity: { type: integer, minimum: 1, maximum: 10, example: 3 }
 *     responses:
 *       200: { description: Đã cập nhật số lượng, trả về giỏ hàng mới nhất }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       404: { description: Không tìm thấy sản phẩm trong giỏ hàng }
 *       409: { description: Không đủ tồn kho }
 *   delete:
 *     tags: [Cart]
 *     summary: Xóa một sản phẩm khỏi giỏ hàng (CUSTOMER, US05)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       204: { description: Đã xóa khỏi giỏ hàng }
 *       404: { description: Không tìm thấy sản phẩm trong giỏ hàng }
 */
router.get('/cart', ...customerOnly, cartController.getMyCart);
router.post('/cart/items', ...customerOnly, validate(addCartItemSchema), cartController.addItem);
router.patch('/cart/items/:id', ...customerOnly, validate(updateCartItemSchema), cartController.updateItemQuantity);
router.delete('/cart/items/:id', ...customerOnly, validate(cartItemIdSchema), cartController.removeItem);

export default router;