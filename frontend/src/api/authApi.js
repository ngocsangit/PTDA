import axiosClient from './axiosClient';

export const authApi = {
  async register(payload) {
    const res = await axiosClient.post('/auth/register', payload);
    return res.data;
  },

  async login(payload) {
    const res = await axiosClient.post('/auth/login', payload);
    return res.data;
  },

  async logout() {
    const res = await axiosClient.post('/auth/logout');
    return res.data;
  },
};

