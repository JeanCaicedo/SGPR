import { useState } from 'react';
import api from '../../services/api';
import useAccion from '../../hooks/useAccion.js';
import useDatos from '../../hooks/useDatos.js';
import Aviso from '../../components/Aviso.jsx';
import BotonConfirmar from '../../components/BotonConfirmar.jsx';
import Cargando from '../../components/Cargando.jsx';
import Icono from '../../components/Icono.jsx';
import { FotoPlato } from '../../components/Ilustracion.jsx';
import { DEMO } from '../../services/demo.js';
import { dinero } from '../../utils/formato.js';

const VACIO = { nombre: '', precio: '', categoria_id: '', descripcion: '', imagen_url: '' };

export default function AdminMenu() {
  const { datos, error, cargar } = useDatos(['/menu/platos', '/menu/categorias']);
  const { err, ok, ocupado, hacer } = useAccion(cargar);
  const [nuevo, setNuevo] = useState(VACIO);
  const [nuevaCategoria, setNuevaCategoria] = useState('');
  const [platos, categorias] = datos || [[], []];
  const upd = campo => e => setNuevo({ ...nuevo, [campo]: e.target.value });

  async function crear(e) {
    e.preventDefault();
    const bien = await hacer(() => api.post('/menu/platos', {
      nombre: nuevo.nombre,
      descripcion: nuevo.descripcion || undefined,
      precio: Number(nuevo.precio),
      categoria_id: nuevo.categoria_id ? Number(nuevo.categoria_id) : undefined,
      imagen_url: nuevo.imagen_url || undefined,
    }), `Plato creado: ${nuevo.nombre}.`);
    if (bien) setNuevo(VACIO);
  }

  async function crearCategoria(e) {
    e.preventDefault();
    if (await hacer(() => api.post('/menu/categorias', { nombre: nuevaCategoria.trim() }), `Categoría creada: ${nuevaCategoria.trim()}.`)) setNuevaCategoria('');
  }

  return (
    <div>
      <div className="cabecera">
        <h1>Menú</h1>
        <details className="alta">
          <summary><Icono nombre="mas" />Nuevo plato</summary>
          <form onSubmit={crear}>
            <label className="campo doble">Nombre<input required minLength={2} value={nuevo.nombre} onChange={upd('nombre')} /></label>
            <label className="campo">Precio en pesos<input type="number" required min="0" max="100000000" step="any" inputMode="numeric" value={nuevo.precio} onChange={upd('precio')} /></label>
            <label className="campo">Categoría
              <select value={nuevo.categoria_id} onChange={upd('categoria_id')}>
                <option value="">Sin categoría</option>
                {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </label>
            <label className="campo doble">Descripción (opcional)<input value={nuevo.descripcion} onChange={upd('descripcion')} /></label>
            {!DEMO && <label className="campo doble">Enlace a la foto (opcional)
              <input type="url" placeholder="https://" value={nuevo.imagen_url} onChange={upd('imagen_url')} />
            </label>}
            <p className="ayuda">{DEMO && 'En la demo no se pueden enlazar fotos. '}Sin foto, el plato se muestra con un dibujo según su nombre y categoría.</p>
            <button type="submit" disabled={ocupado}>Crear plato</button>
          </form>
        </details>
        <details className="alta">
          <summary><Icono nombre="mas" />Nueva categoría</summary>
          <form onSubmit={crearCategoria}>
            <label className="campo doble">Nombre<input required pattern=".*\S.*" title="Escribe un nombre" placeholder="Sopas" value={nuevaCategoria} onChange={e => setNuevaCategoria(e.target.value)} /></label>
            <button type="submit" disabled={ocupado}>Crear categoría</button>
          </form>
        </details>
      </div>
      <Aviso error={err || error} exito={ok} onReintentar={err ? undefined : cargar} />

      {!datos && !error && <Cargando filas={6} />}
      {datos && platos.length === 0 && <p className="vacio">El menú está vacío. Crea el primer plato para que aparezca en la carta.</p>}
      {platos.length > 0 && (
        <div className="panel tabla"><table>
          <thead><tr><th>Plato</th><th>Categoría</th><th className="num">Precio</th><th>En la carta</th><th><span className="oculto">Acciones</span></th></tr></thead>
          <tbody>
            {platos.map(p => (
              <tr key={p.id}>
                <td><span className="con-dibujo"><FotoPlato plato={p} />{p.nombre}</span></td>
                <td>{p.categorias?.nombre || 'Sin categoría'}</td>
                <td className="num">{dinero(p.precio)}</td>
                <td>
                  <button type="button" role="switch" className="interruptor" aria-checked={p.disponible} aria-label={`${p.nombre} en la carta`} disabled={ocupado}
                    onClick={() => hacer(() => api.put(`/menu/platos/${p.id}`, { disponible: !p.disponible }))}>
                    {p.disponible ? 'Sí' : 'No'}
                  </button>
                </td>
                <td className="num">
                  <BotonConfirmar className="solo-icono" aria-label={`Eliminar ${p.nombre}`} disabled={ocupado}
                    pregunta={`¿Eliminar ${p.nombre}?`} detalle="Un plato que ya se vendió no se puede eliminar. En ese caso, quítalo de la carta."
                    accion="Eliminar plato" onConfirmar={() => hacer(() => api.delete(`/menu/platos/${p.id}`))}><Icono nombre="basura" /></BotonConfirmar>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </div>
  );
}
