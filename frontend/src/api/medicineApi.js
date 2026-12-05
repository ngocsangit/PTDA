import axiosClient from './axiosClient';

export const medicineApi = {
  async listPublic(params) {
    const res = await axiosClient.get('/medicines', { params });
    return res.data;
  },

  async getPublicDetail(id) {
    const res = await axiosClient.get(`/medicines/${id}`);
    return res.data;
  },

  async listBrands() {
    const res = await axiosClient.get('/brands');
    return res.data;
  },

  async listAdmin(params) {
    const res = await axiosClient.get('/admin/medicines', { params });
    return res.data;
  },

  async getAdminDetail(id) {
    const res = await axiosClient.get(`/admin/medicines/${id}`);
    return res.data;
  },

  async create(payload) {
    const res = await axiosClient.post('/admin/medicines', payload);
    return res.data;
  },

  async update(id, payload) {
    const res = await axiosClient.put(`/admin/medicines/${id}`, payload);
    return res.data;
  },

  async setVisibility(id, isHidden) {
    const res = await axiosClient.patch(`/admin/medicines/${id}/visibility`, { isHidden });
    return res.data;
  },

  async uploadImage(id, file) {
    const formData = new FormData();
    formData.append('image', file);
    const res = await axiosClient.post(`/admin/medicines/${id}/image`, formData);
    return res.data;
  },
};

