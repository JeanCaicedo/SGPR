import { useState } from 'react';
import api from '../../services/api';
import useAccion from '../../hooks/useAccion.js';
import useDatos from '../../hooks/useDatos.js';
import Aviso from '../../components/Aviso.jsx';
import BotonConfirmar from '../../components/BotonConfirmar.jsx';
import Cargando from '../../components/Cargando.jsx';
import Icono from '../../components/Icono.jsx';
import { cantidad } from '../../utils/formato.js';

const VACIO = { nombre: '', unidad: 'unidad', stock: 0, stock_minimo: 0, proveedor_id: '' };

export default function Inventario() {
  const { datos, error, cargar } = useDatos(['/inventario', '/proveedores']);
  const { err, ok, ocupado, hacer } = useAccion(cargar);
  const [nuevo, setNuevo] = useState(VACIO);
  const [items, proveedores] = datos || [[], []];
  const upd = campo => e => setNuevo({ ...nuevo, [campo]: e.target.value });

  async function crear(e) {
    e.preventDefault();
    const bien = await hacer(() => api.post('/inventario', {
      ...nuevo,
      stock: Number(nuevo.stock), stock_minimo: Number(nuevo.stock_minimo),
      proveedor_id: nuevo.proveedor_id ? Number(nuevo.proveedor_id) : null,
    }), `Insumo agregado: ${nuevo.nombre}.`);
    if (bien) setNuevo(VACIO);
  }

  async function ajustar(it, campo) {
    if (campo.value === '' || !campo.validity.valid) { campo.value = it.stock; return; }
    if (Number(campo.value) === Number(it.stock)) return;
    // Si no se guardó, el campo vuelve a las existencias reales
    if (!await hacer(() => api.put(`/inventario/${it.id}`, { stock: Number(campo.value) }), `Existencias de ${it.nombre} actualizadas.`)) campo.value = it.stock;
  }

  return (
    <div>
      <div className="cabecera">
        <h1>Inventario</h1>
        <details className="alta">
          <summary><Icono nombre="mas" />Nuevo insumo</summary>
          <form onSubmit={crear}>
            <label className="campo doble">Nombre<input required minLength={2} value={nuevo.nombre} onChange={upd('nombre')} /></label>
            <label className="campo">Unidad<input required value={nuevo.unidad} onChange={upd('unidad')} /></label>
            <label className="campo">Proveedor
              <select value={nuevo.proveedor_id} onChange={upd('proveedor_id')}>
                <option value="">Sin proveedor</option>
                {proveedores.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            </label>
            <label className="campo">Existencias<input type="number" required min="0" max="10000000" step="any" value={nuevo.stock} onChange={upd('stock')} /></label>
            <label className="campo">Mínimo antes de avisar<input type="number" required min="0" max="10000000" step="any" value={nuevo.stock_minimo} onChange={upd('stock_minimo')} /></label>
            <button type="submit" disabled={ocupado}>Agregar insumo</button>
          </form>
        </details>
      </div>
      <Aviso error={err || error} exito={ok} onReintentar={err ? undefined : cargar} />

      {!datos && !error && <Cargando filas={6} />}
      {datos && items.length === 0 && <p className="vacio">No hay insumos. Agrega el primero para controlar sus existencias.</p>}
      {items.length > 0 && (
        <div className="panel tabla"><table>
          <thead><tr><th>Insumo</th><th>Existencias</th><th>Nivel</th><th>Proveedor</th><th><span className="oculto">Acciones</span></th></tr></thead>
          <tbody>
            {items.map(it => {
              const [stock, minimo] = [Number(it.stock), Number(it.stock_minimo)];
              const bajo = stock <= minimo;
              return (
                <tr key={it.id}>
                  <td><strong>{it.nombre}</strong></td>
                  <td className="ajuste">
                    <input key={it.stock} type="number" min="0" max="10000000" step="any" defaultValue={it.stock} aria-label={`Existencias de ${it.nombre} en ${it.unidad}`}
                      onBlur={e => ajustar(it, e.target)} onKeyDown={e => e.key === 'Enter' && e.target.blur()} />
                    {it.unidad}
                  </td>
                  <td>
                    {/* La barra se llena al cuádruple del mínimo: la marca del mínimo queda siempre en el primer cuarto */}
                    <span className={`nivel ${bajo ? 'bajo' : ''}`}>
                      <i><b style={{ width: `${Math.min(stock / (minimo * 4 || 1), 1) * 100}%` }} /></i>
                      <span>{bajo && <Icono nombre="alerta" tam={16} />}{stock === 0 ? 'Agotado' : bajo ? 'Bajo' : 'Bien'}, mínimo {cantidad(minimo)}</span>
                    </span>
                  </td>
                  <td>{it.proveedores?.nombre || 'Sin proveedor'}</td>
                  <td className="num">
                    <BotonConfirmar className="solo-icono" aria-label={`Eliminar ${it.nombre}`} disabled={ocupado}
                      pregunta={`¿Eliminar ${it.nombre}?`} detalle="También se quita de las recetas que lo usan."
                      accion="Eliminar insumo" onConfirmar={() => hacer(() => api.delete(`/inventario/${it.id}`))}><Icono nombre="basura" /></BotonConfirmar>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      )}
    </div>
  );
}
