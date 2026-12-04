import { medicineService } from './medicine.service.js';
import { sendCreated, sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

export const medicineController = {
  listPublic: asyncHandler(async (req, res) => {
    sendOk(res, await medicineService.listPublic(req.query), 'Lấy danh sách thuốc thành công');
  }),

  getPublicDetail: asyncHandler(async (req, res) => {
    sendOk(res, await medicineService.getPublicDetail(req.params.id), 'Lấy chi tiết thuốc thành công');
  }),

  listBrands: asyncHandler(async (_req, res) => {
    sendOk(res, await medicineService.listBrands(), 'Lấy danh sách thương hiệu thành công');
  }),

  listAdmin: asyncHandler(async (req, res) => {
    sendOk(res, await medicineService.listAdmin(req.query), 'Lấy danh sách thuốc thành công');
  }),

  getAdminDetail: asyncHandler(async (req, res) => {
    sendOk(res, await medicineService.getAdminDetail(req.params.id), 'Lấy chi tiết thuốc thành công');
  }),

  create: asyncHandler(async (req, res) => {
    const medicine = await medicineService.create(req.user, req.body);
    res.locals.audit = {
      targetId: medicine.id,
      newValue: { code: medicine.code, name: medicine.name, price: medicine.price },
    };
    sendCreated(res, medicine, 'Thêm thuốc thành công');
  }),

  update: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await medicineService.update(req.user, req.params.id, req.body, { ipAddress: req.ip }),
      'Cập nhật thuốc thành công',
    );
  }),

  setVisibility: asyncHandler(async (req, res) => {
    const medicine = await medicineService.setVisibility(req.user, req.params.id, req.body.isHidden, {
      ipAddress: req.ip,
    });
    sendOk(res, medicine, req.body.isHidden ? 'Đã ẩn thuốc' : 'Đã hiện thuốc');
  }),

  updateImage: asyncHandler(async (req, res) => {
    sendOk(res, await medicineService.updateImage(req.user, req.params.id, req.file), 'Tải ảnh thuốc thành công');
  }),
};
