import { reportService } from './report.service.js';
import { sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

export const reportController = {
  getRevenueReport: asyncHandler(async (req, res) => {
    sendOk(res, await reportService.getRevenueReport(req.query), 'Lấy báo cáo doanh thu thành công');
  }),

  getTopMedicines: asyncHandler(async (req, res) => {
    sendOk(res, await reportService.getTopMedicines(req.query), 'Lấy báo cáo thuốc bán chạy thành công');
  }),

  getDashboard: asyncHandler(async (_req, res) => {
    sendOk(res, await reportService.getDashboard(), 'Lấy số liệu tổng quan thành công');
  }),
};