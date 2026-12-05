import { toIso } from '../../common/utils/date.js';

export function toPharmacyResponse(pharmacy, extra = {}) {
  return {
    id: Number(pharmacy.id),
    pharmacyId: Number(pharmacy.id),
    pharmacyName: pharmacy.pharmacyName,
    address: pharmacy.address,
    province: pharmacy.province,
    district: pharmacy.district,
    phone: pharmacy.phone,
    latitude: Number(pharmacy.latitude),
    longitude: Number(pharmacy.longitude),
    openingHours: pharmacy.openingHours,
    isActive: Boolean(pharmacy.isActive),
    createdAt: toIso(pharmacy.createdAt),
    updatedAt: toIso(pharmacy.updatedAt),
    ...extra,
  };
}
