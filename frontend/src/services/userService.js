import api from "./api";

const userService = {
  getUsers: (params) => api.get("/users", { params }).then((r) => r.data.data),
  createStaff: (payload) => api.post("/users", payload).then((r) => r.data.data),
  toggleStatus: (id, enabled) =>
    api.patch(`/users/${id}/status`, null, { params: { enabled } }).then((r) => r.data.data),
};

export default userService;
