import { inventoryService } from './inventory.service.js';
import { sendCreated, sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

export const inventoryController = {
  createBatch: asyncHandler(async (req, res) => {
    const batch = await inventoryService.createBatch(req.user, req.body);
    res.locals.audit = {
      targetId: batch.id,
      newValue: {
        medicineId: batch.medicine.id,
        batchNumber: batch.batchNumber,
        expiryDate: batch.expiryDate,
        quantity: batch.importedQty,
      },
    };
    sendCreated(res, batch, 'Nhập kho thành công');
  }),

  listBatches: asyncHandler(async (req, res) => {
    sendOk(res, await inventoryService.listBatches(req.query), 'Lấy danh sách lô thuốc thành công');
  }),

  updateBatchStock: asyncHandler(async (req, res) => {
    const updated = await inventoryService.updateBatchStock(req.user, req.params.id, req.body, {
      ipAddress: req.ip,
    });
    sendOk(res, updated, 'Đã cập nhật số lượng tồn lô thuốc');
  }),

  getAlerts: asyncHandler(async (req, res) => {
    sendOk(res, await inventoryService.getAlerts(req.query), 'Lấy cảnh báo tồn kho thành công');
  }),
};
