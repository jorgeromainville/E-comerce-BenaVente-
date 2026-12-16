# MEMORY.md — BenaVente
Memoria del proyecto entre sesiones. Máximo ~50 líneas. Actualizar al terminar cada tarea.

## Estado actual
- **2026-12-16 — Fase 0 (fundación) en curso:** repo nuevo `E-comerce-BenaVente-` clonado en `C:\Users\roman\Desktop\funval\E-comerce-BenaVente-` (rama `main`). Creados `AGENTS.md`, `FASE.md`, `MEMORY.md`, `README.md` y `.gitignore`. Skills `dreamina-canvas-cli`, `scroll-world` y superpowers (15 skills) copiadas a `.agents/skills/` y a `C:\Users\roman\.agents\skills` (disponibles en esta sesión).
- **Neon:** proyecto `benavente` creado (org Jorge, AWS us-east-2 Ohio). `api/.env` local tiene `DATABASE_URL` (pooled) y `DIRECT_URL` (directa). El proyecto `pos-ecommerce` de Neon no se toca.
- **MockPay:** `MOCKPAY_API_URL`, `MOCKPAY_PUBLIC_KEY` y `MOCKPAY_SECRET_KEY` copiadas desde las variables de Render `POS-E-commerce` a `api/.env` (temporalmente en `C:\Users\roman\AppData\Local\Temp\opencode`; borrar). No están en git.
- **API base:** copia de la API original (NestJS 12 + Prisma 7) en `api/` (97 archivos trackeados). Aún sin adaptar a BenaVente ni migrada a Neon. `api/.env` generado con secretos JWT nuevos (64 chars).
- **Vercel:** sesión de Opera iniciada como `romainville` (Hobby) verificada con el navegador MCP. Faltan crear los proyectos `benavente` (web, root `web/`) y `benavente-api` (api, root `api/`) en Fase 1.
- **Git:** credenciales de push pendientes de probar con el primer commit.

## Decisiones clave
- Stack: `web/` React 18 + TS + Vite + Tailwind + React Router; `api/` NestJS 12 + Prisma 7 + Neon; deploy 100 % Vercel Hobby (funciones serverless, sin spin-down de 15 min).
- Moneda: precios base PEN; `exchange_rate` en settings; UI muestra `S/` y `US$`; cálculos en céntimos en web y `Decimal` en API; `Sale.currency` + `Sale.exchangeRate`.
- Stock por variante (`ProductVariant`), roles `ADMIN`/`CASHIER`/`WAREHOUSE`/`CUSTOMER`, pedidos con `SaleStatusEvent`, direcciones (`Address`), imágenes (`ProductImage`).
- MockPay sandbox cobra en USD: convertir desde PEN con el tipo de cambio y registrar la moneda original.
- Datos demo: 12 productos BenaVente con tallas/colores, 4 usuarios de prueba (cliente, vendedor, almacén, admin), recuadro «Accesos de prueba» en `/login`, reset semanal por GitHub Action.

## Siguiente paso
1. Primer commit + push a `origin/main`.
2. Fase 1: adaptar `api/` (Prisma/Neon, handler Vercel, CORS), migrar + seed en Neon y desplegar `benavente-api` y `benavente` (placeholder) para validar NestJS + Prisma + MockPay en Vercel.

## Trampas / notas
- **Nunca** tocar el repo original `POS-E-commerce` ni su API en Render; BenaVente es independiente.
- El `.env` de `api/` está en `.gitignore` (raíz y api). No imprimir ni commitear secretos.
- La API original usa sobre `{ success, statusCode, timestamp, path, data }` y rutas sin prefijo `/api` (Swagger en `/api/docs`).
- Bugs conocidos de la base original a corregir en Fase 2: cancelar pedido no repone stock; pedidos online guardan `unitCost`/`taxRate` en 0; seed no actualiza stock/imágenes; MockPay con `currency: 'USD'` fijo.
- La API en Vercel usará `DATABASE_URL` pooled en runtime y `DIRECT_URL` para `prisma migrate deploy`.
- Navegador MCP (`browser`) conectado a Opera con sesiones de Vercel, Neon, Render y GitHub. Cerrar pestañas del grupo `benavente-setup` al terminar.
