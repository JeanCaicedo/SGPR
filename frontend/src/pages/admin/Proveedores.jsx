import { useState } from 'react';
import api from '../../services/api';
import useAccion from '../../hooks/useAccion.js';
import useDatos from '../../hooks/useDatos.js';
import Aviso from '../../components/Aviso.jsx';
import BotonConfirmar from '../../components/BotonConfirmar.jsx';
import Cargando from '../../components/Cargando.jsx';
import Icono from '../../components/Icono.jsx';
import { DEMO } from '../../services/demo.js';

const VACIO = { nombre: '', contacto: '', telefono: '', email: '' };

export default function Proveedores() {
  const { datos, error, cargar } = useDatos(['/proveedores']);
  const { err, ok, ocupado, hacer } = useAccion(cargar);
  const [nuevo, setNuevo] = useState(VACIO);
  const items = datos?.[0] || [];
  const upd = campo => e => setNuevo({ ...nuevo, [campo]: e.target.value });

  async function crear(e) {
    e.preventDefault();
    if (await hacer(() => api.post('/proveedores', nuevo), `Proveedor agregado: ${nuevo.nombre}.`)) setNuevo(VACIO);
  }

  return (
    <div>
      <div className="cabecera">
        <h1>Proveedores</h1>
        <details className="alta">
          <summary><Icono nombre="mas" />Nuevo proveedor</summary>
          <form onSubmit={crear}>
            <label className="campo">Nombre<input required minLength={2} value={nuevo.nombre} onChange={upd('nombre')} /></label>
            <label className="campo">Persona de contacto<input value={nuevo.contacto} onChange={upd('contacto')} /></label>
            <label className="campo">Teléfono<input type="tel" value={nuevo.telefono} onChange={upd('telefono')} /></label>
            <label className="campo">Correo<input type="email" value={nuevo.email} onChange={upd('email')} /></label>
            <button type="submit" disabled={ocupado}>Agregar proveedor</button>
          </form>
        </details>
      </div>
      <Aviso error={err || error} exito={ok} onReintentar={err ? undefined : cargar} />

      {!datos && !error && <Cargando />}
      {datos && items.length === 0 && <p className="vacio">No hay proveedores. Agrega el primero para asociarlo a tus insumos.</p>}
      {items.length > 0 && (
        <div className="panel tabla"><table>
          <thead><tr><th>Proveedor</th><th>Contacto</th><th>Teléfono</th><th>Correo</th><th><span className="oculto">Acciones</span></th></tr></thead>
          <tbody>
            {items.map(p => (
              <tr key={p.id}>
                <td><strong>{p.nombre}</strong></td>
                <td>{p.contacto || '–'}</td>
                <td className="tel">{p.telefono && !DEMO ? <a href={`tel:${p.telefono}`}>{p.telefono}</a> : p.telefono || '–'}</td>
                <td>{p.email && !DEMO ? <a href={`mailto:${p.email}`}>{p.email}</a> : p.email || '–'}</td>
                <td className="num">
                  <BotonConfirmar className="solo-icono" aria-label={`Eliminar ${p.nombre}`} disabled={ocupado}
                    pregunta={`¿Eliminar ${p.nombre}?`} detalle="Sus insumos quedan sin proveedor."
                    accion="Eliminar proveedor" onConfirmar={() => hacer(() => api.delete(`/proveedores/${p.id}`))}><Icono nombre="basura" /></BotonConfirmar>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </div>
  );
}
