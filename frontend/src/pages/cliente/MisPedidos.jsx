import { Link } from 'react-router-dom';
import useDatos from '../../hooks/useDatos.js';
import Aviso from '../../components/Aviso.jsx';
import Cargando from '../../components/Cargando.jsx';
import Estado from '../../components/Estado.jsx';
import { dinero, haceCuanto } from '../../utils/formato.js';

export default function MisPedidos() {
  const { datos, error, cargar } = useDatos(['/pedidos?mios=true']);
  const pedidos = datos?.[0] || [];

  return (
    <div>
      <div className="cabecera"><h1>Mis pedidos</h1></div>
      <Aviso error={error} onReintentar={cargar} />
      {!datos && !error && <Cargando filas={3} />}
      {datos && pedidos.length === 0 && (
        <div className="vacio"><p>Aún no has pedido nada.</p><Link className="boton" to="/menu">Ver el menú</Link></div>
      )}
      <div className="historial">
        {pedidos.map(p => (
          <article key={p.id} className="tiquete">
            <div className="papel">
              <header>
                <h2>Pedido {p.id}</h2>
                <p><Estado valor={p.estado} /><time dateTime={p.creado_en}>{haceCuanto(p.creado_en)}</time></p>
              </header>
              <ul>
                {(p.pedido_items || []).map(it => (
                  <li key={it.id}><b>{it.cantidad}</b><span>{it.platos?.nombre}</span><span>{dinero(it.precio_unit * it.cantidad)}</span></li>
                ))}
              </ul>
              <p className="total"><span>Total con impuesto</span><strong>{dinero(p.total)}</strong></p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
