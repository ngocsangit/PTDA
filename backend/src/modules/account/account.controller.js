import { accountService } from './account.service.js';
import { sendCreated, sendOk } from '../../common/utils/apiResponse.js';
import { asyncHandler } from '../../common/utils/asyncHandler.js';

// Controller chỉ nhận request -> gọi service -> trả response. Không chứa nghiệp vụ, không gọi Prisma.
export const accountController = {
  register: asyncHandler(async (req, res) => {
    const user = await accountService.register(req.body);
    sendCreated(res, user, 'Đăng ký thành công');
  }),

  login: asyncHandler(async (req, res) => {
    sendOk(res, await accountService.login(req.body, { ipAddress: req.ip }), 'Đăng nhập thành công');
  }),

  logout: asyncHandler(async (req, res) => {
    await accountService.logout(req.user, { ipAddress: req.ip });
    sendOk(res, null, 'Đăng xuất thành công');
  }),

  getMe: asyncHandler(async (req, res) => {
    sendOk(res, await accountService.getProfile(req.user.accountId));
  }),

  updateMe: asyncHandler(async (req, res) => {
    sendOk(res, await accountService.updateProfile(req.user.accountId, req.body), 'Cập nhật hồ sơ thành công');
  }),

  changePassword: asyncHandler(async (req, res) => {
    await accountService.changePassword(req.user.accountId, req.body, { ipAddress: req.ip });
    sendOk(res, null, 'Đổi mật khẩu thành công');
  }),

  listCustomers: asyncHandler(async (req, res) => {
    sendOk(res, await accountService.listCustomers(req.query), 'Lấy danh sách khách hàng thành công');
  }),

  lockCustomer: asyncHandler(async (req, res) => {
    const customer = await accountService.lockCustomer(req.user, req.params.id, req.body, { ipAddress: req.ip });
    sendOk(res, customer, 'Đã khóa tài khoản');
  }),

  unlockCustomer: asyncHandler(async (req, res) => {
    const customer = await accountService.unlockCustomer(req.user, req.params.id, { ipAddress: req.ip });
    sendOk(res, customer, 'Đã mở khóa tài khoản');
  }),
};
