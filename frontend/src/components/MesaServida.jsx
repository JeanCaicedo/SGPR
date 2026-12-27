import Ilustracion from './Ilustracion.jsx';

// Una mesa servida vista desde arriba: la portada del menú y del ingreso
const SERVIDO = ['Bandeja', 'Limonada', 'Empanadas', 'Mojarra', 'Sancocho', 'Jugo de corozo', 'Patacones', 'Flan', 'Arroz'];

export default function MesaServida() {
  return <div className="servida" aria-hidden="true">{SERVIDO.map(n => <Ilustracion key={n} nombre={n} />)}</div>;
}
