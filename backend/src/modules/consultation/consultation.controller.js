import { consultationService } from './consultation.service.js';
import { sendCreated, sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

export const consultationController = {
  createQuestion: asyncHandler(async (req, res) => {
    sendCreated(res, await consultationService.createQuestion(req.user, req.body), 'Gửi câu hỏi thành công');
  }),

  listMine: asyncHandler(async (req, res) => {
    sendOk(res, await consultationService.listMine(req.user, req.query), 'Lấy danh sách câu hỏi thành công');
  }),

  getById: asyncHandler(async (req, res) => {
    sendOk(res, await consultationService.getById(req.user, req.params.id), 'Lấy câu hỏi thành công');
  }),

  listAdmin: asyncHandler(async (req, res) => {
    sendOk(res, await consultationService.listAdmin(req.query), 'Lấy danh sách câu hỏi thành công');
  }),

  answer: asyncHandler(async (req, res) => {
    const question = await consultationService.answer(req.user, req.params.id, req.body);
    res.locals.audit = { targetId: question.id, newValue: { answerLength: req.body.content.length } };
    sendCreated(res, question, 'Trả lời câu hỏi thành công');
  }),
};
