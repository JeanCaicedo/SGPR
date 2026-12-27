import { useState } from 'react';
import api from '../../services/api';
import useCarrito from '../../hooks/useCarrito.js';
import useDatos from '../../hooks/useDatos.js';
import Aviso from '../../components/Aviso.jsx';
import Cargando from '../../components/Cargando.jsx';
import Carta from '../../components/Carta.jsx';
import { dinero, mensajeError } from '../../utils/formato.js';

export default function MenuCliente() {
  const { datos, error, cargar } = useDatos(['/menu/platos?soloDisponibles=true', '/menu/categorias']);
  const [enviado, setEnviado] = useState(null);
  const [err, setErr] = useState('');
  const [enviando, setEnviando] = useState(false);
  const carrito = useCarrito();

  async function confirmar() {
    setErr(''); setEnviado(null); setEnviando(true);
    try {
      const { data } = await api.post('/pedidos', {
        items: carrito.items.map(i => ({ plato_id: i.plato_id, cantidad: i.cantidad })),
      });
      setEnviado(data);
      carrito.vaciar();
    } catch (e) { setErr(mensajeError(e)); }
    setEnviando(false);
  }

  return (
    <div>
      <div className="cabecera"><h1>Menú</h1></div>
      <Aviso error={err || error} onReintentar={err ? undefined : cargar}
        exito={enviado && `Recibimos tu pedido ${enviado.id}. Total con impuesto: ${dinero(enviado.total)}.`} />
      {!datos && !error && <Cargando />}
      {datos && (
        <Carta platos={datos[0]} categorias={datos[1]} carrito={carrito} titulo="Mi pedido"
          accion="Confirmar pedido" enviando={enviando} onEnviar={confirmar} />
      )}
    </div>
  );
}
