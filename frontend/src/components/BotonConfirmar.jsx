import { useEffect, useRef, useState } from 'react';

// Botón que pide confirmación antes de una acción que no se puede deshacer
export default function BotonConfirmar({ pregunta, detalle, accion, onConfirmar, children, ...boton }) {
  const [abierto, setAbierto] = useState(false);
  const dialogo = useRef(null);
  const volver = useRef(null);
  // El foco va a "Volver": showModal() lo pondría en el botón que borra
  useEffect(() => { if (abierto) { dialogo.current.showModal(); volver.current.focus(); } }, [abierto]);

  return (
    <>
      <button type="button" {...boton} onClick={() => setAbierto(true)}>{children}</button>
      {abierto && (
        <dialog ref={dialogo} className="dialogo" aria-labelledby="pregunta" onClose={() => setAbierto(false)}>
          <h2 id="pregunta">{pregunta}</h2>
          {detalle && <p>{detalle}</p>}
          <div className="fila">
            <button type="button" className="peligro" onClick={() => { dialogo.current.close(); onConfirmar(); }}>{accion}</button>
            <button type="button" className="secundario" ref={volver} onClick={() => dialogo.current.close()}>Volver</button>
          </div>
        </dialog>
      )}
    </>
  );
}
