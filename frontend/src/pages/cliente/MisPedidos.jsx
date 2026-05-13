import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function MisPedidos() {
  const [pedidos, setPedidos] = useState([]);
  useEffect(() => { api.get('/pedidos?mios=true').then(r => setPedidos(r.data)); }, []);

  return (
    <div>
      <h2>Mis pedidos</h2>
      {pedidos.length === 0 && <p className="muted">Aún no tienes pedidos.</p>}
      {pedidos.map(p => (
        <div key={p.id} className="card" style={{ marginBottom: 12 }}>
          <div className="row between">
            <strong>#{p.id.slice(0, 8)}</strong>
            <span className={`badge ${p.estado}`}>{p.estado}</span>
          </div>
          <p className="muted">{new Date(p.creado_en).toLocaleString()}</p>
          <ul>
            {(p.pedido_items || []).map(it => (
              <li key={it.id}>
                {it.cantidad} × {it.platos?.nombre} — ${(it.precio_unit * it.cantidad).toLocaleString()}
              </li>
            ))}
          </ul>
          <strong>Total: ${Number(p.total).toLocaleString()}</strong>
        </div>
      ))}
    </div>
  );
}
