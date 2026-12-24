require('dotenv').config();
const bcrypt = require('bcryptjs');
const supabase = require('../config/supabase');

async function upsertPorNombre(tabla, filas, campoUnico = 'nombre') {
  const resultados = {};
  for (const fila of filas) {
    const { data: ex } = await supabase
      .from(tabla).select('id').eq(campoUnico, fila[campoUnico]).maybeSingle();
    if (ex) {
      resultados[fila[campoUnico]] = ex.id;
    } else {
      const { data, error } = await supabase.from(tabla).insert(fila).select('id').single();
      if (error) throw error;
      resultados[fila[campoUnico]] = data.id;
    }
  }
  return resultados;
}

const MIN_PASSWORD = 12;

async function main() {
  // Sin valor por defecto: una clave escrita en el codigo queda publica en el repositorio
  const password = process.env.ADMIN_PASSWORD || '';
  if (password.length < MIN_PASSWORD) {
    throw new Error(`Define ADMIN_PASSWORD en backend/.env (minimo ${MIN_PASSWORD} caracteres) antes de correr el seed.`);
  }

  console.log('[seed] Verificando administrador por defecto...');
  const email = 'admin@sgpr.com';
  const { data: existente } = await supabase
    .from('usuarios').select('id').eq('email', email).maybeSingle();
  if (existente) {
    console.log('[seed] Administrador ya existe:', existente.id);
  } else {
    const password_hash = await bcrypt.hash(password, 10);
    const { data, error } = await supabase.from('usuarios').insert({
      nombre: 'Administrador',
      email,
      password_hash,
      rol: 'administrador',
    }).select().single();
    if (error) throw error;
    console.log('[seed] Admin creado:', data.id, ' email:', email);
  }

  console.log('[seed] Insertando categorias...');
  const catIds = await upsertPorNombre('categorias', [
    { nombre: 'Entradas' },
    { nombre: 'Platos principales' },
    { nombre: 'Bebidas' },
    { nombre: 'Postres' },
  ]);

  console.log('[seed] Insertando mesas...');
  for (const m of [
    { numero: 1, capacidad: 2, ubicacion: 'Interior' },
    { numero: 2, capacidad: 2, ubicacion: 'Interior' },
    { numero: 3, capacidad: 4, ubicacion: 'Interior' },
    { numero: 4, capacidad: 4, ubicacion: 'Terraza' },
    { numero: 5, capacidad: 6, ubicacion: 'Terraza' },
    { numero: 6, capacidad: 8, ubicacion: 'Salon privado' },
  ]) {
    const { data: ex } = await supabase.from('mesas').select('id').eq('numero', m.numero).maybeSingle();
    if (!ex) await supabase.from('mesas').insert(m);
  }

  console.log('[seed] Insertando proveedores...');
  const provIds = await upsertPorNombre('proveedores', [
    { nombre: 'Distribuidora La Costa', contacto: 'Carlos Perez', telefono: '3001234567', email: 'ventas@lacosta.co' },
    { nombre: 'Frutas y Verduras El Campo', contacto: 'Maria Gomez', telefono: '3017654321', email: 'pedidos@elcampo.co' },
  ]);

  console.log('[seed] Insertando insumos de inventario...');
  const invIds = await upsertPorNombre('inventario', [
    { nombre: 'Carne de res', unidad: 'kg', stock: 20, stock_minimo: 5, proveedor_id: provIds['Distribuidora La Costa'] },
    { nombre: 'Pechuga de pollo', unidad: 'kg', stock: 15, stock_minimo: 4, proveedor_id: provIds['Distribuidora La Costa'] },
    { nombre: 'Platano verde', unidad: 'und', stock: 60, stock_minimo: 15, proveedor_id: provIds['Frutas y Verduras El Campo'] },
    { nombre: 'Limon', unidad: 'kg', stock: 10, stock_minimo: 2, proveedor_id: provIds['Frutas y Verduras El Campo'] },
    { nombre: 'Coco', unidad: 'und', stock: 25, stock_minimo: 6, proveedor_id: provIds['Frutas y Verduras El Campo'] },
    { nombre: 'Fruta de temporada', unidad: 'kg', stock: 12, stock_minimo: 3, proveedor_id: provIds['Frutas y Verduras El Campo'] },
    { nombre: 'Leche', unidad: 'l', stock: 30, stock_minimo: 8, proveedor_id: provIds['Distribuidora La Costa'] },
    { nombre: 'Harina de maiz', unidad: 'kg', stock: 18, stock_minimo: 5, proveedor_id: provIds['Distribuidora La Costa'] },
  ]);

  console.log('[seed] Insertando platos de ejemplo...');
  const ejemplos = [
    { categoria_id: catIds['Entradas'], nombre: 'Empanadas de carne (3 und.)', descripcion: 'Acompanadas de aji', precio: 8500 },
    { categoria_id: catIds['Entradas'], nombre: 'Patacones con hogao', descripcion: 'Plato tipico', precio: 9500 },
    { categoria_id: catIds['Platos principales'], nombre: 'Bandeja paisa', descripcion: 'Frijoles, arroz, carne, chicharron, huevo, platano, arepa', precio: 32000 },
    { categoria_id: catIds['Platos principales'], nombre: 'Pechuga a la plancha', descripcion: 'Con papas y ensalada', precio: 25000 },
    { categoria_id: catIds['Bebidas'], nombre: 'Limonada de coco', descripcion: '500 ml', precio: 7000 },
    { categoria_id: catIds['Bebidas'], nombre: 'Jugo natural', descripcion: 'Mora, mango o lulo', precio: 5500 },
    { categoria_id: catIds['Postres'], nombre: 'Tres leches', descripcion: 'Porcion individual', precio: 9000 },
  ];
  const platoIds = {};
  for (const p of ejemplos) {
    const { data: ex } = await supabase.from('platos').select('id').eq('nombre', p.nombre).maybeSingle();
    if (ex) {
      platoIds[p.nombre] = ex.id;
    } else {
      const { data, error } = await supabase.from('platos').insert(p).select('id').single();
      if (error) throw error;
      platoIds[p.nombre] = data.id;
    }
  }

  console.log('[seed] Insertando recetas (plato_insumos)...');
  const recetas = [
    { plato: 'Empanadas de carne (3 und.)', insumo: 'Carne de res', cantidad: 0.15 },
    { plato: 'Empanadas de carne (3 und.)', insumo: 'Harina de maiz', cantidad: 0.2 },
    { plato: 'Patacones con hogao', insumo: 'Platano verde', cantidad: 2 },
    { plato: 'Bandeja paisa', insumo: 'Carne de res', cantidad: 0.25 },
    { plato: 'Bandeja paisa', insumo: 'Platano verde', cantidad: 1 },
    { plato: 'Pechuga a la plancha', insumo: 'Pechuga de pollo', cantidad: 0.3 },
    { plato: 'Limonada de coco', insumo: 'Limon', cantidad: 0.1 },
    { plato: 'Limonada de coco', insumo: 'Coco', cantidad: 0.5 },
    { plato: 'Jugo natural', insumo: 'Fruta de temporada', cantidad: 0.2 },
    { plato: 'Tres leches', insumo: 'Leche', cantidad: 0.4 },
  ];
  for (const r of recetas) {
    const plato_id = platoIds[r.plato];
    const inventario_id = invIds[r.insumo];
    if (!plato_id || !inventario_id) continue;
    const { data: ex } = await supabase.from('plato_insumos')
      .select('id').eq('plato_id', plato_id).eq('inventario_id', inventario_id).maybeSingle();
    if (!ex) {
      await supabase.from('plato_insumos').insert({ plato_id, inventario_id, cantidad: r.cantidad });
    }
  }

  console.log('[seed] Listo.');
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
