import { apiClient } from './client';

export async function register(values) {
  const response = await apiClient.post('/auth/register', values);
  return response.data;
}

export async function login(values) {
  const response = await apiClient.post('/auth/login', values);
  return response.data;
}

export async function getCurrentUser() {
  try {
    const response = await apiClient.get('/auth/me');
    return response.data.user || null;
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export async function logout() {
  const response = await apiClient.post('/auth/logout');
  return response.data;
}
