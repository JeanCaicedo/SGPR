const supabase = require('../config/supabase');

async function audit(req, accion, recurso, detalle = {}) {
  try {
    await supabase.from('auditoria').insert({
      usuario_id: req.user?.sub || null,
      accion,
      recurso,
      detalle,
      ip: req.ip,
    });
  } catch (e) {
    console.error('[audit]', e.message);
  }
}

module.exports = { audit };
