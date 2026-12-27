import { useState } from 'react';
import api from '../../services/api';
import useAccion from '../../hooks/useAccion.js';
import useDatos from '../../hooks/useDatos.js';
import Aviso from '../../components/Aviso.jsx';
import BotonConfirmar from '../../components/BotonConfirmar.jsx';
import Cargando from '../../components/Cargando.jsx';
import Icono from '../../components/Icono.jsx';
import { ROLES } from '../../utils/formato.js';

const VACIO = { nombre: '', email: '', telefono: '', password: '', rol: 'mesero' };

export default function Empleados() {
  const { datos, error, cargar } = useDatos(['/usuarios']);
  const { err, ok, ocupado, hacer } = useAccion(cargar);
  const [nuevo, setNuevo] = useState(VACIO);
  const usuarios = datos?.[0] || [];
  const upd = campo => e => setNuevo({ ...nuevo, [campo]: e.target.value });

  async function crear(e) {
    e.preventDefault();
    if (await hacer(() => api.post('/usuarios', nuevo), `Usuario creado: ${nuevo.nombre}.`)) setNuevo(VACIO);
  }

  return (
    <div>
      <div className="cabecera">
        <h1>Empleados y usuarios</h1>
        <details className="alta">
          <summary><Icono nombre="mas" />Nuevo usuario</summary>
          <form onSubmit={crear}>
            <label className="campo">Nombre<input required value={nuevo.nombre} onChange={upd('nombre')} autoComplete="off" /></label>
            <label className="campo">Rol
              <select value={nuevo.rol} onChange={upd('rol')}>
                {['mesero', 'administrador', 'cliente'].map(r => <option key={r} value={r}>{ROLES[r]}</option>)}
              </select>
            </label>
            <label className="campo">Correo<input type="email" required value={nuevo.email} onChange={upd('email')} autoComplete="off" /></label>
            <label className="campo">Teléfono (opcional)<input type="tel" value={nuevo.telefono} onChange={upd('telefono')} autoComplete="off" /></label>
            <label className="campo">Contraseña inicial<input type="password" required value={nuevo.password} onChange={upd('password')} autoComplete="new-password" /></label>
            <button type="submit" disabled={ocupado}>Crear usuario</button>
          </form>
        </details>
      </div>
      <Aviso error={err || error} exito={ok} onReintentar={err ? undefined : cargar} />

      {!datos && !error && <Cargando filas={5} />}
      {usuarios.length > 0 && (
        <div className="panel tabla"><table>
          <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Acceso</th><th><span className="oculto">Acciones</span></th></tr></thead>
          <tbody>
            {usuarios.map(u => (
              <tr key={u.id} className={u.activo ? '' : 'apagado'}>
                <td><strong>{u.nombre}</strong></td><td>{u.email}</td><td>{ROLES[u.rol]}</td>
                <td>{u.activo ? 'Activo' : 'Desactivado'}</td>
                <td className="num">
                  {u.activo && (
                    <BotonConfirmar className="fantasma" disabled={ocupado} aria-label={`Desactivar a ${u.nombre}`}
                      pregunta={`¿Desactivar a ${u.nombre}?`} detalle="Pierde el acceso en su siguiente petición."
                      accion="Desactivar" onConfirmar={() => hacer(() => api.delete(`/usuarios/${u.id}`))}>Desactivar</BotonConfirmar>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </div>
  );
}
