import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function Proveedores() {
  const [items, setItems] = useState([]);
  const [nuevo, setNuevo] = useState({ nombre: '', contacto: '', telefono: '', email: '' });

  async function cargar() { const { data } = await api.get('/proveedores'); setItems(data); }
  useEffect(() => { cargar(); }, []);

  async function crear() {
    await api.post('/proveedores', nuevo);
    setNuevo({ nombre: '', contacto: '', telefono: '', email: '' });
    cargar();
  }
  async function eliminar(id) {
    if (!confirm('¿Eliminar proveedor?')) return;
    await api.delete(`/proveedores/${id}`);
    cargar();
  }

  return (
    <div>
      <h2>Proveedores</h2>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="grid grid-4">
          <div><label>Nombre</label><input value={nuevo.nombre} onChange={e => setNuevo({ ...nuevo, nombre: e.target.value })} /></div>
          <div><label>Contacto</label><input value={nuevo.contacto} onChange={e => setNuevo({ ...nuevo, contacto: e.target.value })} /></div>
          <div><label>Teléfono</label><input value={nuevo.telefono} onChange={e => setNuevo({ ...nuevo, telefono: e.target.value })} /></div>
          <div><label>Email</label><input value={nuevo.email} onChange={e => setNuevo({ ...nuevo, email: e.target.value })} /></div>
        </div>
        <button onClick={crear} style={{ marginTop: 12 }}>Agregar</button>
      </div>

      <table>
        <thead><tr><th>Nombre</th><th>Contacto</th><th>Teléfono</th><th>Email</th><th></th></tr></thead>
        <tbody>
          {items.map(p => (
            <tr key={p.id}>
              <td>{p.nombre}</td><td>{p.contacto}</td><td>{p.telefono}</td><td>{p.email}</td>
              <td><button className="danger" onClick={() => eliminar(p.id)}>×</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
