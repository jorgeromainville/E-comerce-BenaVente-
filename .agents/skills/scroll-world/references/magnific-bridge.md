# Integración con Magnific MCP (`https://mcp.magnific.com`)

Este documento especifica cómo conectar y utilizar el servidor MCP oficial de Magnific en tu asistente de IA.

---

## 1. Configuración de Conexión MCP

Para habilitar Magnific MCP en tu entorno de agentes o en Claude Desktop / Antigravity, añade la entrada a tu archivo `mcp_config.json`:

```json
{
  "mcpServers": {
    "magnific": {
      "url": "https://mcp.magnific.com",
      "type": "sse",
      "headers": {
        "Authorization": "Bearer TU_API_KEY_O_TOKEN_MAGNIFIC"
      }
    }
  }
}
```

O en Claude Desktop (**Settings** > **Connectors**):
- **Nombre:** Magnific
- **URL:** `https://mcp.magnific.com`
- Completa el inicio de sesión OAuth cuando se te solicite.

---

## 2. Herramientas Disponibles a través del MCP

Una vez conectado, el agente tiene acceso a las siguientes capacidades:

### 1. `upscale_image` / `creative_upscale`
- **Propósito:** Aumentar la resolución de imágenes estáticas de escenas o retratos, rellenando microdetalles fotorrealistas (poros, texturas de ropa, reflejos).
- **Parámetros comunes:**
  - `image_url` o `image_base64`: Imagen a mejorar.
  - `scale_factor`: `2x` o `4x`.
  - `creativity`: Rango de 0 a 10 (0 = fidelidad estricta al original; 5+ = mayor invención de detalles finos).
  - `prompt`: Guía textual para afinar la iluminación o estilo.

### 2. `remove_background`
- **Propósito:** Recortar automáticamente al sujeto, personaje u objeto del diorama con bordes suaves de canal alpha.
- **Retorno:** Imagen PNG transparente de alta fidelidad sin halos.

### 3. `relight`
- **Propósito:** Modificar la iluminación del sujeto o escena para armonizarla con el fondo (ej. luz ambiental azulada nocturna para modo programador).

### 4. `get_team_credit_usage`
- **Propósito:** Consultar el balance y consumo de créditos de la cuenta antes y después de cada operación.

---

## 3. Estrategia Híbrida: Costo $0 vs Magnific

| Tarea | Opción Costo $0 (Local) | Opción Magnific MCP |
| :--- | :--- | :--- |
| **Quitar Fondo** | `python references/background-remover.py` (usando `rembg` o Pillow) | `remove_background` vía Magnific MCP |
| **Mejorar Imagen** | Filtros de nitidez / interpolación Lanczos en Pillow o Sharp | `creative_upscale` con super-resolución por IA |
| **Efecto Scroll** | GSAP ScrollTrigger + Canvas 2D (`scrub-engine.js`) | GSAP ScrollTrigger + Canvas 2D (`scrub-engine.js`) |
