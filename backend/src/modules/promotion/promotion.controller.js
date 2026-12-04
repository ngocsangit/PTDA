import { promotionService } from './promotion.service.js';
import { sendCreated, sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

export const promotionController = {
  list: asyncHandler(async (req, res) => {
    sendOk(res, await promotionService.list(req.query), 'Lấy danh sách mã giảm giá thành công');
  }),

  getById: asyncHandler(async (req, res) => {
    sendOk(res, await promotionService.getById(req.params.id), 'Lấy mã giảm giá thành công');
  }),

  create: asyncHandler(async (req, res) => {
    const promotion = await promotionService.create(req.user, req.body);
    res.locals.audit = {
      targetId: promotion.id,
      newValue: { code: promotion.code, discountType: promotion.discountType, discountValue: promotion.discountValue },
    };
    sendCreated(res, promotion, 'Tạo mã giảm giá thành công');
  }),

  update: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await promotionService.update(req.user, req.params.id, req.body, { ipAddress: req.ip }),
      'Cập nhật mã giảm giá thành công',
    );
  }),

  setActive: asyncHandler(async (req, res) => {
    const promotion = await promotionService.setActive(req.user, req.params.id, req.body.isActive, {
      ipAddress: req.ip,
    });
    sendOk(res, promotion, req.body.isActive ? 'Đã bật mã giảm giá' : 'Đã tắt mã giảm giá');
  }),

  validate: asyncHandler(async (req, res) => {
    sendOk(res, await promotionService.applyCode(req.body.code, req.body.subtotal), 'Mã giảm giá hợp lệ');
  }),
};
