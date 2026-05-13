const bcrypt = require('bcryptjs');
const { z } = require('zod');
const supabase = require('../config/supabase');
const { sign } = require('../utils/jwt');
const { audit } = require('../middleware/audit');

const registerSchema = z.object({
  nombre: z.string().min(2),
  email: z.string().email(),
  telefono: z.string().optional(),
  password: z.string().min(6),
  rol: z.enum(['cliente', 'mesero', 'administrador']).default('cliente'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

async function register(req, res, next) {
  try {
    const data = registerSchema.parse(req.body);
    // Solo un administrador puede crear meseros/admins
    if (data.rol !== 'cliente' && req.user?.rol !== 'administrador') {
      return res.status(403).json({ error: 'Solo el administrador puede crear ese rol' });
    }

    const password_hash = await bcrypt.hash(data.password, 10);

    const { data: nuevo, error } = await supabase
      .from('usuarios')
      .insert({
        nombre: data.nombre,
        email: data.email,
        telefono: data.telefono,
        password_hash,
        rol: data.rol,
      })
      .select('id, nombre, email, rol')
      .single();

    if (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'Email ya registrado' });
      throw error;
    }

    await audit(req, 'registro', 'usuarios', { id: nuevo.id, rol: nuevo.rol });
    const token = sign({ sub: nuevo.id, rol: nuevo.rol, nombre: nuevo.nombre });
    res.status(201).json({ token, usuario: nuevo });
  } catch (e) {
    if (e.issues) return res.status(400).json({ error: 'Datos invalidos', detalle: e.issues });
    next(e);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const { data: u, error } = await supabase
      .from('usuarios')
      .select('id, nombre, email, password_hash, rol, activo')
      .eq('email', email)
      .maybeSingle();

    if (error) throw error;
    if (!u || !u.activo) return res.status(401).json({ error: 'Credenciales invalidas' });

    const ok = await bcrypt.compare(password, u.password_hash);
    if (!ok) return res.status(401).json({ error: 'Credenciales invalidas' });

    await audit({ ...req, user: { sub: u.id } }, 'login', 'usuarios', { email });
    const token = sign({ sub: u.id, rol: u.rol, nombre: u.nombre });
    res.json({
      token,
      usuario: { id: u.id, nombre: u.nombre, email: u.email, rol: u.rol },
    });
  } catch (e) {
    if (e.issues) return res.status(400).json({ error: 'Datos invalidos', detalle: e.issues });
    next(e);
  }
}

async function me(req, res, next) {
  try {
    const { data, error } = await supabase
      .from('usuarios')
      .select('id, nombre, email, telefono, rol, creado_en')
      .eq('id', req.user.sub)
      .single();
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

module.exports = { register, login, me };
