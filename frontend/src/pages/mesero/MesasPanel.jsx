import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import useAccion from '../../hooks/useAccion.js';
import useDatos from '../../hooks/useDatos.js';
import Aviso from '../../components/Aviso.jsx';
import Cargando from '../../components/Cargando.jsx';
import Estado from '../../components/Estado.jsx';
import Icono from '../../components/Icono.jsx';
import Plano, { Mesa } from '../../components/Plano.jsx';
import { ESTADOS, dinero, haceCuanto } from '../../utils/formato.js';

const DE_MESA = ['libre', 'ocupada', 'reservada', 'en_limpieza'];
// En orden de urgencia: lo servido se cobra, lo demás se espera
const ACTIVOS = ['servido', 'en_cocina', 'abierto'];
// Se piden por estado para no bajar todo el historial cada 8 segundos
const RUTAS = ['/mesas', ...ACTIVOS.map(e => `/pedidos?estado=${e}`)];

export default function MesasPanel() {
  const { datos, error, cargar } = useDatos(RUTAS, 8000);
  const [elegida, setElegida] = useState(null);
  const [cambio, setCambio] = useState(null);
  const titulo = useRef(null);
  const { err, ocupado, hacer } = useAccion(cargar);
  const [mesas, ...pedidos] = datos || [[]];

  const mesa = mesas.find(m => m.id === elegida);
  const cuantas = (lista, estado) => lista.filter(m => m.estado === estado).length;
  const pedidosDe = id => pedidos.flat().filter(p => p.mesa_id === id);

  async function cambiar(id, estado) {
    if (ocupado || estado === mesa.estado) return;
    setCambio({ id, estado });
    await hacer(() => api.patch(`/mesas/${id}/estado`, { estado }));
    setCambio(null);
  }

  // El panel va después de todas las mesas: el foco entra a su título y al cerrar vuelve a la mesa
  useEffect(() => { titulo.current?.focus({ preventScroll: true }); }, [elegida]);
  function cerrar() {
    document.getElementById(`mesa-${elegida}`)?.focus({ preventScroll: true });
    setElegida(null);
  }

  function nota(m) {
    const [p] = pedidosDe(m.id);
    if (!p) return '';
    return p.estado === 'servido' ? `Por cobrar ${dinero(p.total)}` : `${ESTADOS[p.estado].texto} ${haceCuanto(p.creado_en)}`;
  }

  return (
    <div className="salon">
      <div className="cabecera">
        <h1>Salón</h1>
        <ul className="conteo" aria-label="Mesas por estado">
          {DE_MESA.map(e => <li key={e}><Estado valor={e} /><strong>{datos ? cuantas(mesas, e) : '–'}</strong></li>)}
        </ul>
      </div>
      <Aviso error={err || error} onReintentar={err ? undefined : cargar} />

      {!datos && !error && <Cargando filas={3} />}
      {datos && mesas.length === 0 && <p className="vacio">Todavía no hay mesas. Se crean al preparar la base de datos.</p>}

      {mesas.length > 0 && (
        <div className="salon-cuerpo">
          <Plano mesas={mesas} resumen={z => `${cuantas(z, 'libre')} de ${z.length} libres`}>
            {m => (
              <Mesa key={m.id} id={`mesa-${m.id}`} mesa={m} clase={m.estado} icono={ESTADOS[m.estado].icono} texto={ESTADOS[m.estado].texto}
                nota={nota(m)} aria-pressed={m.id === elegida} onClick={() => setElegida(m.id === elegida ? null : m.id)} />
            )}
          </Plano>

          <aside className={`detalle ${mesa ? 'abierto' : ''}`} aria-label="Mesa elegida" onKeyDown={e => e.key === 'Escape' && mesa && cerrar()}>
            {!mesa && (
              <div className="detalle-vacio">
                <Icono nombre="mesas" tam={40} />
                <p>Toca una mesa para cambiar su estado o ver su pedido.</p>
              </div>
            )}
            {mesa && (
              <>
                <header>
                  <div>
                    <h2 ref={titulo} tabIndex={-1}>Mesa {mesa.numero}</h2>
                    <p>{mesa.ubicacion ? `${mesa.ubicacion}, ` : ''}{mesa.capacidad} {mesa.capacidad === 1 ? 'puesto' : 'puestos'}</p>
                  </div>
                  <button type="button" className="solo-icono" aria-label="Cerrar" onClick={cerrar}><Icono nombre="cerrar" /></button>
                </header>

                {/* Botones y no radios: con las flechas, un radio enviaría a la API cada estado por el que pasa */}
                <fieldset className="segmentos" aria-busy={ocupado}>
                  <legend>{cambio?.id === mesa.id ? 'Guardando el estado' : 'Estado de la mesa'}</legend>
                  {DE_MESA.map(e => (
                    <button key={e} type="button" className={e} aria-pressed={e === (cambio?.id === mesa.id ? cambio.estado : mesa.estado)}
                      onClick={() => cambiar(mesa.id, e)}><Icono nombre={ESTADOS[e].icono} />{ESTADOS[e].texto}</button>
                  ))}
                </fieldset>

                {pedidosDe(mesa.id).map(p => (
                  <section key={p.id} className="cuenta">
                    <header><h3>Pedido {p.id}</h3><Estado valor={p.estado} /></header>
                    <ul>
                      {(p.pedido_items || []).map(it => (
                        <li key={it.id}><b>{it.cantidad}</b><span>{it.platos?.nombre}</span><span>{dinero(it.precio_unit * it.cantidad)}</span></li>
                      ))}
                    </ul>
                    <p className="total"><span>Total con impuesto</span><strong>{dinero(p.total)}</strong></p>
                  </section>
                ))}

                <div className="fila">
                  <Link className="boton" to={`/mesero/comanda?mesa=${mesa.id}`}><Icono nombre="comanda" />Tomar pedido</Link>
                  {pedidosDe(mesa.id).length > 0 && <Link className="boton secundario" to="/mesero/pedidos">Ver en pedidos</Link>}
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
