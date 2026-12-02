import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("assistflow_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const protectedPaths = [
        "/customer",
        "/tickets",
        "/agent",
        "/admin",
        "/notifications",
      ];
      const isProtectedPath = protectedPaths.some((path) =>
        window.location.pathname.startsWith(path)
      );
      if (isProtectedPath) {
        localStorage.removeItem("assistflow_token");
      }
      if (
        isProtectedPath &&
        !window.location.pathname.startsWith("/login")
      ) {
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  },
);
