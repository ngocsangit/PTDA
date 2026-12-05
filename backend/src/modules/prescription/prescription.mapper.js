import { toIso } from '../../common/utils/date.js';
import { toNumber } from '../../common/utils/number.js';

/**
 * Không lộ đường dẫn tệp vật lý trên máy chủ; trả về endpoint API có kiểm tra quyền (SC08).
 */
export function toPrescriptionResponse(prescription) {
  return {
    id: prescription.id,
    orderId: prescription.orderId,
    imageUrl: `/api/v1/prescriptions/${prescription.id}/image`,
    originalName: prescription.originalName,
    fileExt: prescription.fileExt,
    fileSizeBytes: prescription.fileSizeBytes,
    status: prescription.status,
    rejectionReason: prescription.rejectionReason,
    submittedAt: toIso(prescription.submittedAt),
    reviewedAt: toIso(prescription.reviewedAt),
    reviewer: prescription.reviewer
      ? { id: prescription.reviewer.id, fullName: prescription.reviewer.fullName }
      : null,
    order: prescription.order
      ? {
          id: prescription.order.id,
          orderCode: prescription.order.orderCode,
          status: prescription.order.status,
          paymentStatus: prescription.order.paymentStatus,
          totalAmount: toNumber(prescription.order.totalAmount),
          customer: prescription.order.user
            ? {
                id: prescription.order.user.id,
                fullName: prescription.order.user.fullName,
                email: prescription.order.user.email,
                phone: prescription.order.user.phone,
              }
            : undefined,
          items: prescription.order.items
            ? prescription.order.items.map((item) => ({
                id: item.id,
                medicineId: item.medicineId,
                medicineName: item.medicineNameSnapshot,
                quantity: item.quantity,
                isPrescription: item.medicine?.isPrescription ?? false,
              }))
            : undefined,
        }
      : undefined,
  };
}