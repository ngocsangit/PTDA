import { Router } from 'express';
import { consultationController } from './consultation.controller.js';
import {
  answerQuestionSchema,
  createQuestionSchema,
  listAdminQuestionsSchema,
  listMyQuestionsSchema,
  questionIdSchema,
} from './consultation.schema.js';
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
 * /questions:
 *   post:
 *     tags: [Consultation]
 *     summary: Gửi câu hỏi tư vấn (CUSTOMER, US13)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [content]
 *             properties:
 *               content: { type: string, example: Tôi có thể uống Paracetamol cùng lúc với thuốc ho không? }
 *               medicineId: { type: integer, nullable: true, example: 1 }
 *     responses:
 *       201: { description: Đã gửi, trạng thái WAITING }
 *       400: { $ref: '#/components/responses/ValidationError' }
 * /questions/my:
 *   get:
 *     tags: [Consultation]
 *     summary: Câu hỏi của tôi (CUSTOMER, US13)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Page' }, { $ref: '#/components/parameters/Limit' }]
 *     responses:
 *       200: { description: Danh sách câu hỏi kèm câu trả lời }
 * /questions/{id}:
 *   get:
 *     tags: [Consultation]
 *     summary: Chi tiết một câu hỏi (chủ câu hỏi hoặc ADMIN)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     responses:
 *       200: { description: Chi tiết }
 *       404: { description: Không tìm thấy hoặc không phải câu hỏi của bạn }
 */
router.post('/questions', ...customerOnly, validate(createQuestionSchema), consultationController.createQuestion);
router.get('/questions/my', ...customerOnly, validate(listMyQuestionsSchema), consultationController.listMine);
router.get('/questions/:id', auth, validate(questionIdSchema), consultationController.getById);

/**
 * @openapi
 * /admin/questions:
 *   get:
 *     tags: [Admin - Consultation]
 *     summary: Danh sách câu hỏi của mọi khách hàng (ADMIN, US13)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [WAITING, ANSWERED] } }
 *       - { in: query, name: keyword, schema: { type: string } }
 *       - { in: query, name: medicineId, schema: { type: integer } }
 *       - { $ref: '#/components/parameters/Page' }
 *       - { $ref: '#/components/parameters/Limit' }
 *     responses:
 *       200: { description: Danh sách câu hỏi }
 * /admin/questions/{id}/answers:
 *   post:
 *     tags: [Admin - Consultation]
 *     summary: Trả lời câu hỏi (ADMIN, US13)
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ $ref: '#/components/parameters/Id' }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [content], properties: { content: { type: string } } }
 *     responses:
 *       201: { description: Đã trả lời, câu hỏi chuyển sang ANSWERED }
 *       404: { description: Không tìm thấy câu hỏi }
 */
router.get('/admin/questions', ...adminOnly, validate(listAdminQuestionsSchema), consultationController.listAdmin);
router.post(
  '/admin/questions/:id/answers',
  ...adminOnly,
  validate(answerQuestionSchema),
  auditLogger('ANSWER_QUESTION', 'cau_hoi'),
  consultationController.answer,
);

export default router;
