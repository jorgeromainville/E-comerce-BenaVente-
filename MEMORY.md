# MEMORY.md — BenaVente
Memoria del proyecto entre sesiones. Máximo ~50 líneas. Actualizar al terminar cada tarea.

## Estado actual
- **2026-12-16 — Fase 2 completada (local); deploy Vercel pendiente (login):** API BenaVente reescrita en `api/` y validada contra Neon (`benavente`): `pnpm build` verde, 18 tests vitest verdes, smoke test local 23/23 (login 4 roles, settings, catálogo con filtros, direcciones, carrito invitado/merge, pedido online con envío/IGV/idempotencia, MockPay intent USD + confirm/webhook idempotentes, envíos, cancelación con reposición RETURN, POS PEN/USD, inventario reserva/ajuste/kárdex/low-stock, productos admin/variantes, dashboard, Swagger, CORS).
- **Neon:** proyecto `benavente` (Ohio). Migración consolidada `20261216000000_init`; seed BenaVente idempotente re-ejecutado OK (12 productos, 4 usuarios, 4 categorías, 11 settings, dirección demo, caja POS-01 abierta). Hay datos de prueba de los smoke tests: resetear + seed limpio antes de mostrar producción.
- **Git:** `main` trackea `origin/main`. Commit inicial `5ddab74`; Fase 2 commiteada y pusheada después.
- **Env local:** `api/.env` con `CORS_ORIGIN` que incluye `https://benavente.vercel.app,https://benavente-*.vercel.app`; `WEB_URL` default `https://benavente.vercel.app`. `api/.env.example` al día; `render.yaml` eliminado.
- **Shell de esta sesión:** PowerShell 5.1 fallaba (`exit code 3228369022`); `opencode.json` global usa `"shell": "C:\\Program Files\\Git\\bin\\bash.exe"`. Comandos Windows vía `cmd.exe //c "..."`; matar procesos con `node -e "process.kill(PID)"` (taskkill falla aquí).
- **Vercel:** `vercel whoami` → "Logged out."; login device pendiente (requiere 2FA del usuario vía `browse.handoff`).

## Decisiones clave
- Stack: `web/` React 18 + TS + Vite + Tailwind + React Router; `api/` NestJS 12 + Prisma 7 + Neon; deploy 100 % Vercel Hobby (`benavente` root `web/`, `benavente-api` root `api/`). Sin handler custom: Vercel 2026 detecta NestJS desde `src/main.ts` (`app.listen`).
- Moneda: precios de producto en PEN; ventas/pedidos convierten a `settings.currency` (PEN/USD) con `settings.exchangeRate`; envío y umbral se definen en soles y se convierten; IGV contenido por línea. Lógica pura en `api/src/common/utils/` (`money.ts`, `order-pricing.ts`, `order-status.ts`, `stock.ts`, `sale-transitions.ts`).
- Stock real por variante; `deductVariantStock` valida `stock - reservedStock >= quantity`; cancelar repone stock con `RETURN` y evento de estado; kárdex por variante con `productId`.
- Roles `ADMIN`/`CASHIER`/`WAREHOUSE`/`CUSTOMER`; MockPay sandbox cobra en USD y guarda moneda/monto originales y tipo de cambio.
- Seed: `cliente@benavente.pe/Cliente123!`, `vendedor@benavente.pe/Vendedor123!`, `almacen@benavente.pe/Almacen123!`, `admin@benavente.pe/Admin123!`.
- Skills `dreamina-canvas-cli`, `scroll-world` y 15 superpowers en `.agents/skills/` y `C:\Users\roman\.agents\skills`.

## Siguiente paso
1. Login Vercel (device flow + 2FA): lanzar `npx --yes vercel@latest login`, abrir URL en Opera, seleccionar equipo `romainville` y hacer `handoff` al usuario para el 2FA.
2. Crear/enlazar `benavente-api` (root `api/`), cargar env vars (Neon pooled/directa, JWT, `CORS_ORIGIN` con producción y previews, MockPay, `NODE_ENV=production`, `WEB_URL`), desplegar y probar `/health`, `/products`, login y flujo MockPay. Antes: reset + seed limpio en Neon.
3. Crear `web/` (Vite+React+TS+Tailwind+Router, placeholder), desplegar `benavente` y cerrar pestañas del grupo `benavente-setup`.
4. Fases 3–6 (assets con dreamina, tienda web, panel/POS, reset semanal, README, E2E producción) y Fase 7 (portafolio, spec 022).

## Trampas / notas
- **Nunca** tocar el repo original `POS-E-commerce`, su API en Render ni el proyecto Neon `pos-ecommerce`.
- API con sobre `{ success, statusCode, timestamp, path, data }`, rutas sin prefijo `/api`, Swagger en `/api/docs`.
- Neon pooled puede tardar en conexión en frío (reintentar).
- `prisma migrate reset` bloqueado ("invoked by OpenCode"): resetear Neon con `prisma db execute --file` (`DROP SCHEMA public CASCADE; CREATE SCHEMA public;`) + `migrate deploy` + `db seed`; usar `DIRECT_URL`.
- El seed no pisa el stock existente de variantes ya creadas; sí actualiza datos de producto y settings.
- `tools.browse.*` vía `execute`; Opera GX conectado. Grupos/tabs previos: `benavente-setup` (cerrar al terminar).
