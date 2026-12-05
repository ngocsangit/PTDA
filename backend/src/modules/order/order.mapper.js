import { toIso } from '../../common/utils/date.js';
import { toNumber } from '../../common/utils/number.js';

export function toOrderItemResponse(item) {
  return {
    id: item.id,
    medicineId: item.medicineId,
    medicineName: item.medicineNameSnapshot,
    quantity: item.quantity,
    unitPrice: toNumber(item.unitPrice),
    lineTotal: toNumber(item.lineTotal),
    medicine: item.medicine
      ? {
          id: item.medicine.id,
          code: item.medicine.code,
          name: item.medicine.name,
          unit: item.medicine.unit,
          imageUrl: item.medicine.imageUrl,
          isPrescription: item.medicine.isPrescription,
        }
      : null,
  };
}

export function toOrderTimelineItem(entry) {
  return {
    id: entry.id,
    status: entry.status,
    note: entry.note,
    actor: entry.actor ? { id: entry.actor.id, fullName: entry.actor.fullName } : null,
    changedAt: toIso(entry.changedAt),
  };
}

function toOrderPrescriptionSummary(prescription) {
  if (!prescription) return null;
  return {
    id: prescription.id,
    status: prescription.status,
    originalName: prescription.originalName,
    rejectionReason: prescription.rejectionReason,
    submittedAt: toIso(prescription.submittedAt),
    reviewedAt: toIso(prescription.reviewedAt),
  };
}

function toOrderPaymentSummary(payment) {
  return {
    id: payment.id,
    method: payment.method,
    amount: toNumber(payment.amount),
    status: payment.status,
    transactionCode: payment.transactionCode,
    paidAt: toIso(payment.paidAt),
    createdAt: toIso(payment.createdAt),
  };
}

function toOrderPharmacySummary(pharmacy) {
  if (!pharmacy) return null;
  return {
    id: pharmacy.id,
    pharmacyId: pharmacy.id,
    pharmacyName: pharmacy.pharmacyName,
    address: pharmacy.address,
    province: pharmacy.province,
    district: pharmacy.district,
    phone: pharmacy.phone,
    ...(pharmacy.latitude !== undefined ? { latitude: toNumber(pharmacy.latitude) } : {}),
    ...(pharmacy.longitude !== undefined ? { longitude: toNumber(pharmacy.longitude) } : {}),
    openingHours: pharmacy.openingHours,
  };
}

/** Dòng tóm tắt trong danh sách đơn hàng (OrderHistoryPage, OrderManagePage). */
export function toOrderSummary(order) {
  return {
    id: order.id,
    orderCode: order.orderCode,
    status: order.status,
    paymentStatus: order.paymentStatus,
    deliveryMethod: order.deliveryMethod,
    pharmacyId: order.pharmacyId ?? null,
    pharmacy: toOrderPharmacySummary(order.pharmacy),
    requiresPrescription: order.requiresPrescription,
    recipientName: order.recipientName,
    recipientPhone: order.recipientPhone,
    subtotalAmount: toNumber(order.subtotalAmount),
    shippingFee: toNumber(order.shippingFee),
    discountAmount: toNumber(order.discountAmount),
    totalAmount: toNumber(order.totalAmount),
    itemCount: order._count?.items ?? order.items?.length ?? 0,
    customer: order.user ? { id: order.user.id, fullName: order.user.fullName, email: order.user.email } : undefined,
    prescriptionStatus: order.prescription?.status ?? null,
    createdAt: toIso(order.createdAt),
    updatedAt: toIso(order.updatedAt),
  };
}

/** Chi tiết đầy đủ của một đơn hàng (OrderDetailPage, chi tiết phía ADMIN). */
export function toOrderDetail(order) {
  return {
    id: order.id,
    orderCode: order.orderCode,
    status: order.status,
    paymentStatus: order.paymentStatus,
    deliveryMethod: order.deliveryMethod,
    requiresPrescription: order.requiresPrescription,
    recipientName: order.recipientName,
    recipientPhone: order.recipientPhone,
    shippingAddress: order.shippingAddress,
    addressId: order.addressId,
    pharmacyId: order.pharmacyId ?? null,
    pharmacy: toOrderPharmacySummary(order.pharmacy),
    subtotalAmount: toNumber(order.subtotalAmount),
    shippingFee: toNumber(order.shippingFee),
    discountAmount: toNumber(order.discountAmount),
    totalAmount: toNumber(order.totalAmount),
    promotion: order.promotion
      ? { id: order.promotion.id, code: order.promotion.code, campaignName: order.promotion.campaignName }
      : null,
    cancelReason: order.cancelReason,
    notes: order.notes,
    customer: order.user
      ? { id: order.user.id, fullName: order.user.fullName, email: order.user.email, phone: order.user.phone }
      : undefined,
    items: (order.items ?? []).map(toOrderItemResponse),
    timeline: (order.statusHistory ?? []).map(toOrderTimelineItem),
    payments: (order.payments ?? []).map(toOrderPaymentSummary),
    prescription: toOrderPrescriptionSummary(order.prescription),
    createdAt: toIso(order.createdAt),
    updatedAt: toIso(order.updatedAt),
  };
}