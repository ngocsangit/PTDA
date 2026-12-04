import { addressService } from './address.service.js';
import { sendCreated, sendNoContent, sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

// Mọi thao tác đều lọc theo req.user.accountId: khách hàng chỉ thấy/sửa địa chỉ của chính mình.
export const addressController = {
  list: asyncHandler(async (req, res) => {
    sendOk(res, await addressService.list(req.user.accountId), 'Lấy danh sách địa chỉ thành công');
  }),

  create: asyncHandler(async (req, res) => {
    sendCreated(res, await addressService.create(req.user.accountId, req.body), 'Thêm địa chỉ thành công');
  }),

  update: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await addressService.update(req.user.accountId, req.params.id, req.body),
      'Cập nhật địa chỉ thành công',
    );
  }),

  setDefault: asyncHandler(async (req, res) => {
    sendOk(res, await addressService.setDefault(req.user.accountId, req.params.id), 'Đã đặt làm địa chỉ mặc định');
  }),

  remove: asyncHandler(async (req, res) => {
    await addressService.remove(req.user.accountId, req.params.id);
    sendNoContent(res);
  }),
};
