import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Aviso from '../components/Aviso.jsx';
import Icono from '../components/Icono.jsx';
import MesaServida from '../components/MesaServida.jsx';
import { mensajeError } from '../utils/formato.js';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ nombre: '', email: '', telefono: '', password: '' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const upd = campo => e => setForm(f => ({ ...f, [campo]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      await register({ ...form, rol: 'cliente' });
      nav('/menu');
    } catch (e2) {
      setErr(mensajeError(e2));
    } finally { setLoading(false); }
  }

  return (
    <main className="ingreso">
      <form onSubmit={onSubmit}>
        <Link to="/" className="volver"><Icono nombre="flecha" />Menú público</Link>
        <h1>Crear cuenta de cliente</h1>
        <p className="suave">Con tu cuenta puedes pedir y reservar mesa.</p>
        <Aviso error={err} />
        <label className="campo">Nombre<input value={form.nombre} onChange={upd('nombre')} autoComplete="name" required minLength={2} /></label>
        <label className="campo">Correo<input type="email" value={form.email} onChange={upd('email')} autoComplete="email" required /></label>
        <label className="campo">Teléfono (opcional)<input type="tel" value={form.telefono} onChange={upd('telefono')} autoComplete="tel" /></label>
        <label className="campo">Contraseña
          <input type="password" value={form.password} onChange={upd('password')} autoComplete="new-password" required minLength={6} aria-describedby="regla" />
          <small id="regla">Mínimo 6 caracteres.</small>
        </label>
        <button type="submit" className="ancho" disabled={loading}>{loading ? 'Creando cuenta' : 'Crear cuenta'}</button>
        <p className="suave">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
      </form>
      <MesaServida />
    </main>
  );
}
