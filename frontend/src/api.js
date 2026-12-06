const API_BASE = import.meta.env.VITE_API_URL || "";

async function request(path, options = {}, token = null) {
  const headers = { ...(options.headers || {}) };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const resp = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.error || `Request failed (${resp.status})`);
  }
  return data;
}

export const api = {
  login: (email, password) =>
    request("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),

  register: (payload) =>
    request("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),

  getSubjects: () => request("/api/subjects"),

  createSubject: (payload, token) =>
    request("/api/subjects", { method: "POST", body: JSON.stringify(payload) }, token),

  getMaterials: (subjectId, category) => {
    const qs = category ? `?category=${encodeURIComponent(category)}` : "";
    return request(`/api/subjects/${subjectId}/materials${qs}`);
  },

  uploadMaterial: (subjectId, formData, token) =>
    request(`/api/subjects/${subjectId}/materials`, { method: "POST", body: formData }, token),

  deleteMaterial: (materialId, token) =>
    request(`/api/materials/${materialId}`, { method: "DELETE" }, token),

  getScores: (subjectId, token) => request(`/api/subjects/${subjectId}/scores`, {}, token),

  addScore: (subjectId, payload, token) =>
    request(`/api/subjects/${subjectId}/scores`, { method: "POST", body: JSON.stringify(payload) }, token),

  askTutor: (subjectId, payload, token) =>
    request(`/api/subjects/${subjectId}/tutor`, { method: "POST", body: JSON.stringify(payload) }, token),

  downloadUrl: (materialId) => `${API_BASE}/api/materials/${materialId}/download`,
};
