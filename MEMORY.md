# MEMORY.md — BenaVente
Memoria del proyecto entre sesiones. Máximo ~50 líneas. Actualizar al terminar cada tarea.

## Estado actual
- **2026-12-30 — Fases 0–6 completadas.** Producción: web https://benavente-pe.vercel.app (deploy `AgccuwV2k2BQKSWvWZ7jftfzwpwR`, Fase 5); API https://benavente-api.vercel.app (deploy `benavente-hti6ty8br-romainville`, Fase 5 + transactionOptions). Vercel Hobby equipo `romainville` (`benavente`, `benavente-api`), CLI 69.10.0 en `Temp/opencode/vercel-cli` (login `jorgeromainville`). Sin Git connection (falta GitHub App de Vercel; README lo documenta).
- **Repo/main:** últimos commits `05c76f9` (README + capturas + workflow v5/v6), `02f93df` (reset + Action), `9040eb8` (Fase 5). Git limpio y pusheado.
- **Fase 6:** reset `api/prisma/reset.ts` (`pnpm prisma:reset --yes` o `RESET_CONFIRM=RESET_BENAVENTE`), seed con `products` exportado y main protegido, Action `.github/workflows/reset-demo.yml` (lunes 08:00 UTC + manual; pnpm 12.15.0, Node 22, checkout@v5 / setup-node@v5 / pnpm-action-setup@v6). Secrets GitHub `DATABASE_URL`/`DIRECT_URL`. Ejecuciones OK `52879072541` y `52883874378` (25 s, health 200, sin warnings Node 20).
- **DB de producción limpia tras Action:** 0 pedidos, 0 ventas, 0 movimientos, caja POS-01 abierta (vendedor, fondo S/150, esperado S/150), stock demo restaurado (84 variantes; lowStock 19), 12 productos, 4 usuarios, 4 categorías.
- **E2E productivo verificado (Opera CDP 1440, consola 0 errores):** pedido delivery `ORD-MYAW2U5B-342` pagado (confirm API idempotente) → stock POL-001-HU-M 18→17 + kárdex SALE → admin UI PAID→PREPARING→SHIPPED (OLVA-998877)→DELIVERED→COMPLETED; pedido pickup `ORD-MYAWP5A2-171` (S/59.90 sin envío) pagado → cancelado por cliente con motivo → stock Gorra Cobalto 17→16→17, kárdex SALE + RETURN, pago REFUNDED; venta POS `POS-MYAWAS5M-534` S/59.90 efectivo (recibido 100, vuelto 40.10) → esperado caja 150→209.90 y kárdex.
- **MockPay externo (`api-mock-payment.funvaltech.cloud`) devolvió HTTP 502 toda la ventana:** la UI mostró «MockPay rechazó la creación del pago (HTTP 502)» + «Reintentar pago»; el pago se confirmó con `POST /payments/mockpay/:saleId/confirm` (mismo flujo idempotente que webhook). Reintentar flujo UI cuando el sandbox vuelva.
- **Revisión prod 1440/768/375:** sin overflow horizontal ni errores/avisos de consola en públicas y panel; 15 enlaces internos OK; sitemap 14 URLs 200; robots/manifest/OG OK; JSON-LD Store y Product OK; 6 capturas webp en `web/public/capturas/`. Rendimiento: JS 523.7 kB (136.9 kB gzip), CSS 72.7 kB (12.1 kB gzip), TTFB ~0.7 s.
- **Tests/build (2026-12-30):** web node --test 58/58, tsc y vite build OK; API vitest 18/18, tsc y nest build OK.

## Decisiones clave
- Stack: `web/` React 18 + TS + Vite 8 + Tailwind 4 + React Router 7; `api/` NestJS 12 + Prisma 7 + Neon; Vercel Hobby serverless. `CORS_ORIGIN` = `https://benavente-pe.vercel.app,https://benavente-*.vercel.app`; `WEB_URL=https://benavente-pe.vercel.app`; `VITE_API_URL=https://benavente-api.vercel.app`.
- `benavente.vercel.app` es de otra cuenta. Deploy CLI: `vercel --prod` desde `api/`/`web/` (reintentar si EPERM; reasignar alias con `vc alias set <deployment> benavente-pe.vercel.app`). Auto-deploy Git requiere instalar GitHub App de Vercel y fijar root `api`/`web`.
- Moneda PEN base + USD; `exchangeRate` 3.75; envío S/12 gratis desde S/150; IGV 18 % incluido; POS en PEN; stock = stock − reservedStock; roles ADMIN/CASHIER/WAREHOUSE/CUSTOMER; MockPay sandbox cobra USD.
- Seed: cliente@benavente.pe/Cliente123!, vendedor@benavente.pe/Vendedor123!, almacen@benavente.pe/Almacen123!, admin@benavente.pe/Admin123!. Seed restaura stock demo de productos base y rehashea contraseñas; reset NO borra catálogo/usuarios/direcciones/settings y reabre caja POS-01 (fondo S/150).
- Paleta hueso `#f3eee4`, tinta `#141414`, cobalto `#1f3cff`; Bricolage Grotesque + DM Sans; ilustraciones SVG propias en `web/public/images/`; API `{ success, statusCode, timestamp, path, data }`, Swagger `/api/docs`.

## Siguiente paso
1. Fase 7 (portafolio): spec 022, `CASE_STUDIES`, caso «Proyecto full stack» en `/casos` + teaser inicio, `llms.txt`, prerender, verificar 375/768/1440, actualizar `MEMORY.md` del portafolio y desplegar.
2. Opcional: reintentar pago MockPay por UI si `api-mock-payment.funvaltech.cloud` vuelve; conectar Vercel a GitHub instalando la app.

## Entorno y trampas
- Windows sin pnpm: Node v22.24.0 en `/c/Program Files/nodejs` (exportar PATH en Git Bash); usar `node node_modules/...`. API local ~60-80 s en arrancar. Opera GX headless CDP puerto 9333 + `Temp/opencode/cdp-run.mjs <w> <h> <escenario.mjs>` (`mobile:false`); scripts/E2E en `Temp/opencode/` (`prod-e2e-*.mjs`, `prod-audit-*.mjs`, `capture-shots.mjs`, `gh-cli/bin/gh.exe`). No tocar `POS-E-commerce`, Render ni Neon `pos-ecommerce`. `cdp-run.mjs` limpia consola con `Log.clear`; no interpolar `${H}` dentro de paréntesis raros en `page.evaluate`.
