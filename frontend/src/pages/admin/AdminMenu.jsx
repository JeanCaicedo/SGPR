import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function AdminMenu() {
  const [platos, setPlatos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [nuevo, setNuevo] = useState({ nombre: '', precio: '', categoria_id: '', descripcion: '', imagen_url: '' });
  const [nuevaCategoria, setNuevaCategoria] = useState('');
  const [err, setErr] = useState('');

  async function cargar() {
    const [p, c] = await Promise.all([api.get('/menu/platos'), api.get('/menu/categorias')]);
    setPlatos(p.data); setCategorias(c.data);
  }
  useEffect(() => { cargar(); }, []);

  async function crear() {
    setErr('');
    try {
      await api.post('/menu/platos', {
        nombre: nuevo.nombre,
        descripcion: nuevo.descripcion || undefined,
        precio: Number(nuevo.precio),
        categoria_id: nuevo.categoria_id ? Number(nuevo.categoria_id) : undefined,
        imagen_url: nuevo.imagen_url || undefined,
      });
      setNuevo({ nombre: '', precio: '', categoria_id: '', descripcion: '', imagen_url: '' });
      cargar();
    } catch (e) { setErr(e.response?.data?.error || 'Error'); }
  }

  async function crearCategoria() {
    setErr('');
    if (!nuevaCategoria.trim()) return;
    try {
      await api.post('/menu/categorias', { nombre: nuevaCategoria.trim() });
      setNuevaCategoria('');
      cargar();
    } catch (e) { setErr(e.response?.data?.error || 'Error'); }
  }

  async function toggle(id, disponible) {
    await api.put(`/menu/platos/${id}`, { disponible: !disponible });
    cargar();
  }
  async function eliminar(id) {
    if (!confirm('¿Eliminar plato?')) return;
    await api.delete(`/menu/platos/${id}`);
    cargar();
  }

  return (
    <div>
      <h2>Gestión de menú</h2>
      {err && <div className="alert">{err}</div>}

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Nueva categoría</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            placeholder="Ej: Sopas"
            value={nuevaCategoria}
            onChange={e => setNuevaCategoria(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && crearCategoria()}
          />
          <button onClick={crearCategoria}>Crear categoría</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Nuevo plato</h3>
        <div className="grid grid-3">
          <div><label>Nombre</label><input value={nuevo.nombre} onChange={e => setNuevo({ ...nuevo, nombre: e.target.value })} /></div>
          <div><label>Precio</label><input type="number" value={nuevo.precio} onChange={e => setNuevo({ ...nuevo, precio: e.target.value })} /></div>
          <div>
            <label>Categoría</label>
            <select value={nuevo.categoria_id} onChange={e => setNuevo({ ...nuevo, categoria_id: e.target.value })}>
              <option value="">—</option>
              {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label>Descripción</label>
            <input value={nuevo.descripcion} onChange={e => setNuevo({ ...nuevo, descripcion: e.target.value })} />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label>URL imagen</label>
            <input value={nuevo.imagen_url} onChange={e => setNuevo({ ...nuevo, imagen_url: e.target.value })} />
          </div>
        </div>
        <button onClick={crear} style={{ marginTop: 12 }}>Crear plato</button>
      </div>

      <table>
        <thead><tr><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Disponible</th><th></th></tr></thead>
        <tbody>
          {platos.map(p => (
            <tr key={p.id}>
              <td>{p.nombre}</td>
              <td>{p.categorias?.nombre || '—'}</td>
              <td>${Number(p.precio).toLocaleString()}</td>
              <td>
                <button className={p.disponible ? 'success' : 'secondary'} onClick={() => toggle(p.id, p.disponible)}>
                  {p.disponible ? 'Sí' : 'No'}
                </button>
              </td>
              <td><button className="danger" onClick={() => eliminar(p.id)}>Eliminar</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
