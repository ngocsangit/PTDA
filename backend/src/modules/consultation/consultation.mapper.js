import { toIso } from '../../common/utils/date.js';

export function toAnswerResponse(answer) {
  return {
    id: answer.id,
    content: answer.content,
    responder: answer.responder ? { id: answer.responder.id, fullName: answer.responder.fullName } : null,
    createdAt: toIso(answer.createdAt),
  };
}

export function toQuestionResponse(question) {
  return {
    id: question.id,
    content: question.content,
    status: question.status,
    medicine: question.medicine,
    customer: { id: question.user.id, fullName: question.user.fullName },
    answers: question.answers.map(toAnswerResponse),
    createdAt: toIso(question.createdAt),
  };
}
