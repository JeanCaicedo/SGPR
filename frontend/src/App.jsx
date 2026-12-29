import { Link, Navigate, Outlet, Routes, Route } from 'react-router-dom';
import AvisoDemo from './components/AvisoDemo.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import { DEMO } from './services/demo.js';

import PublicHome from './pages/PublicHome.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';

import MenuCliente from './pages/cliente/Menu.jsx';
import MisPedidos from './pages/cliente/MisPedidos.jsx';
import Reservas from './pages/cliente/Reservas.jsx';

import MesasPanel from './pages/mesero/MesasPanel.jsx';
import ComandaForm from './pages/mesero/ComandaForm.jsx';
import PedidosMesero from './pages/mesero/PedidosMesero.jsx';

import Dashboard from './pages/admin/Dashboard.jsx';
import AdminMenu from './pages/admin/AdminMenu.jsx';
import Inventario from './pages/admin/Inventario.jsx';
import Proveedores from './pages/admin/Proveedores.jsx';
import Empleados from './pages/admin/Empleados.jsx';
import Reportes from './pages/admin/Reportes.jsx';

function Page({ children }) {
  return <main className="contenido"><AvisoDemo />{children}</main>;
}

// Las pantallas con sesión comparten la barra; el menú público y el ingreso no la llevan
function Panel() {
  return <div className="app"><Navbar /><Outlet /></div>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<PublicHome />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={DEMO ? <Navigate to="/login" replace /> : <Register />} />

      <Route element={<Panel />}>
        {/* Cliente */}
        <Route path="/menu" element={<ProtectedRoute roles={['cliente','mesero','administrador']}><Page><MenuCliente /></Page></ProtectedRoute>} />
        <Route path="/mis-pedidos" element={<ProtectedRoute roles={['cliente']}><Page><MisPedidos /></Page></ProtectedRoute>} />
        <Route path="/reservas" element={<ProtectedRoute roles={['cliente','mesero','administrador']}><Page><Reservas /></Page></ProtectedRoute>} />

        {/* Mesero */}
        <Route path="/mesero/mesas" element={<ProtectedRoute roles={['mesero','administrador']}><Page><MesasPanel /></Page></ProtectedRoute>} />
        <Route path="/mesero/comanda" element={<ProtectedRoute roles={['mesero','administrador']}><Page><ComandaForm /></Page></ProtectedRoute>} />
        <Route path="/mesero/pedidos" element={<ProtectedRoute roles={['mesero','administrador']}><Page><PedidosMesero /></Page></ProtectedRoute>} />

        {/* Administrador */}
        <Route path="/admin" element={<ProtectedRoute roles={['administrador']}><Page><Dashboard /></Page></ProtectedRoute>} />
        <Route path="/admin/menu" element={<ProtectedRoute roles={['administrador']}><Page><AdminMenu /></Page></ProtectedRoute>} />
        <Route path="/admin/inventario" element={<ProtectedRoute roles={['administrador']}><Page><Inventario /></Page></ProtectedRoute>} />
        <Route path="/admin/proveedores" element={<ProtectedRoute roles={['administrador']}><Page><Proveedores /></Page></ProtectedRoute>} />
        <Route path="/admin/empleados" element={<ProtectedRoute roles={['administrador']}><Page><Empleados /></Page></ProtectedRoute>} />
        <Route path="/admin/reportes" element={<ProtectedRoute roles={['administrador']}><Page><Reportes /></Page></ProtectedRoute>} />

        <Route path="*" element={<Page><h1>Página no encontrada</h1><p><Link to="/">Volver al menú</Link></p></Page>} />
      </Route>
    </Routes>
  );
}
