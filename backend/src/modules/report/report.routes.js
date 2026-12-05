import { Router } from 'express';
import { reportController } from './report.controller.js';
import { revenueReportSchema, topMedicinesReportSchema } from './report.schema.js';
import { auth } from '../../common/middlewares/auth.js';
import { authorize } from '../../common/middlewares/authorize.js';
import { validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../common/constants/roles.js';

const router = Router();
const adminOnly = [auth, authorize(ROLES.ADMIN)];

/**
 * @openapi
 * /admin/reports/revenue:
 *   get:
 *     tags: [Admin - Reports]
 *     summary: Báo cáo doanh thu theo ngày, tuần hoặc tháng (chỉ tính đơn COMPLETED) (ADMIN, US15)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: groupBy, schema: { type: string, enum: [day, week, month], default: day } }
 *       - { in: query, name: from, schema: { type: string, format: date }, example: "2026-11-01" }
 *       - { in: query, name: to, schema: { type: string, format: date }, example: "2026-12-31" }
 *     responses:
 *       200: { description: "data: { groupBy, from, to, summary, items }" }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 * /admin/reports/top-medicines:
 *   get:
 *     tags: [Admin - Reports]
 *     summary: Danh sách thuốc bán chạy nhất từ đơn COMPLETED (ADMIN, US15)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 50, default: 10 } }
 *     responses:
 *       200: { description: "data: { from, to, limit, items }" }
 *       400: { $ref: '#/components/responses/ValidationError' }
 * /admin/dashboard:
 *   get:
 *     tags: [Admin - Reports]
 *     summary: Số liệu tổng quan cho bảng điều khiển quản trị (ADMIN, US15)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Doanh thu, đơn theo trạng thái, đơn thuốc chờ duyệt, cảnh báo tồn kho, top thuốc bán chạy và đơn gần đây }
 */
router.get(
  '/admin/reports/revenue',
  ...adminOnly,
  validate(revenueReportSchema),
  reportController.getRevenueReport,
);
router.get(
  '/admin/reports/top-medicines',
  ...adminOnly,
  validate(topMedicinesReportSchema),
  reportController.getTopMedicines,
);
router.get('/admin/dashboard', ...adminOnly, reportController.getDashboard);

export default router;