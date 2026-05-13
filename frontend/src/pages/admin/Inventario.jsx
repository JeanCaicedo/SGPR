import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function Inventario() {
  const [items, setItems] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [nuevo, setNuevo] = useState({ nombre: '', unidad: 'unidad', stock: 0, stock_minimo: 0, proveedor_id: '' });

  async function cargar() {
    const [i, p] = await Promise.all([api.get('/inventario'), api.get('/proveedores')]);
    setItems(i.data); setProveedores(p.data);
  }
  useEffect(() => { cargar(); }, []);

  async function crear() {
    await api.post('/inventario', {
      ...nuevo,
      stock: Number(nuevo.stock), stock_minimo: Number(nuevo.stock_minimo),
      proveedor_id: nuevo.proveedor_id ? Number(nuevo.proveedor_id) : null,
    });
    setNuevo({ nombre: '', unidad: 'unidad', stock: 0, stock_minimo: 0, proveedor_id: '' });
    cargar();
  }
  async function actualizar(id, campos) {
    await api.put(`/inventario/${id}`, campos);
    cargar();
  }
  async function eliminar(id) {
    if (!confirm('¿Eliminar insumo?')) return;
    await api.delete(`/inventario/${id}`);
    cargar();
  }

  return (
    <div>
      <h2>Inventario</h2>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>Nuevo insumo</h3>
        <div className="grid grid-3">
          <div><label>Nombre</label><input value={nuevo.nombre} onChange={e => setNuevo({ ...nuevo, nombre: e.target.value })} /></div>
          <div><label>Unidad</label><input value={nuevo.unidad} onChange={e => setNuevo({ ...nuevo, unidad: e.target.value })} /></div>
          <div><label>Stock</label><input type="number" value={nuevo.stock} onChange={e => setNuevo({ ...nuevo, stock: e.target.value })} /></div>
          <div><label>Stock mínimo</label><input type="number" value={nuevo.stock_minimo} onChange={e => setNuevo({ ...nuevo, stock_minimo: e.target.value })} /></div>
          <div>
            <label>Proveedor</label>
            <select value={nuevo.proveedor_id} onChange={e => setNuevo({ ...nuevo, proveedor_id: e.target.value })}>
              <option value="">—</option>
              {proveedores.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </div>
        </div>
        <button onClick={crear} style={{ marginTop: 12 }}>Agregar</button>
      </div>

      <table>
        <thead><tr><th>Insumo</th><th>Unidad</th><th>Stock</th><th>Mínimo</th><th>Proveedor</th><th></th></tr></thead>
        <tbody>
          {items.map(it => (
            <tr key={it.id}>
              <td>{it.nombre}</td>
              <td>{it.unidad}</td>
              <td>
                <input type="number" defaultValue={it.stock}
                  onBlur={e => actualizar(it.id, { stock: Number(e.target.value) })}
                  style={{ width: 90 }} />
                {Number(it.stock) <= Number(it.stock_minimo) && <span className="badge ocupada" style={{ marginLeft: 6 }}>BAJO</span>}
              </td>
              <td>{it.stock_minimo}</td>
              <td>{it.proveedores?.nombre || '—'}</td>
              <td><button className="danger" onClick={() => eliminar(it.id)}>×</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
