import { Link } from 'react-router-dom';
import useDatos from '../../hooks/useDatos.js';
import Aviso from '../../components/Aviso.jsx';
import Cargando from '../../components/Cargando.jsx';
import GraficoVentas from '../../components/GraficoVentas.jsx';
import Icono from '../../components/Icono.jsx';
import Ilustracion from '../../components/Ilustracion.jsx';
import { cantidad, dinero } from '../../utils/formato.js';

export default function Dashboard() {
  const { datos, error, cargar } = useDatos([
    '/reportes/resumen', '/reportes/platos-mas-vendidos', '/reportes/ventas-diarias', '/inventario/alertas',
  ]);
  const [resumen, top, ventas, alertas] = datos || [];
  const masVendido = Math.max(...(top || []).map(p => Number(p.unidades_vendidas)), 1);

  return (
    <div>
      <div className="cabecera"><h1>Resumen</h1></div>
      <Aviso error={error} onReintentar={cargar} />
      {!datos && !error && <Cargando />}
      {datos && (
        <div className="resumen">
          <section className="panel ventas">
            <header>
              <div>
                <h2>Ventas de hoy</h2>
                <p className="cifra">{dinero(resumen.ventasHoy)}</p>
              </div>
              <ul className="ahora">
                <li><Icono nombre="pedidos" tam={24} /><span><strong>{resumen.pedidosAbiertos}</strong> {resumen.pedidosAbiertos === 1 ? 'pedido abierto' : 'pedidos abiertos'}</span></li>
                <li><Icono nombre="reservas" tam={24} /><span><strong>{resumen.reservasHoy}</strong> {resumen.reservasHoy === 1 ? 'reserva para hoy' : 'reservas para hoy'}</span></li>
              </ul>
            </header>
            <GraficoVentas ventas={ventas} />
          </section>

          <section className="panel compras">
            <h2>Por reponer</h2>
            {alertas.length === 0 && <p className="vacio">Todos los insumos están por encima de su mínimo.</p>}
            <ul>
              {alertas.slice(0, 5).map(a => (
                <li key={a.id}>
                  <div><strong>{a.nombre}</strong><span className="suave">{a.proveedor || 'Sin proveedor'}</span></div>
                  <p className={Number(a.stock) === 0 ? 'agotado' : ''}>
                    <Icono nombre="alerta" tam={18} />
                    {Number(a.stock) === 0 ? 'Agotado' : `Quedan ${cantidad(a.stock)} ${a.unidad}`}
                    <span className="suave">mínimo {cantidad(a.stock_minimo)}</span>
                  </p>
                </li>
              ))}
            </ul>
            <Link className="boton secundario" to="/admin/inventario">{alertas.length > 5 ? `Ver los ${alertas.length} en inventario` : 'Ir al inventario'}</Link>
          </section>

          <section className="panel favoritos">
            <h2>Platos más vendidos</h2>
            {top.length === 0 && <p className="vacio">Aún no hay platos cobrados.</p>}
            <ol>
              {top.slice(0, 6).map(p => (
                <li key={p.id}>
                  <Ilustracion nombre={p.nombre} />
                  <div>
                    <p><strong>{p.nombre}</strong><span>{dinero(p.ingresos)}</span></p>
                    <p className="medida"><i style={{ width: `${p.unidades_vendidas / masVendido * 82}%` }} />{cantidad(p.unidades_vendidas)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </div>
  );
}
