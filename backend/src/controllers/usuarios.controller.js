const supabase = require('../config/supabase');
const bcrypt = require('bcryptjs');

async function listar(_req, res, next) {
  try {
    const { data, error } = await supabase
      .from('usuarios').select('id, nombre, email, telefono, rol, activo, creado_en')
      .order('creado_en', { ascending: false });
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

async function crear(req, res, next) {
  try {
    const { nombre, email, telefono, password, rol } = req.body;
    if (!nombre || !email || !password || !rol) {
      return res.status(400).json({ error: 'Campos requeridos' });
    }
    const password_hash = await bcrypt.hash(password, 10);
    const { data, error } = await supabase.from('usuarios')
      .insert({ nombre, email, telefono, password_hash, rol })
      .select('id, nombre, email, rol').single();
    if (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'Email ya registrado' });
      throw error;
    }
    res.status(201).json(data);
  } catch (e) { next(e); }
}

async function actualizar(req, res, next) {
  try {
    const cambios = { ...req.body };
    if (cambios.password) {
      cambios.password_hash = await bcrypt.hash(cambios.password, 10);
      delete cambios.password;
    }
    const { data, error } = await supabase.from('usuarios')
      .update(cambios).eq('id', req.params.id)
      .select('id, nombre, email, rol, activo').single();
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

async function desactivar(req, res, next) {
  try {
    const { data, error } = await supabase.from('usuarios')
      .update({ activo: false }).eq('id', req.params.id)
      .select('id, activo').single();
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

module.exports = { listar, crear, actualizar, desactivar };
