const { z } = require('zod');
const supabase = require('../config/supabase');
const { audit } = require('../middleware/audit');
const { errorSql } = require('../utils/errorSql');
const { MAX_PRECIO, idSchema } = require('../utils/limites');

const IVA = Number(process.env.IVA_PORCENTAJE || 0.08);

const crearSchema = z.object({
  mesa_id: idSchema.optional().nullable(),
  cliente_id: z.string().uuid().optional().nullable(),
  propina: z.number().nonnegative().max(MAX_PRECIO).optional().default(0),
  items: z.array(z.object({
    plato_id: idSchema,
    cantidad: z.number().int().positive().max(1000),
    notas: z.string().optional(),
  })).min(1).max(100),
});

async function crearPedido(req, res, next) {
  try {
    const datos = crearSchema.parse(req.body);
    // Un cliente solo pide a su nombre y sin mesa: la mesa la asigna el personal
    const esCliente = req.user.rol === 'cliente';

    const { data: pedido, error } = await supabase.rpc('crear_pedido', {
      p_cliente_id: esCliente ? req.user.sub : (datos.cliente_id || null),
      p_mesero_id: req.user.rol === 'mesero' ? req.user.sub : null,
      p_mesa_id: esCliente ? null : (datos.mesa_id || null),
      p_propina: datos.propina,
      p_iva: IVA,
      p_items: datos.items,
    });
    if (error) throw errorSql(error);

    await audit(req, 'crear_pedido', 'pedidos', { id: pedido.id, total: pedido.total });
    res.status(201).json(pedido);
  } catch (e) {
    if (e.issues) return res.status(400).json({ error: 'Datos invalidos', detalle: e.issues });
    next(e);
  }
}

async function listarPedidos(req, res, next) {
  try {
    const { estado, mesa, mios } = req.query;
    let q = supabase
      .from('pedidos')
      .select('*, pedido_items(*, platos(nombre)), mesas(numero)')
      .order('creado_en', { ascending: false });
    if (estado) q = q.eq('estado', estado);
    if (mesa) q = q.eq('mesa_id', Number(mesa));
    if (req.user.rol === 'cliente' || mios === 'true') q = q.eq('cliente_id', req.user.sub);
    const { data, error } = await q;
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

async function obtenerPedido(req, res, next) {
  try {
    let q = supabase
      .from('pedidos')
      .select('*, pedido_items(*, platos(nombre, precio)), mesas(numero)')
      .eq('id', req.params.id);
    if (req.user.rol === 'cliente') q = q.eq('cliente_id', req.user.sub);
    const { data, error } = await q.maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Pedido no encontrado' });
    res.json(data);
  } catch (e) { next(e); }
}

// Estado que debe tener el pedido para pasar a cada estado nuevo.
// "cancelado" va aparte porque devuelve inventario, y "pagado" solo lo pone facturar().
const ESTADO_PREVIO = { en_cocina: 'abierto', servido: 'en_cocina' };

async function cancelarPedido(id) {
  const { data, error } = await supabase.rpc('cancelar_pedido', { p_pedido_id: Number(id) });
  if (error) throw errorSql(error);
  return data;
}

async function avanzarPedido(id, nuevo) {
  // El filtro por estado previo evita que dos peticiones a la vez se pisen
  const { data, error } = await supabase
    .from('pedidos').update({ estado: nuevo, actualizado_en: new Date().toISOString() })
    .eq('id', id).eq('estado', ESTADO_PREVIO[nuevo]).select().maybeSingle();
  if (error) throw error;
  if (data) return data;

  const { data: actual, error: aErr } = await supabase
    .from('pedidos').select('estado').eq('id', id).maybeSingle();
  if (aErr) throw aErr;
  const err = new Error(actual
    ? `Un pedido ${actual.estado} no puede pasar a ${nuevo}`
    : 'Pedido no encontrado');
  err.status = actual ? 409 : 404;
  throw err;
}

async function cambiarEstado(req, res, next) {
  try {
    const nuevo = String(req.body?.estado);
    if (nuevo === 'pagado') {
      return res.status(400).json({ error: 'Para marcar un pedido como pagado hay que facturarlo' });
    }
    if (nuevo !== 'cancelado' && !Object.hasOwn(ESTADO_PREVIO, nuevo)) {
      return res.status(400).json({ error: 'Estado invalido' });
    }

    const data = nuevo === 'cancelado'
      ? await cancelarPedido(req.params.id)
      : await avanzarPedido(req.params.id, nuevo);

    await audit(req, 'cambiar_estado_pedido', 'pedidos', { id: data.id, estado: nuevo });
    res.json(data);
  } catch (e) { next(e); }
}

async function facturar(req, res, next) {
  try {
    const { data: factura, error } = await supabase.rpc('facturar_pedido', {
      p_pedido_id: Number(req.params.id),
      p_metodo_pago: req.body?.metodo_pago || 'efectivo',
      p_nit: req.body?.nit || null,
    });
    if (error) throw errorSql(error);

    await audit(req, 'facturar_pedido', 'facturas', { numero: factura.numero, total: factura.total });
    res.status(201).json(factura);
  } catch (e) { next(e); }
}

module.exports = { crearPedido, listarPedidos, obtenerPedido, cambiarEstado, facturar };
