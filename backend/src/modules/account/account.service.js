import bcrypt from 'bcryptjs';
import { accountRepository } from './account.repository.js';
import { toCustomerSummary, toUserResponse } from './account.mapper.js';
import { auditService } from '../audit/audit.service.js';
import { env } from '../../config/env.js';
import { signAccessToken } from '../../config/jwt.js';
import { AppError } from '../../common/utils/AppError.js';
import { paginated, toSkipTake } from '../../common/utils/pagination.js';
import { revokeToken } from '../../common/utils/tokenBlacklist.js';
import { ACCOUNT_STATUS } from '../../common/constants/accountStatus.js';
import { ERROR_CODES } from '../../common/constants/errorCodes.js';
import { LOGIN_LOCK_MINUTES, MAX_FAILED_LOGINS } from '../../common/constants/limits.js';
import { ROLES } from '../../common/constants/roles.js';

const MINUTE_MS = 60 * 1000;

// Hash giả để vẫn tốn thời gian bcrypt khi email không tồn tại, tránh lộ email nào đã đăng ký qua thời gian phản hồi.
let dummyHash;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync('dummy-password-for-timing', env.bcryptRounds));

const invalidCredentials = () => new AppError(401, ERROR_CODES.INVALID_CREDENTIALS, 'Email hoặc mật khẩu không đúng');

/** Tăng bộ đếm đăng nhập sai; đủ 5 lần thì khóa tạm và đặt lại bộ đếm. */
async function recordFailedLogin(user, ipAddress) {
  const failedCount = user.failedAccessCount + 1;
  const shouldLock = failedCount >= MAX_FAILED_LOGINS;

  await accountRepository.update(user.id, {
    failedAccessCount: shouldLock ? 0 : failedCount,
    lockoutEnd: shouldLock ? new Date(Date.now() + LOGIN_LOCK_MINUTES * MINUTE_MS) : null,
  });

  await auditService.log({
    userId: user.id,
    action: shouldLock ? 'ACCOUNT_TEMP_LOCKED' : 'LOGIN_FAILED',
    targetType: 'nguoi_dung',
    targetId: user.id,
    oldValue: { failedCount: user.failedAccessCount },
    newValue: { failedCount, ...(shouldLock ? { lockedMinutes: LOGIN_LOCK_MINUTES } : {}) },
    ipAddress,
  });
}

async function getCustomerOrFail(customerId) {
  const user = await accountRepository.findById(customerId);
  // Admin không được khóa admin; coi như không tồn tại để không lộ thông tin.
  if (!user || user.role.code !== ROLES.CUSTOMER) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Không tìm thấy khách hàng');
  }
  return user;
}

export const accountService = {
  /** US01: Đăng ký tài khoản KHÁCH HÀNG. Role luôn là CUSTOMER, không nhận từ client. */
  async register({ fullName, email, phone, password }) {
    if (await accountRepository.findByEmail(email)) {
      throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'Email này đã được đăng ký');
    }
    if (phone && (await accountRepository.findByPhone(phone))) {
      throw new AppError(409, 'PHONE_ALREADY_EXISTS', 'Số điện thoại này đã được đăng ký');
    }

    const customerRole = await accountRepository.findRoleByCode(ROLES.CUSTOMER);
    if (!customerRole) {
      throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Chưa có dữ liệu vai trò CUSTOMER, hãy chạy 02_seed.sql');
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
    const user = await accountRepository.create({
      fullName,
      email,
      phone: phone ?? null,
      passwordHash,
      roleId: customerRole.id,
    });

    await auditService.log({
      userId: user.id,
      action: 'REGISTER',
      targetType: 'nguoi_dung',
      targetId: user.id,
      newValue: { email, role: ROLES.CUSTOMER },
    });
    return toUserResponse(user);
  },

  /**
   * US01: Đăng nhập. Sai mật khẩu 5 lần liên tiếp -> khóa tạm 15 phút.
   * Tài khoản bị ADMIN khóa (status LOCKED) không đăng nhập được cho đến khi được mở khóa.
   */
  async login({ email, password }, { ipAddress } = {}) {
    const user = await accountRepository.findByEmail(email);

    if (!user) {
      await bcrypt.compare(password, getDummyHash());
      throw invalidCredentials();
    }
    if (user.status === ACCOUNT_STATUS.LOCKED) {
      throw new AppError(403, ERROR_CODES.ACCOUNT_LOCKED, 'Tài khoản đã bị khóa, vui lòng liên hệ quản trị viên');
    }

    const now = new Date();
    if (user.lockoutEnd && user.lockoutEnd > now) {
      const minutesLeft = Math.ceil((user.lockoutEnd.getTime() - now.getTime()) / MINUTE_MS);
      throw new AppError(
        403,
        ERROR_CODES.ACCOUNT_TEMP_LOCKED,
        `Đăng nhập sai quá nhiều lần, thử lại sau ${minutesLeft} phút`,
      );
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      await recordFailedLogin(user, ipAddress);
      throw invalidCredentials();
    }

    const updated = await accountRepository.update(user.id, {
      failedAccessCount: 0,
      lockoutEnd: null,
      lastLoginAt: now,
    });
    await auditService.log({
      userId: user.id,
      action: 'LOGIN',
      targetType: 'nguoi_dung',
      targetId: user.id,
      newValue: { email: user.email, role: updated.role.code },
      ipAddress,
    });

    const token = signAccessToken({ accountId: updated.id, role: updated.role.code });
    return { token, tokenType: 'Bearer', expiresIn: env.jwtExpiresIn, user: toUserResponse(updated) };
  },

  /** US01: Đăng xuất = thu hồi token hiện tại; sau đó gọi API bằng token này trả 401. */
  async logout(user, { ipAddress } = {}) {
    revokeToken(user.tokenId, user.tokenExp);
    await auditService.log({
      userId: user.accountId,
      action: 'LOGOUT',
      targetType: 'nguoi_dung',
      targetId: user.accountId,
      ipAddress,
    });
  },

  /** US14: Xem hồ sơ của chính mình. */
  async getProfile(accountId) {
    const user = await accountRepository.findById(accountId);
    if (!user) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Không tìm thấy tài khoản');
    return toUserResponse(user);
  },

  /** US14: Cập nhật họ tên và số điện thoại (không đổi được email). */
  async updateProfile(accountId, { fullName, phone }) {
    const current = await accountRepository.findById(accountId);
    if (!current) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Không tìm thấy tài khoản');

    // phone === undefined: không gửi -> giữ nguyên; null: xóa số điện thoại.
    const nextPhone = phone === undefined ? current.phone : phone;
    if (nextPhone && nextPhone !== current.phone) {
      const owner = await accountRepository.findByPhone(nextPhone);
      if (owner && owner.id !== accountId) {
        throw new AppError(409, 'PHONE_ALREADY_EXISTS', 'Số điện thoại này đã được sử dụng');
      }
    }
    if (!nextPhone && !current.email) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Tài khoản phải có ít nhất email hoặc số điện thoại');
    }

    const updated = await accountRepository.update(accountId, { fullName, phone: nextPhone });
    await auditService.logChange({
      userId: accountId,
      action: 'UPDATE_PROFILE',
      targetType: 'nguoi_dung',
      targetId: accountId,
      before: { fullName: current.fullName, phone: current.phone },
      after: { fullName: updated.fullName, phone: updated.phone },
    });
    return toUserResponse(updated);
  },

  /** US14: Đổi mật khẩu, bắt buộc nhập đúng mật khẩu hiện tại. */
  async changePassword(accountId, { currentPassword, newPassword }, { ipAddress } = {}) {
    const user = await accountRepository.findById(accountId);
    if (!user) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Không tìm thấy tài khoản');

    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new AppError(400, 'WRONG_CURRENT_PASSWORD', 'Mật khẩu hiện tại không đúng');
    }

    const passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
    await accountRepository.update(accountId, { passwordHash });
    // Chỉ ghi sự kiện, tuyệt đối không ghi mật khẩu vào nhật ký.
    await auditService.log({
      userId: accountId,
      action: 'CHANGE_PASSWORD',
      targetType: 'nguoi_dung',
      targetId: accountId,
      ipAddress,
    });
  },

  /** ADMIN: Danh sách khách hàng, tìm theo tên/email/số điện thoại, lọc theo trạng thái. */
  async listCustomers({ keyword, status, page, limit }) {
    const paging = toSkipTake({ page, limit });
    const where = { role: { code: ROLES.CUSTOMER } };
    if (status) where.status = status;
    if (keyword) {
      where.OR = [
        { fullName: { contains: keyword } },
        { email: { contains: keyword } },
        { phone: { contains: keyword } },
      ];
    }

    const [rows, total] = await accountRepository.findManyWithCount({ where, skip: paging.skip, take: paging.take });
    return paginated(rows.map(toCustomerSummary), paging, total);
  },

  /** ADMIN: Khóa tài khoản khách hàng. Token đang dùng bị từ chối ngay (xem middleware auth). */
  async lockCustomer(admin, customerId, { reason } = {}, { ipAddress } = {}) {
    const customer = await getCustomerOrFail(customerId);
    if (customer.status === ACCOUNT_STATUS.LOCKED) {
      throw new AppError(409, 'ACCOUNT_ALREADY_LOCKED', 'Tài khoản đã bị khóa trước đó');
    }
    const updated = await accountRepository.update(customerId, { status: ACCOUNT_STATUS.LOCKED });
    await auditService.log({
      userId: admin.accountId,
      action: 'LOCK_CUSTOMER',
      targetType: 'nguoi_dung',
      targetId: customerId,
      oldValue: { status: customer.status },
      newValue: { status: updated.status, ...(reason ? { reason } : {}) },
      ipAddress,
    });
    return toCustomerSummary(updated);
  },

  /** ADMIN: Mở khóa (cả khóa do admin lẫn khóa tạm do sai mật khẩu), đặt lại bộ đếm sai. */
  async unlockCustomer(admin, customerId, { ipAddress } = {}) {
    const customer = await getCustomerOrFail(customerId);
    const tempLocked = customer.lockoutEnd && customer.lockoutEnd > new Date();
    if (customer.status === ACCOUNT_STATUS.ACTIVE && !tempLocked) {
      throw new AppError(409, 'ACCOUNT_NOT_LOCKED', 'Tài khoản hiện không bị khóa');
    }
    const updated = await accountRepository.update(customerId, {
      status: ACCOUNT_STATUS.ACTIVE,
      failedAccessCount: 0,
      lockoutEnd: null,
    });
    await auditService.log({
      userId: admin.accountId,
      action: 'UNLOCK_CUSTOMER',
      targetType: 'nguoi_dung',
      targetId: customerId,
      oldValue: { status: customer.status },
      newValue: { status: updated.status },
      ipAddress,
    });
    return toCustomerSummary(updated);
  },
};
