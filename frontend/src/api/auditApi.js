import axiosClient from './axiosClient';

export const auditApi = {
  async listAdmin(params) {
    const res = await axiosClient.get('/admin/audit-logs', { params });
    return res.data;
  },
};

