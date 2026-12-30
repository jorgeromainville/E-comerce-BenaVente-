# FASE.md — Hoja de ruta de BenaVente

Plan de ejecución por fases. Marcar cada casilla solo cuando exista evidencia (test, build o verificación en navegador). El detalle de reglas está en `AGENTS.md`; el estado resumido, en `MEMORY.md`.

## Fase 0 — Fundación del repo (completada)
- [x] Repo nuevo clonado en `C:\Users\roman\Desktop\funval\E-comerce-BenaVente-` (`main`, remoto `origin`).
- [x] `AGENTS.md`, `MEMORY.md` y `FASE.md` con reglas, estado y hoja de ruta.
- [x] Skills en `.agents/skills/`: `dreamina-canvas-cli`, `scroll-world` y superpowers (15 skills + licencia). También instaladas en `C:\Users\roman\.agents\skills`.
- [x] Proyecto Neon propio `benavente` creado (Ohio) con `DATABASE_URL` pooled y `DIRECT_URL` directa en `api/.env`.
- [x] Claves de MockPay copiadas desde Render a `api/.env` (sandbox, sin exponerlas en git).
- [x] Primer commit y push a `origin/main` verificados (`5ddab74`).
- [x] Proyectos de Vercel creados en equipo `romainville`: `benavente` (web) y `benavente-api` (API), con variables de entorno cargadas.

## Fase 1 — Spike de riesgo y API base en Vercel (completada)
Objetivo: confirmar NestJS + Prisma 7 + Neon + MockPay + CORS funcionando en una función serverless de Vercel antes de construir la tienda.
- [x] Auditar la API copiada en `api/` y limpiar restos de Render (`render.yaml` eliminado, README/nombres POS actualizados, `.env.example` al día).
- [x] Adaptar Prisma 7 a Neon (pooled en runtime, directa en migraciones) y migrar el esquema a `benavente` (migración consolidada `20261216000000_init`).
- [x] Seed BenaVente en Neon, idempotente (re-ejecutado OK) y login contra la API local.
- [x] Handler serverless de NestJS para Vercel: `api/vercel.json` con `"framework": "nestjs"`; Vercel 2026 detecta `src/main.ts` y lo ejecuta como Vercel Function (sin `api/index.ts`); build con `prisma generate` (`postinstall`).
- [x] Probar `GET /health`, `/products`, login, Swagger y MockPay en `https://benavente-api.vercel.app` (smoke E2E 23/23 contra producción); CORS para `https://benavente-pe.vercel.app`, previews (`https://benavente-*.vercel.app`) y rechazo de orígenes externos.
- [x] Crear `web/` vacío compilable (React 18 + Vite + TS + Tailwind 4 + React Router, placeholder con estado de la API) y desplegar `benavente` en `https://benavente-pe.vercel.app`.
- [x] Prueba de fuego MockPay sandbox desde la API desplegada (intención USD 201, confirm idempotente, webhook duplicado y descuento de stock).
- [x] Plan B (Render free + ping): no fue necesario; NestJS desplegó nativo en Vercel con `vercel.json`.

## Fase 2 — Backend funcional de BenaVente (completada)
- [x] Esquema Prisma ampliado: `Role.WAREHOUSE`, `ProductVariant`, `ProductImage`, `Address`, `SaleStatusEvent`; en `Product`: `compareAtPrice`, `featured`; en `Sale`: `currency`, `exchangeRate`; en `SaleItem`: `variantId`; en `InventoryMovement`: `variantId`; settings nuevos (`exchange_rate`, `shipping_cost`, `free_shipping_threshold`).
- [x] Migración Prisma aplicada a Neon y seed BenaVente idempotente: 4 usuarios (admin, vendedor, almacén, cliente), 4 categorías, 12 productos con variantes talla/color, stock inicial, imágenes locales y settings.
- [x] Catálogo público: `GET /products` con filtros (categoría, talla, precio, búsqueda, orden), `GET /products/:slug` con variantes, imágenes y relacionados; categorías activas.
- [x] Carrito por variante: invitado (`sessionId`) y autenticado, fusión al login, validación de stock y precios.
- [x] Pedidos: creación online transaccional, `PICKUP`/`DELIVERY`, envío gratis desde umbral, `Sale.currency/exchangeRate`, `unitCost`/`taxRate` reales; `GET /orders/my`, detalle, cancelación con reposición de stock y `SaleStatusEvent`.
- [x] Pagos MockPay: intención en USD (conversión desde PEN si aplica), webhook idempotente, descuento atómico de stock por variante, botón sandbox de confirmación.
- [x] Direcciones del cliente: CRUD `/addresses` con dueño validado.
- [x] Settings: `GET /settings/public` y CRUD admin + `GET /settings/admin`; tipo de cambio, envío y umbral.
- [x] Inventario y kárdex por variante: stock bajo, movimientos, ajuste por rol `WAREHOUSE`/`ADMIN`.
- [x] Panel admin API: dashboard (ventas, pedidos pendientes, stock bajo), gestión de pedidos con transiciones por rol, CRUD productos + variantes + imágenes, usuarios (solo admin).
- [x] Endpoints POS reutilizados y corregidos para trabajar por variante y en PEN/USD.
- [x] Tests vitest verdes para totales/moneda, stock, transiciones y permisos (18/18 OK); `pnpm build` verde (OK); smoke test local y en producción 23/23 OK; API desplegada en `https://benavente-api.vercel.app` contra Neon limpio (reset + migración + seed).

## Fase 3 — Marca y assets de BenaVente (completada)
- [x] Tokens de diseño (hueso, tinta, cobalto; Bricolage Grotesque + DM Sans) en `web/src/index.css` (colores, fuentes, foco visible, reduced motion); los componentes base se construyen en Fase 4.
- [x] Assets de marca: 12 ilustraciones de producto, hero de campaña (azotea limeña), editorial del taller, OG 1200×630 y favicon/iconos. Dreamina estaba sin créditos y el generador de imágenes integrado falló («Invalid credential», también con Seedream 5.5), así que se hicieron ilustraciones SVG propias con `design/generate-products.mjs` y `design/generate-campaign.mjs` (plan B acordado con el usuario).
- [x] Optimizar a WebP/PNG en `web/public/images/` (productos 800×1000, hero 1920×1080, editorial 1600×1067, OG 1200×630) y registrar créditos/alt en `design/README.md`; fuentes OFL en `design/fonts/` y SVG fuente en `design/svg/`.
- [x] Microcopy de marca en `design/MARCA.md` (español de Perú, tono cercano, sin inventar datos; MockPay marcado como pago de prueba). Metadatos OG/Twitter, favicon y manifest en `web/index.html` y `web/public/site.webmanifest`.

## Fase 4 — Tienda web pública (completada)
- [x] Componentes base de UI (botones, inputs, badges, cards, drawer, modal, toasts) con tokens de marca y estados de foco.
- [x] Shell: header con logo, navegación, buscador, selector de moneda `S/ | US$` y carrito; footer; rutas con React Router; layout responsive 375–768–1440 (sin overflow horizontal; corregido toggle de moneda oculto en móvil y logo compacto).
- [x] Inicio editorial: hero de campaña, categorías, destacados, beneficios y CTA a catálogo.
- [x] Catálogo `/tienda`: filtros por categoría/talla/precio, búsqueda, orden y paginación; estados vacío/carga/error; panel de filtros móvil.
- [x] Ficha de producto: galería, selector color/talla con stock real, precio en ambas monedas, cantidad, agregar al carrito, relacionados y JSON-LD `Product`.
- [x] Carrito lateral y página: cambiar cantidades, eliminar, resumen con envío y totales en ambas monedas; persistencia de invitado.
- [x] Auth: registro, login, refresh, logout; página `/login` con recuadro «Accesos de prueba»; fusión de carrito.
- [x] Checkout: recojo/delivery, direcciones guardadas, creación de pedido, pago MockPay (abrir checkout + polling + confirmación sandbox), página de gracias. Verificado E2E: pedido `ORD-MY7N2C1D-609` pagado (stock 16→14) y pedido pickup `ORD-MY93ZI03-951` cancelado con reposición de stock (18→17→18).
- [x] Cuenta: perfil, direcciones y «Mis pedidos» con detalle, línea de tiempo y cancelación cuando corresponda. CRUD de direcciones y filtros/paginación verificados.
- [x] SEO por página, JSON-LD, `sitemap.xml`/`robots.txt`, accesibilidad AA y estados de foco; 404 propia.
- [x] Lógica pura en `web/src/logic/` (dinero, totales de carrito/envío, variantes, validaciones, estados) con tests `node --test` (39/39 OK); `tsc --noEmit` y `vite build` verdes; E2E en navegador 1440/768/375 con 0 errores de consola y 0 overflow.

## Fase 5 — Panel administrativo y POS (completada)
- [x] Layout `/admin` protegido por rol con navegación filtrada según permisos: rutas propias fuera del layout público, `AdminLayout` con header/nav por rol y gate «Sección no disponible para tu rol» + 404 de panel. Login staff sin `redirect` → `/admin`; enlaces «Panel» en Header y «Ir al panel de gestión» en MobileMenu; aviso en `AccountLayout`.
- [x] Dashboard: KPIs de ventas (soles y dólares), pedidos pendientes, stock bajo, gráfica de 7 días, pedidos por estado y últimos pedidos/ventas.
- [x] Pedidos: tabla con filtros, detalle, línea de tiempo y acciones por rol (`PREPARING`, `SHIPPED` con código de tracking/recojo, `DELIVERED`, `COMPLETED`, cancelar). Verificado E2E local sobre `ORD-MYAKVBWD-562` (ciclo completo) y `ORD-MYAL1LAP-594` (cancelación con reposición).
- [x] Productos: CRUD con categorías (gestor de categorías con crear/editar/desactivar/reactivar), imagen, precios/costos, destacado y variantes talla/color/SKU/stock (alta, edición, desactivar/reactivar). Verificado E2E con producto QA: creado, editado, variante añadida, ajuste de stock y desactivado.
- [x] Inventario: stock bajo, kárdex por producto, movimientos con filtros por tipo/producto y ajuste de stock por variante (compra, ajuste, devolución). Verificado E2E (compra +5 de 7 → 12 y kárdex con nota).
- [x] POS: caja por terminal (abrir/cerrar, movimientos), búsqueda de productos, ticket con cantidades, venta en efectivo/tarjeta/transferencia con vuelto y «Exacto», descuento de stock y últimas ventas. Verificado E2E: venta `POS-MYAL5505-454` S/ 59.90 (Gorra Cobalto) como vendedor, efectivo esperado 150 → 209.90, depósito/retiro ±10; admin puede vender sobre la caja del vendedor.
- [x] Ajustes (solo admin): tipo de cambio, costo de envío, umbral de envío gratis, IGV, stock mínimo y datos de tienda con validación y descarte. Verificado E2E (error de tipo de cambio y guardado).
- [x] Permisos verificados por rol: admin (todo), vendedor (resumen/pedidos/POS), almacén (resumen/pedidos/inventario), cliente bloqueado en `/admin` con «Acceso restringido» y redirección a `/cuenta`; autodesactivación de usuario bloqueada.
- [x] Lógica pura en `web/src/logic/admin.ts` + `admin.test.ts` (58/58 tests OK con `node --test src/logic/*.test.ts`); API 18/18 vitest; `tsc --noEmit` web/API y builds OK. E2E en navegador (Opera CDP): 1440, 768 y 375 sin overflow horizontal ni errores de consola.
- [x] Correcciones durante la verificación: `PrismaService` con `transactionOptions` amplios (Neon lento → P2028), `TableShell` con contenedor `relative` (el `sr-only` del `th` expandía la página en móvil), `min-w-0` en la columna del detalle de pedido, plurales y copia de `AccountOverviewPage`, badge de diferencia de caja sin doble signo.

## Fase 6 — QA, datos demo y despliegue final
- [ ] Script de reset de datos transaccionales + GitHub Action semanal y disparo manual (secretos en GitHub Actions, nunca en el repo).
- [ ] README en español con descripción, stack, capturas, URLs, credenciales de prueba, variables de entorno y comandos.
- [ ] Prueba E2E completa en producción: registro/cliente demo → compra con variante → MockPay sandbox → pedido `PAID` → stock y kárdex descontados → avance a `DELIVERED` → cancelación con reposición en otro pedido → venta POS con caja.
- [ ] Revisión 1440/768/375, consola 0 errores, rendimiento aceptable, enlaces y SEO.
- [ ] Verificar que `web` y `api` en Vercel quedan en `main` con variables de entorno de producción.

## Fase 7 — Integración al portafolio
- [ ] Spec `specs/022-proyecto-full-stack/spec.md` (y plan si aplica) en el repo del portafolio.
- [ ] `CASE_STUDIES` en `src/data/cv.ts`: entrada BenaVente con `liveUrl` y `repoUrl`; `AboutProjects.tsx` muestra ambos enlaces.
- [ ] Sección/caso destacado «Proyecto full stack» en `/casos` + teaser en inicio con captura real 1200×760, stack y botones «Abrir la tienda» / «Ver código» (sin tocar el carrusel de 3 demos).
- [ ] Actualizar `llms.txt`, `sitemap`/metadatos, probar build + prerender y verificar 375/768/1440; actualizar `MEMORY.md` del portafolio y desplegar.
