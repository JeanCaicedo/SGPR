# RESTAURANTESGPR — SGPR

Sistema de Gestión y Pedido de Restaurante (SGPR) construido a partir de la ficha de documentación **FD-SGPR-001**.

Implementa los módulos definidos en el PDF:
- Autenticación con JWT + bcrypt y control por roles (`cliente`, `mesero`, `administrador`).
- Menú interactivo con categorías, fotos, precios y disponibilidad.
- Creación, modificación y cancelación de pedidos (con cálculo de IVA y propina).
- Reservas de mesa con validación de disponibilidad por fecha/hora.
- Gestión de mesas (libre / ocupada / reservada / en limpieza).
- Inventario en tiempo real con alertas de stock bajo y receta plato→insumos.
- Facturación electrónica básica (número de factura + total + método de pago).
- Reportes: ventas diarias, top platos vendidos, alertas de stock.
- Auditoría: log de accesos y transacciones.

## Stack

| Capa        | Tecnología                                      |
|-------------|-------------------------------------------------|
| Frontend    | React 18 + Vite + React Router + Axios          |
| Backend     | Node.js + Express + Zod + Helmet + Rate-limit   |
| Base datos  | **Supabase** (PostgreSQL)                       |
| Auth        | JWT + bcryptjs                                  |
| Despliegue  | **Render** (`render.yaml` incluido)             |

> El PDF originalmente proponía MySQL + AWS/DigitalOcean. En este proyecto se reemplazaron por **Supabase + Render** según el requerimiento del equipo.

## Estructura

```
RESTAURANTESGPR/
├── backend/             # API REST (Express)
│   ├── src/
│   │   ├── config/      # cliente Supabase
│   │   ├── controllers/ # auth, menu, pedidos, reservas, mesas, inventario, ...
│   │   ├── middleware/  # auth (JWT), audit
│   │   ├── routes/      # routers Express por recurso
│   │   ├── utils/       # jwt, seed
│   │   └── server.js
│   └── package.json
├── frontend/            # SPA React (Vite)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── cliente/ # Menu, Mis pedidos, Reservas
│   │   │   ├── mesero/  # Mesas, Comanda, Pedidos
│   │   │   └── admin/   # Dashboard, Menu, Inventario, Proveedores, Empleados, Reportes
│   │   ├── components/  # Navbar, ProtectedRoute
│   │   ├── context/     # AuthContext (JWT en localStorage)
│   │   └── services/    # axios api.js
│   └── package.json
├── database/
│   └── schema.sql       # Esquema PostgreSQL + vistas + seeds
└── render.yaml          # Despliegue Render (backend + frontend)
```

## Puesta en marcha (local)

### 1. Crear proyecto Supabase y aplicar el esquema

1. Crear un proyecto en https://supabase.com.
2. En el **SQL Editor** pegar y ejecutar el contenido de [database/schema.sql](database/schema.sql).
3. En *Project Settings → API* copiar:
   - `Project URL` → `SUPABASE_URL`
   - `service_role key` → `SUPABASE_SERVICE_ROLE_KEY` (¡no expongas esta clave al frontend!)

### 2. Backend

```bash
cd backend
cp .env.example .env
# editar .env con SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y un JWT_SECRET largo
npm install
npm run seed     # crea admin@sgpr.com / admin123 y platos de ejemplo
npm run dev      # http://localhost:4000
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env
# VITE_API_URL=http://localhost:4000/api
npm install
npm run dev      # http://localhost:5173
```

### Credenciales por defecto

| Rol            | Email             | Contraseña |
|----------------|-------------------|------------|
| Administrador  | `admin@sgpr.com`  | `admin123` |

Los clientes se autoregistran en `/register`. Meseros y otros administradores se crean desde el panel `/admin/empleados`.

## Despliegue en Render

Este repositorio incluye [`render.yaml`](render.yaml) listo para hacer **Blueprint deploy**:

1. Sube el código a GitHub.
2. En Render → **New → Blueprint**, conecta el repo. Render detecta el `render.yaml` y crea dos servicios:
   - `sgpr-backend` (Node web service).
   - `sgpr-frontend` (Static site).
3. En `sgpr-backend` configura las variables sensibles que no se sincronizan:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. (Opcional) Ajusta `CORS_ORIGIN` y `VITE_API_URL` a los dominios reales que Render asigne.
5. Ejecuta el `schema.sql` en Supabase. Lanza el `seed` (puedes correr `node src/utils/seed.js` localmente apuntando a la base de producción para inicializar el admin).

## API REST — endpoints principales

| Método | Ruta                              | Roles                       |
|--------|-----------------------------------|-----------------------------|
| POST   | `/api/auth/register`              | público (rol cliente)       |
| POST   | `/api/auth/login`                 | público                     |
| GET    | `/api/auth/me`                    | autenticado                 |
| GET    | `/api/menu/platos`                | público                     |
| POST   | `/api/menu/platos`                | administrador               |
| GET    | `/api/pedidos`                    | autenticado                 |
| POST   | `/api/pedidos`                    | autenticado                 |
| PATCH  | `/api/pedidos/:id/estado`         | mesero, administrador       |
| POST   | `/api/pedidos/:id/facturar`       | mesero, administrador       |
| GET    | `/api/reservas/disponibilidad`    | autenticado                 |
| POST   | `/api/reservas`                   | autenticado                 |
| GET    | `/api/mesas`                      | público                     |
| PATCH  | `/api/mesas/:id/estado`           | mesero, administrador       |
| GET    | `/api/inventario`                 | mesero, administrador       |
| GET    | `/api/inventario/alertas`         | mesero, administrador       |
| GET    | `/api/reportes/resumen`           | administrador               |
| GET    | `/api/reportes/ventas-diarias`    | administrador               |
| GET    | `/api/reportes/platos-mas-vendidos` | administrador             |
| GET    | `/api/usuarios`                   | administrador               |

## Mapeo con la ficha PDF

| Sección PDF                                       | Implementación                                             |
|---------------------------------------------------|------------------------------------------------------------|
| 3 — Objetivos específicos                         | Endpoints `pedidos`, `reservas`, `mesas`, `inventario`, `facturas`, `reportes` |
| 5 — Actores (cliente / mesero / administrador)    | Roles + rutas protegidas (`ProtectedRoute`, `requireRole`) |
| 6 — Entradas / procesos / salidas                 | Controladores `pedidos.controller.js` (cálculo IVA/propina + factura + comanda) |
| 7 — Requerimientos funcionales                    | Cubiertos en backend + frontend                            |
| 7 — No funcionales (cifrado, roles, backups)      | bcrypt + JWT + Helmet + rate-limit; backups vía Supabase   |
| 9 — Seguridad (Ley 1581 / 2012, auditoría)        | Tabla `auditoria` + log de accesos y transacciones         |
| 10 — Diagrama de flujo general                    | Flujo: login → rol → pedido/reserva/admin → factura/notif. |

## Variables de entorno — referencia rápida

### Backend (`backend/.env`)
```
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
JWT_SECRET=...
JWT_EXPIRES_IN=8h
PORT=4000
CORS_ORIGIN=http://localhost:5173
IVA_PORCENTAJE=0.08
```

### Frontend (`frontend/.env`)
```
VITE_API_URL=http://localhost:4000/api
```

## Próximos pasos sugeridos

- Integración real de pasarela de pagos (Wompi / PayU) — endpoint `pedidos/:id/facturar` ya prepara la factura.
- Integración con proveedor DIAN para facturación electrónica firmada.
- Driver ESC/POS para impresión real de comandas en cocina.
- App móvil nativa (mencionada como mejora futura en el PDF).
- Notificaciones push con Firebase Cloud Messaging.

## Autores

Jaime Pava · Omar Altamiranda · Jean Carlos Julio · Juan Gómez · David Pérez
Curso: Administración de Sistemas de Información — Semestre VIII
Docente: Janer E. Pava
