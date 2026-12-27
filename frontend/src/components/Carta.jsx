import { useState } from 'react';
import Icono from './Icono.jsx';
import { FotoPlato } from './Ilustracion.jsx';
import { dinero } from '../utils/formato.js';

// Para armar un pedido: los platos por categoría y, al lado, el pedido en papel
export default function Carta({ platos, categorias, carrito, titulo, conNotas, enviando, accion, onEnviar, children }) {
  const [filtro, setFiltro] = useState(null);
  const conPlatos = categorias.filter(c => platos.some(p => p.categoria_id === c.id));
  const visibles = platos.filter(p => !filtro || p.categoria_id === filtro);
  const { items, agregar, actualizar, unidades, subtotal } = carrito;
  const enPedido = id => items.find(i => i.plato_id === id)?.cantidad;

  return (
    <div className="pedir">
      <div>
        <div className="filtros" role="group" aria-label="Categoría">
          <button type="button" aria-pressed={!filtro} onClick={() => setFiltro(null)}>Todo</button>
          {conPlatos.map(c => (
            <button key={c.id} type="button" aria-pressed={filtro === c.id} onClick={() => setFiltro(c.id)}>{c.nombre}</button>
          ))}
        </div>
        {platos.length === 0 && <p className="vacio">No hay platos disponibles en este momento.</p>}
        <ul className="platos">
          {visibles.map(p => (
            <li key={p.id} className={enPedido(p.id) ? 'elegido' : ''}>
              <button type="button" onClick={() => agregar(p)}>
                <span className="oculto">Agregar</span>
                <FotoPlato plato={p} />
                <span className="datos">
                  <strong>{p.nombre}</strong>
                  {p.descripcion && <span className="descripcion">{p.descripcion}</span>}
                  <span className="precio">{dinero(p.precio)}</span>
                </span>
                <span className="sumar">{enPedido(p.id) ? <>{enPedido(p.id)}<span className="oculto"> en el pedido</span></> : <Icono nombre="mas" />}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Va antes del papel: así desaparece cuando el papel ya está a la vista */}
      {items.length > 0 && (
        <a className="boton ver-pedido" href="#pedido"><span>Ver pedido ({unidades})</span><strong>{dinero(subtotal)}</strong></a>
      )}

      <section id="pedido" className="tiquete armar" tabIndex={-1} aria-label={titulo}>
        <div className="papel">
          <header><h2>{titulo}</h2>{unidades > 0 && <p>{unidades} {unidades === 1 ? 'plato' : 'platos'}</p>}</header>
          {children}
          {items.length === 0 && <p className="vacio">Toca un plato para agregarlo.</p>}
          <ul>
            {items.map(i => (
              <li key={i.plato_id}>
                <span className="linea"><span>{i.nombre}</span><span>{dinero(i.precio * i.cantidad)}</span></span>
                <span className="linea">
                  <span className="contador">
                    <button type="button" onClick={() => actualizar(i.plato_id, { cantidad: i.cantidad - 1 })}
                      aria-label={i.cantidad > 1 ? `Quitar un ${i.nombre}` : `Sacar ${i.nombre} del pedido`}>
                      <Icono nombre={i.cantidad > 1 ? 'menos' : 'basura'} tam={18} />
                    </button>
                    <output aria-label={`Cantidad de ${i.nombre}`}>{i.cantidad}</output>
                    <button type="button" onClick={() => agregar({ id: i.plato_id })} aria-label={`Agregar otro ${i.nombre}`}>
                      <Icono nombre="mas" tam={18} />
                    </button>
                  </span>
                  {conNotas && (
                    <input value={i.notas} onChange={e => actualizar(i.plato_id, { notas: e.target.value })}
                      aria-label={`Nota para la cocina sobre ${i.nombre}`} placeholder="Nota: sin cebolla" />
                  )}
                </span>
              </li>
            ))}
          </ul>
          {items.length > 0 && (
            <>
              <p className="total"><span>Subtotal</span><strong>{dinero(subtotal)}</strong></p>
              <button type="button" className="ancho" disabled={enviando} onClick={onEnviar}>{enviando ? 'Enviando' : accion}</button>
              <p className="ayuda">El impuesto se suma al enviar el pedido.</p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
