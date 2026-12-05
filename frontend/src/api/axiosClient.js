import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'pharmacity_token';
export const USER_STORAGE_KEY = 'pharmacity_user';
export const AUTH_EXPIRED_EVENT = 'pharmacity:auth-expired';

const rawApiUrl = import.meta.env.VITE_API_URL?.trim();
const API_BASE_URL = rawApiUrl || '/api/v1';

// Suy ra origin của backend khi VITE_API_URL là URL tuyệt đối (ví dụ http://localhost:5001/api/v1)
export const BACKEND_ORIGIN = (() => {
  if (!rawApiUrl || !/^https?:\/\//i.test(rawApiUrl)) return '';
  try {
    return new URL(rawApiUrl).origin;
  } catch {
    return '';
  }
})();

export function resolveMediaUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('/uploads')) {
    return BACKEND_ORIGIN ? `${BACKEND_ORIGIN}${path}` : path;
  }
  return path;
}

export function normalizeApiError(error) {
  if (!error) {
    return { status: 0, errorCode: 'UNKNOWN_ERROR', message: 'Đã xảy ra lỗi không xác định', details: [] };
  }
  const res = error.response;
  if (!res) {
    return {
      status: 0,
      errorCode: 'NETWORK_ERROR',
      message: 'Không thể kết nối tới máy chủ Pharmacity API. Kiểm tra backend đang chạy.',
      details: [],
    };
  }
  const payload = res.data || {};
  return {
    status: res.status,
    errorCode: payload.errorCode || 'REQUEST_FAILED',
    message: payload.message || `Yêu cầu thất bại (${res.status})`,
    details: Array.isArray(payload.details) ? payload.details : [],
  };
}

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    if (typeof config.headers.delete === 'function') {
      config.headers.delete('Content-Type');
    } else {
      delete config.headers['Content-Type'];
    }
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    if (error?.response?.data instanceof Blob) {
      const contentType = String(error.response.headers?.['content-type'] || '');
      if (contentType.includes('application/json') || contentType.includes('text/')) {
        try {
          const text = await error.response.data.text();
          error.response.data = JSON.parse(text);
        } catch {
          // Giữ nguyên dữ liệu Blob nếu không parse được JSON
        }
      }
    }

    const normalized = normalizeApiError(error);
    const requestUrl = error.config?.url || '';
    const isAuthEndpoint = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    const shouldInvalidateSession =
      !isAuthEndpoint &&
      (normalized.status === 401 ||
        (normalized.status === 403 && normalized.errorCode === 'ACCOUNT_LOCKED'));

    if (shouldInvalidateSession && localStorage.getItem(TOKEN_STORAGE_KEY)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(
        new CustomEvent(AUTH_EXPIRED_EVENT, {
          detail: { errorCode: normalized.errorCode, message: normalized.message },
        }),
      );
    }

    return Promise.reject(normalized);
  },
);

export default axiosClient;

