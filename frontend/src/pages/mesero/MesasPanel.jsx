import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function MesasPanel() {
  const [mesas, setMesas] = useState([]);

  async function cargar() {
    const { data } = await api.get('/mesas');
    setMesas(data);
  }
  useEffect(() => {
    cargar();
    const t = setInterval(cargar, 8000);
    return () => clearInterval(t);
  }, []);

  async function cambiar(id, estado) {
    await api.patch(`/mesas/${id}/estado`, { estado });
    cargar();
  }

  return (
    <div>
      <h2>Estado del salón</h2>
      <p className="muted">Se actualiza cada 8 segundos.</p>
      <div className="grid grid-3">
        {mesas.map(m => (
          <div key={m.id} className="card">
            <div className="row between">
              <strong>Mesa {m.numero}</strong>
              <span className={`badge ${m.estado}`}>{m.estado.replace('_', ' ')}</span>
            </div>
            <p className="muted">Capacidad: {m.capacidad}<br />{m.ubicacion}</p>
            <div className="row">
              <button className="success" onClick={() => cambiar(m.id, 'libre')}>Libre</button>
              <button className="danger" onClick={() => cambiar(m.id, 'ocupada')}>Ocupada</button>
              <button className="warning" onClick={() => cambiar(m.id, 'en_limpieza')}>Limpieza</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
