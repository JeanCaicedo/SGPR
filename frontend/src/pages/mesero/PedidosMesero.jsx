import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function PedidosMesero() {
  const [pedidos, setPedidos] = useState([]);
  const [err, setErr] = useState('');

  async function cargar() {
    const { data } = await api.get('/pedidos');
    setPedidos(data.filter(p => p.estado !== 'pagado' && p.estado !== 'cancelado'));
  }
  useEffect(() => {
    cargar();
    const t = setInterval(cargar, 8000);
    return () => clearInterval(t);
  }, []);

  async function cambiar(id, estado) {
    try { await api.patch(`/pedidos/${id}/estado`, { estado }); cargar(); }
    catch (e) { setErr(e.response?.data?.error || 'Error'); }
  }
  async function facturar(id) {
    try {
      await api.post(`/pedidos/${id}/facturar`, { metodo_pago: 'efectivo' });
      cargar();
    } catch (e) { setErr(e.response?.data?.error || 'Error'); }
  }

  return (
    <div>
      <h2>Pedidos activos</h2>
      {err && <div className="alert">{err}</div>}
      {pedidos.length === 0 && <p className="muted">No hay pedidos activos.</p>}

      {pedidos.map(p => (
        <div key={p.id} className="card" style={{ marginBottom: 12 }}>
          <div className="row between">
            <div>
              <strong>#{p.id.slice(0, 8)}</strong>
              <span style={{ marginLeft: 10 }} className={`badge ${p.estado}`}>{p.estado}</span>
              {p.mesas && <span style={{ marginLeft: 10 }}>Mesa {p.mesas.numero}</span>}
            </div>
            <strong>Total: ${Number(p.total).toLocaleString()}</strong>
          </div>
          <ul>
            {(p.pedido_items || []).map(it => (
              <li key={it.id}>{it.cantidad} × {it.platos?.nombre}{it.notas && ` — ${it.notas}`}</li>
            ))}
          </ul>
          <div className="row">
            {p.estado === 'abierto' && <button onClick={() => cambiar(p.id, 'en_cocina')}>Enviar a cocina</button>}
            {p.estado === 'en_cocina' && <button onClick={() => cambiar(p.id, 'servido')}>Marcar servido</button>}
            {p.estado === 'servido' && <button className="success" onClick={() => facturar(p.id)}>Facturar</button>}
            <button className="danger" onClick={() => cambiar(p.id, 'cancelado')}>Cancelar</button>
          </div>
        </div>
      ))}
    </div>
  );
}
