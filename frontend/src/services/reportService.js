import apiRequest from "./api";

export const getDashboardSummary = (month, year) => {
  const query = new URLSearchParams();
  if (month) query.append("month", month);
  if (year) query.append("year", year);
  const qs = query.toString();
  return apiRequest(`/reports/dashboard${qs ? `?${qs}` : ""}`);
};

export const getMonthlyReport = (month, year) => {
  const query = new URLSearchParams();
  if (month) query.append("month", month);
  if (year) query.append("year", year);
  const qs = query.toString();
  return apiRequest(`/reports/monthly${qs ? `?${qs}` : ""}`);
};
