import { useState } from 'react';
import { colorLiquido, dibujoDe } from '../utils/dibujo.js';

// Platos vistos desde arriba, como las mesas del plano. Cada dibujo va centrado en 120 x 120.
const Loza = ({ borde = '#b4304a', r = 50 }) => (
  <>
    <circle cx="60" cy="64" r={r} fill="#2a0a14" opacity=".16" />
    <circle cx="60" cy="60" r={r} fill="#fffdf9" />
    <circle cx="60" cy="60" r={r - 2} fill="none" stroke={borde} strokeWidth="3" />
    <circle cx="60" cy="60" r={r - 13} fill="none" stroke="#eadfd8" strokeWidth="1.5" />
  </>
);
const Limon = ({ x, y, r = 9 }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill="#5f9b3c" /><circle r={r * 0.82} fill="#eef3bd" />
    <circle r={r * 0.68} fill="#c3d75a" />
    <path d={`M${-r * 0.68} 0H${r * 0.68}M0 ${-r * 0.68}V${r * 0.68}M${-r * 0.48} ${-r * 0.48}L${r * 0.48} ${r * 0.48}M${r * 0.48} ${-r * 0.48}L${-r * 0.48} ${r * 0.48}`} stroke="#eef3bd" strokeWidth="1.2" />
  </g>
);
const Hoja = ({ x, y, giro = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${s})`}>
    <path d="M0 9C-7 4-6-5 0-10 6-5 7 4 0 9Z" fill="#4f8f3f" /><path d="M0 7V-6" stroke="#9ccb77" strokeWidth="1" />
  </g>
);
const Empanada = ({ x, y, giro }) => (
  <g transform={`translate(${x} ${y}) rotate(${giro})`}>
    <path d="M-21 6C-19-15 19-15 21 6 14 11-14 11-21 6Z" fill="#e39a2d" />
    <path d="M-17 3C-14-10 14-10 17 3" fill="none" stroke="#f6c767" strokeWidth="4" strokeLinecap="round" />
    <path d="M-21 6C-14 11 14 11 21 6" fill="none" stroke="#a9611a" strokeWidth="3" strokeDasharray="3 2.5" />
  </g>
);

const DIBUJOS = {
  empanada: () => (
    <>
      <Loza borde="#2f6d8a" />
      <Empanada x={45} y={42} giro={-22} /><Empanada x={42} y={72} giro={-8} /><Empanada x={72} y={84} giro={-32} />
      <circle cx="80" cy="50" r="14" fill="#4a0e24" /><circle cx="80" cy="50" r="11" fill="#cf3d22" />
      <path d="M75 47h3M82 45h2M79 53h3M85 52h1M76 56h1" stroke="#8fc25a" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  carimanola: () => (
    <>
      <Loza borde="#cf6a86" />
      {[[50, 38, -14], [46, 60, -4], [55, 82, -18]].map(([x, y, g]) => (
        <g key={y} transform={`translate(${x} ${y}) rotate(${g})`}>
          <path d="M-24 0C-18-11 18-11 24 0 18 11-18 11-24 0Z" fill="#d98a24" />
          <path d="M-17-3C-8-8 8-8 17-3" fill="none" stroke="#f3bf5e" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      <path d="M73 77C78 74 81 77 79 81 78 85 74 87 72 85" fill="#fff3cf" />
      <circle cx="84" cy="57" r="13" fill="#e6d8cf" /><circle cx="84" cy="57" r="10" fill="#fffaf0" />
      <path d="M79 56c2-3 7-3 9 0M80 60h5" stroke="#e8d3b4" strokeWidth="2" strokeLinecap="round" fill="none" />
      <Hoja x={76} y={38} giro={60} s={0.7} />
    </>
  ),
  patacon: () => (
    <>
      <Loza borde="#3f7d4a" />
      {[[43, 44, 0], [77, 45, 40], [42, 77, 80], [77, 78, 20]].map(([x, y, g]) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${g})`}>
          <path d="M-15-6C-12-17 5-18 13-11 20-4 17 10 8 14-3 18-15 13-17 4Z" fill="#dd9d27" />
          <path d="M-11-5C-8-13 5-13 10-7 15-1 12 8 5 10-3 13-11 9-12 3Z" fill="#f5c451" />
          <path d="M-5-3C-2-7 5-6 6-1 7 5 0 7-4 5-8 3-8-1-5-3Z" fill="#cf4a2b" />
          <path d="M-2-2h1M3 1h1M-1 4h1" stroke="#9fce73" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
      <Hoja x={60} y={60} giro={40} s={0.8} />
    </>
  ),
  sopa: (color = '#e8ab3c') => (
    <>
      <circle cx="60" cy="64" r="50" fill="#2a0a14" opacity=".16" />
      <circle cx="60" cy="60" r="50" fill="#a5532f" /><circle cx="60" cy="60" r="44" fill="#7d3a1f" />
      <circle cx="60" cy="60" r="41" fill={color} /><path d="M26 47a37 37 0 0 1 21-21" stroke="#fff" opacity=".45" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="45" cy="55" r="13" fill="#f9d54c" /><circle cx="45" cy="55" r="5" fill="#fbeeb8" />
      <circle cx="45" cy="55" r="9" fill="none" stroke="#d99f1e" strokeWidth="3" strokeDasharray="2.6 2.4" />
      <rect x="62" y="36" width="20" height="16" rx="5" fill="#fbecc0" transform="rotate(18 72 44)" />
      <rect x="66" y="64" width="19" height="15" rx="5" fill="#fbecc0" transform="rotate(-24 75 71)" />
      <path d="M42 79c4-6 15-7 19-1 2 5-4 9-10 8-5 0-11-2-9-7Z" fill="#9a4a25" />
      <Hoja x={62} y={61} giro={70} s={0.6} /><Hoja x={56} y={39} giro={-20} s={0.5} /><Hoja x={86} y={58} giro={10} s={0.5} />
    </>
  ),
  pescado: () => (
    <>
      <Loza borde="#2f6d8a" r={54} />
      <path d="M17 61C28 39 62 36 82 55L99 41C97 51 97 70 100 81L82 67C62 86 28 83 17 61Z" fill="#c67a34" />
      <path d="M25 60C36 46 60 45 77 58" fill="none" stroke="#e9ab63" strokeWidth="5" strokeLinecap="round" />
      <path d="M45 49l6 25M56 48l6 26M67 51l5 19" stroke="#7a3f17" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="28" cy="58" r="3" fill="#fff6e6" /><circle cx="28" cy="58" r="1.5" fill="#2a1219" />
      <Limon x={48} y={90} /><Limon x={66} y={92} r={7.5} /><Hoja x={60} y={27} giro={75} s={0.9} /><Hoja x={74} y={30} giro={110} s={0.7} />
    </>
  ),
  arroz: () => (
    <>
      <Loza borde="#b4304a" />
      <path d="M31 58C28 37 56 27 74 37 91 46 88 72 72 80 54 88 34 78 31 58Z" fill="#eebf5a" />
      <path d="M41 50l5 2M54 41l4 3M66 45l4-2M48 62l5-2M61 57l4 3M72 58l4-2M54 73l5-1M66 71l4 2M40 63l3 3M77 49l2 3M58 50l3-2" stroke="#fff1c4" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M49 47h2M70 52h1M57 65h2M44 57h1M66 65h1" stroke="#c73a24" strokeWidth="4" strokeLinecap="round" />
      <path d="M61 47h1M52 56h1M74 66h1M47 70h1" stroke="#4f8f3f" strokeWidth="4" strokeLinecap="round" />
      <path d="M77 81c6-7 13-10 16-7 1 5-5 13-12 15-4 1-6-4-4-8Z" fill="#e0932a" /><path d="M66 90c5-5 11-5 13-1 0 5-6 9-11 8-4-1-5-4-2-7Z" fill="#c97a1e" />
      <Limon x={36} y={86} r={8} />
    </>
  ),
  bandeja: () => (
    <>
      <ellipse cx="60" cy="64" rx="57" ry="45" fill="#2a0a14" opacity=".16" />
      <ellipse cx="60" cy="60" rx="57" ry="45" fill="#8a4b2a" /><ellipse cx="60" cy="60" rx="51" ry="39" fill="#fffaf2" />
      <path d="M14 55C18 36 34 26 50 24L53 57 33 72C22 70 14 64 14 55Z" fill="#7c2430" />
      <path d="M24 50h3M32 41h3M41 34h3M38 50h3M27 60h3M45 44h2M37 61h2" stroke="#b9525c" strokeWidth="5" strokeLinecap="round" />
      <path d="M55 25C70 22 88 28 96 38L73 55 57 52Z" fill="#fdf3dd" /><path d="M62 33l3 2M72 32l3 3M81 37l3 1M66 44l3-1M75 45l3 1M60 46h2" stroke="#e4d3ac" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M58 62C62 52 82 52 86 62 89 74 78 83 68 80 59 78 55 71 58 62Z" fill="#fff" stroke="#eee1cc" /><circle cx="72" cy="67" r="8" fill="#f4a51f" />
      <path d="M90 47C101 47 107 57 104 66 100 74 91 72 89 65Z" fill="#6f9d3d" /><path d="M93 52C99 53 102 59 100 64 97 68 93 66 92 62Z" fill="#dfe69a" />
      <path d="M35 77l17-13 6 6-15 16Z" fill="#a4521f" /><path d="M39 78l13-10" stroke="#e0a35c" strokeWidth="3" strokeLinecap="round" />
      <path d="M57 88c7-6 16-7 20-3-2 6-11 10-18 9-3-1-4-4-2-6Z" fill="#e39a2d" />
    </>
  ),
  parrilla: () => (
    <>
      <Loza borde="#3f7d4a" />
      <path d="M31 53C32 35 58 29 74 37 88 44 84 63 67 69 51 75 30 71 31 53Z" fill="#a65a2a" />
      <path d="M36 53C38 41 58 36 71 42" fill="none" stroke="#d08a4c" strokeWidth="5" strokeLinecap="round" />
      <path d="M41 63l14-24M53 67l15-28M66 66l12-22" stroke="#5a2811" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M34 80l17 4M37 87l16 1M41 77l13 9M46 93l12-6" stroke="#f3bd45" strokeWidth="5" strokeLinecap="round" />
      <Hoja x={70} y={83} giro={60} /><Hoja x={81} y={78} giro={20} /><Hoja x={78} y={89} giro={100} s={0.9} />
      <circle cx="88" cy="70" r="7" fill="#d23c2a" /><circle cx="88" cy="70" r="4" fill="#ef8168" />
    </>
  ),
  posta: () => (
    <>
      <Loza borde="#b4304a" />
      <path d="M26 62C28 44 44 33 62 34 80 35 90 46 86 58 80 70 62 66 52 74 42 84 26 80 26 62Z" fill="#5a1f14" />
      {[[42, 62, 30], [55, 53, 24], [69, 48, 18]].map(([x, y, g]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${g})`}>
          <ellipse rx="9" ry="15" fill="#8a4426" /><ellipse rx="5.5" ry="11" fill="#b06a42" />
        </g>
      ))}
      <path d="M58 77C62 68 82 64 88 71 92 80 80 92 68 91 59 90 55 84 58 77Z" fill="#f5e6c8" />
      <path d="M66 77l4 1M76 73l3 2M68 85l4-1M79 80l3 2M74 87h3" stroke="#cda877" strokeWidth="2.5" strokeLinecap="round" />
      <Hoja x={47} y={90} giro={80} s={0.8} /><Hoja x={38} y={86} giro={40} s={0.6} />
    </>
  ),
  vaso: (color = '#cfe6ea') => (
    <>
      <circle cx="60" cy="64" r="46" fill="#2a0a14" opacity=".12" />
      <circle cx="60" cy="60" r="46" fill="#d9a066" /><circle cx="60" cy="60" r="41" fill="none" stroke="#b97c43" strokeWidth="1.5" strokeDasharray="4 3" />
      <circle cx="60" cy="60" r="35" fill="#fff" opacity=".85" /><circle cx="60" cy="60" r="30" fill={color} />
      <rect x="41" y="44" width="17" height="17" rx="4" fill="#fff" opacity=".45" transform="rotate(-18 49 52)" />
      <rect x="60" y="62" width="16" height="16" rx="4" fill="#fff" opacity=".4" transform="rotate(24 68 70)" />
      <path d="M36 50a26 26 0 0 1 12-13" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".8" />
      <path d="M58 62 98 24" stroke="#b4304a" strokeWidth="6" strokeLinecap="round" /><path d="M66 54.5 94 28" stroke="#f3a9ac" strokeWidth="1.8" strokeDasharray="4 5" />
      <Limon x={37} y={80} r={12} />
    </>
  ),
  cafe: () => (
    <>
      <Loza borde="#b4304a" r={48} />
      <path d="M83 73c10 2 15 9 11 14-5 5-14 2-17-7Z" fill="none" stroke="#cdb3aa" strokeWidth="6" />
      <circle cx="60" cy="60" r="30" fill="#f4e9e2" /><circle cx="60" cy="60" r="25" fill="#5b2f1c" />
      <path d="M45 58c4-11 21-13 27-3 4 8-4 16-13 14-6-1-8-8-3-11 4-2 8 1 7 4" fill="none" stroke="#c08a5a" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  postre: () => (
    <>
      <Loza borde="#cf6a86" />
      <path d="M31 73c9 13 32 19 50 9" fill="none" stroke="#b4304a" strokeWidth="4" strokeLinecap="round" /><path d="M88 76h.100M91 69h.1" stroke="#b4304a" strokeWidth="5" strokeLinecap="round" />
      <g transform="rotate(-14 60 56)">
        <rect x="36" y="40" width="48" height="36" rx="4" fill="#d99a4a" /><rect x="36" y="36" width="48" height="34" rx="5" fill="#fff4dc" />
        <path d="M43 44c5-4 8 3 13-1s8 3 13-1 6 2 9 0M43 62c5-4 8 3 13-1s8 3 13-1 6 2 9 0" fill="none" stroke="#efd7a6" strokeWidth="3" strokeLinecap="round" />
        <circle cx="60" cy="53" r="8" fill="#c8213c" /><circle cx="57.5" cy="50.5" r="2.2" fill="#f59aa6" /><path d="M62 46c1-5 4-7 8-8" stroke="#4f8f3f" strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
      <Hoja x={80} y={42} giro={50} s={0.7} />
    </>
  ),
  flan: () => (
    <>
      <Loza borde="#d08a2a" />
      <path d="M30 66c-2-20 14-34 32-33s32 14 28 32-20 24-34 23-25-8-26-22Z" fill="#c9761f" opacity=".75" />
      <circle cx="60" cy="59" r="24" fill="#f2bd52" /><circle cx="60" cy="57" r="18" fill="#9a4a14" />
      <path d="M48 51a14 14 0 0 1 11-7" stroke="#dc9048" strokeWidth="4" strokeLinecap="round" fill="none" />
      <Hoja x={69} y={60} giro={70} s={0.8} /><circle cx="61" cy="63" r="4" fill="#c8213c" />
    </>
  ),
  plato: () => (
    <>
      <Loza borde="#b4304a" r={40} />
      <path d="M12 34v52M7 34v14a5 5 0 0 0 10 0V34M108 86V34c-7 4-8 16-7 27h7" fill="none" stroke="#8a6a72" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
};

export default function Ilustracion({ nombre, categoria }) {
  const dibujo = dibujoDe(nombre, categoria);
  return (
    <svg viewBox="0 0 120 120" className={`ilustracion ${dibujo}`} aria-hidden="true" focusable="false">
      {DIBUJOS[dibujo](colorLiquido(nombre))}
    </svg>
  );
}

// Foto del plato si tiene y carga; si no, su dibujo. El nombre ya va escrito al lado.
export function FotoPlato({ plato }) {
  const [rota, setRota] = useState(false);
  return (
    <span className="foto">
      {plato.imagen_url && !rota
        ? <img src={plato.imagen_url} alt="" loading="lazy" onError={() => setRota(true)} />
        : <Ilustracion nombre={plato.nombre} categoria={plato.categorias?.nombre} />}
    </span>
  );
}
