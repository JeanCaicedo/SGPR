import { useEffect, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext.jsx';

export default function MenuCliente() {
  const { user } = useAuth();
  const [platos, setPlatos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [filtro, setFiltro] = useState('');
  const [carrito, setCarrito] = useState([]);
  const [enviado, setEnviado] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api.get('/menu/categorias').then(r => setCategorias(r.data));
    api.get('/menu/platos?soloDisponibles=true').then(r => setPlatos(r.data));
  }, []);

  function agregar(p) {
    setCarrito(c => {
      const ex = c.find(i => i.plato_id === p.id);
      if (ex) return c.map(i => i.plato_id === p.id ? { ...i, cantidad: i.cantidad + 1 } : i);
      return [...c, { plato_id: p.id, nombre: p.nombre, cantidad: 1, precio: Number(p.precio) }];
    });
  }
  function quitar(plato_id) { setCarrito(c => c.filter(i => i.plato_id !== plato_id)); }
  function actualizar(plato_id, cantidad) {
    if (cantidad < 1) return quitar(plato_id);
    setCarrito(c => c.map(i => i.plato_id === plato_id ? { ...i, cantidad } : i));
  }

  const subtotal = carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);

  async function confirmar() {
    setErr('');
    try {
      const { data } = await api.post('/pedidos', {
        items: carrito.map(i => ({ plato_id: i.plato_id, cantidad: i.cantidad })),
      });
      setEnviado(data);
      setCarrito([]);
    } catch (e) {
      setErr(e.response?.data?.error || 'No se pudo crear el pedido');
    }
  }

  const visibles = platos.filter(p =>
    (!filtro || p.categoria_id === Number(filtro)) &&
    p.disponible
  );

  return (
    <div>
      <div className="row between" style={{ marginBottom: 16 }}>
        <h2>Menú interactivo</h2>
        <select value={filtro} onChange={e => setFiltro(e.target.value)} style={{ maxWidth: 220 }}>
          <option value="">Todas las categorías</option>
          {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </div>

      {enviado && (
        <div className="alert success">
          ¡Pedido creado! Total: ${enviado.total}. Estado: {enviado.estado}.
        </div>
      )}
      {err && <div className="alert">{err}</div>}

      <div className="grid grid-3">
        {visibles.map(p => (
          <div key={p.id} className="plato-card">
            {p.imagen_url
              ? <img src={p.imagen_url} alt={p.nombre} />
              : <div style={{ background: '#e5e7eb', height: 140, borderRadius: 6 }} />}
            <strong>{p.nombre}</strong>
            <span className="muted">{p.descripcion}</span>
            <span className="precio">${Number(p.precio).toLocaleString()}</span>
            <button onClick={() => agregar(p)}>Agregar</button>
          </div>
        ))}
      </div>

      {carrito.length > 0 && (
        <div className="card" style={{ marginTop: 24, position: 'sticky', bottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>Mi pedido</h3>
          <table>
            <thead><tr><th>Plato</th><th>Cant.</th><th>Precio</th><th></th></tr></thead>
            <tbody>
              {carrito.map(i => (
                <tr key={i.plato_id}>
                  <td>{i.nombre}</td>
                  <td>
                    <input type="number" min="1" value={i.cantidad}
                      onChange={e => actualizar(i.plato_id, Number(e.target.value))}
                      style={{ width: 70 }} />
                  </td>
                  <td>${(i.precio * i.cantidad).toLocaleString()}</td>
                  <td><button className="danger" onClick={() => quitar(i.plato_id)}>Quitar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="row between" style={{ marginTop: 12 }}>
            <strong>Subtotal: ${subtotal.toLocaleString()}</strong>
            <button className="success" onClick={confirmar}>Confirmar pedido</button>
          </div>
          <p className="muted">IVA y propina se calculan en la factura.</p>
        </div>
      )}
    </div>
  );
}
