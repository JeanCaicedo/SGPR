const supabase = require('../config/supabase');

async function listar(_req, res, next) {
  try {
    const { data, error } = await supabase
      .from('inventario')
      .select('*, proveedores(nombre)')
      .order('nombre');
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

async function crear(req, res, next) {
  try {
    const { nombre, unidad, stock, stock_minimo, proveedor_id } = req.body;
    const { data, error } = await supabase.from('inventario')
      .insert({ nombre, unidad, stock, stock_minimo, proveedor_id }).select().single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (e) { next(e); }
}

async function actualizar(req, res, next) {
  try {
    const { data, error } = await supabase.from('inventario')
      .update({ ...req.body, actualizado_en: new Date().toISOString() })
      .eq('id', req.params.id).select().single();
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

async function eliminar(req, res, next) {
  try {
    const { error } = await supabase.from('inventario').delete().eq('id', req.params.id);
    if (error) throw error;
    res.status(204).end();
  } catch (e) { next(e); }
}

async function alertas(_req, res, next) {
  try {
    const { data, error } = await supabase.from('v_alertas_stock').select('*');
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

module.exports = { listar, crear, actualizar, eliminar, alertas };
