import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sgpr_user')) || null; }
    catch { return null; }
  });
  const [loading, setLoading] = useState(false);

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('sgpr_token', data.token);
    localStorage.setItem('sgpr_user', JSON.stringify(data.usuario));
    setUser(data.usuario);
    return data.usuario;
  }

  async function register(payload) {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('sgpr_token', data.token);
    localStorage.setItem('sgpr_user', JSON.stringify(data.usuario));
    setUser(data.usuario);
    return data.usuario;
  }

  function logout() {
    localStorage.removeItem('sgpr_token');
    localStorage.removeItem('sgpr_user');
    setUser(null);
  }

  useEffect(() => {
    const token = localStorage.getItem('sgpr_token');
    if (!token || user) return;
    setLoading(true);
    api.get('/auth/me')
      .then(r => { setUser(r.data); localStorage.setItem('sgpr_user', JSON.stringify(r.data)); })
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, []);

  return (
    <AuthCtx.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
