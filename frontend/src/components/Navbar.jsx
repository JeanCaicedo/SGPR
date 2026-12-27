import { useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES } from '../utils/formato.js';
import Icono from './Icono.jsx';
import Logo from './Logo.jsx';

const ENLACES = {
  cliente: [
    { to: '/menu', label: 'Menú', icono: 'menu' },
    { to: '/mis-pedidos', label: 'Mis pedidos', icono: 'pedidos' },
    { to: '/reservas', label: 'Reservas', icono: 'reservas' },
  ],
  mesero: [
    { to: '/mesero/mesas', label: 'Mesas', icono: 'mesas' },
    { to: '/mesero/comanda', label: 'Comanda', icono: 'comanda' },
    { to: '/mesero/pedidos', label: 'Pedidos', icono: 'pedidos' },
  ],
  administrador: [
    { to: '/admin', label: 'Resumen', icono: 'resumen' },
    { to: '/admin/menu', label: 'Menú', icono: 'menu' },
    { to: '/admin/inventario', label: 'Inventario', icono: 'inventario' },
    { to: '/admin/proveedores', label: 'Proveedores', icono: 'proveedores' },
    { to: '/admin/empleados', label: 'Usuarios', icono: 'empleados' },
    { to: '/admin/reportes', label: 'Reportes', icono: 'reportes' },
  ],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const menu = useRef(null);
  // En el teléfono los seis enlaces del administrador no caben: se corre hasta el de la pantalla actual
  useEffect(() => { menu.current?.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [pathname]);
  if (!user) return null;

  return (
    <header className="barra">
      <div className="marca"><Logo tam={36} /><span>SGPR</span></div>
      <nav ref={menu} aria-label="Principal">
        {(ENLACES[user.rol] || []).map(e => (
          <NavLink key={e.to} to={e.to} end={e.to === '/admin'}><Icono nombre={e.icono} tam={24} />{e.label}</NavLink>
        ))}
      </nav>
      <div className="sesion">
        <p><strong>{user.nombre}</strong>{ROLES[user.rol]}</p>
        <button type="button" onClick={() => { logout(); nav('/login'); }}><Icono nombre="salir" tam={22} />Salir</button>
      </div>
    </header>
  );
}
