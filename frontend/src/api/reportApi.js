import axiosClient from './axiosClient';

export const reportApi = {
  async getDashboard() {
    const res = await axiosClient.get('/admin/dashboard');
    return res.data;
  },

  async getRevenue(params) {
    const res = await axiosClient.get('/admin/reports/revenue', { params });
    return res.data;
  },

  async getTopMedicines(params) {
    const res = await axiosClient.get('/admin/reports/top-medicines', { params });
    return res.data;
  },
};
