import axiosClient from './axiosClient';

export const orderApi = {
  async create(payload) {
    const res = await axiosClient.post('/orders', payload);
    return res.data;
  },

  async listMine(params) {
    const res = await axiosClient.get('/orders/my', { params });
    return res.data;
  },

  async getMyDetail(id) {
    const res = await axiosClient.get(`/orders/${id}`);
    return res.data;
  },

  async cancelMyOrder(id, reason) {
    const res = await axiosClient.patch(`/orders/${id}/cancel`, reason ? { reason } : {});
    return res.data;
  },

  async reorder(id) {
    const res = await axiosClient.post(`/orders/${id}/reorder`);
    return res.data;
  },

  async listAdmin(params) {
    const res = await axiosClient.get('/admin/orders', { params });
    return res.data;
  },

  async getAdminDetail(id) {
    const res = await axiosClient.get(`/admin/orders/${id}`);
    return res.data;
  },

  async updateAdminStatus(id, payload) {
    const res = await axiosClient.patch(`/admin/orders/${id}/status`, payload);
    return res.data;
  },
};
