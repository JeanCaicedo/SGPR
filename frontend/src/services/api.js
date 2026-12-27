import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
});

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('sgpr_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('sgpr_token');
      localStorage.removeItem('sgpr_user');
      if (!location.pathname.startsWith('/login')) location.href = '/login?sesion=vencida';
    }
    return Promise.reject(err);
  }
);

export default api;
