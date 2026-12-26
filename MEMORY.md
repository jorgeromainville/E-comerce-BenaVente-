# MEMORY.md — BenaVente
Memoria del proyecto entre sesiones. Máximo ~50 líneas. Actualizar al terminar cada tarea.

## Estado actual
- **2026-12-26 — Fases 0–3 completadas.** Producción: API `https://benavente-api.vercel.app` y web (aún placeholder) `https://benavente-pe.vercel.app`; proyectos Vercel `benavente-api` y `benavente`, equipo `romainville` (Hobby). CLI 69.10.0 en `C:\Users\roman\AppData\Local\Temp\opencode\vercel-cli`.
- **Fase 2 verificada:** smoke E2E 23/23 contra producción; tras el smoke, Neon reseteado + `migrate deploy` + `db seed` → 12 productos, 0 pedidos, admin login OK. Neon `benavente` (Ohio), migración `20261216000000_init`, seed idempotente.
- **Fase 3 (marca):** Dreamina con 0 créditos y generador integrado con «Invalid credential» (también Seedream 5.5) → ilustraciones SVG propias con `design/generate-products.mjs` y `design/generate-campaign.mjs` (plan B aprobado por el usuario).
- **Assets en `web/public/`:** `images/products/*.webp` (12, 800×1000), `images/hero-benavente.webp` (1920×1080), `images/editorial-taller.webp` (1600×1067), `images/og-benavente.png|webp` (1200×630), `favicon.svg/.ico`, `icon-192/512.png`, `apple-touch-icon.png`, `site.webmanifest`. Fuentes/SVG/alt/regeneración en `design/README.md`; microcopy en `design/MARCA.md`. `web/index.html` con OG/Twitter/favicon/manifest.
- **Git:** `main` = `origin/main`; commits `4bdedab` (placeholder web + Vercel) y `026f2ff` (assets de marca) + docs. `web/` compila con `pnpm build`.

## Decisiones clave
- Stack: `web/` React 18 + TS + Vite 8 + Tailwind 4 + React Router 7; `api/` NestJS 12 + Prisma 7 + Neon; deploy 100 % Vercel Hobby. `api/vercel.json` = `"framework": "nestjs"`; `web/vercel.json` = `"framework": "vite"` + rewrite SPA.
- `benavente.vercel.app` es de otra cuenta: dominio propio `https://benavente-pe.vercel.app`; `VITE_API_URL=https://benavente-api.vercel.app` en Vercel (prod/preview).
- Env API (prod+preview): `CORS_ORIGIN=https://benavente-pe.vercel.app,https://benavente-*.vercel.app`, `WEB_URL=https://benavente-pe.vercel.app`, JWT, Neon, MockPay. Tras cambiar env hay que redesplegar.
- Moneda: precios en PEN; ventas/pedidos convierten con `settings.exchangeRate`; envío S/12 gratis desde S/150; IGV 18 % incluido. Roles `ADMIN`/`CASHIER`/`WAREHOUSE`/`CUSTOMER`. MockPay sandbox cobra en USD.
- Seed: `cliente@benavente.pe/Cliente123!`, `vendedor@benavente.pe/Vendedor123!`, `almacen@benavente.pe/Almacen123!`, `admin@benavente.pe/Admin123!`.
- Paleta: hueso `#f3eee4`, tinta `#141414`, cobalto `#1f3cff`; Bricolage Grotesque + DM Sans. API sobre `{ success, statusCode, timestamp, path, data }`, rutas sin prefijo `/api`, Swagger en `/api/docs`.

## Siguiente paso
1. Fase 4: tienda pública (UI base, shell, inicio, catálogo, ficha, carrito, auth, checkout MockPay, cuenta, SEO, lógica pura en `web/src/logic/` con tests `node --test`).
2. Fase 5: panel `/admin` + POS. Fase 6: reset semanal, README, E2E productivo final. Fase 7: portafolio (spec 022).
3. Opcional: `vercel git connect` con Root Directory `web/` y `api/` para auto-deploy; hoy se despliega con CLI.

## Trampas / notas
- **Nunca** tocar el repo original `POS-E-commerce`, su API en Render ni Neon `pos-ecommerce`.
- **Archivos que desaparecen:** en dos ocasiones `web/public/` apareció vacío y su contenido terminó movido a una carpeta hermana `Desktop/funval/E-comerce-BenaVente-web/public/` (se copió de vuelta y se borró la carpeta); antes pasó con `api/.env` y `node_modules`. Hacer commit pronto y guardar respaldo en `C:\Users\roman\AppData\Local\Temp\opencode\benavente-assets\public-backup`.
- Deploy: `vercel link --yes --scope romainville --project <nombre> --cwd <carpeta>` antes de `deploy --prod --yes`; `vercel env add` con `-e production,preview`. `vercel project delete <n> --confirm-name <n> --scope romainville`.
- `prisma migrate reset` bloqueado: resetear con `prisma db execute --file reset-benavente.sql` (`DROP SCHEMA public CASCADE; CREATE SCHEMA public;`) + `migrate deploy` + `db seed` (`CI=true`).
- `api/.env` reconstruido (secretos Neon/MockPay + JWT nuevos); `api/node_modules` reinstalado con `pnpm install --frozen-lockfile --force` (~6 min). No asumir que archivos antiguos siguen ahí.
- `sharp` y `opentype.js` instalados en `C:\Users\roman\AppData\Local\Temp\opencode\img-tools` solo para regenerar assets (no son dependencias de la web).
- Browse/Opera: `Page.enable did not answer` al abrir pestaña (reintentar o reiniciar Opera). Comandos Windows vía `cmd.exe //c "..."`. `git push` con `git -c credential.helper=wincred push origin main`.
