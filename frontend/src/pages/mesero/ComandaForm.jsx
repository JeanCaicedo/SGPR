import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import useCarrito from '../../hooks/useCarrito.js';
import useDatos from '../../hooks/useDatos.js';
import Aviso from '../../components/Aviso.jsx';
import Cargando from '../../components/Cargando.jsx';
import Carta from '../../components/Carta.jsx';
import { ESTADOS, dinero, mensajeError } from '../../utils/formato.js';

export default function ComandaForm() {
  const [params] = useSearchParams();
  const { datos, error, cargar } = useDatos(['/menu/platos?soloDisponibles=true', '/menu/categorias', '/mesas']);
  const [mesaId, setMesaId] = useState(params.get('mesa') || '');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [enviando, setEnviando] = useState(false);
  const carrito = useCarrito();

  async function enviar() {
    setErr(''); setMsg(''); setEnviando(true);
    let creado;
    try {
      ({ data: creado } = await api.post('/pedidos', {
        mesa_id: mesaId ? Number(mesaId) : null,
        items: carrito.items.map(i => ({ plato_id: i.plato_id, cantidad: i.cantidad, notas: i.notas })),
      }));
      carrito.vaciar(); setMesaId('');
      await api.patch(`/pedidos/${creado.id}/estado`, { estado: 'en_cocina' });
      setMsg(`Pedido ${creado.id} enviado a cocina. Total: ${dinero(creado.total)}.`);
    } catch (e) {
      // Si el pedido ya existe, repetirlo lo duplicaría
      setErr(creado ? `El pedido ${creado.id} se creó, pero no llegó a cocina. Envíalo desde Pedidos.` : mensajeError(e));
    }
    setEnviando(false);
    cargar();
  }

  return (
    <div>
      <div className="cabecera"><h1>Nueva comanda</h1></div>
      <Aviso error={err || error} exito={msg} onReintentar={err ? undefined : cargar} />
      {!datos && !error && <Cargando />}
      {datos && (
        <Carta platos={datos[0]} categorias={datos[1]} carrito={carrito} titulo="Comanda" conNotas
          accion="Enviar a cocina" enviando={enviando} onEnviar={enviar}>
          <label className="campo">Mesa
            <select value={mesaId} onChange={e => setMesaId(e.target.value)}>
              <option value="">Sin mesa (para llevar o barra)</option>
              {datos[2].map(m => (
                <option key={m.id} value={m.id}>Mesa {m.numero}{m.ubicacion && `, ${m.ubicacion}`} ({ESTADOS[m.estado].texto.toLowerCase()})</option>
              ))}
            </select>
          </label>
        </Carta>
      )}
    </div>
  );
}
