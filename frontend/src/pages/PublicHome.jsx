import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import useDatos from '../hooks/useDatos.js';
import Aviso from '../components/Aviso.jsx';
import AvisoDemo from '../components/AvisoDemo.jsx';
import Cargando from '../components/Cargando.jsx';
import { FotoPlato } from '../components/Ilustracion.jsx';
import Logo from '../components/Logo.jsx';
import MesaServida from '../components/MesaServida.jsx';
import { DEMO } from '../services/demo.js';
import { dinero } from '../utils/formato.js';

const PANEL = { cliente: '/menu', mesero: '/mesero/mesas', administrador: '/admin' };

export default function PublicHome() {
  const { user } = useAuth();
  const { datos, error, cargar } = useDatos(['/menu/platos?soloDisponibles=true', '/menu/categorias']);
  const [platos, categorias] = datos || [[], []];

  const grupos = [...categorias, { id: null, nombre: 'Otros' }]
    .map(c => ({ ...c, platos: platos.filter(p => (p.categoria_id || null) === c.id) }))
    .filter(g => g.platos.length > 0);

  return (
    <div className="publica">
      <AvisoDemo />
      <header className="portada">
        <div className="portada-barra">
          <p className="marca"><Logo tam={36} /><span>SGPR</span></p>
          {user
            ? <Link to={PANEL[user.rol]} className="boton claro">Ir a mi panel</Link>
            : <Link to="/login" className="boton claro">{DEMO ? 'Entrar a la demo' : 'Acceso del personal'}</Link>}
        </div>
        <div className="portada-texto">
          <h1>Nuestro menú</h1>
          <p>Para hacer un pedido o reservar, acércate a la barra o pide a tu mesero.</p>
          {grupos.length > 1 && (
            <nav aria-label="Categorías del menú">
              {grupos.map(g => <a key={g.id} href={`#categoria-${g.id}`}>{g.nombre}</a>)}
            </nav>
          )}
        </div>
        <MesaServida />
      </header>

      <main className="carta">
        <Aviso error={error} onReintentar={cargar} />
        {!datos && !error && <Cargando filas={5} />}
        {datos && platos.length === 0 && <p className="vacio">El menú aún no está disponible. Vuelve pronto.</p>}
        {grupos.map(g => (
          <section key={g.id} id={`categoria-${g.id}`}>
            <h2>{g.nombre}</h2>
            <ul>
              {g.platos.map(p => (
                <li key={p.id}>
                  <FotoPlato plato={p} />
                  <div>
                    <h3><span>{p.nombre}</span><span className="precio">{dinero(p.precio)}</span></h3>
                    {p.descripcion && <p>{p.descripcion}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>

      <footer className="pie">© {new Date().getFullYear()} SGPR, Sistema de Gestión y Pedido de Restaurante</footer>
    </div>
  );
}
