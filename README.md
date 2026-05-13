# RESTAURANTESGPR — SGPR

Sistema de Gestión y Pedido de Restaurante (SGPR).

Aplicación web que automatiza e integra los procesos de atención, pedido, cocina y cobro de un restaurante: registro de clientes y personal, menú interactivo, toma de comandas, gestión de mesas y reservas, control de inventario en tiempo real, facturación y reportes para el administrador.

## Módulos

- **Autenticación y roles** (`cliente`, `mesero`, `administrador`) con JWT + bcrypt.
- **Página pública del menú** accesible sin iniciar sesión.
- **Pedidos**: creación, modificación y cancelación. Cálculo automático de IVA y propina. Descuento de insumos en inventario según la receta de cada plato.
- **Reservas de mesas** con validación de disponibilidad por fecha y hora.
- **Gestión de mesas** con estados: libre, ocupada, reservada, en limpieza.
- **Inventario** con stock, stock mínimo, proveedores y alertas automáticas de stock bajo.
- **Facturación electrónica** (número de factura, total y método de pago).
- **Reportes**: ventas diarias, top platos vendidos, alertas de stock, KPIs operativos.
- **Auditoría**: log de accesos y transacciones financieras.

## Stack

| Capa        | Tecnología                                      |
|-------------|-------------------------------------------------|
| Frontend    | React 18 + Vite + React Router + Axios          |
| Backend     | Node.js + Express + Zod + Helmet + Rate-limit   |
| Base datos  | Supabase (PostgreSQL)                           |
| Auth        | JWT + bcryptjs                                  |
| Despliegue  | Render (Blueprint con `render.yaml`)            |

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
│   │   │   ├── PublicHome.jsx  # menú público sin login
│   │   │   ├── cliente/        # Menu, Mis pedidos, Reservas
│   │   │   ├── mesero/         # Mesas, Comanda, Pedidos
│   │   │   └── admin/          # Dashboard, Menu, Inventario, Proveedores, Empleados, Reportes
│   │   ├── components/  # Navbar, ProtectedRoute
│   │   ├── context/     # AuthContext
│   │   └── services/    # axios api.js
│   └── package.json
├── database/
│   └── schema.sql       # Esquema PostgreSQL + vistas + seeds
└── render.yaml          # Despliegue Render (backend + frontend)
```

## Puesta en marcha (local)

### 1. Base de datos

1. Crear un proyecto en https://supabase.com.
2. En el **SQL Editor** pegar y ejecutar el contenido de [`database/schema.sql`](database/schema.sql).
3. En *Project Settings → API Keys* copiar:
   - `Project URL` → `SUPABASE_URL`.
   - **Secret key** (`sb_secret_...`) → `SUPABASE_SERVICE_ROLE_KEY`.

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

Los meseros y otros administradores se crean desde el panel `/admin/empleados`.

## Despliegue en Render

El repositorio incluye [`render.yaml`](render.yaml) para un Blueprint deploy:

1. Subir el código a GitHub.
2. En Render → **New → Blueprint** y conectar el repositorio. Render detecta el `render.yaml` y crea dos servicios:
   - `sgpr-backend` (Web Service / Node).
   - `sgpr-frontend` (Static Site).
3. En `sgpr-backend` configurar las variables que no se sincronizan automáticamente:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Tras el primer deploy, ajustar `CORS_ORIGIN` (backend) y `VITE_API_URL` (frontend) a los dominios reales que Render asigne.
5. Ejecutar `database/schema.sql` en Supabase y, opcionalmente, `npm run seed` apuntando a la base de producción para crear el administrador.

## API REST — endpoints principales

| Método | Ruta                                  | Roles                       |
|--------|---------------------------------------|-----------------------------|
| POST   | `/api/auth/register`                  | público                     |
| POST   | `/api/auth/login`                     | público                     |
| GET    | `/api/auth/me`                        | autenticado                 |
| GET    | `/api/menu/platos`                    | público                     |
| GET    | `/api/menu/categorias`                | público                     |
| POST   | `/api/menu/platos`                    | administrador               |
| PUT    | `/api/menu/platos/:id`                | administrador               |
| DELETE | `/api/menu/platos/:id`                | administrador               |
| GET    | `/api/pedidos`                        | autenticado                 |
| POST   | `/api/pedidos`                        | autenticado                 |
| PATCH  | `/api/pedidos/:id/estado`             | mesero, administrador       |
| POST   | `/api/pedidos/:id/facturar`           | mesero, administrador       |
| GET    | `/api/reservas`                       | autenticado                 |
| GET    | `/api/reservas/disponibilidad`        | autenticado                 |
| POST   | `/api/reservas`                       | autenticado                 |
| PATCH  | `/api/reservas/:id/cancelar`          | autenticado                 |
| GET    | `/api/mesas`                          | público                     |
| PATCH  | `/api/mesas/:id/estado`               | mesero, administrador       |
| GET    | `/api/inventario`                     | mesero, administrador       |
| GET    | `/api/inventario/alertas`             | mesero, administrador       |
| POST   | `/api/inventario`                     | administrador               |
| GET    | `/api/proveedores`                    | administrador               |
| GET    | `/api/reportes/resumen`               | administrador               |
| GET    | `/api/reportes/ventas-diarias`        | administrador               |
| GET    | `/api/reportes/platos-mas-vendidos`   | administrador               |
| GET    | `/api/usuarios`                       | administrador               |

## Variables de entorno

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

## Seguridad

- Contraseñas almacenadas con bcrypt.
- Sesiones mediante JWT con expiración configurable (`JWT_EXPIRES_IN`).
- Validación de entrada con Zod en todos los endpoints sensibles.
- Helmet + rate limiting en rutas de autenticación.
- CORS configurable por origen.
- Tabla `auditoria` registra accesos y transacciones financieras.
- La clave `service_role` de Supabase nunca se expone al frontend.

## Autores

Jaime Pava · Omar Altamiranda · Jean Carlos Julio · Juan Gómez · David Pérez
Curso: Administración de Sistemas de Información — Semestre VIII
Docente: Janer E. Pava
