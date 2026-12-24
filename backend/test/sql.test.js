const test = require('node:test');
const assert = require('node:assert/strict');
const { crearBase, cargarDatos, leer } = require('./base');

const ESQUEMA = leer('schema.sql');
const MIGRACION = leer('migraciones/001-pedidos-y-reservas.sql');
const FUNCIONES = [
  'crear_pedido(uuid, uuid, integer, numeric, numeric, jsonb)',
  'cancelar_pedido(integer)',
  'facturar_pedido(integer, text, text)',
];

async function baseConDatos() {
  const db = await crearBase();
  await db.exec(ESQUEMA);
  await cargarDatos(db);
  return db;
}

const pedir = async (db, items, mesa = null) => (await db.query(
  'select crear_pedido(null, null, $1, 0, 0.08, $2) as p', [mesa, items],
)).rows[0].p;
const stock = async db => (await db.query('select stock::float as s from inventario order by id')).rows.map(r => r.s);
const contar = async (db, tabla) => (await db.query(`select count(*)::int as n from ${tabla}`)).rows[0].n;
const mesa = async (db, id) => (await db.query('select estado from mesas where id = $1', [id])).rows[0].estado;

test('crear_pedido calcula el total, descuenta la receta y ocupa la mesa', async () => {
  const db = await baseConDatos();
  const p = await pedir(db, [{ plato_id: 1, cantidad: 2, notas: 'sin sal' }, { plato_id: 3, cantidad: 1 }], 1);
  assert.equal(p.subtotal, 22000);
  assert.equal(p.impuesto, 1760);
  assert.equal(p.total, 23760);
  assert.equal(p.items.length, 2);
  assert.deepEqual(await stock(db), [8, 6]);
  assert.equal(await mesa(db, 1), 'ocupada');
});

test('un pedido rechazado por stock no deja nada a medias', async () => {
  const db = await baseConDatos();
  // Cada plato cabe por separado (8 y 6 de Papa), pero juntos piden 14 de 10
  await assert.rejects(pedir(db, [{ plato_id: 1, cantidad: 4 }, { plato_id: 2, cantidad: 2 }], 1), { code: 'PT409' });
  assert.deepEqual(await stock(db), [10, 10]);
  assert.equal(await contar(db, 'pedidos'), 0);
  assert.equal(await mesa(db, 1), 'libre');

  // La mesa no existe: el descuento previo tambien se deshace
  await assert.rejects(pedir(db, [{ plato_id: 1, cantidad: 1 }], 99), { code: 'PT400' });
  assert.deepEqual(await stock(db), [10, 10]);
});

test('no se puede pedir un plato inexistente o no disponible', async () => {
  const db = await baseConDatos();
  await db.exec('update platos set disponible = false where id = 3');
  await assert.rejects(pedir(db, [{ plato_id: 3, cantidad: 1 }]), { code: 'PT400' });
  await assert.rejects(pedir(db, [{ plato_id: 99, cantidad: 1 }]), { code: 'PT400' });
});

test('cancelar devuelve el stock una sola vez y deja la mesa en limpieza', async () => {
  const db = await baseConDatos();
  const p = await pedir(db, [{ plato_id: 1, cantidad: 2 }], 1);
  await db.query('select cancelar_pedido($1)', [p.id]);
  assert.deepEqual(await stock(db), [10, 10]);
  assert.equal(await mesa(db, 1), 'en_limpieza');
  await assert.rejects(db.query('select cancelar_pedido($1)', [p.id]), { code: 'PT409' });
  assert.deepEqual(await stock(db), [10, 10]);
  await assert.rejects(db.query('select cancelar_pedido(99)'), { code: 'PT404' });
});

test('cancelar no suelta la mesa si tiene otro pedido, ni devuelve lo ya servido', async () => {
  const db = await baseConDatos();
  const a = await pedir(db, [{ plato_id: 1, cantidad: 1 }], 1);
  const b = await pedir(db, [{ plato_id: 1, cantidad: 1 }], 1);
  await db.query('select cancelar_pedido($1)', [a.id]);
  assert.equal(await mesa(db, 1), 'ocupada');
  await db.query("update pedidos set estado = 'servido' where id = $1", [b.id]);
  await db.query('select cancelar_pedido($1)', [b.id]);
  assert.deepEqual(await stock(db), [9, 8]);
  assert.equal(await mesa(db, 1), 'en_limpieza');
});

test('solo se factura un pedido servido, y una sola vez', async () => {
  const db = await baseConDatos();
  const p = await pedir(db, [{ plato_id: 3, cantidad: 1 }], 2);
  const facturar = () => db.query("select facturar_pedido($1, 'efectivo', null) as f", [p.id]);
  await assert.rejects(facturar(), { code: 'PT409' });
  await db.query("update pedidos set estado = 'servido' where id = $1", [p.id]);
  assert.equal((await facturar()).rows[0].f.total, 2160);
  assert.equal(await mesa(db, 2), 'en_limpieza');
  await assert.rejects(facturar(), { code: 'PT409' });
  assert.equal(await contar(db, 'facturas'), 1);
});

test('la base rechaza reservas activas que se cruzan en la misma mesa', async () => {
  const db = await baseConDatos();
  const reservar = (m, fecha, hora) => db.query(
    'insert into reservas (mesa_id, fecha, hora, personas) values ($1, $2::text::date, $3::text::time, 2)', [m, fecha, hora]);
  await reservar(1, '2030-01-10', '19:00');
  await assert.rejects(reservar(1, '2030-01-10', '19:30'), { code: '23P01' });
  await assert.rejects(reservar(1, '2030-01-10', '17:01'), { code: '23P01' });
  await reservar(1, '2030-01-10', '21:00');
  await reservar(2, '2030-01-10', '19:30');
  await reservar(1, '2030-01-11', '23:30');
  await assert.rejects(reservar(1, '2030-01-12', '00:30'), { code: '23P01' });
  await db.exec("update reservas set estado = 'cancelada' where hora = '19:00'");
  await reservar(1, '2030-01-10', '19:00');
});

async function comprobarMesaCompartida(db) {
  const a = await pedir(db, [{ plato_id: 3, cantidad: 1 }], 1);
  const b = await pedir(db, [{ plato_id: 3, cantidad: 1 }], 1);
  const facturar = async id => {
    await db.query("update pedidos set estado = 'servido' where id = $1", [id]);
    await db.query("select facturar_pedido($1, 'efectivo', null)", [id]);
  };
  await facturar(a.id);
  assert.equal(await mesa(db, 1), 'ocupada');
  await facturar(b.id);
  assert.equal(await mesa(db, 1), 'en_limpieza');
}

test('facturar no libera la mesa mientras tenga otro pedido activo', async () => {
  await comprobarMesaCompartida(await baseConDatos());
});

test('facturar un pedido y cancelar el otro deja la mesa en limpieza, no libre', async () => {
  const db = await baseConDatos();
  const a = await pedir(db, [{ plato_id: 3, cantidad: 1 }], 1);
  const b = await pedir(db, [{ plato_id: 3, cantidad: 1 }], 1);
  await db.query("update pedidos set estado = 'servido' where id = $1", [a.id]);
  await db.query("select facturar_pedido($1, 'efectivo', null)", [a.id]);
  await db.query('select cancelar_pedido($1)', [b.id]);
  assert.equal(await mesa(db, 1), 'en_limpieza');
});

const VISTAS = ['v_alertas_stock', 'v_ventas_diarias', 'v_platos_mas_vendidos'];
const tablas = async db => (await db.query(
  "select relname, relrowsecurity as rls from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'")).rows;

// Con la clave publica de Supabase se entra como anon o authenticated
async function comprobarSinAccesoPublico(db) {
  const lista = await tablas(db);
  assert.equal(lista.length, 12);
  assert.deepEqual(lista.filter(t => !t.rls), []);
  for (const rol of ['anon', 'authenticated']) {
    await db.exec(`set role ${rol}`);
    for (const { relname } of lista) assert.equal(await contar(db, relname), 0, `${rol} lee ${relname}`);
    await assert.rejects(db.query('insert into mesas (numero) values (50)'), { code: '42501' });
    for (const v of VISTAS) await assert.rejects(contar(db, v), { code: '42501' }, `${rol} lee ${v}`);
    await db.exec('reset role');
  }
  await db.exec('set role service_role');
  assert.equal(await contar(db, 'mesas'), 2);
  for (const v of VISTAS) await contar(db, v);
  await db.exec('reset role');
}

test('las tablas y las vistas no se leen con la clave publica', async () => {
  await comprobarSinAccesoPublico(await baseConDatos());
});

async function comprobarPermisos(db) {
  for (const f of FUNCIONES) {
    const { rows: [p] } = await db.query(`select
      has_function_privilege('anon', '${f}', 'execute') as anon,
      has_function_privilege('authenticated', '${f}', 'execute') as authenticated,
      has_function_privilege('service_role', '${f}', 'execute') as service_role`);
    assert.deepEqual(p, { anon: false, authenticated: false, service_role: true }, f);
  }
}

test('solo service_role puede ejecutar las funciones', async () => {
  const db = await baseConDatos();
  await comprobarPermisos(db);
});

test('la migracion actualiza una base anterior y se puede repetir', async () => {
  const db = await crearBase();
  await db.exec(ESQUEMA);
  await cargarDatos(db);
  // Vuelve al esquema anterior: sin funciones, sin restriccion, sin RLS y con el dia en UTC
  await db.exec(`
    ${FUNCIONES.map(f => `drop function ${f};`).join('\n')}
    ${(await tablas(db)).map(t => `alter table ${t.relname} disable row level security;`).join('\n')}
    ${VISTAS.map(v => `grant all on ${v} to anon, authenticated;`).join('\n')}
    alter table reservas drop constraint reservas_sin_cruce;
    create or replace view v_ventas_diarias as
      select date(creado_en) as dia, count(*) as pedidos, sum(total) as ventas_totales
      from pedidos where estado = 'pagado' group by date(creado_en) order by dia desc;
    insert into pedidos (total, estado, creado_en) values (100, 'pagado', '2030-01-11T02:00:00Z');
    insert into reservas (mesa_id, fecha, hora, personas) values (1, '2030-01-10', '19:00', 2), (1, '2030-01-10', '19:30', 2);
  `);

  await assert.rejects(db.exec(MIGRACION), /se cruzan.*1 y 2/);
  await db.exec('rollback');
  await db.exec("update reservas set estado = 'cancelada' where id = 2");
  await db.exec(MIGRACION);
  await db.exec(MIGRACION);

  await comprobarPermisos(db);
  await comprobarSinAccesoPublico(db);
  assert.equal((await pedir(db, [{ plato_id: 1, cantidad: 1 }])).total, 10800);
  const { rows } = await db.query('select dia::text from v_ventas_diarias');
  assert.deepEqual(rows, [{ dia: '2030-01-10' }]);
  assert.equal(await contar(db, 'reservas'), 2);
  await comprobarMesaCompartida(db);
});

test('la migracion se detiene si la base no usa ids enteros', async () => {
  const db = await crearBase();
  await db.exec('create table pedidos (id uuid primary key)');
  await assert.rejects(db.exec(MIGRACION), /no coincide.*pedidos\.id/);
});
