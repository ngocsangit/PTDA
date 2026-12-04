import { consultationRepository } from './consultation.repository.js';
import { toQuestionResponse } from './consultation.mapper.js';
import { withTransaction } from '../../config/db.js';
import { AppError } from '../../common/utils/AppError.js';
import { paginated, toSkipTake } from '../../common/utils/pagination.js';
import { QUESTION_STATUS } from '../../common/constants/questionStatus.js';
import { ROLES } from '../../common/constants/roles.js';

const questionNotFound = () => new AppError(404, 'QUESTION_NOT_FOUND', 'Không tìm thấy câu hỏi');

export const consultationService = {
  /** US13: Khách hàng gửi câu hỏi (có thể gắn với một thuốc). Trạng thái ban đầu: WAITING. */
  async createQuestion(user, { content, medicineId }) {
    if (medicineId && !(await consultationRepository.findMedicineById(medicineId))) {
      throw new AppError(400, 'MEDICINE_NOT_FOUND', 'Thuốc được chọn không tồn tại');
    }
    const question = await consultationRepository.createQuestion({
      userId: user.accountId,
      medicineId: medicineId ?? null,
      content,
      status: QUESTION_STATUS.WAITING,
    });
    return toQuestionResponse(question);
  },

  /** US13: Lịch sử câu hỏi của chính mình. */
  async listMine(user, query) {
    const paging = toSkipTake(query);
    const [rows, total] = await consultationRepository.findQuestionsWithCount({
      where: { userId: user.accountId },
      skip: paging.skip,
      take: paging.take,
    });
    return paginated(rows.map(toQuestionResponse), paging, total);
  },

  /** Xem một câu hỏi: chủ câu hỏi hoặc ADMIN. Câu hỏi của người khác trả 404 (SC06). */
  async getById(user, id) {
    const question = await consultationRepository.findQuestionById(id);
    if (!question || (user.role !== ROLES.ADMIN && question.userId !== user.accountId)) throw questionNotFound();
    return toQuestionResponse(question);
  },

  /** US13: ADMIN xem toàn bộ câu hỏi, lọc theo trạng thái/thuốc/từ khóa. */
  async listAdmin({ status, keyword, medicineId, ...paging }) {
    const page = toSkipTake(paging);
    const where = {};
    if (status) where.status = status;
    if (medicineId) where.medicineId = medicineId;
    if (keyword) where.OR = [{ content: { contains: keyword } }, { user: { fullName: { contains: keyword } } }];

    const [rows, total] = await consultationRepository.findQuestionsWithCount({
      where,
      skip: page.skip,
      take: page.take,
    });
    return paginated(rows.map(toQuestionResponse), page, total);
  },

  /** US13: ADMIN trả lời; câu hỏi chuyển sang ANSWERED. Hai thao tác cùng thành công hoặc cùng hủy. */
  async answer(admin, questionId, { content }) {
    const exists = await consultationRepository.findQuestionById(questionId);
    if (!exists) throw questionNotFound();

    const updated = await withTransaction(async (tx) => {
      await consultationRepository.createAnswer({ questionId, responderId: admin.accountId, content }, tx);
      return consultationRepository.updateQuestionStatus(questionId, QUESTION_STATUS.ANSWERED, tx);
    });
    return toQuestionResponse(updated);
  },
};
