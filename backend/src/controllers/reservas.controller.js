const { z } = require('zod');
const supabase = require('../config/supabase');

const reservaSchema = z.object({
  mesa_id: z.number().int(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hora: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  personas: z.number().int().positive(),
  notas: z.string().optional(),
});

async function disponibilidad(req, res, next) {
  try {
    const { fecha, hora } = req.query;
    if (!fecha || !hora) return res.status(400).json({ error: 'fecha y hora requeridas' });

    const { data: mesas, error: mErr } = await supabase
      .from('mesas').select('*').order('numero');
    if (mErr) throw mErr;

    const { data: ocupadas, error: oErr } = await supabase
      .from('reservas')
      .select('mesa_id')
      .eq('fecha', fecha).eq('hora', hora)
      .in('estado', ['pendiente', 'confirmada']);
    if (oErr) throw oErr;

    const ocupSet = new Set((ocupadas || []).map(r => r.mesa_id));
    res.json(mesas.map(m => ({ ...m, disponible: !ocupSet.has(m.id) })));
  } catch (e) { next(e); }
}

async function crear(req, res, next) {
  try {
    const datos = reservaSchema.parse(req.body);
    const cliente_id = req.user.rol === 'cliente' ? req.user.sub : (req.body.cliente_id || null);

    const { data: existente, error: cErr } = await supabase
      .from('reservas')
      .select('id')
      .eq('mesa_id', datos.mesa_id).eq('fecha', datos.fecha).eq('hora', datos.hora)
      .in('estado', ['pendiente', 'confirmada']).maybeSingle();
    if (cErr) throw cErr;
    if (existente) return res.status(409).json({ error: 'Mesa no disponible en esa franja' });

    const { data, error } = await supabase.from('reservas').insert({
      ...datos, cliente_id, estado: 'confirmada',
    }).select().single();
    if (error) throw error;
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
    const { data, error } = await supabase
      .from('reservas').update({ estado: 'cancelada' })
      .eq('id', req.params.id).select().single();
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

module.exports = { disponibilidad, crear, listar, cancelar };
