import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { mensajeError } from '../utils/formato.js';

// Lee una o varias rutas de la API. `datos` es null hasta la primera respuesta;
// si después falla una recarga, conserva lo último que se vio y avisa en `error`.
export default function useDatos(rutas, cadaMs) {
  const [estado, setEstado] = useState({ datos: null, error: '' });
  const ultima = useRef(0);
  const clave = rutas.join(' ');

  const cargar = useCallback(async () => {
    const turno = ++ultima.current;
    try {
      const respuestas = await Promise.all(clave.split(' ').map(r => api.get(r)));
      // Una respuesta vieja no pisa a una más nueva
      if (turno === ultima.current) setEstado({ datos: respuestas.map(r => r.data), error: '' });
    } catch (e) {
      if (turno === ultima.current) setEstado(s => ({ ...s, error: mensajeError(e) }));
    }
  }, [clave]);

  useEffect(() => {
    cargar();
    const reloj = cadaMs && setInterval(cargar, cadaMs);
    return () => { clearInterval(reloj); ultima.current++; };
  }, [cargar, cadaMs]);

  return { ...estado, cargar };
}
