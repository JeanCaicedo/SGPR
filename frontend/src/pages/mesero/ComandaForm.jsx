import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function ComandaForm() {
  const [platos, setPlatos] = useState([]);
  const [mesas, setMesas] = useState([]);
  const [mesaId, setMesaId] = useState('');
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    api.get('/menu/platos?soloDisponibles=true').then(r => setPlatos(r.data));
    api.get('/mesas').then(r => setMesas(r.data));
  }, []);

  function agregar(p) {
    setItems(curr => {
      const ex = curr.find(i => i.plato_id === p.id);
      if (ex) return curr.map(i => i.plato_id === p.id ? { ...i, cantidad: i.cantidad + 1 } : i);
      return [...curr, { plato_id: p.id, nombre: p.nombre, precio: Number(p.precio), cantidad: 1, notas: '' }];
    });
  }
  function actualizar(plato_id, cambios) {
    setItems(curr => curr.map(i => i.plato_id === plato_id ? { ...i, ...cambios } : i));
  }
  function quitar(plato_id) { setItems(curr => curr.filter(i => i.plato_id !== plato_id)); }

  const subtotal = items.reduce((s, i) => s + i.precio * i.cantidad, 0);

  async function enviar() {
    setErr(''); setMsg('');
    try {
      const { data } = await api.post('/pedidos', {
        mesa_id: mesaId ? Number(mesaId) : null,
        items: items.map(i => ({ plato_id: i.plato_id, cantidad: i.cantidad, notas: i.notas })),
      });
      await api.patch(`/pedidos/${data.id}/estado`, { estado: 'en_cocina' });
      setMsg(`Comanda #${data.id.slice(0, 8)} enviada a cocina. Total: $${data.total}`);
      setItems([]); setMesaId('');
    } catch (e) {
      setErr(e.response?.data?.error || 'Error');
    }
  }

  return (
    <div>
      <h2>Nueva comanda</h2>
      {msg && <div className="alert success">{msg}</div>}
      {err && <div className="alert">{err}</div>}

      <div className="card" style={{ marginBottom: 16 }}>
        <label>Mesa</label>
        <select value={mesaId} onChange={e => setMesaId(e.target.value)} style={{ maxWidth: 280 }}>
          <option value="">Sin mesa (para llevar / barra)</option>
          {mesas.map(m => <option key={m.id} value={m.id}>Mesa {m.numero} — {m.estado}</option>)}
        </select>
      </div>

      <div className="grid grid-3">
        {platos.map(p => (
          <div key={p.id} className="plato-card">
            <strong>{p.nombre}</strong>
            <span className="muted">{p.descripcion}</span>
            <span className="precio">${Number(p.precio).toLocaleString()}</span>
            <button onClick={() => agregar(p)}>+ Añadir</button>
          </div>
        ))}
      </div>

      {items.length > 0 && (
        <div className="card" style={{ marginTop: 24 }}>
          <h3 style={{ marginTop: 0 }}>Items de la comanda</h3>
          <table>
            <thead><tr><th>Plato</th><th>Cant.</th><th>Notas</th><th>Precio</th><th></th></tr></thead>
            <tbody>
              {items.map(i => (
                <tr key={i.plato_id}>
                  <td>{i.nombre}</td>
                  <td><input type="number" min="1" value={i.cantidad}
                    onChange={e => actualizar(i.plato_id, { cantidad: Number(e.target.value) })}
                    style={{ width: 70 }} /></td>
                  <td><input value={i.notas} onChange={e => actualizar(i.plato_id, { notas: e.target.value })}
                    placeholder="Sin cebolla..." /></td>
                  <td>${(i.precio * i.cantidad).toLocaleString()}</td>
                  <td><button className="danger" onClick={() => quitar(i.plato_id)}>×</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="row between" style={{ marginTop: 12 }}>
            <strong>Subtotal: ${subtotal.toLocaleString()}</strong>
            <button className="success" onClick={enviar}>Enviar a cocina</button>
          </div>
        </div>
      )}
    </div>
  );
}
