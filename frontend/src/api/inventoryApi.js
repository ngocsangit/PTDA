import axiosClient from './axiosClient';

export const inventoryApi = {
  async listBatches(params) {
    const res = await axiosClient.get('/admin/inventory/batches', { params });
    return res.data;
  },

  async createBatch(payload) {
    const res = await axiosClient.post('/admin/inventory/batches', payload);
    return res.data;
  },

  async updateBatchStock(id, payload) {
    const res = await axiosClient.patch(`/admin/inventory/batches/${id}`, payload);
    return res.data;
  },

  async getAlerts(params) {
    const res = await axiosClient.get('/admin/inventory/alerts', { params });
    return res.data;
  },
};

