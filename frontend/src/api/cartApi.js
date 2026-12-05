import axiosClient from './axiosClient';

export const cartApi = {
  async getCart() {
    const res = await axiosClient.get('/cart');
    return res.data;
  },

  async addItem({ medicineId, quantity = 1 }) {
    const res = await axiosClient.post('/cart/items', { medicineId, quantity });
    return res.data;
  },

  async updateItemQuantity(itemId, quantity) {
    const res = await axiosClient.patch(`/cart/items/${itemId}`, { quantity });
    return res.data;
  },

  async removeItem(itemId) {
    await axiosClient.delete(`/cart/items/${itemId}`);
  },
};

