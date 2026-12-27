import { useState } from 'react';

// Platos elegidos antes de enviar un pedido
export default function useCarrito() {
  const [items, setItems] = useState([]);

  function agregar(p) {
    setItems(c => c.some(i => i.plato_id === p.id)
      ? c.map(i => i.plato_id === p.id ? { ...i, cantidad: i.cantidad + 1 } : i)
      : [...c, { plato_id: p.id, nombre: p.nombre, precio: Number(p.precio), cantidad: 1, notas: '' }]);
  }
  // Con cantidad 0 el plato sale del pedido
  function actualizar(plato_id, cambios) {
    setItems(c => c.map(i => i.plato_id === plato_id ? { ...i, ...cambios } : i).filter(i => i.cantidad > 0));
  }

  return {
    items, agregar, actualizar,
    vaciar: () => setItems([]),
    unidades: items.reduce((s, i) => s + i.cantidad, 0),
    subtotal: items.reduce((s, i) => s + i.precio * i.cantidad, 0),
  };
}
