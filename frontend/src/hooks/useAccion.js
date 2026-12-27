import { useState } from 'react';
import { mensajeError } from '../utils/formato.js';

// Envía un cambio a la API, recarga y guarda el mensaje: el error de la API o `exito`. `hacer` devuelve si salió bien.
export default function useAccion(recargar) {
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function hacer(peticion, exito = '') {
    setErr(''); setOk(''); setOcupado(true);
    let bien = true;
    try { await peticion(); setOk(exito); }
    catch (e) { bien = false; setErr(mensajeError(e)); }
    await recargar();
    setOcupado(false);
    return bien;
  }

  return { err, ok, ocupado, hacer };
}
