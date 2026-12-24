const { z } = require('zod');
const supabase = require('../config/supabase');
const { MAX_PERSONAS } = require('../utils/limites');

const mesaSchema = z.object({
  numero: z.number().int().positive().max(9999),
  capacidad: z.number().int().positive().max(MAX_PERSONAS).default(2),
  ubicacion: z.string().optional().nullable(),
});

async function listar(_req, res, next) {
  try {
    const { data, error } = await supabase.from('mesas').select('*').order('numero');
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

async function cambiarEstado(req, res, next) {
  try {
    const estados = ['libre','ocupada','reservada','en_limpieza'];
    const nuevo = String(req.body?.estado);
    if (!estados.includes(nuevo)) return res.status(400).json({ error: 'Estado invalido' });
    const { data, error } = await supabase
      .from('mesas').update({ estado: nuevo }).eq('id', req.params.id).select().single();
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

async function crear(req, res, next) {
  try {
    const datos = mesaSchema.parse(req.body);
    const { data, error } = await supabase
      .from('mesas').insert(datos).select().single();
    if (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'Ya existe una mesa con ese numero' });
      throw error;
    }
    res.status(201).json(data);
  } catch (e) {
    if (e.issues) return res.status(400).json({ error: 'Datos invalidos', detalle: e.issues });
    next(e);
  }
}

module.exports = { listar, cambiarEstado, crear };
