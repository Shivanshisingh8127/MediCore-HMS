import api from "./api";

const departmentService = {
  getAll: (activeOnly = false) =>
    api.get("/departments", { params: { activeOnly } }).then((r) => r.data.data),
  getById: (id) => api.get(`/departments/${id}`).then((r) => r.data.data),
  create: (payload) => api.post("/departments", payload).then((r) => r.data.data),
  update: (id, payload) => api.put(`/departments/${id}`, payload).then((r) => r.data.data),
  toggleStatus: (id, active) =>
    api.patch(`/departments/${id}/status`, null, { params: { active } }).then((r) => r.data),
};

export default departmentService;
