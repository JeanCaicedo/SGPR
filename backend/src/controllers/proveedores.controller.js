const { z } = require('zod');
const supabase = require('../config/supabase');

const proveedorSchema = z.object({
  nombre: z.string().min(2),
  contacto: z.string().optional().nullable(),
  telefono: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
});

async function listar(_req, res, next) {
  try {
    const { data, error } = await supabase.from('proveedores').select('*').order('nombre');
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}
async function crear(req, res, next) {
  try {
    const datos = proveedorSchema.parse(req.body);
    const { data, error } = await supabase.from('proveedores').insert(datos).select().single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (e) {
    if (e.issues) return res.status(400).json({ error: 'Datos invalidos', detalle: e.issues });
    next(e);
  }
}
async function actualizar(req, res, next) {
  try {
    const datos = proveedorSchema.partial().parse(req.body);
    const { data, error } = await supabase.from('proveedores')
      .update(datos).eq('id', req.params.id).select().single();
    if (error) throw error;
    res.json(data);
  } catch (e) {
    if (e.issues) return res.status(400).json({ error: 'Datos invalidos', detalle: e.issues });
    next(e);
  }
}
async function eliminar(req, res, next) {
  try {
    const { error } = await supabase.from('proveedores').delete().eq('id', req.params.id);
    if (error) throw error;
    res.status(204).end();
  } catch (e) { next(e); }
}

module.exports = { listar, crear, actualizar, eliminar };
