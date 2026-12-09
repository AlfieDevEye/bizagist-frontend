import { apiClient } from './client';

export async function getAdminPosts(params = {}) {
  const response = await apiClient.get('/admin/posts', { params });
  return response.data;
}

export async function getAdminPost(postId) {
  const response = await apiClient.get(`/admin/posts/${encodeURIComponent(postId)}`);
  return response.data;
}

export async function createAdminPost(post) {
  const response = await apiClient.post('/admin/posts', post);
  return response.data;
}

export async function updateAdminPost(postId, post) {
  const response = await apiClient.patch(`/admin/posts/${encodeURIComponent(postId)}`, post);
  return response.data;
}

export async function updatePostStatus(postId, status) {
  const response = await apiClient.patch(`/admin/posts/${encodeURIComponent(postId)}/status`, { status });
  return response.data;
}

export async function updatePostFeatured(postId, featured) {
  const response = await apiClient.patch(`/admin/posts/${encodeURIComponent(postId)}/featured`, { featured });
  return response.data;
}

export async function deleteAdminPost(postId) {
  const response = await apiClient.delete(`/admin/posts/${encodeURIComponent(postId)}`);
  return response.data;
}

export async function getAdminCategories() {
  const response = await apiClient.get('/categories');
  return Array.isArray(response.data.items) ? response.data.items : [];
}

export async function createAdminCategory(category) {
  const response = await apiClient.post('/admin/categories', category);
  return response.data;
}

export async function updateAdminCategory(categoryId, category) {
  const response = await apiClient.patch(`/admin/categories/${encodeURIComponent(categoryId)}`, category);
  return response.data;
}

export async function deleteAdminCategory(categoryId) {
  const response = await apiClient.delete(`/admin/categories/${encodeURIComponent(categoryId)}`);
  return response.data;
}

export async function uploadAdminImage(file, onUploadProgress) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await apiClient.post('/admin/uploads/images', formData, { onUploadProgress });
  return response.data;
}
