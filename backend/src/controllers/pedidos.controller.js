const { z } = require('zod');
const supabase = require('../config/supabase');
const { audit } = require('../middleware/audit');

const IVA = Number(process.env.IVA_PORCENTAJE || 0.08);

const crearSchema = z.object({
  mesa_id: z.number().int().optional().nullable(),
  cliente_id: z.string().uuid().optional().nullable(),
  propina: z.number().nonnegative().optional().default(0),
  items: z.array(z.object({
    plato_id: z.number().int(),
    cantidad: z.number().int().positive(),
    notas: z.string().optional(),
  })).min(1),
});

async function validarYDescontarInventario(items) {
  // Para cada plato, descontar insumos segun receta
  for (const it of items) {
    const { data: receta, error: rErr } = await supabase
      .from('plato_insumos')
      .select('inventario_id, cantidad')
      .eq('plato_id', it.plato_id);
    if (rErr) throw rErr;
    for (const r of receta || []) {
      const necesario = Number(r.cantidad) * it.cantidad;
      const { data: inv, error: iErr } = await supabase
        .from('inventario').select('id, stock').eq('id', r.inventario_id).single();
      if (iErr) throw iErr;
      if (Number(inv.stock) < necesario) {
        const err = new Error(`Stock insuficiente para insumo ${inv.id}`);
        err.status = 409;
        throw err;
      }
      const { error: uErr } = await supabase
        .from('inventario')
        .update({ stock: Number(inv.stock) - necesario, actualizado_en: new Date().toISOString() })
        .eq('id', inv.id);
      if (uErr) throw uErr;
    }
  }
}

async function crearPedido(req, res, next) {
  try {
    const datos = crearSchema.parse(req.body);

    // Cargar precios actuales
    const ids = datos.items.map(i => i.plato_id);
    const { data: platos, error: pErr } = await supabase
      .from('platos').select('id, precio, disponible').in('id', ids);
    if (pErr) throw pErr;
    const precioMap = Object.fromEntries(platos.map(p => [p.id, p]));

    for (const it of datos.items) {
      if (!precioMap[it.plato_id] || !precioMap[it.plato_id].disponible) {
        return res.status(400).json({ error: `Plato ${it.plato_id} no disponible` });
      }
    }

    await validarYDescontarInventario(datos.items);

    const subtotal = datos.items.reduce(
      (s, it) => s + Number(precioMap[it.plato_id].precio) * it.cantidad, 0
    );
    const impuesto = +(subtotal * IVA).toFixed(2);
    const propina = +(datos.propina || 0).toFixed(2);
    const total = +(subtotal + impuesto + propina).toFixed(2);

    const esMesero = req.user.rol === 'mesero';
    const clienteId = datos.cliente_id || (req.user.rol === 'cliente' ? req.user.sub : null);

    const { data: pedido, error: insErr } = await supabase
      .from('pedidos')
      .insert({
        cliente_id: clienteId,
        mesero_id: esMesero ? req.user.sub : null,
        mesa_id: datos.mesa_id || null,
        subtotal, impuesto, propina, total,
        estado: 'abierto',
      })
      .select().single();
    if (insErr) throw insErr;

    const itemsRows = datos.items.map(it => ({
      pedido_id: pedido.id,
      plato_id: it.plato_id,
      cantidad: it.cantidad,
      precio_unit: precioMap[it.plato_id].precio,
      notas: it.notas || null,
    }));
    const { error: itErr } = await supabase.from('pedido_items').insert(itemsRows);
    if (itErr) throw itErr;

    if (datos.mesa_id) {
      await supabase.from('mesas').update({ estado: 'ocupada' }).eq('id', datos.mesa_id);
    }

    await audit(req, 'crear_pedido', 'pedidos', { id: pedido.id, total });
    res.status(201).json({ ...pedido, items: itemsRows });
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
    const { data, error } = await supabase
      .from('pedidos')
      .select('*, pedido_items(*, platos(nombre, precio)), mesas(numero)')
      .eq('id', req.params.id).single();
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
}

async function cambiarEstado(req, res, next) {
  try {
    const estados = ['abierto','en_cocina','servido','pagado','cancelado'];
    const nuevo = String(req.body?.estado);
    if (!estados.includes(nuevo)) return res.status(400).json({ error: 'Estado invalido' });

    const { data, error } = await supabase
      .from('pedidos').update({ estado: nuevo, actualizado_en: new Date().toISOString() })
      .eq('id', req.params.id).select().single();
    if (error) throw error;

    if (nuevo === 'pagado' && data.mesa_id) {
      await supabase.from('mesas').update({ estado: 'en_limpieza' }).eq('id', data.mesa_id);
    }
    await audit(req, 'cambiar_estado_pedido', 'pedidos', { id: data.id, estado: nuevo });
    res.json(data);
  } catch (e) { next(e); }
}

async function facturar(req, res, next) {
  try {
    const id = req.params.id;
    const { data: pedido, error } = await supabase
      .from('pedidos').select('*').eq('id', id).single();
    if (error) throw error;
    if (pedido.estado === 'pagado') {
      return res.status(409).json({ error: 'El pedido ya fue facturado' });
    }

    const numero = `F-${Date.now()}`;
    const { data: factura, error: fErr } = await supabase
      .from('facturas').insert({
        pedido_id: id, numero, total: pedido.total, nit_cliente: req.body?.nit || null,
      }).select().single();
    if (fErr) throw fErr;

    await supabase.from('pedidos')
      .update({ estado: 'pagado', metodo_pago: req.body?.metodo_pago || 'efectivo' })
      .eq('id', id);
    if (pedido.mesa_id) {
      await supabase.from('mesas').update({ estado: 'en_limpieza' }).eq('id', pedido.mesa_id);
    }

    await audit(req, 'facturar_pedido', 'facturas', { numero, total: pedido.total });
    res.status(201).json(factura);
  } catch (e) { next(e); }
}

module.exports = { crearPedido, listarPedidos, obtenerPedido, cambiarEstado, facturar };
