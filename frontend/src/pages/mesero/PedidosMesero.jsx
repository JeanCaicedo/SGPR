import { Link } from 'react-router-dom';
import api from '../../services/api';
import useAccion from '../../hooks/useAccion.js';
import useDatos from '../../hooks/useDatos.js';
import Aviso from '../../components/Aviso.jsx';
import BotonConfirmar from '../../components/BotonConfirmar.jsx';
import Cargando from '../../components/Cargando.jsx';
import Icono from '../../components/Icono.jsx';
import { ESTADOS, dinero, haceCuanto } from '../../utils/formato.js';

const COLUMNAS = [
  { estado: 'abierto', titulo: 'Abiertos', vacio: 'No hay pedidos por enviar.' },
  { estado: 'en_cocina', titulo: 'En cocina', vacio: 'La cocina está al día.' },
  { estado: 'servido', titulo: 'Servidos, por cobrar', vacio: 'No hay cuentas por cobrar.' },
];
// Se piden por estado para no bajar todo el historial cada 8 segundos
const RUTAS = COLUMNAS.map(c => `/pedidos?estado=${c.estado}`);

export default function PedidosMesero() {
  const { datos, error, cargar } = useDatos(RUTAS, 8000);
  const { err, ocupado, hacer } = useAccion(cargar);

  const cambiar = (id, estado) => hacer(() => api.patch(`/pedidos/${id}/estado`, { estado }));
  const facturar = id => hacer(() => api.post(`/pedidos/${id}/facturar`, { metodo_pago: 'efectivo' }));

  return (
    <div>
      <div className="cabecera">
        <h1>Pedidos activos</h1>
        <Link className="boton" to="/mesero/comanda"><Icono nombre="mas" />Nueva comanda</Link>
      </div>
      <Aviso error={err || error} onReintentar={err ? undefined : cargar} />
      {!datos && !error && <Cargando filas={3} />}

      {datos && (
        <div className="cocina">
          {COLUMNAS.map((c, i) => {
            // Lo más antiguo primero: es lo que lleva más tiempo esperando
            const suyos = [...datos[i]].reverse();
            return (
              <section key={c.estado} className={`carril ${c.estado}`}>
                <h2><Icono nombre={ESTADOS[c.estado].icono} />{c.titulo}<span>{suyos.length}</span></h2>
                {suyos.length === 0 && <p className="vacio">{c.vacio}</p>}
                {suyos.map(p => (
                  <article key={p.id} className="tiquete">
                    <div className="papel">
                      <header>
                        <h3>{p.mesas ? `Mesa ${p.mesas.numero}` : 'Sin mesa'}</h3>
                        <p>Pedido {p.id}<time dateTime={p.creado_en}>{haceCuanto(p.creado_en)}</time></p>
                      </header>
                      <ul>
                        {(p.pedido_items || []).map(it => (
                          <li key={it.id}><b>{it.cantidad}</b><span>{it.platos?.nombre}{it.notas && <em>{it.notas}</em>}</span></li>
                        ))}
                      </ul>
                      <p className="total"><span>Total</span><strong>{dinero(p.total)}</strong></p>
                      <div className="fila">
                        {p.estado === 'abierto' && <button disabled={ocupado} onClick={() => cambiar(p.id, 'en_cocina')}><Icono nombre="fuego" />Enviar a cocina</button>}
                        {p.estado === 'en_cocina' && <button disabled={ocupado} onClick={() => cambiar(p.id, 'servido')}><Icono nombre="servido" />Marcar servido</button>}
                        {p.estado === 'servido' && <button disabled={ocupado} onClick={() => facturar(p.id)}><Icono nombre="billete" />Cobrar en efectivo</button>}
                        <BotonConfirmar className="fantasma" disabled={ocupado} accion="Cancelar pedido"
                          pregunta={`¿Cancelar el pedido ${p.id}?`}
                          detalle={p.estado === 'servido' ? 'Ya se sirvió: los insumos no vuelven al inventario.' : 'Los insumos vuelven al inventario.'}
                          onConfirmar={() => cambiar(p.id, 'cancelado')}>Cancelar</BotonConfirmar>
                      </div>
                    </div>
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
