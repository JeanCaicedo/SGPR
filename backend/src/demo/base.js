// Base PostgreSQL en memoria (PGlite) con el esquema real del proyecto y un
// cliente falso de Supabase encima. Solo entiende lo que usan los controladores.
// Lo comparten los tests y el modo demo.
const fs = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');

const leer = ruta => fs.readFileSync(path.join(__dirname, '../../../database', ruta), 'utf8');

async function crearBase(opciones) {
  const db = await PGlite.create(opciones);
  // Mismos roles y permisos por defecto que trae un proyecto de Supabase
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    alter default privileges in schema public
      grant all on functions to anon, authenticated, service_role;
    alter default privileges in schema public
      grant all on tables to anon, authenticated, service_role;
  `);
  return db;
}

// Los nombres de columna pueden venir del cuerpo de una petición: van siempre entre comillas
const columna = nombre => `"${nombre.replaceAll('"', '""')}"`;

// Relaciones que piden los controladores: tabla y columna que la une
const DE_UNA = { categorias: 'categoria_id', platos: 'plato_id', mesas: 'mesa_id', usuarios: 'cliente_id', proveedores: 'proveedor_id' };
const DE_VARIAS = { pedido_items: 'pedido_id' };

// Pasa "*, pedido_items(*, platos(nombre))" a una expresión jsonb con esa forma
function proyectar(columnas, fila) {
  return columnas.match(/[\w*]+(\((?:[^()]|\([^()]*\))*\))?/g).map(parte => {
    const [, nombre, dentro] = /^([\w*]+)(?:\((.*)\))?$/.exec(parte);
    if (nombre === '*') return `to_jsonb(${fila})`;
    if (!dentro) return `jsonb_build_object('${nombre}', ${fila}.${nombre})`;
    const hija = `${fila}_${nombre}`;
    const forma = proyectar(dentro, hija);
    const sql = DE_VARIAS[nombre]
      ? `coalesce((select jsonb_agg(${forma} order by ${hija}.id) from ${nombre} ${hija} where ${hija}.${DE_VARIAS[nombre]} = ${fila}.id), '[]')`
      : `(select ${forma} from ${nombre} ${hija} where ${hija}.id = ${fila}.${DE_UNA[nombre]})`;
    return `jsonb_build_object('${nombre}', ${sql})`;
  }).join(' || ');
}

class Consulta {
  constructor(db, tabla) {
    Object.assign(this, { db, tabla, filtros: [], valores: [], orden: [], accion: 'select', columnas: '*' });
  }
  select(columnas = '*', opciones = {}) { Object.assign(this, { columnas }, opciones); return this; }
  insert(datos) { this.accion = 'insert'; this.datos = datos; return this; }
  update(datos) { this.accion = 'update'; this.datos = datos; return this; }
  delete() { this.accion = 'delete'; return this; }
  valor(v) { this.valores.push(v); return `$${this.valores.length}`; }
  eq(col, v) { this.filtros.push(`${col} = ${this.valor(v)}`); return this; }
  gte(col, v) { this.filtros.push(`${col} >= ${this.valor(v)}`); return this; }
  in(col, vs) { this.filtros.push(`${col} in (${vs.map(v => this.valor(v)).join(', ')})`); return this; }
  order(col, { ascending = true } = {}) { this.orden.push(`${col} ${ascending ? 'asc' : 'desc'}`); return this; }
  limit(n) { this.tope = n; return this; }
  single() { this.filas = 'una'; return this; }
  maybeSingle() { this.filas = 'una o ninguna'; return this; }

  sql() {
    const { tabla, accion, datos } = this;
    const donde = this.filtros.length ? ` where ${this.filtros.join(' and ')}` : '';
    if (accion === 'select') {
      return `select * from ${tabla}${donde}`
        + (this.orden.length ? ` order by ${this.orden.join(', ')}` : '')
        + (this.tope ? ` limit ${this.tope}` : '');
    }
    if (accion === 'delete') return `delete from ${tabla}${donde} returning *`;
    const columnas = Object.keys(datos).filter(c => datos[c] !== undefined).map(columna).join(', ');
    const fila = `select ${columnas} from jsonb_populate_record(null::${tabla}, ${this.valor(datos)}::jsonb)`;
    return accion === 'insert'
      ? `insert into ${tabla} (${columnas}) ${fila} returning *`
      : `update ${tabla} set (${columnas}) = (${fila})${donde} returning *`;
  }

  async ejecutar() {
    try {
      const sql = this.sql();
      const { rows } = await this.db.query(`with r as (${sql}) select ${proyectar(this.columnas, 'r')} as fila from r`, this.valores);
      const data = rows.map(r => r.fila);
      if (this.head) return { data: null, error: null, count: data.length };
      if (!this.filas) return { data, error: null };
      if (data.length === 1) return { data: data[0], error: null };
      if (!data.length && this.filas === 'una o ninguna') return { data: null, error: null };
      return { data: null, error: { code: 'PGRST116', message: 'Se esperaba una sola fila' } };
    } catch (e) {
      return { data: null, error: { code: e.code, message: e.message } };
    }
  }
  then(ok, mal) { return this.ejecutar().then(ok, mal); }
}

function clienteFalso(db) {
  return {
    from: tabla => new Consulta(db, tabla),
    async rpc(funcion, params) {
      const nombres = Object.keys(params);
      const args = nombres.map((n, i) => `${n} => $${i + 1}`).join(', ');
      try {
        const { rows } = await db.query(`select ${funcion}(${args}) as r`, Object.values(params));
        return { data: rows[0].r, error: null };
      } catch (e) {
        return { data: null, error: { code: e.code, message: e.message } };
      }
    },
  };
}

module.exports = { crearBase, clienteFalso, leer };
