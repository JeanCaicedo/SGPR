require('dotenv').config();
const bcrypt = require('bcryptjs');
const supabase = require('../config/supabase');

async function main() {
  console.log('[seed] Verificando administrador por defecto...');
  const email = 'admin@sgpr.com';
  const { data: existente } = await supabase
    .from('usuarios').select('id').eq('email', email).maybeSingle();
  if (existente) {
    console.log('[seed] Administrador ya existe:', existente.id);
  } else {
    const password_hash = await bcrypt.hash('admin123', 10);
    const { data, error } = await supabase.from('usuarios').insert({
      nombre: 'Administrador',
      email,
      password_hash,
      rol: 'administrador',
    }).select().single();
    if (error) throw error;
    console.log('[seed] Admin creado:', data.id, ' email:', email, ' pass: admin123');
  }

  console.log('[seed] Insertando platos de ejemplo...');
  const ejemplos = [
    { categoria_id: 1, nombre: 'Empanadas de carne (3 und.)', descripcion: 'Acompanadas de aji', precio: 8500 },
    { categoria_id: 1, nombre: 'Patacones con hogao', descripcion: 'Plato tipico', precio: 9500 },
    { categoria_id: 2, nombre: 'Bandeja paisa', descripcion: 'Frijoles, arroz, carne, chicharron, huevo, platano, arepa', precio: 32000 },
    { categoria_id: 2, nombre: 'Pechuga a la plancha', descripcion: 'Con papas y ensalada', precio: 25000 },
    { categoria_id: 3, nombre: 'Limonada de coco', descripcion: '500 ml', precio: 7000 },
    { categoria_id: 3, nombre: 'Jugo natural', descripcion: 'Mora, mango o lulo', precio: 5500 },
    { categoria_id: 4, nombre: 'Tres leches', descripcion: 'Porcion individual', precio: 9000 },
  ];
  for (const p of ejemplos) {
    const { data: ex } = await supabase.from('platos').select('id').eq('nombre', p.nombre).maybeSingle();
    if (!ex) await supabase.from('platos').insert(p);
  }
  console.log('[seed] Listo.');
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
