import { useEffect, useSyncExternalStore } from 'react';
import api from '../services/api';
import { DEMO, esperarApi, estaDespertando, suscribir } from '../services/demo.js';
import Icono from './Icono.jsx';

// Solo aparece en la demo pública. La región de estado siempre existe para que los lectores de pantalla la anuncien.
export default function AvisoDemo() {
  const despertando = useSyncExternalStore(suscribir, estaDespertando);
  // Despierta la API desde la primera pantalla, aunque esa pantalla no le pida nada
  useEffect(() => { if (DEMO) esperarApi(api.defaults.baseURL)?.catch(() => {}); }, []);
  if (!DEMO) return null;
  return (
    <aside className="aviso demo" aria-label="Aviso de la demo">
      <Icono nombre={despertando ? 'reloj' : 'alerta'} />
      <span>
        <strong>Es una demo.</strong> Los datos son inventados y se borran cada pocas horas. No escribas datos reales ni una contraseña que uses.
        <span role="status">{despertando && 'El servidor gratuito se está encendiendo. Puede tardar cerca de un minuto; la página sigue sola cuando responda.'}</span>
      </span>
    </aside>
  );
}
