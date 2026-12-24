const supabase = require('../config/supabase');
const { hoy, DESFASE } = require('../utils/fecha');

async function ventasDiarias(_req, res, next) {
  try {
    const { data, error } = await supabase
      .from('v_ventas_diarias').select('*').limit(30);
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

async function platosMasVendidos(_req, res, next) {
  try {
    const { data, error } = await supabase
      .from('v_platos_mas_vendidos').select('*').limit(10);
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

async function resumen(_req, res, next) {
  try {
    const fechaHoy = hoy();
    const { data: hoyVentas, error: hErr } = await supabase
      .from('pedidos').select('total').eq('estado', 'pagado')
      .gte('creado_en', `${fechaHoy}T00:00:00${DESFASE}`);
    if (hErr) throw hErr;
    const ventasHoy = (hoyVentas || []).reduce((s, p) => s + Number(p.total), 0);

    const { count: pedidosAbiertos } = await supabase
      .from('pedidos').select('id', { count: 'exact', head: true }).eq('estado', 'abierto');

    const { data: stockBajo } = await supabase.from('v_alertas_stock').select('*');
    const { count: reservasHoy } = await supabase
      .from('reservas').select('id', { count: 'exact', head: true }).eq('fecha', fechaHoy);

    res.json({
      ventasHoy,
      pedidosAbiertos: pedidosAbiertos || 0,
      reservasHoy: reservasHoy || 0,
      alertasStock: stockBajo?.length || 0,
    });
  } catch (e) { next(e); }
}

module.exports = { ventasDiarias, platosMasVendidos, resumen };
