# SGPR — Sistema de Gestión y Pedidos de Restaurante

Aplicación fullstack para administrar un restaurante: menú, pedidos, mesas, reservas, inventario con recetas, proveedores, empleados y reportes de ventas. Maneja tres roles con vistas propias: **cliente**, **mesero** y **administrador**.

Proyecto académico en equipo, en desarrollo. Yo, Jean Caicedo, hice casi todo.

| Plano del salón | Pedidos activos |
|---|---|
| ![Plano del salón por zonas, con el estado de cada mesa y la cuenta de la mesa elegida](docs/capturas/mesas.png) | ![Pedidos como tiquetes, separados en abiertos, en cocina y por cobrar](docs/capturas/pedidos.png) |
| **Menú público** | **Resumen del administrador** |
| ![Menú público con los platos por categoría, cada uno con su dibujo](docs/capturas/menu.png) | ![Ventas de hoy y por día, insumos por reponer y platos más vendidos](docs/capturas/dashboard.png) |

Las capturas usan datos de ejemplo: los platos, las personas y las ventas son inventados.

## Demo

**[sgpr-frontend.onrender.com](https://sgpr-frontend.onrender.com)**: pulsa «Entrar a la demo» y elige administrador, mesero o cliente. No hace falta registrarse. La primera carga puede tardar cerca de un minuto, porque el servidor gratuito se duerme cuando nadie lo usa.

La demo usa el mismo código, con estas diferencias:

- La base no es Supabase, sino PostgreSQL en memoria ([PGlite](https://pglite.dev)) con el mismo `schema.sql`. Los datos son inventados y vuelven al principio cada 2 horas y cada vez que el servidor se duerme.
- No hay registro de clientes ni fotos por enlace. Las tres cuentas de entrada no se pueden cambiar. Los platos, insumos y proveedores de ejemplo no se pueden eliminar, y de ellos solo se cambia lo que permite la interfaz: si el plato está en la carta y las existencias.
- Las existencias agotadas se reponen cada 15 minutos, para que siempre se pueda pedir.
- Cada visitante puede hacer hasta 120 cambios cada 15 minutos.

Para verla en tu equipo, sin Supabase, usa dos terminales desde la raíz del repositorio:

```bash
cd backend && npm install && DEMO=true JWT_SECRET=local npm start    # http://localhost:4000
cd frontend && npm install && VITE_DEMO=true npm run dev             # http://localhost:5173
```

## Stack

| Capa | Tecnología |
|---|---|
| Backend | Node.js 18+, Express, Zod, JWT, bcrypt, Helmet, rate-limit |
| Base de datos | PostgreSQL (Supabase; en la demo, PGlite) |
| Frontend | React 18, Vite 5, React Router 6, Axios |

## Estructura

```
SGPR/
├── backend/    # API REST (Express + Supabase)
├── frontend/   # SPA (React + Vite)
└── database/   # schema.sql (tablas, índices, vistas y funciones) y migraciones/
```

## Puesta en marcha

### 1. Base de datos (Supabase)

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Abre el **SQL Editor** y ejecuta el contenido completo de [`database/schema.sql`](database/schema.sql).
3. Copia la URL del proyecto y la **service role key** (Settings → API).

> Si tu base se creó con una versión anterior de `schema.sql`, ejecuta en su lugar [`database/migraciones/001-pedidos-y-reservas.sql`](database/migraciones/001-pedidos-y-reservas.sql) **antes** de desplegar el backend. Se puede repetir y no borra datos; si ya ejecutaste una versión anterior de ese archivo, vuelve a pegarlo completo.

> Las tablas tienen RLS activo y sin políticas: solo se accede con la service role key, que usa únicamente el backend.

### 2. Backend

```bash
cd backend
cp .env.example .env   # completa SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, JWT_SECRET y ADMIN_PASSWORD
npm install
npm run seed           # crea admin, categorías, mesas, platos, insumos y recetas
npm run dev            # http://localhost:4000
```

> El seed crea el usuario administrador `admin@sgpr.com` con la contraseña que pongas en `ADMIN_PASSWORD` (mínimo 12 caracteres). Si esa variable falta, el seed no se ejecuta. Si el administrador ya existe, no le cambia la contraseña.

### 3. Frontend

```bash
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:4000/api
npm install
npm run dev            # http://localhost:5173
```

## Roles y funcionalidades

| Rol | Puede |
|---|---|
| **Cliente** | Pedir con carrito, ver sus pedidos, reservar mesa y cancelar sus reservas |
| **Mesero** | Ver el plano del salón por zonas y cambiar el estado de cada mesa, tomar comandas por mesa, cambiar estado de pedidos, facturar |
| **Administrador** | Resumen y reportes. Crear, activar/desactivar y eliminar platos; crear categorías; crear insumos, ajustar su stock y eliminarlos; crear y eliminar proveedores; crear y desactivar usuarios |

El menú público se ve sin iniciar sesión. El registro de clientes está en `/register`, pero la página de inicio no lo enlaza: la interfaz pública está pensada para el personal. Editar los demás datos de platos, insumos, proveedores y usuarios solo se puede por la API.

## API (resumen)

Base: `/api` — autenticación con `Authorization: Bearer <token>`.

| Módulo | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Menú | `GET /menu/categorias`, `GET /menu/platos`, `POST/PUT/DELETE /menu/platos` (admin), `POST /menu/categorias` (admin) |
| Pedidos | `GET /pedidos`, `GET /pedidos/:id`, `POST /pedidos`, `PATCH /pedidos/:id/estado`, `POST /pedidos/:id/facturar` |
| Reservas | `GET /reservas/disponibilidad`, `GET/POST /reservas`, `PATCH /reservas/:id/cancelar` |
| Mesas | `GET /mesas`, `POST /mesas` (admin), `PATCH /mesas/:id/estado` (mesero/admin) |
| Inventario | `GET /inventario`, `GET /inventario/alertas`, `POST/PUT/DELETE` (admin) |
| Proveedores | CRUD completo (admin) |
| Usuarios | CRUD + desactivación (admin) |
| Reportes | `GET /reportes/resumen`, `/reportes/ventas-diarias`, `/reportes/platos-mas-vendidos` (admin) |

## Interfaz

- Un plato sin foto se muestra con un dibujo SVG que sale de su nombre o, si no dice nada, de su categoría.
- El estado de una mesa se distingue por la palabra, el icono y la trama, no solo por el color.
- La tipografía es [Asap](https://github.com/Omnibus-Type/Asap), servida desde el propio sitio con licencia OFL ([`OFL.txt`](frontend/src/assets/fuente/OFL.txt)).

## Detalles de negocio

- Al crear un pedido se **descuenta el inventario** según la receta de cada plato (`plato_insumos`); si no hay stock suficiente responde `409`. Todo ocurre en una función de PostgreSQL (`crear_pedido`), así que un pedido rechazado no descuenta nada.
- Las recetas solo se cargan con el seed o por SQL: un plato creado desde la aplicación no tiene receta y no descuenta inventario.
- Un pedido avanza `abierto` → `en_cocina` → `servido` → `pagado`, y a `pagado` solo se llega facturando. Cancelar devuelve los insumos si el pedido aún no se sirvió.
- Cada reserva ocupa la mesa **2 horas**; la base rechaza dos reservas activas que se crucen en la misma mesa.
- Un cliente solo ve y cancela lo suyo. Desactivar a un usuario o cambiarle el rol tiene efecto en su siguiente petición.
- El total se calcula en el backend: `subtotal + IVA (IVA_PORCENTAJE) + propina`.
- Facturar un pedido genera un registro en `facturas` y pasa la mesa a `en_limpieza` si no le quedan otros pedidos activos.
- Los ingresos, los pedidos y los cambios en usuarios, menú e inventario quedan registrados en la tabla `auditoria`.
- Los reportes usan las vistas `v_ventas_diarias`, `v_platos_mas_vendidos` y `v_alertas_stock`.

## Variables de entorno

Backend (`backend/.env`):

```env
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sb_secret_xxxx
JWT_SECRET=una-cadena-larga-y-aleatoria   # obligatorio, la API no arranca sin él
JWT_EXPIRES_IN=8h
PORT=4000
CORS_ORIGIN=http://localhost:5173
TRUST_PROXY=1                            # proxies que hay delante de la API
ADMIN_PASSWORD=                          # obligatoria solo para `npm run seed`
IVA_PORCENTAJE=0.08
PROPINA_SUGERIDA=0.10
DEMO=false                               # true: base en memoria con datos inventados, sin Supabase
```

Frontend (`frontend/.env`):

```env
VITE_API_URL=http://localhost:4000/api
VITE_DEMO=false                          # true: botones de entrada y avisos de la demo
```

## Tests

```bash
npm test --prefix backend
npm test --prefix frontend
```

Los del backend usan el runner de Node y una base PostgreSQL en memoria (PGlite) con el `schema.sql` real, así que no necesitan Supabase. Cubren las funciones SQL, la migración, los permisos por rol, el inventario, las reservas y los límites de la demo. Los del frontend solo cubren el formato de dinero y fechas, los mensajes de error, la elección del dibujo de cada plato y la espera a que la API despierte; las pantallas no tienen tests.

## Pendientes / ideas futuras

- Pantalla para editar platos y sus recetas
- Paginación en listados grandes
- Subida de imágenes de platos a Supabase Storage
- Notificaciones en tiempo real (hoy el frontend hace polling cada 8s)
