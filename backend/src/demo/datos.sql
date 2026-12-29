-- Datos inventados de la demo. Las fechas son relativas al día de Colombia en
-- que se cargan. Las tres cuentas de entrada las crea index.js.

-- Sin una clave válida: nadie puede entrar con estos usuarios
insert into usuarios (id, nombre, email, password_hash, rol, creado_en) values
  ('00000000-0000-4000-8000-000000000011', 'Wilmer',  'wilmer@demo.example',  '!', 'mesero',  now() - interval '90 days'),
  ('00000000-0000-4000-8000-000000000012', 'Nohora',  'nohora@demo.example',  '!', 'cliente', now() - interval '40 days'),
  ('00000000-0000-4000-8000-000000000013', 'Edilson', 'edilson@demo.example', '!', 'cliente', now() - interval '21 days');

insert into categorias (nombre) values
  ('Entradas'), ('Sopas'), ('Platos principales'), ('Bebidas'), ('Postres');

insert into platos (categoria_id, nombre, descripcion, precio, disponible) values
  (1, 'Empanadas de carne',    'Tres unidades con ají de la casa',             9500, true),
  (1, 'Patacones con hogao',   'Cuatro patacones y hogao de tomate criollo',  11000, true),
  (1, 'Carimañolas de queso',  'Yuca frita rellena de queso costeño',         10500, true),
  (2, 'Mote de queso',         'Ñame y queso costeño, con suero',             21000, true),
  (2, 'Sancocho de costilla',  'Con yuca, plátano y mazorca',                 26000, true),
  (3, 'Arroz de lisa',         'Con suero, aguacate y bollo de yuca',         28000, true),
  (3, 'Mojarra frita',         'Con patacones, arroz con coco y ensalada',    34000, true),
  (3, 'Bandeja paisa',         'Fríjoles, arroz, carne, chicharrón, huevo y aguacate', 36000, true),
  (3, 'Posta negra',           'En salsa de panela, con arroz con coco',      35000, true),
  (3, 'Pechuga a la plancha',  'Con papas y ensalada',                        27000, true),
  (4, 'Limonada de coco',      'Vaso de 400 ml',                               9000, true),
  (4, 'Jugo de corozo',        'Vaso de 400 ml, en agua',                      7500, true),
  (4, 'Jugo de mango',         'Vaso de 400 ml, en agua o en leche',           7500, true),
  (4, 'Café campesino',        'Con panela y canela',                          4500, true),
  (5, 'Tres leches',           'Porción individual',                          11000, true),
  (5, 'Enyucado con coco',     'Con queso y anís',                             9000, true),
  (3, 'Arroz con camarón',     'Con camarones salteados y ají dulce',         38000, false);

-- Zonas del salón: en el plano se ven en este orden
insert into mesas (numero, capacidad, ubicacion, estado) values
  (1, 2, 'Salón principal', 'libre'),   (2, 2, 'Salón principal', 'en_limpieza'),
  (3, 4, 'Salón principal', 'libre'),   (4, 4, 'Salón principal', 'libre'),
  (5, 6, 'Salón principal', 'libre'),   (6, 4, 'Salón principal', 'libre'),
  (7, 4, 'Salón principal', 'libre'),   (8, 6, 'Salón principal', 'libre'),
  (9, 2, 'Terraza', 'libre'),           (10, 4, 'Terraza', 'libre'),
  (11, 4, 'Terraza', 'en_limpieza'),    (12, 2, 'Terraza', 'libre'),
  (13, 6, 'Terraza', 'reservada'),
  (14, 2, 'Barra', 'libre'),            (15, 2, 'Barra', 'libre'),
  (16, 2, 'Barra', 'libre'),
  (17, 10, 'Salón privado', 'libre'),   (18, 8, 'Salón privado', 'reservada');

insert into proveedores (nombre, contacto, telefono, email) values
  ('Pescadería Bocas',            'Adalberto', '300 000 0001', 'pedidos@pescaderia.example'),
  ('Lácteos Ejemplo',             'Marlene',   '300 000 0002', 'ventas@lacteos.example'),
  ('Frutas y Verduras La Ceiba',  'Rosmery',   '300 000 0003', 'pedidos@laceiba.example'),
  ('Distribuidora El Puerto',     'Hernando',  '300 000 0004', 'ventas@elpuerto.example');

-- Los pedidos activos del final descuentan de estas existencias
insert into inventario (nombre, unidad, stock, stock_minimo, proveedor_id) values
  ('Carne de res',     'kg',  24,   6,  4),
  ('Pechuga de pollo', 'kg',  18,   5,  4),
  ('Costilla de res',  'kg',  16,   4,  4),
  ('Mojarra',          'und', 13,  10,  1),
  ('Lisa',             'kg',  14,   3,  1),
  ('Camarón',          'kg',   0,   3,  1),
  ('Queso costeño',    'kg',   4,   5,  2),
  ('Leche',            'l',   26,   8,  2),
  ('Huevos',           'und', 120, 30,  2),
  ('Limón',            'kg',   3,   3,  3),
  ('Coco',             'und', 44,   8,  3),
  ('Corozo',           'kg',  12,   3,  3),
  ('Mango',            'kg',  15,   4,  3),
  ('Plátano verde',    'und', 90,  20,  3),
  ('Yuca',             'kg',  22,   5,  3),
  ('Arroz',            'kg',  45,  10,  4),
  ('Fríjol',           'kg',  14,   4,  4),
  ('Harina de maíz',   'kg',  16,   4,  4),
  ('Café',             'kg',   5,   1,  4);

insert into plato_insumos (plato_id, inventario_id, cantidad)
select p.id, i.id, r.cantidad
from (values
  ('Empanadas de carne', 'Carne de res', 0.12), ('Empanadas de carne', 'Harina de maíz', 0.15),
  ('Patacones con hogao', 'Plátano verde', 2),
  ('Carimañolas de queso', 'Yuca', 0.3), ('Carimañolas de queso', 'Queso costeño', 0.08),
  ('Mote de queso', 'Queso costeño', 0.12),
  ('Sancocho de costilla', 'Costilla de res', 0.35), ('Sancocho de costilla', 'Yuca', 0.2),
  ('Arroz de lisa', 'Lisa', 0.25), ('Arroz de lisa', 'Arroz', 0.18),
  ('Mojarra frita', 'Mojarra', 1), ('Mojarra frita', 'Arroz', 0.12), ('Mojarra frita', 'Plátano verde', 1),
  ('Bandeja paisa', 'Carne de res', 0.2), ('Bandeja paisa', 'Fríjol', 0.15), ('Bandeja paisa', 'Huevos', 1),
  ('Posta negra', 'Carne de res', 0.25), ('Posta negra', 'Arroz', 0.12),
  ('Pechuga a la plancha', 'Pechuga de pollo', 0.25),
  ('Limonada de coco', 'Limón', 0.05), ('Limonada de coco', 'Coco', 0.5),
  ('Jugo de corozo', 'Corozo', 0.15), ('Jugo de mango', 'Mango', 0.2),
  ('Café campesino', 'Café', 0.015),
  ('Tres leches', 'Leche', 0.25), ('Enyucado con coco', 'Yuca', 0.2), ('Enyucado con coco', 'Coco', 0.25),
  ('Arroz con camarón', 'Camarón', 0.2), ('Arroz con camarón', 'Arroz', 0.18)
) as r(plato, insumo, cantidad)
join platos p on p.nombre = r.plato
join inventario i on i.nombre = r.insumo;

-- Ventas de los últimos 30 días, con más pedidos de viernes a domingo. Los de hoy
-- se reparten entre la medianoche y ahora, para que siempre haya ventas de hoy.
insert into pedidos (cliente_id, mesero_id, mesa_id, estado, metodo_pago, creado_en, actualizado_en)
select
  case when n = 3 and d % 6 = 1 then '00000000-0000-4000-8000-000000000003'::uuid end,
  case when n % 3 = 0 then '00000000-0000-4000-8000-000000000011'::uuid
       else '00000000-0000-4000-8000-000000000002'::uuid end,
  (d * 5 + n * 7) % 18 + 1,
  'pagado',
  (array['efectivo', 'efectivo', 'tarjeta', 'transferencia'])[(d + n) % 4 + 1],
  momento, momento
from (
  select d, n, case
      when d = 0 then inicio + (now() - inicio) * n / (cuantos + 1)
      else inicio + interval '11 hours 30 minutes' + interval '10 hours' * n / (cuantos + 1)
    end as momento
  from (
    select d, (hoy - d)::timestamp at time zone 'America/Bogota' as inicio,
      10 + d * 7 % 5 + case when extract(isodow from hoy - d) >= 5 then 9 else 0 end as cuantos
    from generate_series(0, 29) d, (select (now() at time zone 'America/Bogota')::date as hoy) f
  ) dias, generate_series(1, cuantos) n
) ventas
order by momento;

-- El arreglo repite los platos que más se venden
insert into pedido_items (pedido_id, plato_id, cantidad, precio_unit)
select v.id, p.id, v.cantidad, p.precio
from (
  select o.id, (array[11,6,12,7,2,11,13,6,8,1,15,4,11,5,9,3,10,12,14,16,6,7])[(o.id * 7 + k * 5) % 22 + 1] as plato_id,
    sum(1 + (o.id + k * o.id / 3) % 3)::int as cantidad
  from pedidos o, generate_series(1, 2 + o.id % 3) k
  group by 1, 2
) v
join platos p on p.id = v.plato_id
order by v.id, p.id;

update pedidos o
set subtotal = s.subtotal, impuesto = round(s.subtotal * 0.08, 2), total = s.subtotal + round(s.subtotal * 0.08, 2)
from (select pedido_id, sum(cantidad * precio_unit) as subtotal from pedido_items group by pedido_id) s
where s.pedido_id = o.id;

insert into facturas (pedido_id, numero, total, creado_en)
select id, 'F-' || 1000 + id, total, creado_en from pedidos order by id;

-- Pedidos de ahora: pasan por crear_pedido para que descuenten insumos y ocupen la mesa
do $$
declare
  a record;
  v_id integer;
begin
  for a in select * from (values
    (3,    'servido',   58, '[{"plato_id":7,"cantidad":2},{"plato_id":11,"cantidad":2},{"plato_id":15,"cantidad":1}]'),
    (5,    'servido',   49, '[{"plato_id":8,"cantidad":2},{"plato_id":9,"cantidad":1,"notas":"Término medio"},{"plato_id":12,"cantidad":3},{"plato_id":16,"cantidad":2}]'),
    (12,   'servido',   36, '[{"plato_id":6,"cantidad":1},{"plato_id":12,"cantidad":1}]'),
    (17,   'en_cocina', 27, '[{"plato_id":1,"cantidad":2},{"plato_id":7,"cantidad":3,"notas":"Una sin ensalada"},{"plato_id":10,"cantidad":1},{"plato_id":11,"cantidad":4}]'),
    (10,   'en_cocina', 19, '[{"plato_id":5,"cantidad":2},{"plato_id":2,"cantidad":1},{"plato_id":12,"cantidad":2}]'),
    (7,    'en_cocina', 12, '[{"plato_id":6,"cantidad":2},{"plato_id":3,"cantidad":1},{"plato_id":13,"cantidad":2}]'),
    (15,   'en_cocina',  8, '[{"plato_id":14,"cantidad":1},{"plato_id":16,"cantidad":1}]'),
    (4,    'abierto',    4, '[{"plato_id":4,"cantidad":1},{"plato_id":8,"cantidad":1,"notas":"Huevo bien cocido"},{"plato_id":11,"cantidad":2}]'),
    (null, 'abierto',    2, '[{"plato_id":6,"cantidad":2},{"plato_id":12,"cantidad":2}]')
  ) as t(mesa, estado, minutos, items) order by minutos desc
  loop
    v_id := (crear_pedido(
      case when a.mesa is null then '00000000-0000-4000-8000-000000000003'::uuid end,
      case when a.mesa is not null then '00000000-0000-4000-8000-000000000002'::uuid end,
      a.mesa, 0, 0.08, a.items::jsonb) ->> 'id')::integer;
    update pedidos set estado = a.estado, creado_en = now() - make_interval(mins => a.minutos) where id = v_id;
  end loop;
end $$;

insert into reservas (mesa_id, cliente_id, fecha, hora, personas, notas, estado)
select r.mesa_id, r.cliente_id::uuid, (now() at time zone 'America/Bogota')::date + r.dias, r.hora::time, r.personas, r.notas, r.estado
from (values
  (13, '00000000-0000-4000-8000-000000000012', 0, '19:00', 5, 'Cumpleaños',  'confirmada'),
  (18, '00000000-0000-4000-8000-000000000013', 0, '20:00', 8, null,          'confirmada'),
  (9,  '00000000-0000-4000-8000-000000000003', 1, '19:30', 2, null,          'confirmada'),
  (5,  '00000000-0000-4000-8000-000000000012', 2, '12:30', 6, null,          'confirmada'),
  (17, '00000000-0000-4000-8000-000000000013', 4, '13:00', 10, 'Almuerzo de grado', 'confirmada'),
  (10, '00000000-0000-4000-8000-000000000003', 3, '20:00', 4, null,          'cancelada'),
  (6,  '00000000-0000-4000-8000-000000000003', -6, '19:00', 3, null,         'confirmada')
) as r(mesa_id, cliente_id, dias, hora, personas, notas, estado);
