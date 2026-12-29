import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { DEMO } from '../services/demo.js';
import { mensajeError } from '../utils/formato.js';

// Lee una o varias rutas de la API. `datos` es null hasta la primera respuesta;
// si después falla una recarga, conserva lo último que se vio y avisa en `error`.
export default function useDatos(rutas, cadaMs) {
  const [estado, setEstado] = useState({ datos: null, error: '' });
  const ultima = useRef(0);
  const vista = useRef(0);
  const clave = rutas.join(' ');

  const cargar = useCallback(async () => {
    const turno = ++ultima.current;
    try {
      const respuestas = await Promise.all(clave.split(' ').map(r => api.get(r)));
      // Una respuesta vieja no pisa a una más nueva. Se compara con la última que se vio, no con la
      // última pedida: si la API tarda más que `cadaMs`, siempre habría otra en camino.
      if (turno > vista.current) { vista.current = turno; setEstado({ datos: respuestas.map(r => r.data), error: '' }); }
    } catch (e) {
      if (turno > vista.current) { vista.current = turno; setEstado(s => ({ ...s, error: mensajeError(e) })); }
    }
  }, [clave]);

  useEffect(() => {
    cargar();
    // En la demo, una pestaña olvidada no debe mantener encendido el servidor gratuito
    const reloj = cadaMs && setInterval(() => { if (!DEMO || !document.hidden) cargar(); }, cadaMs);
    return () => { clearInterval(reloj); vista.current = ultima.current; };
  }, [cargar, cadaMs]);

  return { ...estado, cargar };
}
