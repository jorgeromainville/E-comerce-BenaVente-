# AGENTS.md — BenaVente (tienda online full stack)

Reglas para agentes que trabajen en este repositorio. BenaVente es una tienda de ropa peruana **funcional** (no una demo guiada): catálogo, carrito, cuenta, checkout con MockPay sandbox, pedidos y panel administrativo con POS e inventario.

- Repo: `github.com/jorgeromainville/E-comerce-BenaVente-` (público, rama `main`).
- Producción: `https://benavente-pe.vercel.app` (web) y `https://benavente-api.vercel.app` (API). `benavente.vercel.app` es de otra cuenta.
- El repo original `POS-E-commerce` y su API en Render son **intocables**.

## Inicio y cierre de tarea
- Al empezar, lee `MEMORY.md` y `FASE.md` (y la spec de la fase si existe en `specs/`).
- Al terminar, actualiza `MEMORY.md` (máximo 50 líneas) y marca el avance en `FASE.md`.
- Si hay una duda de producto o un cambio fuera de lo planificado, para y pregunta.

## Stack y estructura
- `api/`: NestJS 12 + Prisma 7 + PostgreSQL (Neon) + JWT. Un módulo por dominio en `api/src/<dominio>/` (controller, service, dto, module, tests). Esquema en `api/prisma/schema.prisma`, seed en `api/prisma/seed.ts`.
- `web/`: React 18 + TypeScript + Vite + Tailwind CSS + React Router. Una sección/componente por archivo en `web/src/components/`; páginas en `web/src/pages/`; lógica pura testeable en `web/src/logic/`; cliente HTTP en `web/src/lib/`.
- Deploy: dos proyectos Vercel Hobby desde este mismo repo (`benavente` con root `web/`, `benavente-api` con root `api/`). La API corre como función serverless: no usar procesos persistentes ni estado en memoria.
- Skills del repo en `.agents/skills/` (ver abajo).

## Comandos
- API (en `api/`): `pnpm install` · `pnpm prisma:generate` · `pnpm prisma:deploy` · `pnpm prisma:seed` · `pnpm start:dev` · `pnpm test` · `pnpm build`.
- Web (en `web/`): `pnpm install` · `pnpm dev` · `pnpm build` · `pnpm test` · lógica pura con `node --test`.
- Prisma: `DIRECT_URL` (sin pooler) para migraciones/seed; `DATABASE_URL` (pooler) para runtime.

## Convenciones
- Código, variables, ramas y nombres de archivos en inglés. Textos de interfaz, documentación, specs, README y commits en español.
- Commits con prefijo (`feat`, `fix`, `chore`, `docs`), p. ej. `feat(api): variantes con stock propio`. La rama `main` siempre debe compilar y pasar tests.
- Componentes pequeños y reutilizables; prohibido meter varias secciones de la web en un componente monolítico.
- Funciones puras (dinero, totales, envío, variantes, validaciones, transiciones de estado) fuera del DOM/HTTP y con tests.
- La API responde con el sobre estándar `{ success, statusCode, timestamp, path, data }`; los errores usan el filtro global. No romper ese contrato sin actualizar al cliente.

## Reglas de dominio (trampas conocidas)
- **Moneda (PEN base + USD):** los precios se guardan en soles peruanos (PEN). `StoreSetting` guarda `exchange_rate` (soles por dólar, configurable), `shipping_cost`, `free_shipping_threshold`, `tax_rate` y `currency` (moneda de cobro por defecto). La UI muestra ambos: `S/ 89.90` y `US$ 23.97`, con selector `S/ | US$` persistente. En la web los cálculos monetarios se hacen en céntimos enteros; en la API con `Decimal(12,2)`, nunca con floats. `Sale` guarda `currency` y `exchangeRate` del momento de la compra. Los precios de tienda incluyen IGV (18 % por defecto): `taxTotal` es el IGV contenido y no se suma otra vez.
- **MockPay:** solo sandbox; nunca cobros reales. El sandbox cobra en USD: si el pedido se cobra en PEN, convertir con el `exchangeRate` y guardar en el pago la moneda/monto originales. El webhook público y el botón «confirmar pago (sandbox)» deben ser idempotentes: un pago aprobado descuenta stock una sola vez.
- **Stock por variante:** el stock real vive en `ProductVariant` (talla, color, SKU propio, `stock`, `reservedStock`, `minStock`). Nunca vender una variante sin stock. El descuento de stock (webhook, POS) es atómico dentro de una transacción. Cancelar un pedido antes del envío repone stock con movimiento `RETURN` real (con `stockBefore`/`stockAfter` correctos) y registra evento de estado. El kárdex se registra por variante e incluye `productId`.
- **Roles:** `ADMIN` (todo, usuarios y ajustes), `CASHIER` (POS, caja, pedidos), `WAREHOUSE` (pedidos: preparar/enviar/entregar; inventario y kárdex; lectura de catálogo), `CUSTOMER` (su perfil, direcciones, carrito y pedidos). Todo endpoint protegido lleva `JwtAuthGuard` + `RolesGuard`; el rol nunca se confía desde el cliente.
- **Estados de pedido:** `PENDING_PAYMENT → PAID → PREPARING → SHIPPED → DELIVERED → COMPLETED`. El cliente solo puede cancelar en `PENDING_PAYMENT` o `PAID` (antes de `PREPARING`); el staff puede cancelar según política. `CANCELLED`/`REFUNDED` reponen stock si ya estaba pagado. Cada cambio crea un `SaleStatusEvent` (quién, de qué estado a cuál, nota). Transiciones inválidas devuelven 400/409.
- **Carrito:** invitado por `sessionId` (localStorage) y usuario autenticado por `userId`; al iniciar sesión se fusiona el carrito invitado con el del usuario. Validar stock y precio de variante al agregar y al crear el pedido.
- **Checkout:** `PICKUP` (gratis) o `DELIVERY` (costo `shipping_cost`, gratis desde `free_shipping_threshold`); direcciones guardadas del cliente. El pedido online nace `PENDING_PAYMENT` con pago MockPay pendiente; no descuenta stock hasta que MockPay aprueba (o se registra la reserva según diseño de la fase).
- **Seed y datos demo:** seed idempotente con productos BenaVente (12 productos con variantes talla/color e imágenes locales), 4 roles de prueba y settings. En `/login` hay recuadro «Accesos de prueba» (cliente, vendedor, almacén, admin). El reset de datos transaccionales es un script explícito + GitHub Action semanal; no borra catálogo ni usuarios base y nunca se ejecuta solo contra producción sin confirmación.
- **Seguridad:** nunca commitear `.env` ni pegar secretos en el chat o en el código. Secretos solo en `api/.env` local y variables de entorno de Vercel. Contraseñas con bcrypt; JWT de acceso corto + refresh; DTOs con `whitelist` y validación; CORS solo orígenes permitidos (producción, previews y localhost). No exponer datos de otros clientes.

## Frontend y skills
- Identidad BenaVente: paleta hueso + tinta + azul cobalto; tipografía Bricolage Grotesque (títulos) + DM Sans (texto); diseño editorial, limpio y responsive de 375 a 1440 px; foco visible, contraste AA y `prefers-reduced-motion`.
- Imágenes de producto/campaña: generar con `dreamina-canvas-cli` y guardar optimizadas en WebP dentro de `web/public/images/`; no usar hotlinks externos. Animaciones scroll-driven con `scroll-world` solo si aportan y siempre con fallback/`prefers-reduced-motion`.
- Skills de proceso (superpowers) disponibles en `.agents/skills/`: `brainstorming` antes de diseñar features nuevas, `writing-plans`/`executing-plans`, `test-driven-development` para lógica y bugs, `systematic-debugging` ante fallos, `verification-before-completion` antes de cerrar tareas. Anuncia la skill que usas y síguela.
- SEO: `<title>`/meta por página, JSON-LD `Product`/`Organization`, sitemap/robots y `alt` descriptivos.

## Límites
- Pregunta antes de instalar dependencias fuera del stack aprobado (React, Vite, Tailwind y React Router en web; las ya presentes en api) o de crear archivos fuera de `web/`, `api/`, `specs/`, `.github/`, `.agents/`, `AGENTS.md`, `MEMORY.md`, `FASE.md` y `README.md`.
- No tocar el repo original `POS-E-commerce` ni la API de Render; no cambiar el proyecto Neon `pos-ecommerce`. BenaVente usa su propio proyecto Neon `benavente`.
- No usar pagos reales ni datos personales reales. Los únicos pagos son MockPay sandbox.

## Verificación obligatoria
- API: `pnpm test` y `pnpm build` en verde antes de commit.
- Web: `pnpm build` y tests de lógica (`node --test`) en verde.
- Interfaz: probar en navegador (MCP `browser`) a 1440, 768 y 375 px, consola sin errores, sin overflow horizontal; flujo real catálogo → carrito → checkout → MockPay → pedido `PAID` → stock descontado → pedido visible en panel/POS/kárdex.
- No afirmar que algo está listo sin evidencia (comando ejecutado + resultado).
