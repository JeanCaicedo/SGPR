const { z } = require('zod');
const supabase = require('../config/supabase');
const { audit } = require('../middleware/audit');
const { MAX_PRECIO, idSchema } = require('../utils/limites');

async function listarCategorias(_req, res, next) {
  try {
    const { data, error } = await supabase
      .from('categorias').select('*').eq('activo', true).order('id');
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

async function listarPlatos(req, res, next) {
  try {
    const { categoria, soloDisponibles } = req.query;
    let q = supabase
      .from('platos')
      .select('*, categorias(nombre)')
      .order('id');
    if (categoria) q = q.eq('categoria_id', Number(categoria));
    if (soloDisponibles === 'true') q = q.eq('disponible', true);
    const { data, error } = await q;
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

const platoSchema = z.object({
  nombre: z.string().min(2),
  descripcion: z.string().optional(),
  precio: z.number().nonnegative().max(MAX_PRECIO),
  categoria_id: idSchema.optional(),
  imagen_url: z.string().url().optional(),
  disponible: z.boolean().optional(),
});

async function crearPlato(req, res, next) {
  try {
    const datos = platoSchema.parse(req.body);
    const { data, error } = await supabase.from('platos').insert(datos).select().single();
    if (error) throw error;
    await audit(req, 'crear_plato', 'platos', { id: data.id, ...datos });
    res.status(201).json(data);
  } catch (e) {
    if (e.issues) return res.status(400).json({ error: 'Datos inválidos', detalle: e.issues });
    next(e);
  }
}

async function actualizarPlato(req, res, next) {
  try {
    const id = Number(req.params.id);
    const datos = platoSchema.partial().parse(req.body);
    const { data, error } = await supabase
      .from('platos').update(datos).eq('id', id).select().single();
    if (error) throw error;
    await audit(req, 'actualizar_plato', 'platos', { id, ...datos });
    res.json(data);
  } catch (e) {
    if (e.issues) return res.status(400).json({ error: 'Datos inválidos', detalle: e.issues });
    next(e);
  }
}

async function eliminarPlato(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { error } = await supabase.from('platos').delete().eq('id', id);
    if (error) {
      // 23503: pedido_items guarda los platos vendidos y no deja borrarlos
      if (error.code === '23503') {
        return res.status(409).json({ error: 'Este plato ya se vendió y no se puede eliminar. Quítalo de la carta para que no lo pidan más.' });
      }
      throw error;
    }
    await audit(req, 'eliminar_plato', 'platos', { id });
    res.status(204).end();
  } catch (e) { next(e); }
}

async function crearCategoria(req, res, next) {
  try {
    const nombre = String(req.body?.nombre || '').trim();
    if (!nombre) return res.status(400).json({ error: 'Nombre requerido' });
    const { data, error } = await supabase
      .from('categorias').insert({ nombre }).select().single();
    if (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'Ya existe una categoría con ese nombre' });
      throw error;
    }
    await audit(req, 'crear_categoria', 'categorias', { id: data.id, nombre });
    res.status(201).json(data);
  } catch (e) { next(e); }
}

module.exports = {
  listarCategorias, listarPlatos, crearPlato, actualizarPlato, eliminarPlato, crearCategoria,
};
