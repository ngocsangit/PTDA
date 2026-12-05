import { paymentService } from './payment.service.js';
import { sendCreated, sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';
import { PAYMENT_STATUS } from '../../common/constants/paymentStatus.js';

export const paymentController = {
  create: asyncHandler(async (req, res) => {
    const payment = await paymentService.createPayment(req.user, req.body);
    res.locals.audit = {
      targetId: payment.id,
      newValue: { orderId: payment.orderId, method: payment.method, amount: payment.amount },
    };
    sendCreated(res, payment, 'Khởi tạo giao dịch thanh toán thành công');
  }),

  callback: asyncHandler(async (req, res) => {
    const result = await paymentService.handleCallback(req.user, req.body, { ipAddress: req.ip });
    const message =
      req.body.status === PAYMENT_STATUS.PAID ? 'Thanh toán thành công' : 'Thanh toán thất bại, vui lòng thử lại';
    sendOk(res, result, message);
  }),

  getByOrderId: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await paymentService.getByOrderId(req.user, req.params.orderId),
      'Lấy thông tin thanh toán thành công',
    );
  }),
};