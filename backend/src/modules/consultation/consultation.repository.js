import { prisma } from '../../config/db.js';

const include = {
  medicine: { select: { id: true, code: true, name: true } },
  user: { select: { id: true, fullName: true } },
  answers: {
    orderBy: { createdAt: 'asc' },
    include: { responder: { select: { id: true, fullName: true } } },
  },
};

export const consultationRepository = {
  findMedicineById: (id, db = prisma) => db.medicine.findUnique({ where: { id }, select: { id: true } }),

  createQuestion: (data, db = prisma) => db.question.create({ data, include }),

  findQuestionById: (id, db = prisma) => db.question.findUnique({ where: { id }, include }),

  findQuestionsWithCount: ({ where, skip, take }, db = prisma) =>
    Promise.all([
      db.question.findMany({ where, skip, take, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], include }),
      db.question.count({ where }),
    ]),

  createAnswer: (data, db = prisma) => db.answer.create({ data }),

  updateQuestionStatus: (id, status, db = prisma) => db.question.update({ where: { id }, data: { status }, include }),
};
