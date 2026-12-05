import { Router } from 'express';
import { inventoryController } from './inventory.controller.js';
import {
  alertsSchema,
  createBatchSchema,
  listBatchesSchema,
  updateBatchStockSchema,
} from './inventory.schema.js';
import { auth } from '../../common/middlewares/auth.js';
import { auditLogger } from '../../common/middlewares/auditLogger.js';
import { authorize } from '../../common/middlewares/authorize.js';
import { validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../common/constants/roles.js';

const router = Router();
const adminOnly = [auth, authorize(ROLES.ADMIN)];

/**
 * @openapi
 * /admin/inventory/batches:
 *   get:
 *     tags: [Admin - Inventory]
 *     summary: Danh sách lô thuốc, hạn dùng gần nhất trước (ADMIN, US11)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: medicineId, schema: { type: integer } }
 *       - { in: query, name: keyword, schema: { type: string } }
 *       - { in: query, name: status, schema: { type: string, enum: [VALID, EXPIRING_SOON, EXPIRED, EMPTY] } }
 *       - { $ref: '#/components/parameters/Page' }
 *       - { $ref: '#/components/parameters/Limit' }
 *     responses:
 *       200: { description: Danh sách lô }
 *   post:
 *     tags: [Admin - Inventory]
 *     summary: Nhập kho theo lô (ADMIN, US11)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [medicineId, batchNumber, expiryDate, quantity]
 *             properties:
 *               medicineId: { type: integer, example: 1 }
 *               batchNumber: { type: string, example: LOT2027-001 }
 *               expiryDate: { type: string, format: date, example: "2028-06-30" }
 *               quantity: { type: integer, example: 100 }
 *               importPrice: { type: integer, example: 30000 }
 *               notes: { type: string }
 *     responses:
 *       201: { description: Đã nhập kho }
 *       400: { description: Hạn dùng không hợp lệ hoặc dữ liệu sai }
 *       404: { description: Không tìm thấy thuốc }
 *       409: { description: Số lô đã tồn tại }
 * /admin/inventory/alerts:
 *   get:
 *     tags: [Admin - Inventory]
 *     summary: Cảnh báo lô hết hạn, sắp hết hạn và thuốc tồn thấp (ADMIN, US11)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: days, description: Ngưỡng "sắp hết hạn" (mặc định 90 ngày), schema: { type: integer, default: 90 } }
 *     responses:
 *       200: { description: "data: { expired, expiringSoon, lowStock }" }
 */
router.get('/admin/inventory/batches', ...adminOnly, validate(listBatchesSchema), inventoryController.listBatches);
router.post(
  '/admin/inventory/batches',
  ...adminOnly,
  validate(createBatchSchema),
  auditLogger('IMPORT_BATCH', 'lo_thuoc'),
  inventoryController.createBatch,
);
router.patch(
  '/admin/inventory/batches/:id',
  ...adminOnly,
  validate(updateBatchStockSchema),
  inventoryController.updateBatchStock,
);
router.get('/admin/inventory/alerts', ...adminOnly, validate(alertsSchema), inventoryController.getAlerts);

export default router;
