import { auditService } from '../../modules/audit/audit.service.js';

/**
 * Ghi nhật ký TỰ ĐỘNG cho một route khi request thành công (status < 400).
 * Dùng: router.post('/admin/categories', auth, authorize(ADMIN), validate(...), auditLogger('CREATE_CATEGORY', 'nhom_thuoc'), controller)
 *
 * Controller có thể bổ sung thông tin bằng res.locals.audit = { targetId, oldValue, newValue }.
 * Nếu không, targetId lấy từ :id trên URL và newValue là body request (đã che mật khẩu/token).
 * Quy ước nhóm: thao tác TẠO MỚI dùng middleware này; thao tác SỬA cần giá trị cũ -> service gọi auditService.logChange.
 */
export function auditLogger(action, targetType) {
  return (req, res, next) => {
    // Chụp trước khi response kết thúc, vì lúc đó req có thể đã bị thay đổi.
    const actorId = req.user?.accountId ?? null;
    const paramId = Number(req.params?.id) || null;
    const bodySnapshot = req.body && Object.keys(req.body).length > 0 ? req.body : undefined;
    const ipAddress = req.ip;

    res.on('finish', () => {
      if (res.statusCode >= 400) return;
      const meta = res.locals.audit ?? {};
      auditService.log({
        userId: actorId,
        action,
        targetType,
        targetId: meta.targetId ?? paramId,
        oldValue: meta.oldValue,
        newValue: meta.newValue ?? bodySnapshot,
        ipAddress,
      });
    });
    next();
  };
}
