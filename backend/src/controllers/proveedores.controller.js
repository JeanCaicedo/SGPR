const supabase = require('../config/supabase');

async function listar(_req, res, next) {
  try {
    const { data, error } = await supabase.from('proveedores').select('*').order('nombre');
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}
async function crear(req, res, next) {
  try {
    const { data, error } = await supabase.from('proveedores').insert(req.body).select().single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (e) { next(e); }
}
async function actualizar(req, res, next) {
  try {
    const { data, error } = await supabase.from('proveedores')
      .update(req.body).eq('id', req.params.id).select().single();
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}
async function eliminar(req, res, next) {
  try {
    const { error } = await supabase.from('proveedores').delete().eq('id', req.params.id);
    if (error) throw error;
    res.status(204).end();
  } catch (e) { next(e); }
}

module.exports = { listar, crear, actualizar, eliminar };
