import { pharmacyService } from './pharmacy.service.js';
import { sendCreated, sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

export const pharmacyController = {
  list: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await pharmacyService.list(req.query, req.user?.role),
      'Lấy danh sách nhà thuốc thành công',
    );
  }),

  regions: asyncHandler(async (_req, res) => {
    sendOk(res, await pharmacyService.getRegions(), 'Lấy danh sách khu vực nhà thuốc thành công');
  }),

  nearby: asyncHandler(async (req, res) => {
    sendOk(res, await pharmacyService.findNearby(req.query), 'Tìm nhà thuốc gần nhất thành công');
  }),

  geocode: asyncHandler(async (req, res) => {
    sendOk(res, await pharmacyService.geocodeAddress(req.query.address), 'Tra cứu tọa độ thành công');
  }),

  reverseGeocode: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await pharmacyService.reverseGeocode(req.query.lat, req.query.lng),
      'Tra cứu địa chỉ từ tọa độ thành công',
    );
  }),

  suggest: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await pharmacyService.suggestAddresses(req.query.q),
      'Lấy gợi ý địa chỉ thành công',
    );
  }),

  placeDetails: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await pharmacyService.getPlaceDetails(req.query.placeId),
      'Lấy tọa độ địa điểm thành công',
    );
  }),

  directions: asyncHandler(async (req, res) => {
    sendOk(res, await pharmacyService.computeDirections(req.query), 'Tính tuyến đường thành công');
  }),

  getById: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await pharmacyService.getById(req.params.id, req.user?.role),
      'Lấy chi tiết nhà thuốc thành công',
    );
  }),

  checkStock: asyncHandler(async (req, res) => {
    sendOk(
      res,
      await pharmacyService.checkStock(req.params.id, req.body?.items, req.user),
      'Kiểm tra tồn kho tại nhà thuốc thành công',
    );
  }),

  create: asyncHandler(async (req, res) => {
    const created = await pharmacyService.create(req.user, req.body);
    res.locals.audit = { targetId: created.id };
    sendCreated(res, created, 'Thêm nhà thuốc thành công');
  }),

  update: asyncHandler(async (req, res) => {
    const updated = await pharmacyService.update(req.user, req.params.id, req.body, {
      ipAddress: req.ip,
    });
    sendOk(res, updated, 'Cập nhật thông tin nhà thuốc thành công');
  }),

  setStatus: asyncHandler(async (req, res) => {
    const updated = await pharmacyService.setStatus(req.user, req.params.id, req.body.isActive, {
      ipAddress: req.ip,
    });
    sendOk(res, updated, 'Cập nhật trạng thái nhà thuốc thành công');
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await pharmacyService.remove(req.user, req.params.id, { ipAddress: req.ip });
    sendOk(
      res,
      result,
      result.softDisabled
        ? 'Nhà thuốc đã có đơn hàng liên kết nên được chuyển sang ngừng hoạt động'
        : 'Đã xóa nhà thuốc thành công',
    );
  }),
};
