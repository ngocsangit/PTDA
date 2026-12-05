import axiosClient from './axiosClient';

export const prescriptionApi = {
  async upload(orderId, file) {
    const formData = new FormData();
    formData.append('image', file);
    const res = await axiosClient.post(`/orders/${orderId}/prescription`, formData);
    return res.data;
  },

  async fetchImageBlobUrl(prescriptionId) {
    const blob = await axiosClient.get(`/prescriptions/${prescriptionId}/image`, {
      responseType: 'blob',
    });
    return URL.createObjectURL(blob);
  },

  async listAdmin(params) {
    const res = await axiosClient.get('/admin/prescriptions', { params });
    return res.data;
  },

  async getAdminDetail(id) {
    const res = await axiosClient.get(`/admin/prescriptions/${id}`);
    return res.data;
  },

  async approve(id) {
    const res = await axiosClient.patch(`/admin/prescriptions/${id}/approve`);
    return res.data;
  },

  async reject(id, reason) {
    const res = await axiosClient.patch(`/admin/prescriptions/${id}/reject`, { reason });
    return res.data;
  },
};
