import { categoryService } from './category.service.js';
import { sendCreated, sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

export const categoryController = {
  listPublic: asyncHandler(async (_req, res) => {
    sendOk(res, await categoryService.listPublic(), 'Lấy danh mục thuốc thành công');
  }),

  listAdmin: asyncHandler(async (req, res) => {
    sendOk(res, await categoryService.listAdmin(req.query), 'Lấy danh mục thuốc thành công');
  }),

  create: asyncHandler(async (req, res) => {
    const category = await categoryService.create(req.user, req.body);
    res.locals.audit = { targetId: category.id }; // để middleware auditLogger biết bản ghi vừa tạo
    sendCreated(res, category, 'Thêm nhóm thuốc thành công');
  }),

  update: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await categoryService.update(req.user, req.params.id, req.body, { ipAddress: req.ip }),
      'Cập nhật nhóm thuốc thành công',
    );
  }),

  setVisibility: asyncHandler(async (req, res) => {
    const category = await categoryService.setVisibility(req.user, req.params.id, req.body.isVisible, {
      ipAddress: req.ip,
    });
    sendOk(res, category, req.body.isVisible ? 'Đã hiện nhóm thuốc' : 'Đã ẩn nhóm thuốc');
  }),
};
