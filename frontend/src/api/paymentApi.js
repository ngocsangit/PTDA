import axiosClient from './axiosClient';

export const paymentApi = {
  async create({ orderId, method }) {
    const res = await axiosClient.post('/payments', { orderId, method });
    return res.data;
  },

  async callback({ transactionCode, status, gatewayResponse }) {
    const res = await axiosClient.post('/payments/callback', {
      transactionCode,
      status,
      ...(gatewayResponse ? { gatewayResponse } : {}),
    });
    return res.data;
  },

  async getByOrderId(orderId) {
    const res = await axiosClient.get(`/payments/${orderId}`);
    return res.data;
  },
};
