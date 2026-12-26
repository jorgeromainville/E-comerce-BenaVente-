# Diseño y assets de BenaVente

Todos los recursos visuales de la tienda son **ilustraciones vectoriales originales** creadas para BenaVente (no hay fotos de stock ni imágenes de terceros). Se generan de forma procedural con dos scripts y se optimizan a WebP/PNG en `web/public/`.

## Dirección de arte

- **Paleta:** hueso `#F3EEE4` / `#EDE6DA`, tinta `#121826`, cobalto `#1F3CFF`, arena `#D8C7B2`, gris niebla `#8A8F98`, denim `#3B5B7E`.
- **Tipografías:** Bricolage Grotesque (títulos) y DM Sans (texto), ambas SIL Open Font License 1.1 (Google Fonts). En `fonts/` solo están los pesos usados para rasterizar la imagen OG.
- **Motivos de marca:** arco editorial, punto cobalto, línea cobalto, etiqueta cosida cobalto con monograma «B» y prendas planas con luz cálida de estudio.
- **Estilo:** ilustración plana editorial, sin rostros detallados, sombras suaves y textura de papel hueso.

## Contenido

| Archivo | Uso | Texto alternativo sugerido |
| --- | --- | --- |
| `web/public/images/hero-benavente.webp` (1920×1080) | Hero de campaña en inicio | Dos modelos con ropa funcional BenaVente en una azotea limeña al atardecer |
| `web/public/images/editorial-taller.webp` (1600×1067) | Bloque editorial «Nosotros» | Costurera peruana trabajando algodón pima en un taller de confección |
| `web/public/images/og-benavente.png` (1200×630) | Open Graph / Twitter | BenaVente — Ropa funcional hecha en Perú |
| `web/public/images/products/*.webp` (800×1000) | Fichas de producto | Ver tabla inferior |
| `web/public/favicon.svg`, `favicon.ico`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | Icono de marca (monograma B en cobalto) | — |

### Fichas de producto (`web/public/images/products/`)

| Archivo | Texto alternativo |
| --- | --- |
| `polo-pima-hueso.webp` | Polo Pima Hueso de algodón pima peruano con cuello redondo y dos botones |
| `polo-pima-cobalto.webp` | Polo Pima Cobalto de algodón pima en azul cobalto profundo |
| `polo-oversize-tinta.webp` | Polo Oversize Tinta de algodón pesado con hombros caídos y bolsillo al pecho |
| `polo-manga-larga-brisa.webp` | Polo Manga Larga Brisa en algodón ligero color arena |
| `casaca-cortaviento-lima.webp` | Casaca Cortaviento Lima con capucha, cierres sellados y bolsillos con cierre |
| `casaca-denim-sierra.webp` | Casaca Denim Sierra de denim rígido con bolsillos frontales y botones metálicos |
| `hoodie-felpa-bruma.webp` | Hoodie Felpa Bruma con capucha forrada, bolsillo canguro y puños acanalados |
| `pantalon-cargo-ruta.webp` | Pantalón Cargo Ruta en algodón ripstop con bolsillos laterales amplios |
| `jogger-tecnico-niebla.webp` | Jogger Técnico Niebla con puños ajustados y bolsillos con cierre |
| `pantalon-recto-andes.webp` | Pantalón Recto Andes de twill de algodón con corte recto |
| `gorra-cobalto.webp` | Gorra Cobalto de algodón con visera curva y bordado BenaVente |
| `tote-lona-hueso.webp` | Tote Lona Hueso de lona gruesa de algodón con correas reforzadas |

## Regenerar los assets

Los scripts requieren `sharp` y `opentype.js` (no forman parte del bundle de la web; instálalos en una carpeta temporal o como devDependencies si vas a regenerar):

```bash
pnpm add sharp opentype.js
node design/generate-products.mjs   # 12 SVG + WebP de producto
node design/generate-campaign.mjs   # hero, editorial, OG e iconos
```

- `design/generate-products.mjs`: genera las 12 prendas planas (parámetros de color/tipo por producto) en `design/svg/products/` y los WebP en `web/public/images/products/`.
- `design/generate-campaign.mjs`: genera `design/svg/hero-benavente.svg`, `editorial-taller.svg`, `og-benavente.svg` y rasteriza hero/editorial/OG/iconos. La OG convierte los textos de marca a trazos con `opentype.js` para no depender de fuentes instaladas.
- `design/svg/`: fuentes vectoriales editables de todos los assets.
- `design/fonts/`: Bricolage Grotesque 800, DM Sans 500 y DM Sans 700 (SIL OFL 1.1, Google Fonts).

## Nota sobre Dreamina

La Fase 3 contemplaba generar fotografía con `dreamina-canvas-cli`, pero la cuenta de Dreamina tenía 0 créditos y el generador de imágenes integrado falló con credenciales inválidas (probado también con Seedream 5.5). Se optó por ilustraciones SVG propias de marca, sin costo externo y coherentes con la identidad hueso/tinta/cobalto.
