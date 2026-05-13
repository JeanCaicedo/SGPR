import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function Dashboard() {
  const [resumen, setResumen] = useState(null);
  const [topPlatos, setTopPlatos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [alertas, setAlertas] = useState([]);

  useEffect(() => {
    api.get('/reportes/resumen').then(r => setResumen(r.data));
    api.get('/reportes/platos-mas-vendidos').then(r => setTopPlatos(r.data));
    api.get('/reportes/ventas-diarias').then(r => setVentas(r.data));
    api.get('/inventario/alertas').then(r => setAlertas(r.data));
  }, []);

  return (
    <div>
      <h2>Panel del administrador</h2>
      {alertas.length > 0 && (
        <div className="alert">
          <strong>{alertas.length} insumos con stock bajo:</strong>{' '}
          {alertas.map(a => `${a.nombre} (${a.stock})`).join(', ')}
        </div>
      )}

      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        <div className="stat">
          <div className="num">${Number(resumen?.ventasHoy || 0).toLocaleString()}</div>
          <div className="label">Ventas de hoy</div>
        </div>
        <div className="stat">
          <div className="num">{resumen?.pedidosAbiertos ?? '–'}</div>
          <div className="label">Pedidos abiertos</div>
        </div>
        <div className="stat">
          <div className="num">{resumen?.reservasHoy ?? '–'}</div>
          <div className="label">Reservas hoy</div>
        </div>
        <div className="stat">
          <div className="num">{resumen?.alertasStock ?? '–'}</div>
          <div className="label">Alertas de stock</div>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Top platos vendidos</h3>
          <table>
            <thead><tr><th>Plato</th><th>Unidades</th><th>Ingresos</th></tr></thead>
            <tbody>
              {topPlatos.map(p => (
                <tr key={p.id}>
                  <td>{p.nombre}</td>
                  <td>{p.unidades_vendidas}</td>
                  <td>${Number(p.ingresos).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Ventas por día</h3>
          <table>
            <thead><tr><th>Día</th><th>Pedidos</th><th>Ventas</th></tr></thead>
            <tbody>
              {ventas.map(v => (
                <tr key={v.dia}>
                  <td>{v.dia}</td>
                  <td>{v.pedidos}</td>
                  <td>${Number(v.ventas_totales).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
