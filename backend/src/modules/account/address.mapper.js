import { toIso } from '../../common/utils/date.js';

export function toAddressResponse(address) {
  return {
    id: address.id,
    recipientName: address.recipientName,
    phone: address.phone,
    streetAddress: address.streetAddress,
    ward: address.ward,
    district: address.district,
    city: address.city,
    area: address.area,
    isDefault: address.isDefault,
    createdAt: toIso(address.createdAt),
  };
}
