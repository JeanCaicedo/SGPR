// Modo demo (DEMO=true): la API usa una base en memoria con datos inventados en
// vez de Supabase, y limita lo que cada visitante puede hacer.
const fs = require('node:fs');
const path = require('node:path');
const v8 = require('node:v8');
const express = require('express');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');

// Sin esto V8 recompila PostgreSQL para que corra más rápido y pasa de los 512 MB
// del plan gratuito de Render. Va antes de cargar PGlite.
for (const opcion of ['--liftoff-only', '--no-wasm-tier-up', '--no-wasm-dynamic-tiering']) v8.setFlagsFromString(opcion);

const { PGlite } = require('@electric-sql/pglite');
const { crearBase, clienteFalso, leer } = require('./base');

// Las mismas cuentas que ofrece frontend/src/services/demo.js. La clave es pública.
const CLAVE = 'demo-sgpr';
const CUENTAS = [
  { id: '00000000-0000-4000-8000-000000000001', nombre: 'Marelvis', email: 'administrador@demo.example', rol: 'administrador' },
  { id: '00000000-0000-4000-8000-000000000002', nombre: 'Yadira', email: 'mesero@demo.example', rol: 'mesero' },
  { id: '00000000-0000-4000-8000-000000000003', nombre: 'Osvaldo', email: 'cliente@demo.example', rol: 'cliente' },
];
const HORAS_ENTRE_REINICIOS = 2;
const MINUTOS_ENTRE_REPOSICIONES = 15;
const MIN_PLATOS_EN_CARTA = 8;

// Base vacía con el esquema puesto, hecha al compilar (npm run demo:base):
// crearla al arrancar tarda más de un minuto con 0.1 de CPU
const COPIA = path.join(__dirname, '../../demo-base.tar');
const DATOS = fs.readFileSync(path.join(__dirname, 'datos.sql'), 'utf8');

// Lo que importa config/supabase.js; iniciar() le pone la base
const cliente = {};
// Mayor id sembrado de cada tabla: esos registros no se editan ni se borran
const sembrado = {};
let existencias;

async function abrirBase() {
  const startParams = [...PGlite.defaultStartParams, '-c', 'shared_buffers=8MB', '-c', 'max_wal_size=16MB'];
  if (fs.existsSync(COPIA)) return PGlite.create({ startParams, loadDataDir: new Blob([fs.readFileSync(COPIA)]) });
  const db = await crearBase({ startParams, initDbStartParams: ['--wal-segsize=1'] });
  await db.exec(leer('schema.sql'));
  return db;
}

// Vacía todo y vuelve a sembrar en una sola transacción: quien consulta a la vez espera
function restablecer(db) {
  return db.transaction(async tx => {
    await tx.exec(`set local role postgres;
      truncate usuarios, categorias, platos, mesas, pedidos, pedido_items, reservas, proveedores,
        inventario, plato_insumos, facturas, auditoria restart identity`);
    const hash = await bcrypt.hash(CLAVE, 4);
    for (const c of CUENTAS) {
      await tx.query(`insert into usuarios (id, nombre, email, rol, password_hash, creado_en)
        values ($1, $2, $3, $4, $5, now() - interval '120 days')`, [c.id, c.nombre, c.email, c.rol, hash]);
    }
    await tx.exec(DATOS);
    for (const tabla of ['platos', 'inventario', 'proveedores']) {
      sembrado[tabla] = (await tx.query(`select max(id) as id from ${tabla}`)).rows[0].id;
    }
    existencias = (await tx.query('select id, stock from inventario')).rows;
  });
}

// Que un visitante no deje a los demás sin insumos para pedir hasta el siguiente reinicio
const reponer = db => db.query(`update inventario i set stock = s.stock
  from jsonb_to_recordset($1::jsonb) as s(id integer, stock numeric) where i.id = s.id and i.stock < s.stock`, [existencias]);

async function iniciar() {
  const db = await abrirBase();
  await restablecer(db);
  // El mismo rol con el que el backend entra a Supabase
  await db.exec('set role service_role; analyze');
  Object.assign(cliente, clienteFalso(db));
  const cada = (minutos, tarea) => setInterval(() => tarea(db).catch(e => console.error('[demo]', e)), minutos * 60 * 1000).unref();
  cada(MINUTOS_ENTRE_REPOSICIONES, reponer);
  cada(HORAS_ENTRE_REINICIOS * 60, restablecer);
  return db;
}

const negar = (res, error, status = 403) => res.status(status).json({ error });

// Se monta en /api antes de las rutas normales
const limites = express.Router();

// En Render la IP del visitante es la primera de X-Forwarded-For; las demás son de proxies.
// CF-Connecting-IP la pone Cloudflare, que está delante, y el visitante no la puede inventar.
limites.use((req, _res, next) => {
  const ip = req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for']?.split(',')[0].trim();
  if (ip) req.headers['x-forwarded-for'] = ip;
  next();
});

limites.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  skip: req => ['GET', 'HEAD'].includes(req.method),
  message: { error: 'Hiciste muchos cambios seguidos en la demo. Espera unos minutos.' },
}));

limites.use(express.json({ limit: '10kb' }));

limites.use((req, res, next) => {
  let error;
  JSON.stringify(req.body, (campo, valor) => {
    // Una cifra enorme dañaría los reportes que ven los demás
    if (typeof valor === 'number' && valor > (campo === 'cantidad' ? 50 : 1_000_000)) error = 'En la demo las cifras tienen un máximo de 1.000.000, y las cantidades de un pedido, de 50.';
    if (typeof valor !== 'string') return valor;
    if (valor.length > 200) error = 'En la demo los textos tienen un máximo de 200 caracteres.';
    if (campo === 'imagen_url' || valor.includes('://')) error = 'En la demo no se pueden guardar enlaces ni fotos.';
    return valor;
  });
  if (error) return negar(res, error, 400);
  next();
});

limites.post('/auth/register', (_req, res) => negar(res, 'En la demo no hace falta registrarse: entra con un botón de la página de ingreso.'));

// PostgreSQL acepta un uuid en mayúsculas, sin guiones o entre llaves
const soloHex = id => id.toLowerCase().replace(/[^0-9a-f]/g, '');
const protegidas = new Set(CUENTAS.map(c => soloHex(c.id)));
limites.all('/usuarios/:id', (req, res, next) => (protegidas.has(soloHex(req.params.id))
  ? negar(res, 'Las cuentas de la demo no se pueden cambiar ni desactivar.')
  : next()));

// De los registros sembrados solo cambia lo que edita la interfaz
for (const [ruta, tabla, editable] of [['/menu/platos/:id', 'platos', 'disponible'], ['/inventario/:id', 'inventario', 'stock'], ['/proveedores/:id', 'proveedores']]) {
  // Al revés para que un id que no es un número tampoco pase
  limites.delete(ruta, (req, res, next) => (Number(req.params.id) > sembrado[tabla]
    ? next()
    : negar(res, 'En la demo solo se puede eliminar lo que se crea durante la visita.')));
  limites.put(ruta, (req, res, next) => (Number(req.params.id) > sembrado[tabla] || Object.keys(req.body).every(campo => campo === editable)
    ? next()
    : negar(res, 'En la demo solo se puede editar lo que se crea durante la visita.')));
}

// Que nadie deje la carta vacía para los demás
limites.put('/menu/platos/:id', async (req, res, next) => {
  if (req.body.disponible !== false) return next();
  const { count, error } = await cliente.from('platos').select('id', { count: 'exact', head: true }).eq('disponible', true);
  if (error) return next(error);
  if (count <= MIN_PLATOS_EN_CARTA) return negar(res, `En la demo la carta conserva al menos ${MIN_PLATOS_EN_CARTA} platos.`, 409);
  next();
});

module.exports = { cliente, iniciar, limites, restablecer, reponer, abrirBase, COPIA, CUENTAS, CLAVE };

// npm run demo:base
if (require.main === module) {
  fs.rmSync(COPIA, { force: true });
  abrirBase()
    .then(db => db.dumpDataDir('none'))
    .then(async copia => fs.writeFileSync(COPIA, Buffer.from(await copia.arrayBuffer())))
    .then(() => { console.log('[demo] Base vacía guardada en', COPIA); process.exit(0); })
    .catch(e => { console.error(e); process.exit(1); });
}
