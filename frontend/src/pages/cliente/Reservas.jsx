import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function Reservas() {
  const [fecha, setFecha] = useState(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' }));
  const [hora, setHora] = useState('19:00');
  const [personas, setPersonas] = useState(2);
  const [mesas, setMesas] = useState([]);
  const [mias, setMias] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function buscar() {
    setErr(''); setMsg('');
    const { data } = await api.get('/reservas/disponibilidad', { params: { fecha, hora } });
    setMesas(data);
  }
  async function cargarMias() {
    const { data } = await api.get('/reservas');
    setMias(data);
  }

  useEffect(() => { cargarMias(); }, []);

  async function reservar(mesa_id) {
    setErr(''); setMsg('');
    try {
      await api.post('/reservas', { mesa_id, fecha, hora, personas: Number(personas) });
      setMsg('Reserva confirmada');
      buscar(); cargarMias();
    } catch (e) {
      setErr(e.response?.data?.error || 'Error');
    }
  }
  async function cancelar(id) {
    await api.patch(`/reservas/${id}/cancelar`);
    cargarMias();
  }

  return (
    <div>
      <h2>Reservar mesa</h2>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="grid grid-4">
          <div><label>Fecha</label><input type="date" value={fecha} onChange={e => setFecha(e.target.value)} /></div>
          <div><label>Hora</label><input type="time" value={hora} onChange={e => setHora(e.target.value)} /></div>
          <div><label>Personas</label><input type="number" min="1" value={personas} onChange={e => setPersonas(e.target.value)} /></div>
          <div style={{ alignSelf: 'end' }}><button onClick={buscar}>Buscar disponibilidad</button></div>
        </div>
      </div>

      {msg && <div className="alert success">{msg}</div>}
      {err && <div className="alert">{err}</div>}

      <div className="grid grid-4">
        {mesas.map(m => (
          <div key={m.id} className="card">
            <strong>Mesa {m.numero}</strong>
            <p className="muted">Capacidad: {m.capacidad}<br />{m.ubicacion}</p>
            {m.disponible
              ? <button onClick={() => reservar(m.id)}>Reservar</button>
              : <span className="badge ocupada">No disponible</span>}
          </div>
        ))}
      </div>

      <h3 style={{ marginTop: 32 }}>Mis reservas</h3>
      {mias.length === 0 && <p className="muted">No tienes reservas.</p>}
      <table>
        <thead><tr><th>Fecha</th><th>Hora</th><th>Mesa</th><th>Personas</th><th>Estado</th><th></th></tr></thead>
        <tbody>
          {mias.map(r => (
            <tr key={r.id}>
              <td>{r.fecha}</td>
              <td>{r.hora}</td>
              <td>{r.mesas?.numero}</td>
              <td>{r.personas}</td>
              <td><span className={`badge ${r.estado}`}>{r.estado}</span></td>
              <td>{r.estado !== 'cancelada' && <button className="danger" onClick={() => cancelar(r.id)}>Cancelar</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
