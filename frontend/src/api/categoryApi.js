import axiosClient from './axiosClient';

export const categoryApi = {
  async listPublic() {
    const res = await axiosClient.get('/categories');
    return res.data;
  },

  async listAdmin(params) {
    const res = await axiosClient.get('/admin/categories', { params });
    return res.data;
  },

  async create(payload) {
    const res = await axiosClient.post('/admin/categories', payload);
    return res.data;
  },

  async update(id, payload) {
    const res = await axiosClient.put(`/admin/categories/${id}`, payload);
    return res.data;
  },

  async setVisibility(id, isVisible) {
    const res = await axiosClient.patch(`/admin/categories/${id}/visibility`, { isVisible });
    return res.data;
  },
};

