import axiosClient from './axiosClient';

export const pharmacyApi = {
  async list(params) {
    const res = await axiosClient.get('/pharmacies', { params });
    return res.data;
  },

  async getRegions() {
    const res = await axiosClient.get('/pharmacies/regions');
    return res.data;
  },

  async nearby(params) {
    const res = await axiosClient.get('/pharmacies/nearby', { params });
    return res.data;
  },

  async geocode(address) {
    const res = await axiosClient.get('/pharmacies/geocode', {
      params: { address },
    });
    return res.data;
  },

  async reverseGeocode(lat, lng) {
    const res = await axiosClient.get('/pharmacies/reverse-geocode', {
      params: { lat, lng },
    });
    return res.data;
  },

  async suggest(q) {
    const res = await axiosClient.get('/pharmacies/suggest', {
      params: { q },
    });
    return res.data;
  },

  async placeDetails(placeId) {
    const res = await axiosClient.get('/pharmacies/place-details', {
      params: { placeId },
    });
    return res.data;
  },

  async directions(params) {
    const res = await axiosClient.get('/pharmacies/directions', { params });
    return res.data;
  },

  async checkStock(id, payload) {
    const res = await axiosClient.post(`/pharmacies/${id}/check-stock`, payload);
    return res.data;
  },

  async create(payload) {
    const res = await axiosClient.post('/pharmacies', payload);
    return res.data;
  },

  async update(id, payload) {
    const res = await axiosClient.put(`/pharmacies/${id}`, payload);
    return res.data;
  },

  async setStatus(id, isActive) {
    const res = await axiosClient.patch(`/pharmacies/${id}/status`, { isActive });
    return res.data;
  },

  async remove(id) {
    const res = await axiosClient.delete(`/pharmacies/${id}`);
    return res.data;
  },
};
