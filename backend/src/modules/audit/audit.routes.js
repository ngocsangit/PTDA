import { Router } from 'express';
import { auditController } from './audit.controller.js';
import { listAuditLogsSchema } from './audit.schema.js';
import { auth } from '../../common/middlewares/auth.js';
import { authorize } from '../../common/middlewares/authorize.js';
import { validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../common/constants/roles.js';

const router = Router();

/**
 * @openapi
 * /admin/audit-logs:
 *   get:
 *     tags: [Audit]
 *     summary: Xem nhật ký thao tác (ADMIN)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: userId, schema: { type: integer } }
 *       - { in: query, name: action, schema: { type: string }, example: UPDATE_MEDICINE_PRICE }
 *       - { in: query, name: targetType, schema: { type: string }, example: thuoc }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *       - { $ref: '#/components/parameters/Page' }
 *       - { $ref: '#/components/parameters/Limit' }
 *     responses:
 *       200: { description: Danh sách nhật ký (mới nhất trước) }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */
router.get('/admin/audit-logs', auth, authorize(ROLES.ADMIN), validate(listAuditLogsSchema), auditController.list);

export default router;
