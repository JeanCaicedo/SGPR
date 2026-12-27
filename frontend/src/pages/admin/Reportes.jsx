import useDatos from '../../hooks/useDatos.js';
import Aviso from '../../components/Aviso.jsx';
import Cargando from '../../components/Cargando.jsx';
import GraficoVentas from '../../components/GraficoVentas.jsx';
import Ilustracion from '../../components/Ilustracion.jsx';
import { cantidad, dia, dinero } from '../../utils/formato.js';

export default function Reportes() {
  const { datos, error, cargar } = useDatos(['/reportes/ventas-diarias', '/reportes/platos-mas-vendidos']);
  const [ventas, top] = datos || [[], []];
  const total = ventas.reduce((s, v) => s + Number(v.ventas_totales), 0);

  return (
    <div>
      <div className="cabecera"><h1>Reportes</h1></div>
      <Aviso error={error} onReintentar={cargar} />
      {!datos && !error && <Cargando />}
      {datos && (
        <div className="reportes">
          <section className="panel ventas">
            <header>
              <div><h2>Total vendido</h2><p className="cifra">{dinero(total)}</p></div>
              {ventas.length > 0 && <p className="promedio">Promedio por día<strong>{dinero(total / ventas.length)}</strong></p>}
            </header>
            <GraficoVentas ventas={ventas} />
          </section>

          <section className="panel">
            <h2>Diez platos más vendidos</h2>
            {top.length === 0 && <p className="vacio">Aún no hay platos cobrados.</p>}
            {top.length > 0 && (
              <div className="tabla"><table>
                <thead><tr><th>Plato</th><th className="num">Unidades</th><th className="num">Ingresos</th></tr></thead>
                <tbody>
                  {top.map(p => (
                    <tr key={p.id}>
                      <td><span className="con-dibujo"><Ilustracion nombre={p.nombre} />{p.nombre}</span></td>
                      <td className="num">{cantidad(p.unidades_vendidas)}</td>
                      <td className="num">{dinero(p.ingresos)}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
          </section>

          {ventas.length > 0 && (
            <section className="panel">
              <h2>Ventas por día</h2>
              <div className="tabla"><table>
                <thead><tr><th>Día</th><th className="num">Pedidos</th><th className="num">Ventas</th></tr></thead>
                <tbody>
                  {ventas.map(v => (
                    <tr key={v.dia}><td>{dia(v.dia)}</td><td className="num">{v.pedidos}</td><td className="num">{dinero(v.ventas_totales)}</td></tr>
                  ))}
                </tbody>
              </table></div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
