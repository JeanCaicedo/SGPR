import { useState } from 'react';
import { dia, dinero, dineroCorto, hoy } from '../utils/formato.js';

// Escalón "redondo" para que el eje tenga entre 3 y 5 marcas
function escalon(max) {
  const base = 10 ** Math.floor(Math.log10(max / 4));
  return base * [1, 2, 2.5, 5, 10].find(m => (max / 4) <= m * base);
}

// Barras de ventas por día. La API manda los días del más reciente al más antiguo.
export default function GraficoVentas({ ventas }) {
  const [activo, setActivo] = useState(null);
  const dias = ventas.map(v => ({ dia: v.dia, pedidos: v.pedidos, total: Number(v.ventas_totales) })).reverse();
  const max = Math.max(...dias.map(d => d.total), 0);
  if (!max) return <p className="vacio">Las ventas aparecen aquí cuando se cobra el primer pedido.</p>;

  const paso = escalon(max);
  const marcas = Array.from({ length: Math.ceil(max / paso) + 1 }, (_, i) => i * paso);
  const tope = marcas.at(-1);
  const deHoy = hoy();
  const visto = dias[activo];
  // Una fecha cada tanto, contando desde el último día para que ese siempre salga
  const cada = Math.ceil(dias.length / 5);

  return (
    <figure className="grafico" onMouseLeave={() => setActivo(null)}>
      <figcaption>
        {visto
          ? <><strong>{visto.dia === deHoy ? 'Hoy' : dia(visto.dia)}: {dinero(visto.total)}</strong> en {visto.pedidos} {visto.pedidos === 1 ? 'pedido' : 'pedidos'}</>
          : `Ventas por día, ${dias.length === 1 ? 'primer día' : `últimos ${dias.length} días`} con pedidos cobrados`}
      </figcaption>
      <div className="lienzo" role="img"
        aria-label={`Ventas de ${dias.length} días, del ${dia(dias[0].dia)} al ${dia(dias.at(-1).dia)}. El mejor día vendió ${dinero(max)}.`}>
        {marcas.map(m => <span key={m} className="marca-eje" style={{ bottom: `${m / tope * 100}%` }}>{m ? dineroCorto(m) : ''}</span>)}
        <div className="barras">
          {dias.map((d, i) => (
            <div key={d.dia} className={`${d.dia === deHoy ? 'hoy' : ''} ${i === activo ? 'activa' : ''}`} onMouseEnter={() => setActivo(i)}>
              <span style={{ height: `${d.total / tope * 100}%` }} />
              {(dias.length - 1 - i) % cada === 0 && <small>{d.dia === deHoy ? 'Hoy' : dia(d.dia, { day: 'numeric', month: 'short' })}</small>}
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
