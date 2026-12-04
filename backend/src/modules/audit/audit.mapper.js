import { toIso } from '../../common/utils/date.js';

export function toAuditLogResponse(log) {
  return {
    id: log.id,
    user: log.user ? { id: log.user.id, fullName: log.user.fullName, email: log.user.email } : null,
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId,
    oldValue: log.oldValue,
    newValue: log.newValue,
    ipAddress: log.ipAddress,
    createdAt: toIso(log.createdAt),
  };
}
