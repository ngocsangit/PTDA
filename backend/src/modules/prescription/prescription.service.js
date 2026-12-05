import fs from 'node:fs/promises';
import path from 'node:path';
import { prescriptionRepository } from './prescription.repository.js';
import { toPrescriptionResponse } from './prescription.mapper.js';
import { orderService } from '../order/order.service.js';
import { auditService } from '../audit/audit.service.js';
import { env } from '../../config/env.js';
import { AppError } from '../../common/utils/AppError.js';
import { paginated, toSkipTake } from '../../common/utils/pagination.js';
import { ORDER_STATUS } from '../../common/constants/orderStatus.js';
import { PRESCRIPTION_STATUS } from '../../common/constants/prescriptionStatus.js';
import { ROLES } from '../../common/constants/roles.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const PRESCRIPTION_STORAGE_PREFIX = 'storage/prescriptions';

const MIME_TO_DB_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

const EXT_TO_MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

const prescriptionNotFound = () => new AppError(404, 'PRESCRIPTION_NOT_FOUND', 'Không tìm thấy ảnh đơn thuốc');

function resolvePrivateFilePath(imagePath) {
  // Dùng path.basename để ngăn tuyệt đối path traversal ra ngoài env.prescriptionDir.
  return path.join(env.prescriptionDir, path.basename(imagePath));
}

function buildAdminWhere({ status, keyword, from, to }) {
  const where = {};
  if (status) where.status = status;

  if (keyword) {
    where.OR = [
      { originalName: { contains: keyword } },
      { order: { orderCode: { contains: keyword } } },
      { order: { user: { fullName: { contains: keyword } } } },
    ];
  }

  if (from || to) {
    where.submittedAt = {};
    if (from) where.submittedAt.gte = new Date(`${from}T00:00:00.000Z`);
    if (to) where.submittedAt.lt = new Date(new Date(`${to}T00:00:00.000Z`).getTime() + DAY_MS);
  }
  return where;
}

export const prescriptionService = {
  /**
   * US08 (TC10): Khách hàng tải ảnh đơn thuốc cho đơn có thuốc kê đơn.
   * - Cho phép tải lại nếu ảnh trước bị REJECTED hoặc đang PENDING_REVIEW và đơn vẫn ở PENDING.
   * - Nếu có bất kỳ lỗi nghiệp vụ nào, tự xóa file vừa lưu để không sinh file rác.
   */
  async upload(user, orderId, file) {
    if (!file) {
      throw new AppError(400, 'IMAGE_REQUIRED', 'Vui lòng chọn ảnh đơn thuốc (trường "image")');
    }

    try {
      const order = await orderService.getOwnedOrderEntity(user.accountId, orderId);

      if (!order.requiresPrescription) {
        throw new AppError(400, 'PRESCRIPTION_NOT_REQUIRED', 'Đơn hàng này không chứa thuốc kê đơn');
      }
      if (order.status !== ORDER_STATUS.PENDING) {
        throw new AppError(
          400,
          'ORDER_NOT_ACCEPTING_PRESCRIPTION',
          'Chỉ có thể tải ảnh đơn thuốc khi đơn hàng đang ở trạng thái chờ xác nhận (PENDING)',
        );
      }

      const existing = await prescriptionRepository.findByOrderId(order.id);
      if (existing?.status === PRESCRIPTION_STATUS.APPROVED) {
        throw new AppError(409, 'PRESCRIPTION_ALREADY_APPROVED', 'Đơn thuốc của đơn hàng này đã được duyệt');
      }

      const fileExt = MIME_TO_DB_EXT[file.mimetype];
      if (!fileExt) {
        throw new AppError(400, 'INVALID_FILE_TYPE', 'Chỉ chấp nhận ảnh định dạng JPG hoặc PNG');
      }

      const payload = {
        imagePath: `${PRESCRIPTION_STORAGE_PREFIX}/${file.filename}`,
        originalName: String(file.originalname || file.filename).slice(0, 255),
        fileExt,
        fileSizeBytes: file.size,
        status: PRESCRIPTION_STATUS.PENDING_REVIEW,
        reviewerId: null,
        rejectionReason: null,
        submittedAt: new Date(),
        reviewedAt: null,
      };

      const saved = existing
        ? await prescriptionRepository.update(existing.id, payload)
        : await prescriptionRepository.create({ orderId: order.id, ...payload });

      // Xóa ảnh cũ trên đĩa sau khi cập nhật DB thành công.
      if (existing?.imagePath && existing.imagePath !== saved.imagePath) {
        await fs.rm(resolvePrivateFilePath(existing.imagePath), { force: true });
      }

      return toPrescriptionResponse(saved);
    } catch (error) {
      await fs.rm(file.path, { force: true });
      throw error;
    }
  },

  /**
   * US08 (SC06, SC08): Lấy đường dẫn tệp ảnh đơn thuốc sau khi kiểm tra quyền truy cập.
   * Chỉ chủ đơn hàng hoặc ADMIN được phép xem ảnh; người khác trả 404.
   */
  async getImageFile(user, prescriptionId) {
    const prescription = await prescriptionRepository.findById(prescriptionId);
    if (!prescription) throw prescriptionNotFound();

    if (user.role !== ROLES.ADMIN && prescription.order.userId !== user.accountId) {
      throw prescriptionNotFound();
    }

    const filePath = resolvePrivateFilePath(prescription.imagePath);
    try {
      await fs.access(filePath);
    } catch {
      throw new AppError(404, 'PRESCRIPTION_IMAGE_NOT_FOUND', 'Tệp ảnh đơn thuốc không tồn tại trên máy chủ');
    }

    return {
      filePath,
      mimeType: EXT_TO_MIME[prescription.fileExt.toLowerCase()] ?? 'application/octet-stream',
      originalName: prescription.originalName,
    };
  },

  // ===== ADMIN (US08) =====

  async listAdmin(query) {
    const page = toSkipTake(query);
    const [rows, total] = await prescriptionRepository.findManyWithCount({
      where: buildAdminWhere(query),
      skip: page.skip,
      take: page.take,
    });
    return paginated(rows.map(toPrescriptionResponse), page, total);
  },

  async getAdminById(id) {
    const prescription = await prescriptionRepository.findById(id);
    if (!prescription) throw prescriptionNotFound();
    return toPrescriptionResponse(prescription);
  },

  /** US08 (TC11): Quản trị viên duyệt ảnh đơn thuốc để đơn hàng đủ điều kiện xác nhận. */
  async approve(admin, id, { ipAddress } = {}) {
    const prescription = await prescriptionRepository.findById(id);
    if (!prescription) throw prescriptionNotFound();

    if (prescription.order.status === ORDER_STATUS.CANCELLED) {
      throw new AppError(400, 'ORDER_CANCELLED', 'Đơn hàng đã bị hủy, không thể duyệt đơn thuốc');
    }
    if (prescription.status !== PRESCRIPTION_STATUS.PENDING_REVIEW) {
      throw new AppError(409, 'PRESCRIPTION_ALREADY_REVIEWED', 'Đơn thuốc này đã được xử lý trước đó');
    }

    const changed = await prescriptionRepository.updateStatusIfPending(id, {
      status: PRESCRIPTION_STATUS.APPROVED,
      reviewerId: admin.accountId,
      rejectionReason: null,
      reviewedAt: new Date(),
    });
    if (!changed) {
      throw new AppError(409, 'PRESCRIPTION_ALREADY_REVIEWED', 'Đơn thuốc này vừa được xử lý bởi thao tác khác');
    }

    await auditService.log({
      userId: admin.accountId,
      action: 'APPROVE_PRESCRIPTION',
      targetType: 'don_thuoc',
      targetId: id,
      oldValue: { status: prescription.status },
      newValue: { status: PRESCRIPTION_STATUS.APPROVED, orderId: prescription.orderId },
      ipAddress,
    });

    return toPrescriptionResponse(await prescriptionRepository.findById(id));
  },

  /** US08 (TC12): Quản trị viên từ chối ảnh đơn thuốc kèm lý do để khách hàng xem và tải lại. */
  async reject(admin, id, { reason }, { ipAddress } = {}) {
    const prescription = await prescriptionRepository.findById(id);
    if (!prescription) throw prescriptionNotFound();

    if (prescription.order.status === ORDER_STATUS.CANCELLED) {
      throw new AppError(400, 'ORDER_CANCELLED', 'Đơn hàng đã bị hủy, không thể xử lý đơn thuốc');
    }
    if (prescription.status !== PRESCRIPTION_STATUS.PENDING_REVIEW) {
      throw new AppError(409, 'PRESCRIPTION_ALREADY_REVIEWED', 'Đơn thuốc này đã được xử lý trước đó');
    }

    const changed = await prescriptionRepository.updateStatusIfPending(id, {
      status: PRESCRIPTION_STATUS.REJECTED,
      reviewerId: admin.accountId,
      rejectionReason: reason,
      reviewedAt: new Date(),
    });
    if (!changed) {
      throw new AppError(409, 'PRESCRIPTION_ALREADY_REVIEWED', 'Đơn thuốc này vừa được xử lý bởi thao tác khác');
    }

    await auditService.log({
      userId: admin.accountId,
      action: 'REJECT_PRESCRIPTION',
      targetType: 'don_thuoc',
      targetId: id,
      oldValue: { status: prescription.status },
      newValue: { status: PRESCRIPTION_STATUS.REJECTED, orderId: prescription.orderId, rejectionReason: reason },
      ipAddress,
    });

    return toPrescriptionResponse(await prescriptionRepository.findById(id));
  },
};