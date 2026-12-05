import { randomBytes } from 'node:crypto';
import { paymentRepository } from './payment.repository.js';
import { toOrderPaymentDetailResponse, toPaymentResponse } from './payment.mapper.js';
import { PAYMENT_METHOD } from './payment.schema.js';
import { orderService } from '../order/order.service.js';
import { auditService } from '../audit/audit.service.js';
import { withTransaction } from '../../config/db.js';
import { env } from '../../config/env.js';
import { AppError } from '../../common/utils/AppError.js';
import { toNumber } from '../../common/utils/number.js';
import { ORDER_STATUS } from '../../common/constants/orderStatus.js';
import { PAYMENT_STATUS } from '../../common/constants/paymentStatus.js';
import { ROLES } from '../../common/constants/roles.js';

const METHOD_PREFIX = {
  [PAYMENT_METHOD.COD]: 'COD',
  [PAYMENT_METHOD.BANK_TRANSFER]: 'SBX-BT',
  [PAYMENT_METHOD.E_WALLET]: 'SBX-EW',
};

function generateTransactionCode(method, now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `${METHOD_PREFIX[method]}-${y}${m}${d}-${suffix}`;
}

function buildSandboxMetadata(payment) {
  if (payment.method === PAYMENT_METHOD.COD) return null;
  const frontendOrigin = env.clientOrigins[0] ?? 'http://localhost:5173';
  return {
    mode: env.paymentMode,
    paymentUrl: `${frontendOrigin}/payment-result?orderId=${payment.orderId}&transactionCode=${payment.transactionCode}`,
    callbackEndpoint: '/api/v1/payments/callback',
  };
}

export const paymentService = {
  /**
   * US07: Khởi tạo giao dịch thanh toán cho đơn hàng (COD hoặc cổng thử nghiệm sandbox).
   * - Số tiền luôn lấy từ đơn hàng trên server, không nhận từ client.
   * - Cho phép thử thanh toán lại nếu lần trước bị FAILED (khớp dữ liệu mẫu đơn #12).
   */
  async createPayment(user, { orderId, method }) {
    const order = await orderService.getOwnedOrderEntity(user.accountId, orderId);

    if (order.status === ORDER_STATUS.CANCELLED || order.status === ORDER_STATUS.COMPLETED) {
      throw new AppError(400, 'ORDER_NOT_PAYABLE', 'Đơn hàng đã hủy hoặc đã hoàn tất, không thể thanh toán');
    }
    if (order.paymentStatus === PAYMENT_STATUS.PAID) {
      throw new AppError(409, 'ORDER_ALREADY_PAID', 'Đơn hàng này đã được thanh toán');
    }

    const transactionCode = generateTransactionCode(method);
    const gatewayResponse =
      method === PAYMENT_METHOD.COD ? 'Chờ thu tiền khi nhận hàng' : 'Khởi tạo giao dịch sandbox, chờ thanh toán';

    const payment = await withTransaction(async (tx) => {
      await paymentRepository.failPendingByOrderId(order.id, 'Thay thế bởi giao dịch thanh toán mới', tx);

      const created = await paymentRepository.create(
        {
          orderId: order.id,
          method,
          amount: toNumber(order.totalAmount),
          status: PAYMENT_STATUS.UNPAID,
          transactionCode,
          gatewayResponse,
        },
        tx,
      );

      if (order.paymentStatus !== PAYMENT_STATUS.UNPAID) {
        await orderService.updateOrderPaymentStatus(order.id, PAYMENT_STATUS.UNPAID, tx);
      }
      return created;
    });

    return toPaymentResponse(payment, buildSandboxMetadata(payment));
  },

  /**
   * US07 (TC09): Nhận kết quả thanh toán từ môi trường thử nghiệm (PAID hoặc FAILED)
   * và đồng bộ trạng thái thanh toán của đơn hàng.
   */
  async handleCallback(user, { transactionCode, status, gatewayResponse }, { ipAddress } = {}) {
    const payment = await paymentRepository.findByTransactionCode(transactionCode);
    if (!payment || (user.role !== ROLES.ADMIN && payment.order.userId !== user.accountId)) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Không tìm thấy giao dịch thanh toán');
    }

    if (payment.method === PAYMENT_METHOD.COD) {
      throw new AppError(
        400,
        'INVALID_PAYMENT_METHOD',
        'Giao dịch COD không xử lý qua callback trực tuyến mà được xác nhận khi hoàn tất đơn hàng',
      );
    }
    if (payment.order.status === ORDER_STATUS.CANCELLED) {
      throw new AppError(400, 'ORDER_CANCELLED', 'Đơn hàng đã bị hủy, không thể cập nhật kết quả thanh toán');
    }
    if (payment.status !== PAYMENT_STATUS.UNPAID) {
      throw new AppError(409, 'PAYMENT_ALREADY_PROCESSED', 'Giao dịch thanh toán này đã được xử lý trước đó');
    }

    const finalResponse =
      gatewayResponse ??
      (status === PAYMENT_STATUS.PAID ? '00 - Giao dịch sandbox thành công' : '99 - Giao dịch sandbox thất bại');

    const updated = await withTransaction(async (tx) => {
      const changed = await paymentRepository.updateStatusIfUnpaid(
        payment.id,
        {
          status,
          gatewayResponse: finalResponse,
          paidAt: status === PAYMENT_STATUS.PAID ? new Date() : null,
        },
        tx,
      );
      if (!changed) {
        throw new AppError(409, 'PAYMENT_ALREADY_PROCESSED', 'Giao dịch thanh toán này đã được xử lý trước đó');
      }

      await orderService.updateOrderPaymentStatus(payment.orderId, status, tx);
      return paymentRepository.findById(payment.id, tx);
    });

    await auditService.log({
      userId: user.accountId,
      action: 'PAYMENT_CALLBACK',
      targetType: 'thanh_toan',
      targetId: payment.id,
      oldValue: { status: payment.status, orderPaymentStatus: payment.order.paymentStatus },
      newValue: { status, orderId: payment.orderId, transactionCode },
      ipAddress,
    });

    return {
      orderId: payment.orderId,
      orderCode: payment.order.orderCode,
      orderStatus: payment.order.status,
      orderPaymentStatus: status,
      payment: toPaymentResponse(updated),
    };
  },

  /** US07: Xem trạng thái và lịch sử thanh toán của một đơn hàng (chủ đơn hoặc ADMIN, SC06). */
  async getByOrderId(user, orderId) {
    const order =
      user.role === ROLES.ADMIN
        ? await orderService.getOrderEntityById(orderId)
        : await orderService.getOwnedOrderEntity(user.accountId, orderId);

    const payments = await paymentRepository.findByOrderId(order.id);
    return toOrderPaymentDetailResponse(order, payments);
  },
};