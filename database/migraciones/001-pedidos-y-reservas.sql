-- ============================================================
-- Migracion 001: pedidos atomicos, reservas sin cruces y tablas cerradas
-- a la clave publica de Supabase
--
-- Para bases creadas con una version anterior de schema.sql. Pegar el
-- archivo completo en el SQL Editor de Supabase y ejecutarlo ANTES de
-- desplegar el backend, que llama a estas funciones.
-- Se puede ejecutar mas de una vez. No borra datos. Si ya ejecutaste una
-- version anterior de este archivo, vuelve a pegarlo completo.
-- Una base nueva solo necesita schema.sql.
-- ============================================================

begin;

-- El backend espera las tablas de schema.sql con ids enteros. Si la base se
-- creo de otra forma (por ejemplo con ids uuid), se detiene sin cambiar nada.
do $$
declare
  v_faltan text;
begin
  select string_agg(c.tabla || '.' || c.columna, ', ')
  into v_faltan
  from (values
    ('platos', 'id'), ('mesas', 'id'), ('inventario', 'id'), ('pedidos', 'id'),
    ('pedidos', 'mesa_id'), ('pedido_items', 'plato_id'), ('reservas', 'mesa_id'),
    ('plato_insumos', 'plato_id'), ('plato_insumos', 'inventario_id'), ('facturas', 'pedido_id')
  ) as c(tabla, columna)
  where not exists (
    select 1 from information_schema.columns i
    where i.table_schema = 'public' and i.table_name = c.tabla
      and i.column_name = c.columna and i.data_type = 'integer'
  );
  if v_faltan is not null then
    raise exception 'La base no coincide con database/schema.sql. Columnas que faltan o no son integer: %', v_faltan;
  end if;
end $$;

-- Si ya hay reservas activas cruzadas, la restriccion no se puede crear.
-- Se detiene aqui y dice cuales son, para que decidas cual cancelar.
do $$
declare
  v_cruces text;
begin
  select string_agg(format('%s y %s (mesa_id %s, %s)', a.id, b.id, a.mesa_id, a.fecha), '; ')
  into v_cruces
  from public.reservas a
  join public.reservas b
    on b.mesa_id = a.mesa_id
   and b.id > a.id
   and tsrange(a.fecha + a.hora, a.fecha + a.hora + interval '2 hours')
    && tsrange(b.fecha + b.hora, b.fecha + b.hora + interval '2 hours')
  where a.estado in ('pendiente', 'confirmada')
    and b.estado in ('pendiente', 'confirmada');
  if v_cruces is not null then
    raise exception 'Hay reservas activas que se cruzan. Cancela una de cada par y vuelve a ejecutar: %', v_cruces;
  end if;
end $$;

-- ------------------------------------------------------------
-- Reservas: una mesa no puede tener dos reservas activas que se
-- crucen. Cada reserva dura 2 horas (el mismo valor que usa
-- DURACION_MIN en backend/src/controllers/reservas.controller.js).
-- int4range(mesa_id, mesa_id, '[]') compara la mesa por igualdad sin
-- necesitar la extension btree_gist.
-- ------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'reservas_sin_cruce' and conrelid = 'public.reservas'::regclass
  ) then
    alter table public.reservas add constraint reservas_sin_cruce
      exclude using gist (
        int4range(mesa_id, mesa_id, '[]') with &&,
        tsrange(fecha + hora, fecha + hora + interval '2 hours') with &&
      ) where (estado in ('pendiente', 'confirmada'));
  end if;
end $$;

-- ------------------------------------------------------------
-- Reportes
-- ------------------------------------------------------------

-- Ventas agrupadas por dia de Colombia (solo pedidos pagados)
create or replace view v_ventas_diarias as
select
  (creado_en at time zone 'America/Bogota')::date as dia,
  count(*)        as pedidos,
  sum(total)      as ventas_totales
from pedidos
where estado = 'pagado'
group by (creado_en at time zone 'America/Bogota')::date
order by dia desc;

-- ------------------------------------------------------------
-- Funciones de pedidos
-- ------------------------------------------------------------
-- El backend las llama con supabase.rpc(). Cada llamada es una sola
-- transaccion: si algo falla, no queda nada a medias.
-- Los errores usan el codigo PT<status HTTP> (convencion de PostgREST).

-- Crea el pedido, descuenta los insumos de las recetas y ocupa la mesa
create or replace function public.crear_pedido(
  p_cliente_id uuid,
  p_mesero_id  uuid,
  p_mesa_id    integer,
  p_propina    numeric,
  p_iva        numeric,
  p_items      jsonb   -- [{ "plato_id": 1, "cantidad": 2, "notas": null }]
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_plato    integer;
  v_insumo   text;
  v_subtotal numeric(12,2);
  v_impuesto numeric(12,2);
  v_propina  numeric(12,2) := round(coalesce(p_propina, 0), 2);
  v_pedido   pedidos;
  v_items    jsonb;
begin
  select i.plato_id into v_plato
  from jsonb_to_recordset(p_items) as i(plato_id integer)
  left join platos p on p.id = i.plato_id and p.disponible
  where p.id is null
  limit 1;
  if found then
    raise exception 'Plato % no disponible', v_plato using errcode = 'PT400';
  end if;

  -- Bloquea los insumos, siempre en el mismo orden, para que dos pedidos
  -- simultaneos no descuenten el mismo stock
  perform 1 from inventario
  where id in (
    select pi.inventario_id
    from jsonb_to_recordset(p_items) as i(plato_id integer)
    join plato_insumos pi on pi.plato_id = i.plato_id
  )
  order by id
  for update;

  -- Suma lo que pide todo el pedido, no plato por plato
  select inv.nombre into v_insumo
  from (
    select pi.inventario_id, sum(pi.cantidad * i.cantidad) as necesario
    from jsonb_to_recordset(p_items) as i(plato_id integer, cantidad integer)
    join plato_insumos pi on pi.plato_id = i.plato_id
    group by pi.inventario_id
  ) n
  join inventario inv on inv.id = n.inventario_id
  where inv.stock < n.necesario
  order by inv.id
  limit 1;
  if found then
    raise exception 'Stock insuficiente de %', v_insumo using errcode = 'PT409';
  end if;

  update inventario inv
  set stock = inv.stock - n.necesario, actualizado_en = now()
  from (
    select pi.inventario_id, sum(pi.cantidad * i.cantidad) as necesario
    from jsonb_to_recordset(p_items) as i(plato_id integer, cantidad integer)
    join plato_insumos pi on pi.plato_id = i.plato_id
    group by pi.inventario_id
  ) n
  where inv.id = n.inventario_id;

  if p_mesa_id is not null then
    update mesas set estado = 'ocupada' where id = p_mesa_id;
    if not found then
      raise exception 'La mesa no existe' using errcode = 'PT400';
    end if;
  end if;

  select sum(p.precio * i.cantidad) into v_subtotal
  from jsonb_to_recordset(p_items) as i(plato_id integer, cantidad integer)
  join platos p on p.id = i.plato_id;
  v_impuesto := round(v_subtotal * p_iva, 2);

  insert into pedidos (cliente_id, mesero_id, mesa_id, subtotal, impuesto, propina, total)
  values (p_cliente_id, p_mesero_id, p_mesa_id, v_subtotal, v_impuesto, v_propina,
          v_subtotal + v_impuesto + v_propina)
  returning * into v_pedido;

  with nuevos as (
    insert into pedido_items (pedido_id, plato_id, cantidad, precio_unit, notas)
    select v_pedido.id, i.plato_id, i.cantidad, p.precio, nullif(i.notas, '')
    from jsonb_to_recordset(p_items) as i(plato_id integer, cantidad integer, notas text)
    join platos p on p.id = i.plato_id
    returning *
  )
  select jsonb_agg(to_jsonb(nuevos)) into v_items from nuevos;

  return to_jsonb(v_pedido) || jsonb_build_object('items', v_items);
end;
$$;

-- Cancela un pedido una sola vez. Devuelve los insumos si aun no se sirvio
-- y pasa la mesa a limpieza si no le quedan otros pedidos activos.
create or replace function public.cancelar_pedido(p_pedido_id integer)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_pedido pedidos;
  v_servido boolean;
begin
  select * into v_pedido from pedidos where id = p_pedido_id for update;
  if not found then
    raise exception 'Pedido no encontrado' using errcode = 'PT404';
  end if;
  if v_pedido.estado in ('pagado', 'cancelado') then
    raise exception 'El pedido ya esta %', v_pedido.estado using errcode = 'PT409';
  end if;
  v_servido := v_pedido.estado = 'servido';

  if not v_servido then
    -- Mismo orden de bloqueo que crear_pedido
    perform 1 from inventario
    where id in (
      select pi.inventario_id
      from pedido_items it
      join plato_insumos pi on pi.plato_id = it.plato_id
      where it.pedido_id = p_pedido_id
    )
    order by id
    for update;

    update inventario inv
    set stock = inv.stock + n.usado, actualizado_en = now()
    from (
      select pi.inventario_id, sum(pi.cantidad * it.cantidad) as usado
      from pedido_items it
      join plato_insumos pi on pi.plato_id = it.plato_id
      where it.pedido_id = p_pedido_id
      group by pi.inventario_id
    ) n
    where inv.id = n.inventario_id;
  end if;

  update pedidos set estado = 'cancelado', actualizado_en = now()
  where id = p_pedido_id
  returning * into v_pedido;

  -- Si otro pedido de la mesa se cierra a la vez, espera a que termine
  perform 1 from mesas where id = v_pedido.mesa_id for update;

  -- Siempre a limpieza: otro pedido de la mesa pudo haberse servido antes
  update mesas
  set estado = 'en_limpieza'
  where id = v_pedido.mesa_id
    and estado = 'ocupada'
    and not exists (
      select 1 from pedidos o
      where o.mesa_id = v_pedido.mesa_id
        and o.estado in ('abierto', 'en_cocina', 'servido')
    );

  return to_jsonb(v_pedido);
end;
$$;

-- Crea la factura, marca el pedido como pagado y pasa la mesa a limpieza
-- si no le quedan otros pedidos activos
create or replace function public.facturar_pedido(
  p_pedido_id   integer,
  p_metodo_pago text,
  p_nit         text
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_pedido  pedidos;
  v_factura facturas;
begin
  select * into v_pedido from pedidos where id = p_pedido_id for update;
  if not found then
    raise exception 'Pedido no encontrado' using errcode = 'PT404';
  end if;
  if v_pedido.estado = 'pagado' then
    raise exception 'El pedido ya fue facturado' using errcode = 'PT409';
  end if;
  if v_pedido.estado <> 'servido' then
    raise exception 'Solo se puede facturar un pedido servido' using errcode = 'PT409';
  end if;

  insert into facturas (pedido_id, numero, total, nit_cliente)
  values (p_pedido_id, 'F-' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint,
          v_pedido.total, p_nit)
  returning * into v_factura;

  update pedidos
  set estado = 'pagado', metodo_pago = p_metodo_pago, actualizado_en = now()
  where id = p_pedido_id;

  -- Si otro pedido de la mesa se cierra a la vez, espera a que termine
  perform 1 from mesas where id = v_pedido.mesa_id for update;

  update mesas
  set estado = 'en_limpieza'
  where id = v_pedido.mesa_id
    and not exists (
      select 1 from pedidos o
      where o.mesa_id = v_pedido.mesa_id
        and o.estado in ('abierto', 'en_cocina', 'servido')
    );

  return to_jsonb(v_factura);
end;
$$;

-- Solo el backend (service_role) puede ejecutarlas. Supabase da permiso a
-- anon y authenticated por defecto, asi que hay que quitarlo a mano. El
-- control de roles permite usar el archivo en un PostgreSQL sin Supabase.
do $$
declare
  v_funcion text;
  v_rol     text;
begin
  foreach v_funcion in array array[
    'public.crear_pedido(uuid, uuid, integer, numeric, numeric, jsonb)',
    'public.cancelar_pedido(integer)',
    'public.facturar_pedido(integer, text, text)'
  ] loop
    execute format('revoke all on function %s from public', v_funcion);
    foreach v_rol in array array['anon', 'authenticated'] loop
      if exists (select 1 from pg_roles where rolname = v_rol) then
        execute format('revoke all on function %s from %I', v_funcion, v_rol);
      end if;
    end loop;
    if exists (select 1 from pg_roles where rolname = 'service_role') then
      execute format('grant execute on function %s to service_role', v_funcion);
    end if;
  end loop;
end $$;

-- ------------------------------------------------------------
-- Acceso con la clave publica de Supabase
-- ------------------------------------------------------------
-- RLS sin politicas: con la clave publica (anon o authenticated) no se puede
-- leer ni escribir ninguna tabla. El backend usa la service_role key, que
-- ignora RLS, y el frontend solo habla con el backend.
alter table if exists public.usuarios       enable row level security;
alter table if exists public.categorias     enable row level security;
alter table if exists public.platos         enable row level security;
alter table if exists public.mesas          enable row level security;
alter table if exists public.pedidos        enable row level security;
alter table if exists public.pedido_items   enable row level security;
alter table if exists public.reservas       enable row level security;
alter table if exists public.proveedores    enable row level security;
alter table if exists public.inventario     enable row level security;
alter table if exists public.plato_insumos  enable row level security;
alter table if exists public.facturas       enable row level security;
alter table if exists public.auditoria      enable row level security;

-- Las vistas leen con los permisos de su dueño y se saltan RLS, asi que hay
-- que quitarles el acceso aparte
do $$
declare
  v_vista text;
  v_rol   text;
begin
  foreach v_vista in array array['v_alertas_stock', 'v_ventas_diarias', 'v_platos_mas_vendidos'] loop
    foreach v_rol in array array['anon', 'authenticated'] loop
      if to_regclass('public.' || v_vista) is not null
        and exists (select 1 from pg_roles where rolname = v_rol) then
        execute format('revoke all on public.%I from %I', v_vista, v_rol);
      end if;
    end loop;
  end loop;
end $$;

commit;

-- Avisa a la API de Supabase para que reconozca las funciones nuevas
notify pgrst, 'reload schema';
