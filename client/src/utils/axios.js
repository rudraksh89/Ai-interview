import axios from "axios";

export const ServerUrl = import.meta.env.VITE_SERVER_URL || "http://localhost:4000";

const api = axios.create({
  baseURL: ServerUrl,
  withCredentials: true,
});

export default api;
