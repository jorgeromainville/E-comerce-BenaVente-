# BenaVente

Tienda online de ropa funcional peruana, **funcional de punta a punta**: catálogo con variantes reales (talla y color), carrito, cuenta de cliente, checkout con pago de prueba MockPay (sandbox), pedidos con seguimiento, panel administrativo por roles, punto de venta (POS) con caja e inventario con kárdex.

Precios base en **soles peruanos (PEN)** con equivalencia visible en **dólares (USD)**. MockPay es una pasarela sandbox: no se realizan cobros reales.

**Demo:** <https://benavente-pe.vercel.app> · **API:** <https://benavente-api.vercel.app/health> · **Swagger:** <https://benavente-api.vercel.app/api/docs>

> `benavente.vercel.app` pertenece a otra cuenta; la URL pública de esta tienda es `benavente-pe.vercel.app`.

## Capturas

| Tienda | Catálogo |
| --- | --- |
| ![Inicio de BenaVente](web/public/capturas/inicio.webp) | ![Catálogo con filtros](web/public/capturas/catalogo.webp) |
| **Panel · Resumen** | **Panel · Punto de venta** |
| ![Resumen del panel administrativo](web/public/capturas/panel-resumen.webp) | ![Punto de venta con caja y ticket](web/public/capturas/panel-pos.webp) |
| **Panel · Pedidos** | **Panel · Inventario** |
| ![Listado de pedidos del panel](web/public/capturas/panel-pedidos.webp) | ![Inventario y movimientos](web/public/capturas/panel-inventario.webp) |

## Funcionalidades

### Tienda pública
- **Inicio editorial** con campaña, categorías, destacados, beneficios y cierre.
- **Catálogo** `/tienda`: filtros por categoría, talla, rango de precio y orden; búsqueda y paginación.
- **Ficha de producto**: galería, selector de color y talla con stock real por variante, cantidad, precio en soles y dólares, relacionados, JSON-LD `Product`.
- **Carrito** persistente para invitados (`sessionId`) y para clientes autenticados; se fusiona al iniciar sesión y valida stock por variante.
- **Checkout**: recojo en tienda (gratis) o envío a domicilio (S/ 12, gratis desde S/ 150), direcciones guardadas, datos de contacto, notas y pago de prueba con MockPay.
- **Pedidos del cliente**: historial, detalle con línea de tiempo, pago pendiente desde la cuenta y cancelación con reposición de stock cuando el estado lo permite.
- **Cuenta**: perfil, direcciones y pedidos. Selector de moneda `S/ | US$` persistente.
- **SEO y accesibilidad**: metadatos por página, JSON-LD, sitemap, robots, foco visible, contraste AA y `prefers-reduced-motion`.

### Panel administrativo (`/admin`)
- **Resumen**: KPIs de ventas del día y del mes (soles y dólares), pedidos pendientes, stock bajo, gráfica de 7 días, pedidos por estado y últimos movimientos.
- **Pedidos**: tabla con filtros, detalle con línea de tiempo y acciones de cumplimiento (`PREPARING`, `SHIPPED` con código de seguimiento o recojo, `DELIVERED`, `COMPLETED`) y cancelación con motivo.
- **Punto de venta (POS)**: caja por terminal (abrir/cerrar, depósitos, retiros, gastos), búsqueda de productos, ticket, efectivo con vuelto o botón «Exacto», tarjeta, transferencia, descuento atómico de stock y últimas ventas.
- **Productos**: CRUD con categorías, imagen, precios, costo, destacado y variantes talla/color/SKU/stock (crear, editar, desactivar/reactivar).
- **Inventario**: stock bajo, kárdex por producto, movimientos filtrables por tipo/producto/fechas y ajustes por variante (compra, ajuste, devolución).
- **Usuarios** (solo `ADMIN`): alta, edición, activación/desactivación y filtros por rol y estado; no permite autodesactivarse.
- **Ajustes** (solo `ADMIN`): tipo de cambio, costo de envío, umbral de envío gratis, IGV, stock mínimo y datos de la tienda.

### Roles

| Rol | Acceso |
| --- | --- |
| `ADMIN` | Todo el panel: resumen, pedidos, POS, productos, inventario, usuarios y ajustes. |
| `CASHIER` | Resumen, pedidos y POS (solo opera su propia caja). |
| `WAREHOUSE` | Resumen, pedidos (preparar, enviar, entregar) e inventario. |
| `CUSTOMER` | Tienda, su cuenta, direcciones y pedidos. Sin acceso a `/admin`. |

Cada endpoint protegido valida JWT y rol en la API; la navegación del panel además se filtra en la interfaz.

## Stack

- **Web** (`web/`): React 18, TypeScript, Vite 8, Tailwind CSS 4, React Router 7. Sin librerías de UI externas.
- **API** (`api/`): NestJS 12, Prisma 7 con `@prisma/adapter-pg`, PostgreSQL en Neon, JWT con refresh tokens, Swagger.
- **Base de datos**: PostgreSQL (Neon) con migraciones y seed idempotente.
- **Despliegue**: dos proyectos de Vercel Hobby (`benavente` para `web/` y `benavente-api` para `api/`) y GitHub Actions para el reset semanal.
- **Tests**: `node --test` para lógica pura en la web y Vitest en la API.

## Estructura

```text
E-comerce-BenaVente-/
├─ api/                  NestJS + Prisma (REST, auth, pagos, POS, inventario)
│  ├─ prisma/            schema, migración, seed.ts, reset.ts
│  └─ src/               módulos por dominio y lógica pura testeada
├─ web/                  React + Vite + Tailwind
│  ├─ public/            imágenes de marca y capturas
│  └─ src/
│     ├─ components/     UI, layout, carrito, catálogo, pedidos y panel
│     ├─ logic/          lógica pura con tests (dinero, totales, validaciones, admin)
│     ├─ pages/          páginas públicas, cuenta y admin
│     └─ lib/            cliente HTTP y tipos
├─ design/               fuentes, SVG fuente y guía de marca
├─ .github/workflows/    reset-demo.yml (reset semanal y manual)
├─ AGENTS.md             reglas y trampas de dominio
├─ FASE.md               hoja de ruta por fases
└─ MEMORY.md             estado resumido entre sesiones
```

## Accesos de prueba

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Cliente | `cliente@benavente.pe` | `Cliente123!` |
| Vendedor (POS) | `vendedor@benavente.pe` | `Vendedor123!` |
| Almacén | `almacen@benavente.pe` | `Almacen123!` |
| Administrador | `admin@benavente.pe` | `Admin123!` |

En `/login` hay un recuadro «Accesos de prueba» con el ingreso rápido como cliente y las cuentas del equipo.

## Reglas de negocio clave

- **Moneda**: los precios se guardan en PEN. La configuración (`StoreSetting`) define `exchange_rate` (soles por dólar), `shipping_cost`, `free_shipping_threshold`, `tax_rate` y la moneda de cobro. La UI muestra ambos importes; en la web los cálculos se hacen en céntimos enteros y en la API con `Decimal(12, 2)`. Cada venta guarda su moneda y tipo de cambio.
- **IGV**: los precios de tienda incluyen 18 % de IGV; `taxTotal` es el IGV contenido por línea y no se suma otra vez.
- **Stock por variante**: el stock real vive en `ProductVariant` (`stock`, `reservedStock`, `minStock`, `isActive`). Las ventas y pagos aprobados descuentan stock de forma atómica; las cancelaciones elegibles reponen stock con un movimiento `RETURN` y un evento de estado. Todo movimiento queda en el kárdex.
- **Pedidos**: `PENDING_PAYMENT → PAID → PREPARING → SHIPPED → DELIVERED → COMPLETED`, con `CANCELLED`/`REFUNDED` como salidas. Cada transición registra un `SaleStatusEvent`.
- **MockPay (sandbox)**: la intención se crea en dólares (convirtiendo desde PEN si corresponde). El webhook público y el botón «Confirmar pago (sandbox)» son idempotentes: un pago aprobado descuenta stock una sola vez. El sandbox cobra en USD y no hace cobros reales.
- **POS**: cada venta pertenece a una sesión de caja abierta en el terminal (`POS-01` por defecto). El efectivo esperado se calcula con el fondo inicial, las ventas en efectivo y los movimientos de caja. `CASHIER` solo opera su caja; `ADMIN` puede operar sobre la caja abierta.

## Desarrollo local

Requisitos: Node.js 22+, pnpm y un PostgreSQL (o el proyecto Neon configurado en `api/.env`). Copia `api/.env.example` a `api/.env` y `web/.env.example` a `web/.env` y completa las variables.

```bash
# API (terminal 1)
cd api
pnpm install
pnpm prisma:generate
pnpm prisma:deploy
pnpm prisma:seed        # catálogo demo, usuarios base, settings y caja POS-01 abierta
pnpm start:dev          # http://localhost:3000 · Swagger en /api/docs

# Web (terminal 2)
cd web
pnpm install
pnpm dev                # http://localhost:5173
```

Verificación:

```bash
cd api && pnpm test && pnpm build
cd web && pnpm test && pnpm build     # pnpm test = node --test src/logic/*.test.ts
```

### Variables de entorno

**API (`api/.env`)**

| Variable | Uso |
| --- | --- |
| `NODE_ENV` | `development` o `production`. |
| `PORT` | Puerto local de la API (3000 por defecto). |
| `DATABASE_URL` | Conexión PostgreSQL en runtime (pooler de Neon en producción). |
| `DIRECT_URL` | Conexión directa para migraciones, seed y reset. |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | Firma y vigencia (segundos) del token de acceso. |
| `JWT_REFRESH_SECRET` / `JWT_REFRESH_EXPIRES_IN` | Firma y vigencia del refresh token. |
| `CORS_ORIGIN` | Orígenes permitidos separados por coma (admite `*` por comodín). |
| `WEB_URL` | URL pública de la web para redirecciones de MockPay. |
| `MOCKPAY_API_URL` | Base de la API MockPay sandbox. |
| `MOCKPAY_PUBLIC_KEY` / `MOCKPAY_SECRET_KEY` | Credenciales sandbox de MockPay. |

**Web (`web/.env`)**

| Variable | Uso |
| --- | --- |
| `VITE_API_URL` | URL base de la API (por defecto `http://localhost:3000`). En Vercel: `https://benavente-api.vercel.app`. |

Los secretos viven solo en `api/.env` local, en las variables de entorno de Vercel y en los secrets de GitHub Actions; nunca se commitean.

## Reset de datos demo

La tienda de demostración se limpia periódicamente sin perder el catálogo ni los usuarios base.

- **Script**: `api/prisma/reset.ts` (`pnpm prisma:reset`). Borra ventas, pedidos online, ítems, eventos de estado, pagos, movimientos de inventario y kárdex, cajas y movimientos de caja, carritos, audit logs y refresh tokens. Restaura el stock inicial de las variantes del catálogo demo, pone `reservedStock` en 0, recalcula el stock de cada producto y reabre la caja `POS-01` del vendedor con fondo de S/ 150. No borra usuarios base, categorías, productos ni direcciones.
- **Confirmación**: el script se niega a ejecutarse sin `--yes` o la variable `RESET_CONFIRM=RESET_BENAVENTE`.
- **GitHub Action**: `.github/workflows/reset-demo.yml` se ejecuta todos los lunes a las 08:00 UTC (03:00 en Lima) y también a demanda desde **Actions → Reset de datos demo → Run workflow** o con `gh workflow run reset-demo.yml`.
- **Secrets del repositorio**: `DATABASE_URL` y `DIRECT_URL` (mismos valores que en Vercel). Sin ellos la Action falla al conectar.

```bash
# Ejecución manual en local contra la base configurada en api/.env
cd api
pnpm prisma:reset --yes
```

## Despliegue

Ambos proyectos usan Vercel Hobby en el equipo `romainville` y se publican en producción con Vercel CLI (`vercel --prod` dentro de `api/` y `web/`, o indicando `--project benavente-api` / `--project benavente`):

| Proyecto Vercel | Carpeta de origen | URL de producción |
| --- | --- | --- |
| `benavente` | `web/` | <https://benavente-pe.vercel.app> |
| `benavente-api` | `api/` | <https://benavente-api.vercel.app> |

- `web/vercel.json`: framework Vite y rewrite SPA de `/(.*)` a `/index.html`.
- `api/vercel.json`: framework NestJS (la API corre como función serverless; sin procesos persistentes ni estado en memoria).
- Variables de producción: las de la API (`DATABASE_URL`, `DIRECT_URL`, secretos JWT, `CORS_ORIGIN`, `WEB_URL`, MockPay, `NODE_ENV=production`) y `VITE_API_URL` en la web.
- `CORS_ORIGIN` incluye `https://benavente-pe.vercel.app` y las previews `https://benavente-*.vercel.app`; `WEB_URL` apunta a `https://benavente-pe.vercel.app`.
- **Auto-deploy con Git (opcional, no activo):** los proyectos de Vercel no están vinculados al repositorio porque la GitHub App de Vercel no está instalada en la cuenta. Para activarlo: instalar la app en el repo, ejecutar `vercel git connect` en cada proyecto, fijar Production Branch `main` y Root Directory `web` / `api`. Mientras tanto, cada publicación se hace con Vercel CLI como se indica arriba.

## Documentación

- `AGENTS.md`: reglas de trabajo y trampas de dominio.
- `FASE.md`: hoja de ruta y criterios de cierre por fase.
- `MEMORY.md`: estado resumido entre sesiones.
- `design/MARCA.md` y `design/README.md`: identidad de marca, microcopy y créditos de assets.

## Créditos

Código y diseño de producto: Jorge Romainville. Las ilustraciones de catálogo y campaña son propias (SVG fuente en `design/svg/`, optimizadas en `web/public/images/`). Tipografías Bricolage Grotesque y DM Sans bajo licencia SIL Open Font License (`design/fonts/`). MockPay se usa únicamente en modo sandbox.
