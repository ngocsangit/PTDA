import { addressRepository } from './address.repository.js';
import { toAddressResponse } from './address.mapper.js';
import { withTransaction } from '../../config/db.js';
import { AppError } from '../../common/utils/AppError.js';

const addressNotFound = () => new AppError(404, 'ADDRESS_NOT_FOUND', 'Không tìm thấy địa chỉ');

export const addressService = {
  /**
   * Lấy địa chỉ và bảo đảm nó THUỘC về người dùng (SC06).
   * Địa chỉ của người khác cũng trả 404 để không lộ sự tồn tại của nó.
   * Đây là hàm BE2 (module order) gọi khi đặt hàng: addressService.getOwnedAddress(userId, addressId).
   * Trả về bản ghi Prisma gốc (chưa qua mapper) để order lưu snapshot địa chỉ giao.
   */
  async getOwnedAddress(userId, addressId) {
    const address = await addressRepository.findById(addressId);
    if (!address || address.userId !== userId) throw addressNotFound();
    return address;
  },

  async list(userId) {
    const addresses = await addressRepository.findAllByUser(userId);
    return addresses.map(toAddressResponse);
  },

  /** Địa chỉ đầu tiên luôn là mặc định; đặt địa chỉ mới làm mặc định thì bỏ cờ của địa chỉ cũ. */
  async create(userId, data) {
    const created = await withTransaction(async (tx) => {
      const existing = await addressRepository.countByUser(userId, tx);
      const isDefault = data.isDefault || existing === 0;
      if (isDefault) await addressRepository.clearDefault(userId, null, tx);
      return addressRepository.create({ ...data, isDefault, userId }, tx);
    });
    return toAddressResponse(created);
  },

  async update(userId, addressId, data) {
    const current = await addressService.getOwnedAddress(userId, addressId);

    const updated = await withTransaction(async (tx) => {
      // Địa chỉ đang là mặc định không thể "bỏ mặc định" trực tiếp; phải chọn địa chỉ khác làm mặc định.
      const isDefault = current.isDefault || data.isDefault;
      if (isDefault) await addressRepository.clearDefault(userId, addressId, tx);
      return addressRepository.update(addressId, { ...data, isDefault }, tx);
    });
    return toAddressResponse(updated);
  },

  async setDefault(userId, addressId) {
    await addressService.getOwnedAddress(userId, addressId);
    const updated = await withTransaction(async (tx) => {
      await addressRepository.clearDefault(userId, addressId, tx);
      return addressRepository.update(addressId, { isDefault: true }, tx);
    });
    return toAddressResponse(updated);
  },

  /** Xóa địa chỉ; nếu xóa địa chỉ mặc định thì địa chỉ mới nhất còn lại trở thành mặc định. */
  async remove(userId, addressId) {
    const current = await addressService.getOwnedAddress(userId, addressId);

    await withTransaction(async (tx) => {
      await addressRepository.delete(addressId, tx);
      if (current.isDefault) {
        const next = await addressRepository.findLatestByUser(userId, tx);
        if (next) await addressRepository.update(next.id, { isDefault: true }, tx);
      }
    });
  },
};
