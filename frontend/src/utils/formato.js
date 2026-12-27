// Textos que ve el usuario: dinero en pesos, fechas en español y nombres de estados.
const ZONA = 'America/Bogota';

const pesos = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 0,
});
const compacto = new Intl.NumberFormat('es-CO', { notation: 'compact', maximumFractionDigits: 1 });
const numero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 3 });

export const dinero = v => pesos.format(Number(v) || 0);
export const dineroCorto = v => `$ ${compacto.format(v)}`;
export const cantidad = v => numero.format(Number(v) || 0);

export const hoy = (ahora = new Date()) => ahora.toLocaleDateString('en-CA', { timeZone: ZONA });

// "2026-12-24" es un día, no un instante: a mediodía no cambia de fecha en ninguna zona cercana
export function dia(fecha, opciones = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Date(`${fecha}T12:00:00-05:00`)
    .toLocaleDateString('es-CO', { ...opciones, timeZone: ZONA })
    .replaceAll('.', '').replace(',', '').replaceAll(' de ', ' ');
}

// "19:00:00" -> "19:00"
export const hora = h => String(h).slice(0, 5);

// "ahora", "hace 5 min", "hace 2 h 10 min"; después de un día, la fecha y la hora
export function haceCuanto(instante, ahora = Date.now()) {
  const fecha = new Date(instante);
  const min = Math.floor((ahora - fecha.getTime()) / 60000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  if (min < 24 * 60) return `hace ${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
  const reloj = fecha.toLocaleTimeString('es-CO', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return `${dia(hoy(fecha))}, ${reloj}`;
}

// El color sale de la clase .estado.<valor> en index.css; aquí van la palabra y el icono
export const ESTADOS = {
  libre: { texto: 'Libre', icono: 'check' },
  ocupada: { texto: 'Ocupada', icono: 'cubiertos' },
  reservada: { texto: 'Reservada', icono: 'reloj' },
  en_limpieza: { texto: 'En limpieza', icono: 'limpieza' },
  abierto: { texto: 'Abierto', icono: 'comanda' },
  en_cocina: { texto: 'En cocina', icono: 'fuego' },
  servido: { texto: 'Servido', icono: 'servido' },
  pagado: { texto: 'Pagado', icono: 'check' },
  cancelado: { texto: 'Cancelado', icono: 'cerrar' },
  pendiente: { texto: 'Pendiente', icono: 'reloj' },
  confirmada: { texto: 'Confirmada', icono: 'check' },
  cancelada: { texto: 'Cancelada', icono: 'cerrar' },
};

export const ROLES = { cliente: 'Cliente', mesero: 'Mesero', administrador: 'Administrador' };

// La API manda { error } en español, a veces con un estado como en_cocina; un 500 solo dice "Error interno"
export function mensajeError({ response }) {
  if (!response) return 'No hay conexión con el servidor. Revisa la red e inténtalo de nuevo.';
  return (response.status < 500 && response.data?.error?.replaceAll('_', ' ')) || 'No se pudo completar la acción. Inténtalo de nuevo.';
}
