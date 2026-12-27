export default function Cargando({ filas = 4 }) {
  return (
    <div className="cargando" role="status">
      <span className="oculto">Cargando</span>
      {Array.from({ length: filas }, (_, i) => <div key={i} className="hueso" />)}
    </div>
  );
}
