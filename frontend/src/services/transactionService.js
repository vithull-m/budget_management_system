import apiRequest from "./api";

export const getTransactions = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.append(key, value);
    }
  });
  const qs = query.toString();
  return apiRequest(`/transactions${qs ? `?${qs}` : ""}`);
};

export const createTransaction = (payload) =>
  apiRequest("/transactions", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateTransaction = (id, payload) =>
  apiRequest(`/transactions/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const deleteTransaction = (id) =>
  apiRequest(`/transactions/${id}`, {
    method: "DELETE",
  });

export const getCategories = (type = "") =>
  apiRequest(`/categories${type ? `?type=${type}` : ""}`);
