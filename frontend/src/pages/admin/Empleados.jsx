import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function Empleados() {
  const [usuarios, setUsuarios] = useState([]);
  const [nuevo, setNuevo] = useState({ nombre: '', email: '', telefono: '', password: '', rol: 'mesero' });
  const [err, setErr] = useState('');

  async function cargar() { const { data } = await api.get('/usuarios'); setUsuarios(data); }
  useEffect(() => { cargar(); }, []);

  async function crear() {
    setErr('');
    try {
      await api.post('/usuarios', nuevo);
      setNuevo({ nombre: '', email: '', telefono: '', password: '', rol: 'mesero' });
      cargar();
    } catch (e) { setErr(e.response?.data?.error || 'Error'); }
  }
  async function desactivar(id) {
    if (!confirm('¿Desactivar usuario?')) return;
    await api.delete(`/usuarios/${id}`); cargar();
  }

  return (
    <div>
      <h2>Empleados y usuarios</h2>
      {err && <div className="alert">{err}</div>}

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>Crear usuario</h3>
        <div className="grid grid-3">
          <div><label>Nombre</label><input value={nuevo.nombre} onChange={e => setNuevo({ ...nuevo, nombre: e.target.value })} /></div>
          <div><label>Email</label><input value={nuevo.email} onChange={e => setNuevo({ ...nuevo, email: e.target.value })} /></div>
          <div><label>Teléfono</label><input value={nuevo.telefono} onChange={e => setNuevo({ ...nuevo, telefono: e.target.value })} /></div>
          <div><label>Contraseña</label><input type="password" value={nuevo.password} onChange={e => setNuevo({ ...nuevo, password: e.target.value })} /></div>
          <div>
            <label>Rol</label>
            <select value={nuevo.rol} onChange={e => setNuevo({ ...nuevo, rol: e.target.value })}>
              <option value="mesero">Mesero</option>
              <option value="administrador">Administrador</option>
              <option value="cliente">Cliente</option>
            </select>
          </div>
        </div>
        <button onClick={crear} style={{ marginTop: 12 }}>Crear</button>
      </div>

      <table>
        <thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Activo</th><th></th></tr></thead>
        <tbody>
          {usuarios.map(u => (
            <tr key={u.id}>
              <td>{u.nombre}</td><td>{u.email}</td><td>{u.rol}</td>
              <td>{u.activo ? 'Sí' : 'No'}</td>
              <td>{u.activo && <button className="danger" onClick={() => desactivar(u.id)}>Desactivar</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
