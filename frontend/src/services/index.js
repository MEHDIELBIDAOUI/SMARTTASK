import { apiRequest } from './api';

export const authService = {
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/auth/me'),
};

export const userService = {
  list: (params) => apiRequest('/users', { params }),
  updateProfile: (payload) => apiRequest('/users/me', { method: 'PUT', body: payload }),
  changePassword: (payload) => apiRequest('/users/me/password', { method: 'PUT', body: payload }),
};

export const projectService = {
  list: (params) => apiRequest('/projects', { params }),
  get: (id) => apiRequest(`/projects/${id}`),
  create: (payload) => apiRequest('/projects', { method: 'POST', body: payload }),
  update: (id, payload) => apiRequest(`/projects/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => apiRequest(`/projects/${id}`, { method: 'DELETE' }),
  addMember: (id, userId) => apiRequest(`/projects/${id}/members`, { method: 'POST', body: { userId } }),
  removeMember: (id, userId) => apiRequest(`/projects/${id}/members/${userId}`, { method: 'DELETE' }),
};

export const taskService = {
  list: (params) => apiRequest('/tasks', { params }),
  get: (id) => apiRequest(`/tasks/${id}`),
  create: (payload) => apiRequest('/tasks', { method: 'POST', body: payload }),
  update: (id, payload) => apiRequest(`/tasks/${id}`, { method: 'PUT', body: payload }),
  updateStatus: (id, status, position = 0) =>
    apiRequest(`/tasks/${id}/status`, { method: 'PATCH', body: { status, position } }),
  remove: (id) => apiRequest(`/tasks/${id}`, { method: 'DELETE' }),
  listComments: (id) => apiRequest(`/tasks/${id}/comments`),
  addComment: (id, content) => apiRequest(`/tasks/${id}/comments`, { method: 'POST', body: { content } }),
  deleteComment: (id, commentId) => apiRequest(`/tasks/${id}/comments/${commentId}`, { method: 'DELETE' }),
};

export const notificationService = {
  list: (params) => apiRequest('/notifications', { params }),
  markAsRead: (id) => apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllAsRead: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
  remove: (id) => apiRequest(`/notifications/${id}`, { method: 'DELETE' }),
};

export const dashboardService = {
  stats: () => apiRequest('/dashboard/stats'),
};

export const adminService = {
  stats: () => apiRequest('/admin/stats'),
  activities: (params) => apiRequest('/admin/activities', { params }),
  updateUserStatus: (id, isActive) =>
    apiRequest(`/admin/users/${id}/status`, { method: 'PATCH', body: { isActive } }),
  updateUserRole: (id, role) =>
    apiRequest(`/admin/users/${id}/role`, { method: 'PATCH', body: { role } }),
};
