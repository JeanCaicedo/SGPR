// Iconos propios: cuadrícula de 24, trazo de 1.75 y puntas redondas en todos.
const TRAZOS = {
  mesas: <><rect x="6.5" y="6.5" width="11" height="11" rx="2.5" /><path d="M9.5 3.5h5M9.5 20.5h5M3.5 9.5v5M20.5 9.5v5" /></>,
  comanda: <><path d="M15.5 4.5H18a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V6A1.5 1.5 0 0 1 6 4.5h2.5" /><rect x="8.5" y="3" width="7" height="3.5" rx="1.25" /><path d="M12 10.500v6M9 13.500h6" /></>,
  pedidos: <><path d="M5.5 3.500h13v17l-2.2-1.6-2.1 1.6-2.2-1.6-2.2 1.6-2.1-1.6-2.2 1.600z" /><path d="M9 8.500h6M9 12.500h6" /></>,
  menu: <><path d="M12 6.500C10 4.8 7 4.5 3.5 4.500v13.500c3.5 0 6.5.3 8.5 2 2-1.7 5-2 8.5-2V4.500C17 4.5 14 4.8 12 6.500z" /><path d="M12 6.500V20" /></>,
  reservas: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2.2 2.200L15.5 13" /></>,
  resumen: <><path d="M4 20.500h16" /><path d="M6.5 17v-4M12 17V5M17.5 17V9" /></>,
  inventario: <><path d="M3.5 8 12 3.5 20.5 8v8.500L12 21l-8.5-4.500z" /><path d="M3.5 8 12 12.5 20.5 8M12 12.500V21" /></>,
  proveedores: <><path d="M2.5 6h11.500v11H2.500zM14 10h4l3.5 3.500V17H14z" /><circle cx="7" cy="18" r="2" fill="var(--fondo-icono, none)" /><circle cx="17.5" cy="18" r="2" fill="var(--fondo-icono, none)" /></>,
  empleados: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.4-3.8 3-6 6.5-6s6.1 2.2 6.5 6M15.5 4.800a3.5 3.5 0 0 1 0 6.400M18 14.500c2 .9 3.2 2.8 3.5 5.5" /></>,
  reportes: <><path d="M3.5 3.500v17h17" /><path d="m7 15 4-4.5 3 2.5 5.5-6.5" /></>,
  salir: <><path d="M10 4H5.500A1.5 1.5 0 0 0 4 5.500v13A1.5 1.5 0 0 0 5.5 20H10M15.5 8l4 4-4 4M19.5 12H9.5" /></>,
  mas: <path d="M12 5v14M5 12h14" />,
  menos: <path d="M5 12h14" />,
  basura: <><path d="M4.5 6.500h15M9.5 6.500V4h5v2.500M6.5 6.5 7.5 20h9l1-13.5" /><path d="M10.5 10.500v5.500M13.5 10.500v5.5" /></>,
  cerrar: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.500L19 7" />,
  reloj: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
  fuego: <path d="M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2-4.5 0 1.5.8 2.5 1.8 2.800C10 9 10.5 5.5 12 3z" />,
  servido: <><path d="M3 17.500h18M4.5 17.500a7.5 7.5 0 0 1 15 0M12 10V7.5" /><path d="M10.5 7.500h3" /></>,
  billete: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.010M18 12h.01" /></>,
  alerta: <><path d="M12 4 2.8 19.500h18.400z" /><path d="M12 10v4.500M12 17h.01" /></>,
  limpieza: <><path d="M8.5 9.500h6l1.5 4v7H7v-7zM9.5 9.500V6h4v3.500M9.5 6V3.500h6L17 6" /><path d="M20 4h.010M20 7.500h.01" /></>,
  cubiertos: <><path d="M7.5 3.500v17M4.5 3.500V8a3 3 0 0 0 6 0V3.500M16.5 20.500v-17c2.5 1.5 3.2 5 3 9.500h-3" /></>,
  flecha: <path d="M19 12H5M11 6l-6 6 6 6" />,
  puestos: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.5-4 3.2-6.5 7-6.500s6.5 2.5 7 6.5" /></>,
};

export default function Icono({ nombre, tam = 20 }) {
  return (
    <svg className="icono" width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {TRAZOS[nombre]}
    </svg>
  );
}
