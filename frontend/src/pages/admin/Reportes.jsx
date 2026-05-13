import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function Reportes() {
  const [ventas, setVentas] = useState([]);
  const [top, setTop] = useState([]);

  useEffect(() => {
    api.get('/reportes/ventas-diarias').then(r => setVentas(r.data));
    api.get('/reportes/platos-mas-vendidos').then(r => setTop(r.data));
  }, []);

  const totalMes = ventas.reduce((s, v) => s + Number(v.ventas_totales), 0);

  return (
    <div>
      <h2>Reportes</h2>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>Ventas últimos 30 días</h3>
        <p><strong>Total acumulado:</strong> ${totalMes.toLocaleString()}</p>
        <table>
          <thead><tr><th>Día</th><th>Pedidos</th><th>Ventas</th></tr></thead>
          <tbody>
            {ventas.map(v => (
              <tr key={v.dia}>
                <td>{v.dia}</td><td>{v.pedidos}</td>
                <td>${Number(v.ventas_totales).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Top 10 platos más vendidos</h3>
        <table>
          <thead><tr><th>#</th><th>Plato</th><th>Unidades</th><th>Ingresos</th></tr></thead>
          <tbody>
            {top.map((p, i) => (
              <tr key={p.id}>
                <td>{i + 1}</td><td>{p.nombre}</td>
                <td>{p.unidades_vendidas}</td>
                <td>${Number(p.ingresos).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
