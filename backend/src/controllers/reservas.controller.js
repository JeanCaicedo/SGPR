const { z } = require('zod');
const supabase = require('../config/supabase');
const { DESFASE } = require('../utils/fecha');
const { MAX_PERSONAS, idSchema } = require('../utils/limites');

// Cada reserva ocupa la mesa 2 horas. Es el mismo valor que usa la
// restriccion reservas_sin_cruce de database/schema.sql.
const DURACION_MIN = 120;

const franja = {
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(f => {
      const d = new Date(`${f}T00:00:00Z`);
      return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(f);
    }, 'La fecha no existe'),
  hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
};

const franjaSchema = z.object(franja);
const reservaSchema = z.object({
  ...franja,
  mesa_id: idSchema,
  cliente_id: z.string().uuid().optional().nullable(),
  personas: z.number().int().positive().max(MAX_PERSONAS),
  notas: z.string().optional(),
});

const instante = (fecha, hora) => new Date(`${fecha}T${hora}${DESFASE}`).getTime();

// Ids de las mesas con una reserva activa que se cruza con la franja pedida
async function mesasOcupadas(fecha, hora) {
  const inicio = instante(fecha, hora);
  const dia = n => new Date(Date.parse(fecha) + n * 86400000).toISOString().slice(0, 10);
  // Incluye los dias vecinos: una reserva de las 23:00 termina al dia siguiente
  const { data, error } = await supabase
    .from('reservas')
    .select('mesa_id, fecha, hora')
    .in('fecha', [dia(-1), fecha, dia(1)])
    .in('estado', ['pendiente', 'confirmada']);
  if (error) throw error;
  return new Set(data
    .filter(r => Math.abs(instante(r.fecha, r.hora) - inicio) < DURACION_MIN * 60000)
    .map(r => r.mesa_id));
}

async function disponibilidad(req, res, next) {
  try {
    const { fecha, hora } = req.query;
    if (!fecha || !hora) return res.status(400).json({ error: 'fecha y hora requeridas' });
    franjaSchema.parse({ fecha, hora });

    const { data: mesas, error: mErr } = await supabase
      .from('mesas').select('*').order('numero');
    if (mErr) throw mErr;

    const ocupadas = await mesasOcupadas(fecha, hora);
    res.json(mesas.map(m => ({ ...m, disponible: !ocupadas.has(m.id) })));
  } catch (e) {
    if (e.issues) return res.status(400).json({ error: 'Fecha u hora invalidas', detalle: e.issues });
    next(e);
  }
}

async function crear(req, res, next) {
  try {
    const datos = reservaSchema.parse(req.body);
    const cliente_id = req.user.rol === 'cliente' ? req.user.sub : (datos.cliente_id || null);

    if (instante(datos.fecha, datos.hora) < Date.now()) {
      return res.status(400).json({ error: 'La fecha y hora de la reserva ya pasaron' });
    }

    const { data: mesa, error: mErr } = await supabase
      .from('mesas').select('capacidad').eq('id', datos.mesa_id).maybeSingle();
    if (mErr) throw mErr;
    if (!mesa) return res.status(404).json({ error: 'Mesa no encontrada' });
    if (datos.personas > mesa.capacidad) {
      return res.status(400).json({ error: `La mesa es para maximo ${mesa.capacidad} personas` });
    }

    const ocupadas = await mesasOcupadas(datos.fecha, datos.hora);
    if (ocupadas.has(datos.mesa_id)) {
      return res.status(409).json({ error: 'Mesa no disponible en esa franja' });
    }

    const { data, error } = await supabase.from('reservas').insert({
      ...datos, cliente_id, estado: 'confirmada',
    }).select().single();
    if (error) {
      // Otra reserva entro entre la consulta y el insert (reservas_sin_cruce).
      // 23P01 es el choque normal; 40P01, cuando las dos se insertan a la vez.
      if (['23P01', '40P01'].includes(error.code)) {
        return res.status(409).json({ error: 'Mesa no disponible en esa franja' });
      }
      throw error;
    }
    res.status(201).json(data);
  } catch (e) {
    if (e.issues) return res.status(400).json({ error: 'Datos invalidos', detalle: e.issues });
    next(e);
  }
}

async function listar(req, res, next) {
  try {
    let q = supabase
      .from('reservas')
      .select('*, mesas(numero, capacidad), usuarios(nombre)')
      .order('fecha', { ascending: false }).order('hora');
    if (req.user.rol === 'cliente') q = q.eq('cliente_id', req.user.sub);
    if (req.query.fecha) q = q.eq('fecha', req.query.fecha);
    const { data, error } = await q;
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

async function cancelar(req, res, next) {
  try {
    let q = supabase
      .from('reservas').update({ estado: 'cancelada' })
      .eq('id', req.params.id);
    if (req.user.rol === 'cliente') q = q.eq('cliente_id', req.user.sub);
    const { data, error } = await q.select().maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Reserva no encontrada' });
    res.json(data);
  } catch (e) { next(e); }
}

module.exports = { disponibilidad, crear, listar, cancelar };
