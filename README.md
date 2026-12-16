# BenaVente

Tienda online de ropa peruana **funcional** (no una demo): catálogo, carrito, cuenta, checkout con MockPay sandbox, pedidos y panel administrativo con POS e inventario. Precios en soles (PEN) con equivalencia en dólares (USD).

> Estado: Fase 0 (fundación). Ver `FASE.md` para la hoja de ruta y `MEMORY.md` para el avance resumido.

## Estructura

```
E-comerce-BenaVente-/
├─ api/     NestJS 12 + Prisma 7 + PostgreSQL (Neon)  → Vercel: benavente-api
├─ web/     React 18 + TypeScript + Vite + Tailwind   → Vercel: benavente
├─ .agents/skills/  skills de frontend y flujo de trabajo
├─ AGENTS.md  reglas para agentes
├─ FASE.md    hoja de ruta por fases
└─ MEMORY.md  estado entre sesiones
```

## Enlaces

- Tienda: pendiente de deploy (`https://benavente.vercel.app`)
- API: pendiente de deploy (`https://benavente-api.vercel.app`)
- Repo: https://github.com/jorgeromainville/E-comerce-BenaVente-

## Documentación

- Reglas y trampas de dominio: `AGENTS.md`
- Roadmap y criterios de cierre: `FASE.md`
- Estado actual: `MEMORY.md`
