import { prescriptionService } from './prescription.service.js';
import { sendCreated, sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

export const prescriptionController = {
  upload: asyncHandler(async (req, res) => {
    const prescription = await prescriptionService.upload(req.user, req.params.id, req.file);
    res.locals.audit = {
      targetId: prescription.id,
      newValue: {
        orderId: prescription.orderId,
        fileExt: prescription.fileExt,
        fileSizeBytes: prescription.fileSizeBytes,
      },
    };
    sendCreated(res, prescription, 'Tải ảnh đơn thuốc thành công, đang chờ quản trị viên duyệt');
  }),

  getImage: asyncHandler(async (req, res) => {
    const { filePath, mimeType, originalName } = await prescriptionService.getImageFile(req.user, req.params.id);
    const safeName = originalName.replace(/["\r\n]/g, '_');

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(filePath);
  }),

  listAdmin: asyncHandler(async (req, res) => {
    sendOk(res, await prescriptionService.listAdmin(req.query), 'Lấy danh sách đơn thuốc thành công');
  }),

  getAdminById: asyncHandler(async (req, res) => {
    sendOk(res, await prescriptionService.getAdminById(req.params.id), 'Lấy chi tiết đơn thuốc thành công');
  }),

  approve: asyncHandler(async (req, res) => {
    const prescription = await prescriptionService.approve(req.user, req.params.id, { ipAddress: req.ip });
    sendOk(res, prescription, 'Đã duyệt ảnh đơn thuốc');
  }),

  reject: asyncHandler(async (req, res) => {
    const prescription = await prescriptionService.reject(req.user, req.params.id, req.body, { ipAddress: req.ip });
    sendOk(res, prescription, 'Đã từ chối ảnh đơn thuốc');
  }),
};