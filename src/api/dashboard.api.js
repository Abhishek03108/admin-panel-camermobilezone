import apiClient from "./axiosClient.js";

export const dashboardApi = {
  summary: () => apiClient.get("/dashboard/summary"),
  // range: 30d | 90d | 365d | all
  refunds: (range) => apiClient.get("/dashboard/refunds", { params: { range } }),
};
