import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext.jsx';

export default function PublicHome() {
  const { user } = useAuth();
  const [platos, setPlatos] = useState([]);
  const [categorias, setCategorias] = useState([]);

  useEffect(() => {
    api.get('/menu/platos?soloDisponibles=true').then(r => setPlatos(r.data)).catch(() => {});
    api.get('/menu/categorias').then(r => setCategorias(r.data)).catch(() => {});
  }, []);

  const grupos = categorias
    .map(c => ({ categoria: c, items: platos.filter(p => p.categoria_id === c.id) }))
    .filter(g => g.items.length > 0);
  const sinCategoria = platos.filter(p => !p.categoria_id);

  const dashFor = (rol) =>
    rol === 'cliente' ? '/menu'
    : rol === 'mesero' ? '/mesero/mesas'
    : '/admin';

  return (
    <div className="public-page">
      <header className="public-header">
        <div className="public-header-inner">
          <div>
            <h1 className="public-brand">SGPR</h1>
            <span className="muted">Restaurante</span>
          </div>
          <nav className="row">
            {user ? (
              <Link to={dashFor(user.rol)} className="btn-link">
                Mi panel ({user.nombre})
              </Link>
            ) : (
              <Link to="/login" className="btn-link">
                Acceso del personal
              </Link>
            )}
          </nav>
        </div>
      </header>

      <section className="public-hero">
        <h2>Nuestro menú</h2>
        <p className="muted">
          Explora nuestros platos. Para hacer un pedido o reservar, acércate a la barra o pide a tu mesero.
        </p>
      </section>

      <main className="container">
        {platos.length === 0 && (
          <div className="card"><p className="muted">El menú aún no está disponible. Vuelve pronto.</p></div>
        )}

        {grupos.map(g => (
          <section key={g.categoria.id} className="public-section">
            <h3>{g.categoria.nombre}</h3>
            <div className="grid grid-3">
              {g.items.map(p => (
                <div key={p.id} className="plato-card">
                  {p.imagen_url
                    ? <img src={p.imagen_url} alt={p.nombre} />
                    : <div className="plato-imagen-vacia" />}
                  <strong>{p.nombre}</strong>
                  {p.descripcion && <span className="muted">{p.descripcion}</span>}
                  <span className="precio">${Number(p.precio).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </section>
        ))}

        {sinCategoria.length > 0 && (
          <section className="public-section">
            <h3>Otros</h3>
            <div className="grid grid-3">
              {sinCategoria.map(p => (
                <div key={p.id} className="plato-card">
                  {p.imagen_url
                    ? <img src={p.imagen_url} alt={p.nombre} />
                    : <div className="plato-imagen-vacia" />}
                  <strong>{p.nombre}</strong>
                  {p.descripcion && <span className="muted">{p.descripcion}</span>}
                  <span className="precio">${Number(p.precio).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="public-footer">
        <span className="muted">
          © {new Date().getFullYear()} SGPR — Sistema de Gestión y Pedido de Restaurante
        </span>
      </footer>
    </div>
  );
}
