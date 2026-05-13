import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ nombre: '', email: '', telefono: '', password: '' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  function upd(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function onSubmit(e) {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      await register({ ...form, rol: 'cliente' });
      nav('/menu');
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Error de registro');
    } finally { setLoading(false); }
  }

  return (
    <div className="center-screen">
      <form onSubmit={onSubmit} className="card" style={{ width: 420 }}>
        <h2 style={{ marginTop: 0 }}>Crear cuenta de cliente</h2>
        {err && <div className="alert">{err}</div>}

        <div className="form-group">
          <label>Nombre</label>
          <input value={form.nombre} onChange={e => upd('nombre', e.target.value)} required />
        </div>
        <div className="form-group">
          <label>Email</label>
          <input type="email" value={form.email} onChange={e => upd('email', e.target.value)} required />
        </div>
        <div className="form-group">
          <label>Teléfono</label>
          <input value={form.telefono} onChange={e => upd('telefono', e.target.value)} />
        </div>
        <div className="form-group">
          <label>Contraseña (mín. 6)</label>
          <input type="password" value={form.password} onChange={e => upd('password', e.target.value)} required minLength={6} />
        </div>

        <button type="submit" disabled={loading} style={{ width: '100%' }}>
          {loading ? 'Creando...' : 'Crear cuenta'}
        </button>
        <p className="muted" style={{ marginTop: 14, textAlign: 'center' }}>
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
        </p>
      </form>
    </div>
  );
}
