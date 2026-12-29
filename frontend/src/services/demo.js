import axios from 'axios';
import { esperar } from '../utils/espera.js';

// Se compila con VITE_DEMO=true solo en la demo pública, que usa datos inventados
export const DEMO = import.meta.env.VITE_DEMO === 'true';

// Públicas a propósito: son las cuentas que crea backend/src/demo/index.js
export const CLAVE = 'demo-sgpr';
export const ENTRADAS = [
  { rol: 'Administrador', email: 'administrador@demo.example' },
  { rol: 'Mesero', email: 'mesero@demo.example' },
  { rol: 'Cliente', email: 'cliente@demo.example' },
];

// El servidor gratuito se duerme a los 15 minutos sin uso: pasados 10 se comprueba antes de pedir nada
const VIGENCIA_MS = 10 * 60 * 1000;
let ultimaRespuesta = 0;
let enCurso = null;
let despertando = false;
const oyentes = new Set();

export const estaDespertando = () => despertando;
export const suscribir = f => { oyentes.add(f); return () => oyentes.delete(f); };

function avisar(valor) {
  despertando = valor;
  oyentes.forEach(f => f());
}

export const respondio = () => { ultimaRespuesta = Date.now(); };
export const noRespondio = () => { ultimaRespuesta = 0; };

// Se resuelve cuando la API está despierta. Las llamadas simultáneas comparten la misma espera.
export function esperarApi(baseURL) {
  if (Date.now() - ultimaRespuesta < VIGENCIA_MS) return null;
  // A la raíz y no a /health: Brave bloquea cualquier onrender.com/health
  enCurso ??= esperar(() => axios.get(baseURL.replace(/\/api\/?$/, '/'), { timeout: 90000 }), avisar)
    // Un error nuevo: el de axios lleva la petición a la raíz, y api.js la repetiría
    .then(respondio, () => { throw new Error('La API no responde'); })
    .finally(() => { enCurso = null; });
  return enCurso;
}
