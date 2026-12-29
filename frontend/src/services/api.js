import axios from 'axios';
import { DEMO, esperarApi, noRespondio, respondio } from './demo.js';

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

if (DEMO) {
  // Antes de cada petición se espera a que la API esté despierta. Así un pedido se envía una sola vez.
  api.interceptors.request.use(async cfg => { await esperarApi(cfg.baseURL); return cfg; });
  api.interceptors.response.use(
    r => { respondio(); return r; },
    err => {
      if (err.response && ![502, 503, 504].includes(err.response.status)) { respondio(); return Promise.reject(err); }
      noRespondio();
      // Las consultas se repiten solas, una vez; los cambios no, porque pudieron llegar
      if (err.config?.method === 'get' && !err.config.repetida) return api({ ...err.config, repetida: true });
      return Promise.reject(err);
    }
  );
}

export default api;
