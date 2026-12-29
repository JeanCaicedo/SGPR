const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DEMO = 'true';
process.env.JWT_SECRET = 'solo-para-pruebas';

const { iniciar, restablecer, reponer, CUENTAS, CLAVE } = require('../src/demo');
const app = require('../src/server');
const { hoy } = require('../src/utils/fecha');

let db;
let servidor;
const token = {};

async function api(rol, metodo, ruta, cuerpo, ip = '203.0.113.1') {
  const r = await fetch(`http://127.0.0.1:${servidor.address().port}/api${ruta}`, {
    method: metodo,
    // Como llega en Render: primero el visitante y después los proxies
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `${ip}, 10.1.1.1, 10.2.2.2`, ...(rol && { authorization: `Bearer ${token[rol]}` }) },
    body: cuerpo && JSON.stringify(cuerpo),
  });
  const texto = await r.text();
  return { status: r.status, texto, json: texto ? JSON.parse(texto) : null };
}

test.before(async () => {
  db = await iniciar();
  servidor = app.listen(0);
  for (const { email, rol } of CUENTAS) {
    const r = await api(null, 'POST', '/auth/login', { email, password: CLAVE });
    assert.equal(r.json.usuario?.rol, rol);
    token[rol] = r.json.token;
  }
});
test.after(() => servidor.close());

test('las primeras pantallas de cada rol tienen datos', async () => {
  const { json: resumen } = await api('administrador', 'GET', '/reportes/resumen');
  assert.ok(resumen.ventasHoy > 0);
  assert.deepEqual({ ...resumen, ventasHoy: 0 }, { ventasHoy: 0, pedidosAbiertos: 2, reservasHoy: 2, alertasStock: 4 });
  const { json: ventas } = await api('administrador', 'GET', '/reportes/ventas-diarias');
  assert.equal(ventas.length, 30);
  assert.equal(ventas[0].dia, hoy());

  const { json: cocina } = await api('mesero', 'GET', '/pedidos?estado=en_cocina');
  assert.equal(cocina.length, 4);
  assert.ok(cocina.every(p => p.mesas.numero && p.pedido_items.every(i => i.platos.nombre)));
  assert.ok((await api('cliente', 'GET', '/pedidos')).json.length > 1);
  assert.equal((await api('administrador', 'GET', '/reservas')).json[0].usuarios.nombre, 'Edilson');
  assert.equal((await api(null, 'GET', '/menu/platos')).json[0].categorias.nombre, 'Entradas');
  assert.ok((await api('administrador', 'GET', '/inventario')).json.every(i => i.proveedores.nombre));
});

test('la clave cifrada de los usuarios nunca sale', async () => {
  const lista = await api('administrador', 'GET', '/usuarios');
  assert.equal(lista.json.length, 6);
  const nuevo = await api('administrador', 'POST', '/usuarios', { nombre: 'Prueba', email: 'prueba@demo.example', password: 'cualquiera', rol: 'mesero' });
  assert.equal(nuevo.status, 201);
  assert.doesNotMatch(lista.texto + nuevo.texto, /password/);
});

test('las cuentas de la demo no se tocan', async () => {
  const { id } = CUENTAS[0];
  for (const forma of [id, `{${id}}`, id.replaceAll('-', '')]) {
    assert.equal((await api('administrador', 'DELETE', `/usuarios/${forma}`)).status, 403);
    assert.equal((await api('administrador', 'PUT', `/usuarios/${forma}`, { rol: 'cliente' })).status, 403);
  }
  assert.equal((await api('administrador', 'GET', '/auth/me')).json.rol, 'administrador');
});

test('un nombre de columna raro no llega como SQL', async () => {
  const [otro] = (await api('administrador', 'GET', '/usuarios')).json.filter(u => u.nombre === 'Wilmer');
  const r = await api('administrador', 'PUT', `/usuarios/${otro.id}`, { "nombre) = (select 'x') where true --": 'x' });
  assert.equal(r.status, 500);
  assert.deepEqual(r.json, { error: 'Error interno' });
  assert.equal((await api('cliente', 'GET', '/auth/me')).json.nombre, 'Osvaldo');
});

test('un visitante no vacía la carta ni borra lo sembrado', async () => {
  for (const ruta of ['/menu/platos/17', '/inventario/1', '/inventario/0x1', '/inventario/1_0', '/proveedores/1']) {
    assert.equal((await api('administrador', 'DELETE', ruta)).status, 403, ruta);
  }
  const { json: propio } = await api('administrador', 'POST', '/menu/platos', { nombre: 'Sopa del día', precio: 15000 });
  assert.equal((await api('administrador', 'DELETE', `/menu/platos/${propio.id}`)).status, 204);

  const estados = [];
  for (let id = 1; id <= 16; id++) estados.push((await api('administrador', 'PUT', `/menu/platos/${id}`, { disponible: false })).status);
  assert.deepEqual(estados, [...Array(8).fill(200), ...Array(8).fill(409)]);
});

test('sin enlaces, textos largos ni registro', async () => {
  for (const plato of [
    { nombre: 'Foto', precio: 1, imagen_url: 'data:image/png;base64,AA' },
    { nombre: 'Foto', precio: 1, descripcion: 'mira https://ejemplo.example' },
    { nombre: 'a'.repeat(201), precio: 1 },
  ]) assert.equal((await api('administrador', 'POST', '/menu/platos', plato)).status, 400);
  assert.equal((await api('administrador', 'POST', '/menu/platos', { nombre: 'a'.repeat(11000), precio: 1 })).status, 413);
  assert.equal((await api(null, 'POST', '/auth/register', { nombre: 'Ana', email: 'ana@demo.example', password: '123456' })).status, 403);
});

test('un visitante no daña los datos de ejemplo ni los reportes', async () => {
  for (const [ruta, cuerpo] of [['/menu/platos/1', { nombre: 'Otro' }], ['/inventario/1', { stock: 1, nombre: 'Otro' }], ['/proveedores/1', { nombre: 'Otro' }]]) {
    assert.equal((await api('administrador', 'PUT', ruta, cuerpo)).status, 403, ruta);
  }
  assert.equal((await api('mesero', 'POST', '/pedidos', { items: [{ plato_id: 14, cantidad: 51 }] })).status, 400);
  assert.equal((await api('administrador', 'POST', '/proveedores', { nombre: 'Prueba', telefono: '3000000009' })).status, 201);
  assert.equal((await api('mesero', 'POST', '/pedidos', { propina: 1_000_001, items: [{ plato_id: 14, cantidad: 1 }] })).status, 400);
});

test('reponer devuelve las existencias que alguien agotó, sin quitar las que sobran', async () => {
  const stock = async nombre => (await api('administrador', 'GET', '/inventario')).json.find(i => i.nombre === nombre).stock;
  const antes = await stock('Carne de res');
  assert.equal((await api('administrador', 'PUT', '/inventario/1', { stock: 0 })).status, 200);
  assert.equal((await api('administrador', 'PUT', '/inventario/2', { stock: 500 })).status, 200);
  await reponer(db);
  assert.equal(await stock('Carne de res'), antes);
  assert.equal(await stock('Pechuga de pollo'), 500);
});

test('restablecer borra lo que hicieron los visitantes y no cierra las sesiones', async () => {
  await restablecer(db);
  assert.equal((await api('administrador', 'GET', '/usuarios')).json.length, 6);
  assert.equal((await api(null, 'GET', '/menu/platos?soloDisponibles=true')).json.length, 16);
  assert.equal((await api('mesero', 'POST', '/pedidos', { mesa_id: 1, items: [{ plato_id: 11, cantidad: 1 }] })).status, 201);
});

test('el límite de cambios es por visitante', async () => {
  const cambiar = ip => api('mesero', 'PATCH', '/mesas/1/estado', { estado: 'libre' }, ip);
  let ultimo;
  for (let i = 0; i < 121; i++) ultimo = await cambiar('203.0.113.50');
  assert.equal(ultimo.status, 429);
  assert.match(ultimo.json.error, /Espera unos minutos/);
  assert.equal((await cambiar('203.0.113.51')).status, 200);
});
