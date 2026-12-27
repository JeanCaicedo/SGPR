import { useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext.jsx';
import useDatos from '../../hooks/useDatos.js';
import Aviso from '../../components/Aviso.jsx';
import BotonConfirmar from '../../components/BotonConfirmar.jsx';
import Cargando from '../../components/Cargando.jsx';
import Estado from '../../components/Estado.jsx';
import Icono from '../../components/Icono.jsx';
import Plano, { Mesa } from '../../components/Plano.jsx';
import { dia, hora as reloj, hoy, mensajeError } from '../../utils/formato.js';

export default function Reservas() {
  const { user } = useAuth();
  const [campos, setCampos] = useState({ fecha: hoy(), hora: '19:00' });
  // Mientras se escribe, fecha y hora pasan por valores vacíos: el plano usa la última franja completa
  const [franja, setFranja] = useState(campos);
  const [personas, setPersonas] = useState(2);
  const [elegida, setElegida] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [enviando, setEnviando] = useState(false);

  const reservas = useDatos(['/reservas']);
  const libres = useDatos([`/reservas/disponibilidad?fecha=${franja.fecha}&hora=${franja.hora}`]);
  const mesas = libres.datos?.[0] || [];
  // Primero lo que viene, de la más cercana a la más lejana; después lo pasado y lo cancelado
  const vigente = r => r.fecha >= hoy() && r.estado !== 'cancelada';
  const todas = reservas.datos?.[0] || [];
  const lista = [
    ...todas.filter(vigente).sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`)),
    ...todas.filter(r => !vigente(r)),
  ];

  function cambiar(cambios) {
    const nueva = { ...campos, ...cambios };
    setCampos(nueva); setMsg(''); setErr('');
    if (nueva.fecha && nueva.hora) setFranja(nueva);
  }
  const situacion = m => {
    if (!m.disponible) return { clase: 'tomada', icono: 'cerrar', texto: 'Tomada' };
    if (Number(personas) > m.capacidad) return { clase: 'tomada', icono: 'puestos', texto: 'Pequeña' };
    return { clase: 'libre', icono: 'check', texto: 'Disponible' };
  };
  const mesa = mesas.find(m => m.id === elegida && situacion(m).clase === 'libre');

  async function reservar() {
    setErr(''); setMsg(''); setEnviando(true);
    try {
      await api.post('/reservas', { mesa_id: mesa.id, ...franja, personas: Number(personas) });
      setMsg(`Reserva confirmada: mesa ${mesa.numero}, ${dia(franja.fecha)} a las ${franja.hora}.`);
      setElegida(null);
    } catch (e) { setErr(mensajeError(e)); }
    setEnviando(false);
    libres.cargar(); reservas.cargar();
  }
  async function cancelar(id) {
    setErr(''); setMsg('');
    try { await api.patch(`/reservas/${id}/cancelar`); }
    catch (e) { setErr(mensajeError(e)); }
    libres.cargar(); reservas.cargar();
  }

  return (
    <div>
      <div className="cabecera"><h1>Reservar mesa</h1></div>
      <Aviso error={err || libres.error || reservas.error} exito={msg} />

      <div className="reservar">
        <div>
          <div className="franja">
            <label className="campo">Fecha<input type="date" min={hoy()} value={campos.fecha} onChange={e => cambiar({ fecha: e.target.value })} /></label>
            <label className="campo">Hora<input type="time" value={campos.hora} onChange={e => cambiar({ hora: e.target.value })} /></label>
            <label className="campo">Personas<input type="number" min="1" max="1000" value={personas} onChange={e => setPersonas(e.target.value)} /></label>
          </div>
          {!libres.datos && !libres.error && <Cargando filas={2} />}
          {libres.datos && mesas.length === 0 && <p className="vacio">Todavía no hay mesas para reservar.</p>}
          <Plano mesas={mesas} resumen={z => {
            const n = z.filter(m => situacion(m).clase === 'libre').length;
            return n ? `${n} de ${z.length} disponibles` : 'Ninguna disponible';
          }}>
            {m => {
              const s = situacion(m);
              return <Mesa key={m.id} mesa={m} {...s} disabled={s.clase !== 'libre'} aria-pressed={m.id === elegida}
                onClick={() => setElegida(m.id === elegida ? null : m.id)} />;
            }}
          </Plano>
          <div className="confirmar">
            <p>{!(Number(personas) > 0) ? 'Escribe cuántas personas vienen.' : mesa
              ? <><strong>Mesa {mesa.numero}</strong> para {personas}, {dia(franja.fecha)} a las {franja.hora}. Queda apartada 2 horas.</>
              : 'Elige una mesa disponible en el plano.'}</p>
            <button type="button" disabled={!mesa || !(Number(personas) > 0) || enviando} onClick={reservar}>{enviando ? 'Reservando' : 'Reservar'}</button>
          </div>
        </div>

        <section className="agenda">
          <h2>{user.rol === 'cliente' ? 'Mis reservas' : 'Reservas'}</h2>
          {!reservas.datos && !reservas.error && <Cargando filas={3} />}
          {reservas.datos && lista.length === 0 && <p className="vacio">No hay reservas todavía.</p>}
          <ul>
            {lista.map(r => {
              const cuando = `${dia(r.fecha)} a las ${reloj(r.hora)}`;
              return (
                <li key={r.id} className={r.estado}>
                  <time dateTime={`${r.fecha}T${r.hora}`}><strong>{reloj(r.hora)}</strong>{dia(r.fecha)}</time>
                  <div>
                    <p>Mesa {r.mesas?.numero}, {r.personas} {r.personas === 1 ? 'persona' : 'personas'}</p>
                    {user.rol !== 'cliente' && r.usuarios && <p className="suave">{r.usuarios.nombre}</p>}
                    <Estado valor={r.estado} />
                  </div>
                  {r.estado !== 'cancelada' && (
                    <BotonConfirmar className="solo-icono" aria-label={`Cancelar la reserva del ${cuando}`}
                      pregunta="¿Cancelar esta reserva?" detalle={`Mesa ${r.mesas?.numero}, ${cuando}.`}
                      accion="Cancelar reserva" onConfirmar={() => cancelar(r.id)}><Icono nombre="cerrar" /></BotonConfirmar>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
