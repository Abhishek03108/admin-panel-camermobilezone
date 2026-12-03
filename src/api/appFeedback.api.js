import apiClient from "./axiosClient.js";

export const appFeedbackApi = {
  list: (params) => apiClient.get("/app-feedback", { params }),
  stats: () => apiClient.get("/app-feedback/stats"),
  update: (id, data) => apiClient.patch(`/app-feedback/${id}`, data),
};
