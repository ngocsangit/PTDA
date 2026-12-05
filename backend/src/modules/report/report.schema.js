import { z } from 'zod';
import { dateOnly, emptyToUndefined } from '../../common/utils/zodHelpers.js';

export const REVENUE_GROUP_BY = Object.freeze({
  DAY: 'day',
  WEEK: 'week',
  MONTH: 'month',
});

const dateRangeQuery = {
  from: z.preprocess(emptyToUndefined, dateOnly.optional()),
  to: z.preprocess(emptyToUndefined, dateOnly.optional()),
};

const dateRangeRule = (q) => !q.from || !q.to || q.from <= q.to;
const dateRangeError = { message: 'Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc', path: ['from'] };

export const revenueReportSchema = {
  query: z
    .object({
      groupBy: z.preprocess(
        emptyToUndefined,
        z
          .enum(Object.values(REVENUE_GROUP_BY), { message: 'groupBy chỉ chấp nhận day, week hoặc month' })
          .default(REVENUE_GROUP_BY.DAY),
      ),
      ...dateRangeQuery,
    })
    .refine(dateRangeRule, dateRangeError),
};

export const topMedicinesReportSchema = {
  query: z
    .object({
      ...dateRangeQuery,
      limit: z.preprocess(
        emptyToUndefined,
        z.coerce
          .number({ message: 'limit phải là số' })
          .int('limit phải là số nguyên')
          .min(1, 'limit tối thiểu là 1')
          .max(50, 'limit tối đa là 50')
          .default(10),
      ),
    })
    .refine(dateRangeRule, dateRangeError),
};