import apiRequest from "./api";

export const getAdminStats = () => apiRequest("/admin/stats");

export const getAllUsers = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.append(key, value);
    }
  });
  const qs = query.toString();
  return apiRequest(`/admin/users${qs ? `?${qs}` : ""}`);
};

export const updateUserStatus = (id, isActive) =>
  apiRequest(`/admin/users/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });

export const updateUserRole = (id, role) =>
  apiRequest(`/admin/users/${id}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });

export const deleteUser = (id) =>
  apiRequest(`/admin/users/${id}`, {
    method: "DELETE",
  });

export const createCategory = (payload) =>
  apiRequest("/categories", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateCategory = (id, payload) =>
  apiRequest(`/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const deleteCategory = (id) =>
  apiRequest(`/categories/${id}`, {
    method: "DELETE",
  });
