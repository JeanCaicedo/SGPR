const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

process.env.JWT_SECRET = 'solo-para-pruebas';
process.env.IVA_PORCENTAJE = '0.08';
process.env.TRUST_PROXY = '1';

const bcrypt = require('bcryptjs');
const { crearBase, cargarDatos, clienteFalso, leer } = require('./base');

// Se pone el cliente falso donde los controladores buscan el de Supabase
const RUTA_SUPABASE = require.resolve('../src/config/supabase');
const falso = {};
require.cache[RUTA_SUPABASE] = { id: RUTA_SUPABASE, filename: RUTA_SUPABASE, loaded: true, exports: falso };
const app = require('../src/server');
const { sign } = require('../src/utils/jwt');
const { hoy } = require('../src/utils/fecha');

const CLAVE = 'clave-de-prueba';
let db;
let servidor;
let u;

async function api(quien, metodo, ruta, cuerpo, ip = '10.0.0.1') {
  const r = await fetch(`http://127.0.0.1:${servidor.address().port}/api${ruta}`, {
    method: metodo,
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
      ...(quien && { authorization: `Bearer ${u[quien].token}` }),
    },
    body: cuerpo && JSON.stringify(cuerpo),
  });
  const texto = await r.text();
  return { status: r.status, json: texto ? JSON.parse(texto) : null };
}

const stock = async () => (await db.query('select stock::float as s from inventario order by id')).rows.map(r => r.s);

test.before(async () => {
  const errorReal = console.error;
  console.error = (...a) => { if (a[0] !== '[error]') errorReal(...a); };
  servidor = app.listen(0);
});
test.after(() => servidor.close());

test.beforeEach(async () => {
  db = await crearBase();
  await db.exec(leer('schema.sql'));
  await cargarDatos(db);
  Object.assign(falso, clienteFalso(db));
  u = {};
  const password_hash = await bcrypt.hash(CLAVE, 4);
  for (const [nombre, rol] of [['ana', 'cliente'], ['beto', 'cliente'], ['mesero', 'mesero'], ['admin', 'administrador']]) {
    const { rows } = await db.query(
      'insert into usuarios (nombre, email, password_hash, rol) values ($1, $2, $3, $4) returning id',
      [nombre, `${nombre}@example.com`, password_hash, rol]);
    u[nombre] = { id: rows[0].id, token: sign({ sub: rows[0].id, rol, nombre }) };
  }
  // El rol con el que entra el backend en Supabase
  await db.exec('set role service_role');
});

const AGUA = [{ plato_id: 3, cantidad: 1 }];

test('un cliente solo ve sus pedidos', async () => {
  const { json: p } = await api('ana', 'POST', '/pedidos', { items: AGUA });
  assert.equal((await api('ana', 'GET', `/pedidos/${p.id}`)).status, 200);
  assert.equal((await api('mesero', 'GET', `/pedidos/${p.id}`)).status, 200);
  assert.equal((await api('beto', 'GET', `/pedidos/${p.id}`)).status, 404);
  assert.equal((await api('beto', 'GET', '/pedidos')).json.length, 0);
  assert.equal((await api('ana', 'GET', '/pedidos/999')).status, 404);
  assert.equal((await api('ana', 'GET', '/pedidos/abc')).status, 404);
});

test('un cliente no puede pedir a nombre de otro ni ocupar una mesa', async () => {
  const r = await api('ana', 'POST', '/pedidos', { items: AGUA, cliente_id: u.beto.id, mesa_id: 1 });
  assert.equal(r.status, 201);
  assert.equal(r.json.cliente_id, u.ana.id);
  assert.equal(r.json.mesa_id, null);
  assert.equal((await api(null, 'GET', '/mesas')).json[0].estado, 'libre');

  const m = await api('mesero', 'POST', '/pedidos', { items: AGUA, cliente_id: u.beto.id, mesa_id: 1 });
  assert.equal(m.json.cliente_id, u.beto.id);
  assert.equal(m.json.mesa_id, 1);
});

test('sin stock responde 409 y no descuenta nada', async () => {
  const r = await api('ana', 'POST', '/pedidos', { items: [{ plato_id: 1, cantidad: 4 }, { plato_id: 2, cantidad: 2 }] });
  assert.equal(r.status, 409);
  assert.match(r.json.error, /Papa/);
  assert.deepEqual(await stock(), [10, 10]);
  assert.equal((await api('ana', 'POST', '/pedidos', { items: [{ plato_id: 99, cantidad: 1 }] })).status, 400);
});

test('un numero enorme responde 400 y no cambia nada', async () => {
  const ENORME = 3000000000;
  const pedidos = [
    { items: [{ plato_id: 1, cantidad: ENORME }] },
    { items: [{ plato_id: ENORME, cantidad: 1 }] },
    { items: [{ plato_id: -ENORME, cantidad: 1 }] },
    { items: AGUA, mesa_id: ENORME },
    { items: AGUA, propina: 1e300 },
    { items: Array(101).fill(AGUA[0]) },
  ];
  for (const cuerpo of pedidos) {
    const r = await api('mesero', 'POST', '/pedidos', cuerpo);
    assert.equal(r.status, 400, JSON.stringify(cuerpo).slice(0, 80));
    assert.equal(r.json.error, 'Datos inválidos');
  }
  const reserva = { mesa_id: 1, fecha: '2099-01-10', hora: '19:00', personas: 2 };
  for (const [ruta, cuerpo] of [
    ['/reservas', { ...reserva, mesa_id: ENORME }],
    ['/reservas', { ...reserva, personas: ENORME }],
    ['/mesas', { numero: ENORME }],
    ['/mesas', { numero: 9, capacidad: ENORME }],
    ['/menu/platos', { nombre: 'Sopa', precio: 1e12 }],
    ['/menu/platos', { nombre: 'Sopa', precio: 1, categoria_id: ENORME }],
    ['/inventario', { nombre: 'Sal', stock: 1e12 }],
    ['/inventario', { nombre: 'Sal', stock_minimo: 1e12 }],
    ['/inventario', { nombre: 'Sal', proveedor_id: ENORME }],
  ]) {
    assert.equal((await api('admin', 'POST', ruta, cuerpo)).status, 400, `${ruta} ${JSON.stringify(cuerpo)}`);
  }
  assert.equal((await api(null, 'GET', `/menu/platos?categoria=${ENORME}`)).status, 400);

  // Cada valor cabe, pero el total no
  await db.query("insert into platos (nombre, precio) values ('Banquete', 9000000000)");
  const total = await api('mesero', 'POST', '/pedidos', { items: [{ plato_id: 4, cantidad: 2 }], mesa_id: 1 });
  assert.equal(total.status, 400);
  assert.equal(total.json.error, 'Datos inválidos');

  assert.deepEqual(await stock(), [10, 10]);
  assert.equal((await api('mesero', 'GET', '/pedidos')).json.length, 0);
  assert.equal((await api(null, 'GET', '/mesas')).json[0].estado, 'libre');
});

test('un error de la base no llega con su mensaje interno', async () => {
  await db.exec('reset role; drop view v_alertas_stock; set role service_role');
  const r = await api('admin', 'GET', '/inventario/alertas');
  assert.equal(r.status, 500);
  assert.deepEqual(r.json, { error: 'Error interno' });

  assert.equal((await api('admin', 'POST', '/menu/categorias', { nombre: 'Sopas' })).status, 201);
  const repetida = await api('admin', 'POST', '/menu/categorias', { nombre: 'Sopas' });
  assert.equal(repetida.status, 409);
  assert.equal(repetida.json.error, 'Ya existe una categoría con ese nombre');
});

test('un plato vendido no se elimina: responde 409 y sugiere quitarlo de la carta', async () => {
  await api('mesero', 'POST', '/pedidos', { items: AGUA });
  const r = await api('admin', 'DELETE', '/menu/platos/3');
  assert.equal(r.status, 409);
  assert.match(r.json.error, /ya se vendió.*Quítalo de la carta/);
  assert.equal((await api('admin', 'PUT', '/menu/platos/3', { disponible: false })).status, 200);
  assert.equal((await api(null, 'GET', '/menu/platos')).json.length, 3);
  // Uno sin ventas si se elimina, aunque tenga receta
  assert.equal((await api('admin', 'DELETE', '/menu/platos/1')).status, 204);
});

test('un proveedor o un insumo en uso se puede eliminar', async () => {
  const { json: p } = await api('admin', 'POST', '/proveedores', { nombre: 'La Costa' });
  await api('admin', 'PUT', '/inventario/1', { proveedor_id: p.id });
  assert.equal((await api('mesero', 'POST', '/pedidos', { items: [{ plato_id: 1, cantidad: 1 }] })).status, 201);
  assert.equal((await api('admin', 'DELETE', `/proveedores/${p.id}`)).status, 204);
  assert.equal((await api('admin', 'DELETE', '/inventario/1')).status, 204);
});

test('comanda, cocina, servido y factura', async () => {
  const { json: p } = await api('mesero', 'POST', '/pedidos', { items: AGUA, mesa_id: 1 });
  const estado = e => api('mesero', 'PATCH', `/pedidos/${p.id}/estado`, { estado: e });
  assert.equal((await estado('servido')).status, 409);
  assert.equal((await estado('en_cocina')).status, 200);
  assert.equal((await estado('pagado')).status, 400);
  assert.equal((await estado('toString')).status, 400);
  assert.equal((await api('mesero', 'POST', `/pedidos/${p.id}/facturar`)).status, 409);
  assert.equal((await estado('servido')).status, 200);
  const f = await api('mesero', 'POST', `/pedidos/${p.id}/facturar`, { metodo_pago: 'efectivo' });
  assert.equal(f.status, 201);
  assert.equal(f.json.total, 2160);
  assert.equal((await api('mesero', 'POST', `/pedidos/${p.id}/facturar`)).status, 409);
  assert.equal((await estado('cancelado')).status, 409);
  assert.equal((await api(null, 'GET', '/mesas')).json[0].estado, 'en_limpieza');
  assert.equal((await api('admin', 'GET', '/reportes/resumen')).json.ventasHoy, 2160);
});

test('cancelar un pedido devuelve el stock una sola vez', async () => {
  const { json: p } = await api('mesero', 'POST', '/pedidos', { items: [{ plato_id: 1, cantidad: 2 }] });
  assert.deepEqual(await stock(), [8, 6]);
  const cancelar = id => api('mesero', 'PATCH', `/pedidos/${id}/estado`, { estado: 'cancelado' });
  assert.equal((await api('ana', 'PATCH', `/pedidos/${p.id}/estado`, { estado: 'cancelado' })).status, 403);
  assert.equal((await cancelar(p.id)).status, 200);
  const repetido = await cancelar(p.id);
  assert.equal(repetido.status, 409);
  assert.equal(repetido.json.error, 'El pedido ya está cancelado');
  assert.equal((await cancelar(999)).status, 404);
  assert.deepEqual(await stock(), [10, 10]);
});

test('un cliente no puede cancelar la reserva de otro', async () => {
  const r = await api('ana', 'POST', '/reservas', { mesa_id: 1, fecha: '2099-01-10', hora: '19:00', personas: 2, cliente_id: u.beto.id });
  assert.equal(r.status, 201);
  assert.equal(r.json.cliente_id, u.ana.id);
  assert.equal((await api('beto', 'PATCH', `/reservas/${r.json.id}/cancelar`)).status, 404);
  assert.equal((await api('beto', 'GET', '/reservas')).json.length, 0);
  assert.equal((await api('ana', 'GET', '/reservas')).json[0].estado, 'confirmada');
  assert.equal((await api('ana', 'PATCH', `/reservas/${r.json.id}/cancelar`)).json.estado, 'cancelada');
});

test('reservas: cruces de horario, capacidad y fecha', async () => {
  const reservar = datos => api('ana', 'POST', '/reservas', { mesa_id: 1, fecha: '2099-01-10', hora: '19:00', personas: 2, ...datos });
  assert.equal((await reservar({})).status, 201);
  assert.equal((await reservar({ hora: '19:30' })).status, 409);
  assert.equal((await reservar({ hora: '21:00', personas: 3 })).status, 400);
  assert.equal((await reservar({ fecha: '2020-01-10' })).status, 400);
  assert.equal((await reservar({ fecha: '2099-02-30' })).status, 400);
  assert.equal((await reservar({ mesa_id: 99 })).status, 404);
  const { json } = await api('ana', 'GET', '/reservas/disponibilidad?fecha=2099-01-10&hora=20:30');
  assert.deepEqual(json.map(m => m.disponible), [false, true]);
  assert.equal((await api('ana', 'GET', '/reservas/disponibilidad?fecha=mal&hora=20:30')).status, 400);

  // Dos peticiones a la vez: solo entra una
  const dos = await Promise.all([reservar({ hora: '12:00' }), reservar({ hora: '12:30' })]);
  assert.deepEqual(dos.map(r => r.status).sort(), [201, 409]);
});

test('desactivar a un empleado o cambiarle el rol tiene efecto inmediato', async () => {
  assert.equal((await api('mesero', 'GET', '/inventario')).status, 200);
  await api('admin', 'PUT', `/usuarios/${u.mesero.id}`, { rol: 'cliente' });
  assert.equal((await api('mesero', 'GET', '/inventario')).status, 403);
  await api('admin', 'DELETE', `/usuarios/${u.mesero.id}`);
  assert.equal((await api('mesero', 'GET', '/pedidos')).status, 401);
});

test('la auditoria guarda la IP del login y las acciones del administrador', async () => {
  const r = await api(null, 'POST', '/auth/login', { email: 'ana@example.com', password: CLAVE }, '203.0.113.7');
  assert.equal(r.status, 200);
  await api('admin', 'PUT', `/usuarios/${u.ana.id}`, { password: 'otra-clave-de-prueba' });
  await api('admin', 'POST', '/menu/categorias', { nombre: 'Sopas' });
  await api('admin', 'PUT', '/inventario/1', { stock: 3 });
  const { rows } = await db.query('select usuario_id, accion, ip, detalle from auditoria order by id');
  assert.deepEqual(rows.map(f => f.accion), ['login', 'actualizar_usuario', 'crear_categoria', 'actualizar_insumo']);
  assert.equal(rows[0].ip, '203.0.113.7');
  assert.equal(rows[0].usuario_id, u.ana.id);
  assert.deepEqual(rows[1].detalle, { id: u.ana.id, campos: ['password'] });
});

test('el limite de intentos de ingreso es por IP', async () => {
  const intentar = ip => api(null, 'POST', '/auth/login', { email: 'ana@example.com', password: 'mala' }, ip);
  for (let i = 0; i < 10; i++) assert.equal((await intentar('203.0.113.8')).status, 401);
  assert.equal((await intentar('203.0.113.8')).status, 429);
  assert.equal((await intentar('203.0.113.9')).status, 401);
});

test('el dia cambia a medianoche de Colombia', () => {
  assert.equal(hoy(new Date('2030-01-11T04:59:00Z')), '2030-01-10');
  assert.equal(hoy(new Date('2030-01-11T05:00:00Z')), '2030-01-11');
});

test('el seed no se ejecuta sin ADMIN_PASSWORD', () => {
  const r = spawnSync(process.execPath, [path.join(__dirname, '../src/utils/seed.js')], {
    // La variable vacia evita que dotenv lea la de un .env local
    env: { ...process.env, ADMIN_PASSWORD: '', SUPABASE_URL: 'http://127.0.0.1:1', SUPABASE_SERVICE_ROLE_KEY: 'x' },
    encoding: 'utf8',
  });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Define ADMIN_PASSWORD/);
});
