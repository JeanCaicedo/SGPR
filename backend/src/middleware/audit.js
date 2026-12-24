const supabase = require('../config/supabase');

// usuarioId solo hace falta en login y registro, donde aun no existe req.user
async function audit(req, accion, recurso, detalle = {}, usuarioId = req.user?.sub) {
  try {
    const { error } = await supabase.from('auditoria').insert({
      usuario_id: usuarioId || null,
      accion,
      recurso,
      detalle,
      ip: req.ip,
    });
    if (error) throw error;
  } catch (e) {
    console.error('[audit]', e.message);
  }
}

module.exports = { audit };
