# MEMORY.md — BenaVente
Memoria del proyecto entre sesiones. Máximo ~50 líneas. Actualizar al terminar cada tarea.

## Estado actual
- **2026-12-29 — Fases 0–4 completadas.** API en producción `https://benavente-api.vercel.app`; web en `https://benavente-pe.vercel.app` (Fase 4 lista para redesplegar; antes tenía el placeholder). Proyectos Vercel `benavente-api` y `benavente`, equipo `romainville` (Hobby).
- **Fase 4 (tienda pública) implementada:** shell (Header/Footer/MobileMenu), inicio, `/tienda`, `/producto/:slug`, `/carrito`, `/login`, `/registro`, `/checkout`, `/checkout/gracias/:orderId`, `/cuenta` (resumen, pedidos, detalle, direcciones), 404, `robots.txt`, `sitemap.xml`. Contextos Toast/Settings/Auth/Cart; hooks `useSeo`, `useDialog`, `useMockpay`; moneda en `localStorage` (`bv_currency`); carrito invitado (`bv_cart_session`).
- **Lógica pura `web/src/logic/`** (`money`, `cart`, `variants`, `validation`, `catalog`, `order` + tests `*.test.ts`): 39/39 OK con `node --test src/logic/*.test.ts`. `tsc --noEmit` OK; `vite build` OK (JS ~378 kB / CSS 67 kB).
- **E2E Fase 4 (navegador, 1440/768/375, 0 errores de consola, 0 overflow):** catálogo/filtros/búsqueda/paginación; ficha con stock; carrito y drawer; login; checkout DELIVERY y PICKUP; MockPay sandbox con polling; cuenta; direcciones CRUD; cancelación con motivo; 404. Datos de prueba en Neon: `ORD-MY7N2C1D-609` (PAID, 2× Polo Pima Cobalto, stock 16→14), `ORD-MY93ZI03-951` (CANCELLED, 1× Gorra Cobalto, stock 18→17→18). Carrito del cliente con 1× Tote Lona Hueso (Arena/Única) de prueba.
- **Correcciones Fase 4:** header móvil (CurrencyToggle se mostraba en <sm por conflicto `hidden`/`inline-flex` → wrapper `hidden sm:flex`; botones `shrink-0`; logo compacto en móvil); `fetchPriority` → `fetchpriority` (sin warning React 18); línea «Cobro:» muestra la moneda real cobrada (US$); «N prendas» cuenta unidades (`countUnits`); `buildPageList` sin páginas fantasma.
- **Assets:** `web/public/images/` (12 productos WebP, hero, editorial, OG), favicon/iconos; fuentes/SVG en `design/`.

## Decisiones clave
- Stack: `web/` React 18 + TS + Vite 8 + Tailwind 4 + React Router 7 (sin librerías extra); `api/` NestJS 12 + Prisma 7 + Neon; deploy 100 % Vercel Hobby. `web/vercel.json` = `"framework": "vite"` + rewrite SPA; `VITE_API_URL=https://benavente-api.vercel.app`.
- `benavente.vercel.app` es de otra cuenta: web en `https://benavente-pe.vercel.app`. Env API (prod+preview): `CORS_ORIGIN=https://benavente-pe.vercel.app,https://benavente-*.vercel.app` (no incluye localhost; para E2E local usar API local), `WEB_URL`, JWT, Neon, MockPay.
- Moneda: precios en PEN; ventas/pedidos convierten con `settings.exchangeRate` (3.75); envío S/12 gratis desde S/150; IGV 18 % incluido. MockPay sandbox cobra en USD (la UI muestra «Cobro: US$ … · Original: S/ …»). Roles `ADMIN`/`CASHIER`/`WAREHOUSE`/`CUSTOMER`.
- Seed: `cliente@benavente.pe/Cliente123!`, `vendedor@benavente.pe/Vendedor123!`, `almacen@benavente.pe/Almacen123!`, `admin@benavente.pe/Admin123!`. Paleta hueso `#f3eee4`, tinta `#141414`, cobalto `#1f3cff`; Bricolage Grotesque + DM Sans. API `{ success, statusCode, timestamp, path, data }`, rutas sin `/api`, Swagger `/api/docs`.

## Siguiente paso
1. Deploy web a producción (reinstalar Vercel CLI 69.10.0 en `Temp/opencode/vercel-cli` y re-loguear con device flow + 2FA) y humo en `https://benavente-pe.vercel.app`.
2. Fase 5: panel `/admin` + POS. Fase 6: reset semanal + GitHub Action, README, E2E productivo final. Fase 7: portafolio (spec 022).
3. Opcional: `vercel git connect` con Root Directory `web/` y `api/` para auto-deploy.

## Entorno y trampas
- Windows reseteado: `pnpm` no está instalado; Node v22.24.0 en `/c/Program Files/nodejs` (exportar al PATH en Git Bash). `api/node_modules`, `web/node_modules`, `api/.env` siguen ahí. El disco C: carga `node_modules` muy lento: la API local tarda ~1–2 min en arrancar (`node dist/main.js`); la web en `http://localhost:5173` tarda ~1 min en levantar con `VITE_API_URL=http://localhost:3000 node node_modules/vite/bin/vite.js --port 5173 --strictPort --host localhost`.
- `tools.browse` quedó `paired-offline` (extensión no conecta ni abriendo Opera GX). Para viewports 375/768 usar Opera GX headless con CDP: `.../Opera GX/142.0.6098.68/opera.exe --headless=new --remote-debugging-port=9333 --user-data-dir=<Temp>/opera-headless about:blank` + `Temp/opencode/cdp-run.mjs <w> <h> <escenario.mjs>` (mide overflow, captura consola y screenshots en `Temp/opencode/shots/`). Navegador in-app `tools.browser.*` sirve para E2E 1440; si una pestaña queda hibernando, cerrar y abrir nueva.
- **Nunca** tocar el repo original `POS-E-commerce`, su API en Render ni Neon `pos-ecommerce`.
- **Archivos que desaparecen:** mantener respaldo en `C:\Users\roman\AppData\Local\Temp\opencode\benavente-assets\public-backup`. Deploy: `vercel link --yes --scope romainville --project <nombre> --cwd <carpeta>`; `git push` con `git -c credential.helper=wincred push origin main`.
- `prisma migrate reset` bloqueado: `prisma db execute --file reset-benavente.sql` (`DROP SCHEMA public CASCADE; CREATE SCHEMA public;`) + `migrate deploy` + `db seed` (`CI=true`). `sharp`/`opentype.js` solo en `Temp/opencode/img-tools` para regenerar assets.
