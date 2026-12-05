import axiosClient from './axiosClient';

export const consultationApi = {
  async createQuestion(payload) {
    const res = await axiosClient.post('/questions', payload);
    return res.data;
  },

  async listMine(params) {
    const res = await axiosClient.get('/questions/my', { params });
    return res.data;
  },

  async listAdmin(params) {
    const res = await axiosClient.get('/admin/questions', { params });
    return res.data;
  },

  async answer(id, content) {
    const res = await axiosClient.post(`/admin/questions/${id}/answers`, { content });
    return res.data;
  },
};

