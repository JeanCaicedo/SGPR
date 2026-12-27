import { useState } from 'react';
import { mensajeError } from '../utils/formato.js';

// Envía un cambio a la API, recarga y guarda el mensaje si falla. `hacer` devuelve si salió bien.
export default function useAccion(recargar) {
  const [err, setErr] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function hacer(peticion) {
    setErr(''); setOcupado(true);
    let bien = true;
    try { await peticion(); }
    catch (e) { bien = false; setErr(mensajeError(e)); }
    await recargar();
    setOcupado(false);
    return bien;
  }

  return { err, ocupado, hacer };
}
