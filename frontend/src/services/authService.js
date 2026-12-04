import apiRequest from "./api";

export const registerUser = (payload) =>
  apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const loginUser = (payload) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const requestPasswordReset = (payload) =>
  apiRequest("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const resetPassword = (payload) =>
  apiRequest("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const getCurrentUser = () => apiRequest("/auth/me");

export const updateAccountProfile = (payload) =>
  apiRequest("/auth/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
