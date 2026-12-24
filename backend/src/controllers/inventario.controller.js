const { z } = require('zod');
const supabase = require('../config/supabase');
const { audit } = require('../middleware/audit');
const { MAX_STOCK, idSchema } = require('../utils/limites');

const insumoSchema = z.object({
  nombre: z.string().min(2),
  unidad: z.string().min(1).default('und'),
  stock: z.number().nonnegative().max(MAX_STOCK).default(0),
  stock_minimo: z.number().nonnegative().max(MAX_STOCK).default(0),
  proveedor_id: idSchema.optional().nullable(),
});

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
    const datos = insumoSchema.parse(req.body);
    const { data, error } = await supabase.from('inventario')
      .insert(datos).select().single();
    if (error) throw error;
    await audit(req, 'crear_insumo', 'inventario', { id: data.id, ...datos });
    res.status(201).json(data);
  } catch (e) {
    if (e.issues) return res.status(400).json({ error: 'Datos invalidos', detalle: e.issues });
    next(e);
  }
}

async function actualizar(req, res, next) {
  try {
    const datos = insumoSchema.partial().parse(req.body);
    const { data, error } = await supabase.from('inventario')
      .update({ ...datos, actualizado_en: new Date().toISOString() })
      .eq('id', req.params.id).select().single();
    if (error) throw error;
    await audit(req, 'actualizar_insumo', 'inventario', { id: data.id, ...datos });
    res.json(data);
  } catch (e) {
    if (e.issues) return res.status(400).json({ error: 'Datos invalidos', detalle: e.issues });
    next(e);
  }
}

async function eliminar(req, res, next) {
  try {
    const { error } = await supabase.from('inventario').delete().eq('id', req.params.id);
    if (error) throw error;
    await audit(req, 'eliminar_insumo', 'inventario', { id: req.params.id });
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
