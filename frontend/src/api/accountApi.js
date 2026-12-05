import axiosClient from './axiosClient';

export const accountApi = {
  async getMe() {
    const res = await axiosClient.get('/customers/me');
    return res.data;
  },

  async updateMe(payload) {
    const res = await axiosClient.put('/customers/me', payload);
    return res.data;
  },

  async changePassword(payload) {
    const res = await axiosClient.patch('/accounts/me/password', payload);
    return res.data;
  },

  async listAddresses() {
    const res = await axiosClient.get('/addresses');
    return res.data;
  },

  async createAddress(payload) {
    const res = await axiosClient.post('/addresses', payload);
    return res.data;
  },

  async updateAddress(id, payload) {
    const res = await axiosClient.put(`/addresses/${id}`, payload);
    return res.data;
  },

  async setDefaultAddress(id) {
    const res = await axiosClient.patch(`/addresses/${id}/default`);
    return res.data;
  },

  async deleteAddress(id) {
    await axiosClient.delete(`/addresses/${id}`);
  },

  async listAdminCustomers(params) {
    const res = await axiosClient.get('/admin/customers', { params });
    return res.data;
  },

  async lockCustomer(id, payload = {}) {
    const res = await axiosClient.patch(`/admin/customers/${id}/lock`, payload);
    return res.data;
  },

  async unlockCustomer(id) {
    const res = await axiosClient.patch(`/admin/customers/${id}/unlock`);
    return res.data;
  },
};

