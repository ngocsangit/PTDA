import axiosClient from './axiosClient';

export const promotionApi = {
  async validate({ code, subtotal }) {
    const res = await axiosClient.post('/promotions/validate', { code, subtotal });
    return res.data;
  },

  async listAdmin(params) {
    const res = await axiosClient.get('/admin/promotions', { params });
    return res.data;
  },

  async create(payload) {
    const res = await axiosClient.post('/admin/promotions', payload);
    return res.data;
  },

  async update(id, payload) {
    const res = await axiosClient.put(`/admin/promotions/${id}`, payload);
    return res.data;
  },

  async setStatus(id, isActive) {
    const res = await axiosClient.patch(`/admin/promotions/${id}/status`, { isActive });
    return res.data;
  },
};

