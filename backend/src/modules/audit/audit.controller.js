import { auditService } from './audit.service.js';
import { sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

export const auditController = {
  list: asyncHandler(async (req, res) => {
    sendOk(res, await auditService.list(req.query), 'Lấy nhật ký thao tác thành công');
  }),
};
