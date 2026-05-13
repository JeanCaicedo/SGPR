import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  if (!user) return null;

  const enlaces = {
    cliente: [
      { to: '/menu', label: 'Menú' },
      { to: '/mis-pedidos', label: 'Mis pedidos' },
      { to: '/reservas', label: 'Reservas' },
    ],
    mesero: [
      { to: '/mesero/mesas', label: 'Mesas' },
      { to: '/mesero/comanda', label: 'Nueva comanda' },
      { to: '/mesero/pedidos', label: 'Pedidos' },
    ],
    administrador: [
      { to: '/admin', label: 'Dashboard' },
      { to: '/admin/menu', label: 'Menú' },
      { to: '/admin/inventario', label: 'Inventario' },
      { to: '/admin/proveedores', label: 'Proveedores' },
      { to: '/admin/empleados', label: 'Empleados' },
      { to: '/admin/reportes', label: 'Reportes' },
    ],
  };

  return (
    <nav className="navbar">
      <div className="row">
        <span className="brand">SGPR</span>
        {(enlaces[user.rol] || []).map(e => (
          <Link key={e.to} to={e.to}>{e.label}</Link>
        ))}
      </div>
      <div className="row">
        <span style={{ marginRight: 10 }}>{user.nombre} ({user.rol})</span>
        <button className="secondary" onClick={() => { logout(); nav('/login'); }}>
          Cerrar sesión
        </button>
      </div>
    </nav>
  );
}
