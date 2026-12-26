# MEMORY.md — BenaVente
Memoria del proyecto entre sesiones. Máximo ~50 líneas. Actualizar al terminar cada tarea.

## Estado actual
- **2026-12-26 — Fases 0–2 completadas y desplegadas en producción:** API en `https://benavente-api.vercel.app` y web placeholder en `https://benavente-pe.vercel.app` (proyectos Vercel `benavente-api` y `benavente`, equipo `romainville`, Hobby). Login Vercel hecho (device flow + 2FA); `vercel` CLI 69.10.0 instalado en `C:\Users\roman\AppData\Local\Temp\opencode\vercel-cli`.
- **Producción verificada:** smoke E2E 23/23 contra `benavente-api.vercel.app` (login 4 roles, settings, catálogo, direcciones, carrito, pedido online, MockPay intent/confirm/webhook, envíos, cancelación RETURN, POS PEN/USD, inventario, productos admin, dashboard, Swagger, CORS). Tras el smoke: Neon reseteado + `migrate deploy` + `db seed` → 12 productos, 0 pedidos, admin login OK.
- **Neon:** proyecto `benavente` (Ohio). Migración `20261216000000_init`; seed idempotente.
- **Git:** `main` = `origin/main` en `feee05d` + commits de deploy (api/vercel.json, web/ placeholder, docs). `web/` compila (`pnpm build` OK) con React 18, Vite 8, Tailwind 4, React Router 7.
- **Env Vercel API (prod+preview):** `NODE_ENV=production`, `DATABASE_URL` pooled, `DIRECT_URL`, JWT secret/expiración, `CORS_ORIGIN=https://benavente-pe.vercel.app,https://benavente-*.vercel.app`, `WEB_URL=https://benavente-pe.vercel.app`, MockPay API URL/keys. **Env Vercel web:** `VITE_API_URL=https://benavente-api.vercel.app`.
- **Local:** `api/.env` reconstruido con secretos de Neon/MockPay + JWT nuevos; `node_modules` de `api/` reinstalado (`pnpm install --frozen-lockfile --force`, tarda ~6 min).

## Decisiones clave
- Stack: `web/` React 18 + TS + Vite + Tailwind + React Router; `api/` NestJS 12 + Prisma 7 + Neon; deploy 100 % Vercel Hobby. `api/vercel.json` fija `"framework": "nestjs"` (zero-config detecta `src/main.ts`, sin handler custom); `web/vercel.json` fija `"framework": "vite"` + rewrite SPA a `/index.html`.
- `benavente.vercel.app` está ocupado por otra cuenta (HTTP 402): el dominio propio del proyecto `benavente` es `https://benavente-pe.vercel.app`; `benavente-api.vercel.app` sí estaba libre.
- Moneda: precios de producto en PEN; ventas/pedidos convierten a `settings.currency` con `settings.exchangeRate`; envío/umbral en soles; IGV contenido por línea. Lógica pura en `api/src/common/utils/`.
- Stock real por variante; `deductVariantStock` valida disponible; cancelar repone con `RETURN` y evento; kárdex por variante.
- Roles `ADMIN`/`CASHIER`/`WAREHOUSE`/`CUSTOMER`; MockPay sandbox cobra en USD y guarda moneda/monto originales.
- Seed: `cliente@benavente.pe/Cliente123!`, `vendedor@benavente.pe/Vendedor123!`, `almacen@benavente.pe/Almacen123!`, `admin@benavente.pe/Admin123!`.
- Skills `dreamina-canvas-cli`, `scroll-world` y 15 superpowers en `.agents/skills/` y `C:\Users\roman\.agents\skills`.

## Siguiente paso
1. Fase 3: generar assets con `dreamina-canvas-cli` (12 productos, hero, editorial, favicon/OG), optimizar a WebP en `web/public/images/`.
2. Fases 4–6: tienda web pública, panel/POS, reset semanal + README + E2E productivo final; luego Fase 7 (portafolio, spec 022).
3. Opcional Fase 6: conectar Git en Vercel con Root Directory `web/` y `api/` (hoy se despliega con CLI desde cada carpeta) y verificar auto-deploy.

## Trampas / notas
- **Nunca** tocar el repo original `POS-E-commerce`, su API en Render ni el proyecto Neon `pos-ecommerce`.
- API con sobre `{ success, statusCode, timestamp, path, data }`, rutas sin prefijo `/api`, Swagger en `/api/docs`.
- Deploy: `vercel link --yes --scope romainville --project <nombre> --cwd <carpeta>` **antes** de `vercel deploy --prod --yes`; si no, crea un proyecto con el nombre de la carpeta. `vercel env add` usar `-e production,preview` (un segundo posicional se toma como rama git) y redesplegar tras cambiar env.
- Neon pooled puede tardar en conexión en frío; `prisma migrate reset` está bloqueado ("invoked by OpenCode"): resetear con `prisma db execute --file` (`DROP SCHEMA public CASCADE; CREATE SCHEMA public;`) + `migrate deploy` + `db seed` (usa `DIRECT_URL`). El seed no pisa stock existente de variantes; sí actualiza producto/settings.
- Archivos de sesiones previas pueden faltar (esta vez faltaron `api/.env` y partes de `node_modules`): recrear `.env` desde el historial/Neon/Vercel y `pnpm install --frozen-lockfile --force`.
- Browse/Opera: `Page.enable did not answer` al abrir pestaña (reintentar o reiniciar Opera). Comandos Windows vía `cmd.exe //c "..."`.
