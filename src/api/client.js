import axios from 'axios';

export const normalizeApiError = (error) => {
  const response = error?.response;
  const payload = response?.data?.error;
  return {
    code: payload?.code || (response ? 'REQUEST_FAILED' : 'NETWORK_ERROR'),
    message: payload?.message || (response ? 'The request could not be completed.' : 'The server could not be reached.'),
    fields: Array.isArray(payload?.fields) ? payload.fields : null,
    status: response?.status || 0,
  };
};

const configuredApiBaseUrl = import.meta.env.VITE_BASE_URL?.trim();
const defaultApiBaseUrl = import.meta.env.DEV
  ? '/api/v1'
  : 'https://bizagist-backend.vercel.app/api/v1';
const apiBaseUrl = (configuredApiBaseUrl || defaultApiBaseUrl).replace(/\/+$/, '');

export const apiClient = axios.create({ baseURL: apiBaseUrl, withCredentials: true });

apiClient.interceptors.request.use((config) => {
  if (['post', 'patch', 'put', 'delete'].includes(config.method?.toLowerCase())) {
    config.headers.set('X-Bizagist-Request', '1');
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error)),
);
