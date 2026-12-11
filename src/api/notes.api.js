import apiClient from "./axiosClient.js";

/** "My Notes": private pages for the signed-in admin. */
export const notesApi = {
  list: () => apiClient.get("/notes"),
  create: (title) => apiClient.post("/notes", title ? { title } : {}),
  update: (id, data) => apiClient.patch(`/notes/${id}`, data),
  remove: (id) => apiClient.delete(`/notes/${id}`),
};
