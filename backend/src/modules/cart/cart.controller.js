import { cartService } from './cart.service.js';
import { sendCreated, sendNoContent, sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

export const cartController = {
  getMyCart: asyncHandler(async (req, res) => {
    sendOk(res, await cartService.getMyCart(req.user.accountId), 'Lấy giỏ hàng thành công');
  }),

  addItem: asyncHandler(async (req, res) => {
    sendCreated(res, await cartService.addItem(req.user.accountId, req.body), 'Thêm thuốc vào giỏ hàng thành công');
  }),

  updateItemQuantity: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await cartService.updateItemQuantity(req.user.accountId, req.params.id, req.body),
      'Cập nhật số lượng giỏ hàng thành công',
    );
  }),

  removeItem: asyncHandler(async (req, res) => {
    await cartService.removeItem(req.user.accountId, req.params.id);
    sendNoContent(res);
  }),
};