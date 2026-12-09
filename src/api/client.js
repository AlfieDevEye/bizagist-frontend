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

export const apiClient = axios.create({ baseURL: '/api/v1', withCredentials: true });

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
