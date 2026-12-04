import { z } from 'zod';
import { QUESTION_STATUS } from '../../common/constants/questionStatus.js';
import { emptyToUndefined, idParam, optionalPositiveInt, paginationQuery } from '../../common/utils/zodHelpers.js';

export const createQuestionSchema = {
  body: z.object({
    content: z
      .string({ message: 'Nội dung câu hỏi là bắt buộc' })
      .trim()
      .min(10, 'Câu hỏi cần ít nhất 10 ký tự')
      .max(1000, 'Câu hỏi tối đa 1000 ký tự'),
    medicineId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().nullable().optional()),
  }),
};

export const listMyQuestionsSchema = { query: z.object({ ...paginationQuery(10) }) };

export const questionIdSchema = { params: idParam };

export const listAdminQuestionsSchema = {
  query: z.object({
    status: z.preprocess(emptyToUndefined, z.enum(Object.values(QUESTION_STATUS)).optional()),
    keyword: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    medicineId: optionalPositiveInt('medicineId'),
    ...paginationQuery(10),
  }),
};

export const answerQuestionSchema = {
  params: idParam,
  body: z.object({
    content: z
      .string({ message: 'Nội dung trả lời là bắt buộc' })
      .trim()
      .min(5, 'Câu trả lời cần ít nhất 5 ký tự')
      .max(3000, 'Câu trả lời tối đa 3000 ký tự'),
  }),
};
