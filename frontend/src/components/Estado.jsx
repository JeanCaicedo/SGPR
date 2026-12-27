import Icono from './Icono.jsx';
import { ESTADOS } from '../utils/formato.js';

export default function Estado({ valor }) {
  const e = ESTADOS[valor] || { texto: valor, icono: 'reloj' };
  return <span className={`estado ${valor}`}><Icono nombre={e.icono} tam={16} />{e.texto}</span>;
}
