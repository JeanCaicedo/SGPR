import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Aviso from '../components/Aviso.jsx';
import Icono from '../components/Icono.jsx';
import MesaServida from '../components/MesaServida.jsx';
import { mensajeError } from '../utils/formato.js';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const vencida = useSearchParams()[0].get('sesion') === 'vencida';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      const u = await login(email, password);
      nav(u.rol === 'cliente' ? '/menu' : u.rol === 'mesero' ? '/mesero/mesas' : '/admin');
    } catch (e2) {
      setErr(e2.response?.status === 401 ? 'El correo o la contraseña no coinciden.' : mensajeError(e2));
    } finally { setLoading(false); }
  }

  return (
    <main className="ingreso">
      <form onSubmit={onSubmit}>
        <Link to="/" className="volver"><Icono nombre="flecha" />Menú público</Link>
        <h1>Acceso del personal</h1>
        <p className="suave">Solo personal autorizado: administrador o mesero.</p>
        <Aviso error={err || (vencida && !loading && 'Tu sesión terminó. Ingresa de nuevo.')} />
        <label className="campo">Correo
          <input value={email} onChange={e => setEmail(e.target.value)} type="email" autoComplete="username" required />
        </label>
        <label className="campo">Contraseña
          <input value={password} onChange={e => setPassword(e.target.value)} type="password" autoComplete="current-password" required />
        </label>
        <button type="submit" className="ancho" disabled={loading}>{loading ? 'Ingresando' : 'Ingresar'}</button>
      </form>
      <MesaServida />
    </main>
  );
}
