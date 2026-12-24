const supabase = require('../config/supabase');
const { verify } = require('../utils/jwt');

async function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token requerido' });
  let datos;
  try {
    datos = verify(token);
  } catch {
    return res.status(401).json({ error: 'Token invalido o expirado' });
  }
  try {
    // El token dura horas: se consulta la base para que desactivar a alguien
    // o cambiarle el rol tenga efecto en su siguiente peticion
    const { data: u, error } = await supabase
      .from('usuarios').select('rol, activo').eq('id', datos.sub).maybeSingle();
    if (error) throw error;
    if (!u || !u.activo) return res.status(401).json({ error: 'Usuario inactivo' });
    req.user = { ...datos, rol: u.rol };
    next();
  } catch (e) { next(e); }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'No autenticado' });
    if (!roles.includes(req.user.rol)) {
      return res.status(403).json({ error: 'Permiso denegado' });
    }
    next();
  };
}

module.exports = { authRequired, requireRole };
