import { z } from 'zod';
import { dateOnly, emptyToUndefined, optionalPositiveInt, paginationQuery } from '../../common/utils/zodHelpers.js';

export const listAuditLogsSchema = {
  query: z
    .object({
      userId: optionalPositiveInt('userId'),
      action: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
      targetType: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
      from: z.preprocess(emptyToUndefined, dateOnly.optional()),
      to: z.preprocess(emptyToUndefined, dateOnly.optional()),
      ...paginationQuery(20),
    })
    .refine((q) => !q.from || !q.to || q.from <= q.to, {
      message: '"from" phải nhỏ hơn hoặc bằng "to"',
      path: ['from'],
    }),
};
