import Icono from './Icono.jsx';

// Mensaje de resultado. El contenedor siempre existe para que los lectores de pantalla lo anuncien.
export default function Aviso({ error, exito, onReintentar }) {
  return (
    <div role={error ? 'alert' : 'status'}>
      {(error || exito) && (
        <div className={`aviso ${error ? 'error' : 'exito'}`}>
          <Icono nombre={error ? 'alerta' : 'check'} />
          <span>{error || exito}</span>
          {error && onReintentar && <button type="button" className="secundario" onClick={onReintentar}>Reintentar</button>}
        </div>
      )}
    </div>
  );
}
