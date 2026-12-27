import Icono from './Icono.jsx';

// Sillas alrededor de la mesa: una a cada lado y el resto repartidas arriba y abajo.
// shortcut: dibuja hasta 14 puestos; una mesa mayor se ve igual de larga y la nota dice cuántos son.
function repartir(capacidad) {
  if (capacidad <= 2) return { izquierda: 1, derecha: capacidad - 1, arriba: 0, abajo: 0 };
  const resto = Math.min(capacidad, 14) - 2;
  return { izquierda: 1, derecha: 1, arriba: Math.ceil(resto / 2), abajo: Math.floor(resto / 2) };
}

// Ancho aproximado en px con sus sillas y su separación; index.css usa las mismas medidas en .tapa
const anchoDe = m => m.capacidad <= 2 ? 132 : 138 + (Math.max(repartir(m.capacidad).arriba, 1) - 1) * 40;

// Una mesa del plano. `clase` da el color y la trama; `icono` y `texto` dicen el estado sin depender del color.
export function Mesa({ mesa, clase, icono, texto, nota, ...boton }) {
  const sillas = repartir(mesa.capacidad);
  const puestos = `${mesa.capacidad} ${mesa.capacidad === 1 ? 'puesto' : 'puestos'}`;
  return (
    <button type="button" className={`mesa ${clase} ${mesa.capacidad <= 2 ? 'redonda' : ''}`}
      style={{ '--ancho': Math.max(sillas.arriba, 1) }} {...boton}>
      <span className="tablero">
        {Object.entries(sillas).map(([lado, n]) => (
          <span key={lado} className={`sillas ${lado}`}>{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>
        ))}
        <span className="tapa">
          <strong><span className="oculto">Mesa </span>{mesa.numero}</strong>
          <span className="situacion"><Icono nombre={icono} tam={15} />{texto}</span>
        </span>
      </span>
      <span className="nota">{nota}<span className={nota && 'oculto'}>{puestos}</span></span>
    </button>
  );
}

// Agrupa las mesas por zona, en el orden en que aparecen
export default function Plano({ mesas, resumen, children }) {
  const zonas = new Map();
  for (const m of mesas) {
    const zona = m.ubicacion || 'Sin zona';
    zonas.set(zona, [...(zonas.get(zona) || []), m]);
  }
  return (
    <div className="plano">
      {[...zonas].map(([zona, suyas]) => (
        <section key={zona} className="zona" style={{ '--ancho': suyas.reduce((s, m) => s + anchoDe(m), 12), '--filas': Math.ceil(suyas.length / 3) }}>
          <header><h2>{zona}</h2><span>{resumen(suyas)}</span></header>
          <div className="piso">{suyas.map(children)}</div>
        </section>
      ))}
    </div>
  );
}
