import { orderService } from './order.service.js';
import { sendCreated, sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

export const orderController = {
  create: asyncHandler(async (req, res) => {
    const order = await orderService.create(req.user, req.body);
    res.locals.audit = {
      targetId: order.id,
      newValue: {
        orderCode: order.orderCode,
        totalAmount: order.totalAmount,
        deliveryMethod: order.deliveryMethod,
        requiresPrescription: order.requiresPrescription,
      },
    };
    sendCreated(res, order, 'Đặt hàng thành công');
  }),

  listMine: asyncHandler(async (req, res) => {
    sendOk(res, await orderService.listMine(req.user, req.query), 'Lấy lịch sử đơn hàng thành công');
  }),

  getMyOrderById: asyncHandler(async (req, res) => {
    sendOk(res, await orderService.getMyOrderById(req.user, req.params.id), 'Lấy chi tiết đơn hàng thành công');
  }),

  getMyOrderTimeline: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await orderService.getMyOrderTimeline(req.user, req.params.id),
      'Lấy dòng thời gian đơn hàng thành công',
    );
  }),

  cancelByCustomer: asyncHandler(async (req, res) => {
    const order = await orderService.cancelByCustomer(req.user, req.params.id, req.body, { ipAddress: req.ip });
    sendOk(res, order, 'Hủy đơn hàng thành công');
  }),

  reorder: asyncHandler(async (req, res) => {
    const result = await orderService.reorder(req.user, req.params.id);
    const message =
      result.skipped.length > 0
        ? 'Đã thêm các thuốc còn hàng vào giỏ; một số thuốc không khả dụng'
        : 'Đã thêm thuốc từ đơn cũ vào giỏ hàng';
    sendOk(res, result, message);
  }),

  listAdmin: asyncHandler(async (req, res) => {
    sendOk(res, await orderService.listAdmin(req.query), 'Lấy danh sách đơn hàng thành công');
  }),

  getAdminById: asyncHandler(async (req, res) => {
    sendOk(res, await orderService.getAdminById(req.params.id), 'Lấy chi tiết đơn hàng thành công');
  }),

  updateStatusByAdmin: asyncHandler(async (req, res) => {
    const order = await orderService.updateStatusByAdmin(req.user, req.params.id, req.body, { ipAddress: req.ip });
    sendOk(res, order, 'Cập nhật trạng thái đơn hàng thành công');
  }),
};