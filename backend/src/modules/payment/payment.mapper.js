import { toIso } from '../../common/utils/date.js';
import { toNumber } from '../../common/utils/number.js';

export function toPaymentResponse(payment, sandbox = undefined) {
  return {
    id: payment.id,
    orderId: payment.orderId,
    method: payment.method,
    amount: toNumber(payment.amount),
    status: payment.status,
    transactionCode: payment.transactionCode,
    gatewayResponse: payment.gatewayResponse,
    paidAt: toIso(payment.paidAt),
    createdAt: toIso(payment.createdAt),
    ...(sandbox !== undefined ? { sandbox } : {}),
  };
}

/** Kết quả trả về cho trang PaymentResultPage (GET /payments/:orderId). */
export function toOrderPaymentDetailResponse(order, payments) {
  const mappedPayments = payments.map((p) => toPaymentResponse(p));
  return {
    orderId: order.id,
    orderCode: order.orderCode,
    orderStatus: order.status,
    paymentStatus: order.paymentStatus,
    totalAmount: toNumber(order.totalAmount),
    latestPayment: mappedPayments[0] ?? null,
    payments: mappedPayments,
  };
}