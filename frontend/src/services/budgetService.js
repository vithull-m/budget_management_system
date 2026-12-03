import apiRequest from "./api";

export const getBudgets = (month, year) => {
  const query = new URLSearchParams();
  if (month) query.append("month", month);
  if (year) query.append("year", year);
  return apiRequest(`/budgets?${query.toString()}`);
};

export const createBudget = (payload) =>
  apiRequest("/budgets", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateBudget = (id, payload) =>
  apiRequest(`/budgets/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const deleteBudget = (id) =>
  apiRequest(`/budgets/${id}`, {
    method: "DELETE",
  });
