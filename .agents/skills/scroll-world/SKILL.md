---
name: scroll-world
description: >
  Build an immersive scroll-scrubbed "fly through the world" landing page for any
  industry, brand, or personal portfolio. Uses Magnific MCP (https://mcp.magnific.com)
  or a 100% free local pipeline (rembg + Pillow + Canvas/GSAP) to enhance images,
  remove backgrounds, and produce seamless scroll-driven camera journeys without
  requiring expensive Higgsfield or Monid subscriptions.
allowed-tools: Bash, Read, Write, Edit, AskUserQuestion, Skill
---

# scroll-world (Magnific MCP & Zero-Cost Edition)

Crea landing pages y experiencias interactivas donde el **scroll del usuario controla una cámara continua** a través de un mundo o diorama.

A diferencia de la versión original basada en Higgsfield y Monid (que exige altos costos por clip de video), esta versión introduce una **arquitectura flexible y optimizada para costo $0**:

1. **Mejora y Upscaling de Imágenes:**
   - **Vía Magnific MCP (`https://mcp.magnific.com`):** Si el usuario cuenta con Magnific MCP configurado, permite ejecutar `upscale_image`, `relight` y `creative_upscale` para texturas de ultra-resolución.
   - **Vía Local Costo $0:** Procesamiento de alta nitidez con Pillow / Canvas sin costo por API.
2. **Eliminación de Fondo (Background Removal):**
   - **Vía Magnific MCP:** Herramienta integrada de remoción de fondo con IA.
   - **Vía Local Costo $0:** Script Python `references/background-remover.py` (usando `rembg` o segmentación de canal alpha) 100% offline y gratuito.
3. **Motor de Scroll Scrubbing:**
   - Motor desacoplado y ligero en `references/scrub-engine.js` o integración con GSAP ScrollTrigger + Canvas 2D / Three.js, con soporte nativo para capas transparentes, zoom in/out y transiciones fluidas a 60 FPS.

---

## Paso 0 — Diagnóstico y Selección de Backend

Verifica las herramientas disponibles antes de generar:

1. **Magnific MCP (`https://mcp.magnific.com`):**
   - Comprueba si en tu configuración de herramientas (`mcp_config.json`) está registrado el endpoint `https://mcp.magnific.com`.
   - Si está presente, puedes invocar herramientas de Magnific para mejorar calidad, texturas y remover fondos.
2. **Herramientas Locales (Costo $0):**
   - Comprueba si Python 3 está disponible (`python --version` o `py --version`).
   - Paquete `rembg` o `Pillow` para eliminación de fondo offline.
   - `ffmpeg` / `ffprobe` si se manejan secuencias de video o extracción de fotogramas.

---

## Paso 1 — Definición del Mundo y Escenas

Pregunta al usuario o define:
1. **Concepto / Temática:** Diorama isométrico, cyberpunk, minimalista, portafolio personal, o mundo corporativo.
2. **Escenas de la ruta (3 a 6 escenas recomendadas):**
   - Escena 1: Vista general / Entrada exterior.
   - Escenas intermedias: Zonas de trabajo, laboratorios, proyectos, o áreas de impacto.
   - Escena final: Núcleo del producto, CTA o contacto.
3. **Estilo visual común:** Paleta de colores, iluminación y proporción (16:9 para desktop, 9:16 para móviles).

---

## Paso 2 — Procesamiento Visual: Quitar Fondo y Mejorar Calidad

Para que las escenas y elementos floten dinámicamente con el scroll, es vital extraer los sujetos del fondo:

### Opción A: Vía Magnific MCP
Invoca la herramienta MCP de Magnific:
- `remove_background(image_path=...)` -> Devuelve la imagen PNG transparente con bordes limpios.
- `upscale_image(image_path=..., scale_factor=2)` -> Incrementa resolución y detalle.

### Opción B: Vía Pipeline Local ($0)
Ejecuta el script local incluido en la skill:
```bash
python references/background-remover.py --input "mi_imagen.png" --output "mi_imagen_sin_fondo.png"
```

---

## Paso 3 — Ensamblado del Motor de Scroll (Scrub Engine)

Integra las imágenes en el motor de scroll. El motor acepta:
- Una secuencia de imágenes individuales con scroll scrub (interpolación suave).
- O capas superpuestas (fondo, sujeto sin fondo, primer plano con parallax).

Para proyectos en **React / Vite**, sincroniza con GSAP ScrollTrigger y Lenis Smooth Scroll tal como se implementa en los componentes modulares (`src/components/sections/`).
Para páginas estáticas o HTML vanilla, importa `references/scrub-engine.js`.

---

## Paso 4 — Verificación
- Comprobar que no haya saltos visuales ni tartamudeo en el scroll.
- Validar recorte transparente sin halos blancos o negros.
- Probar fluidez a 60 FPS en resoluciones estándar y móviles.
