import { useEffect, useRef } from 'react';
import Icono from './Icono.jsx';

// Mensaje de resultado. El contenedor siempre existe para que los lectores de pantalla lo anuncien.
export default function Aviso({ error, exito, onReintentar }) {
  const caja = useRef(null);
  // El resultado de una acción se lleva a la vista: en el teléfono, el botón queda muy abajo del aviso
  useEffect(() => {
    if (error ? !onReintentar : exito) caja.current.scrollIntoView({ block: 'nearest' });
  }, [error, exito]);

  return (
    <div ref={caja} className="zona-aviso" role={error ? 'alert' : 'status'}>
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
