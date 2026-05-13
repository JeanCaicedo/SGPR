const supabase = require('../config/supabase');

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
    const { numero, capacidad, ubicacion } = req.body;
    const { data, error } = await supabase
      .from('mesas').insert({ numero, capacidad, ubicacion }).select().single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (e) { next(e); }
}

module.exports = { listar, cambiarEstado, crear };
