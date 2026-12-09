import { apiClient } from './client';

export async function getPosts(params = {}) {
  const response = await apiClient.get('/posts', { params });
  return response.data;
}

export async function getPost(slug) {
  const response = await apiClient.get(`/posts/${encodeURIComponent(slug)}`);
  return response.data;
}

export async function getCategoryPosts(slug, params = {}) {
  const response = await apiClient.get(`/categories/${encodeURIComponent(slug)}/posts`, { params });
  return response.data;
}

export async function likePost(postId) {
  const response = await apiClient.post(`/posts/${encodeURIComponent(postId)}/likes`);
  return response.data;
}

export async function unlikePost(postId) {
  const response = await apiClient.delete(`/posts/${encodeURIComponent(postId)}/likes`);
  return response.data;
}

export async function getComments(postId, params = {}) {
  const response = await apiClient.get(`/posts/${encodeURIComponent(postId)}/comments`, { params });
  return response.data;
}

export async function createComment(postId, data) {
  const response = await apiClient.post(`/posts/${encodeURIComponent(postId)}/comments`, data);
  return response.data;
}

export async function deleteComment(commentId) {
  const response = await apiClient.delete(`/comments/${encodeURIComponent(commentId)}`);
  return response.data;
}
