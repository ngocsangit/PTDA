import { Router } from 'express';
import { prescriptionController } from './prescription.controller.js';
import {
  listAdminPrescriptionsSchema,
  prescriptionIdSchema,
  rejectPrescriptionSchema,
  uploadPrescriptionSchema,
} from './prescription.schema.js';
import { uploadPrescriptionImage } from '../../config/upload.js';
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
 * /orders/{id}/prescription:
 *   post:
 *     tags: [Prescriptions]
 *     summary: Tải ảnh đơn thuốc cho đơn có thuốc kê đơn (JPG/PNG, tối đa 5MB) (CUSTOMER, US08)
 *     description: Ảnh được lưu ngoài thư mục công khai (storage/prescriptions). Cho phép tải lại nếu ảnh trước bị từ chối hoặc đang chờ duyệt.
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image: { type: string, format: binary }
 *     responses:
 *       201: { description: Đã tải ảnh đơn thuốc, trạng thái PENDING_REVIEW }
 *       400: { description: Sai định dạng/dung lượng hoặc đơn không cần đơn thuốc }
 *       404: { description: Không tìm thấy đơn hàng }
 *       409: { description: Đơn thuốc đã được duyệt }
 * /prescriptions/{id}/image:
 *   get:
 *     tags: [Prescriptions]
 *     summary: Xem ảnh đơn thuốc có kiểm tra quyền (chủ đơn hoặc ADMIN, US08, SC08)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Dữ liệu ảnh nhị phân (image/jpeg hoặc image/png) }
 *       404: { description: Không tìm thấy hoặc không có quyền xem ảnh }
 */
// Kiểm tra xác thực, quyền và id hợp lệ TRƯỚC khi multer ghi file xuống đĩa.
router.post(
  '/orders/:id/prescription',
  ...customerOnly,
  validate(uploadPrescriptionSchema),
  uploadPrescriptionImage,
  auditLogger('UPLOAD_PRESCRIPTION', 'don_thuoc'),
  prescriptionController.upload,
);
router.get(
  '/prescriptions/:id/image',
  auth,
  authorize(ROLES.CUSTOMER, ROLES.ADMIN),
  validate(prescriptionIdSchema),
  prescriptionController.getImage,
);

/**
 * @openapi
 * /admin/prescriptions:
 *   get:
 *     tags: [Admin - Prescriptions]
 *     summary: Danh sách ảnh đơn thuốc cần duyệt và đã xử lý (ADMIN, US08)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [PENDING_REVIEW, APPROVED, REJECTED] } }
 *       - { in: query, name: keyword, schema: { type: string } }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *       - { $ref: '#/components/parameters/Page' }
 *       - { $ref: '#/components/parameters/Limit' }
 *     responses:
 *       200: { description: "data: { items, pagination }" }
 * /admin/prescriptions/{id}:
 *   get:
 *     tags: [Admin - Prescriptions]
 *     summary: Chi tiết đơn thuốc kèm danh sách thuốc trong đơn (ADMIN, US08)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Chi tiết đơn thuốc }
 *       404: { description: Không tìm thấy }
 * /admin/prescriptions/{id}/approve:
 *   patch:
 *     tags: [Admin - Prescriptions]
 *     summary: Duyệt ảnh đơn thuốc (ADMIN, US08)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Đã duyệt đơn thuốc (APPROVED) }
 *       404: { description: Không tìm thấy }
 *       409: { description: Đơn thuốc đã được xử lý trước đó }
 * /admin/prescriptions/{id}/reject:
 *   patch:
 *     tags: [Admin - Prescriptions]
 *     summary: Từ chối ảnh đơn thuốc kèm lý do (ADMIN, US08)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reason]
 *             properties:
 *               reason: { type: string, example: Ảnh bị mờ, không đọc rõ chữ ký bác sĩ và tên thuốc }
 *     responses:
 *       200: { description: Đã từ chối đơn thuốc (REJECTED) }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       404: { description: Không tìm thấy }
 *       409: { description: Đơn thuốc đã được xử lý trước đó }
 */
router.get(
  '/admin/prescriptions',
  ...adminOnly,
  validate(listAdminPrescriptionsSchema),
  prescriptionController.listAdmin,
);
router.get('/admin/prescriptions/:id', ...adminOnly, validate(prescriptionIdSchema), prescriptionController.getAdminById);
router.patch(
  '/admin/prescriptions/:id/approve',
  ...adminOnly,
  validate(prescriptionIdSchema),
  prescriptionController.approve,
);
router.patch(
  '/admin/prescriptions/:id/reject',
  ...adminOnly,
  validate(rejectPrescriptionSchema),
  prescriptionController.reject,
);

export default router;