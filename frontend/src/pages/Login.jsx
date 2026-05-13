import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('admin@sgpr.com');
  const [password, setPassword] = useState('admin123');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      const u = await login(email, password);
      nav(u.rol === 'cliente' ? '/menu' : u.rol === 'mesero' ? '/mesero/mesas' : '/admin');
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Error de inicio de sesión');
    } finally { setLoading(false); }
  }

  return (
    <div className="center-screen">
      <form onSubmit={onSubmit} className="card" style={{ width: 380 }}>
        <h2 style={{ marginTop: 0 }}>SGPR — Acceso del personal</h2>
        <p className="muted">Solo personal autorizado (administrador o mesero).</p>

        {err && <div className="alert">{err}</div>}

        <div className="form-group">
          <label>Email</label>
          <input value={email} onChange={e => setEmail(e.target.value)} type="email" required />
        </div>
        <div className="form-group">
          <label>Contraseña</label>
          <input value={password} onChange={e => setPassword(e.target.value)} type="password" required />
        </div>

        <button type="submit" disabled={loading} style={{ width: '100%' }}>
          {loading ? 'Ingresando...' : 'Ingresar'}
        </button>

        <p className="muted" style={{ marginTop: 14, textAlign: 'center' }}>
          <Link to="/">← Volver al menú público</Link>
        </p>
      </form>
    </div>
  );
}
