# Marca y microcopy de BenaVente

Guía breve de identidad verbal para toda la web (español de Perú, tono cercano y seguro, sin inventar datos).

## Identidad

- **Nombre:** BenaVente (siempre con V mayúscula; nunca "Benavente" ni "Bena Vente").
- **Promesa:** ropa funcional peruana para el día a día: polos de algodón pima, casacas, pantalones y accesorios.
- **Personalidad:** cercana, directa, orgullosa de lo peruano sin exagerar; habla de tú («tu pedido», «tu carrito»), frases cortas y concretas.
- **Lo que sí podemos afirmar (datos reales del catálogo y ajustes):** algodón pima peruano en los polos, prendas funcionales por clima de costa y sierra, precios en soles con equivalencia en dólares, IGV 18 % incluido, envío a domicilio S/ 12 (gratis desde S/ 150), recojo en tienda en Av. Larco 345, Miraflores, Lima; atención en hola@benavente.pe y +51 999 888 777; Instagram @benavente.pe.
- **Lo que NO decimos:** años de experiencia, número de clientes, «hecho a mano», certificaciones, marcas de algodón, tiempos de entrega exactos no configurados ni promesas de stock que no estén en la API. Nada de «envío gratis» sin aclarar el umbral.
- **Pago:** MockPay es una pasarela de prueba (sandbox). En checkout y gracias indicar «Pago de prueba con MockPay» y no prometer cobros reales.

## Paleta y tipografía

- Hueso `#F3EEE4` (fondo), tinta `#141414`/`#121826` (texto), cobalto `#1F3CFF` (acción y acento), arena `#D8C7B2`, gris niebla `#8A8F98`.
- Títulos: **Bricolage Grotesque** (tracking ajustado, tamaños grandes en hero). Texto: **DM Sans**.
- Botones primarios: cobalto con texto hueso, esquinas redondeadas (pill o `rounded-full`), foco visible cobalto. Secundario: borde tinta sobre hueso.

## Microcopy base

### Navegación y shell
- Inicio · Tienda · Nosotros · Ayuda
- Buscador: placeholder «Busca polos, casacas, pantalones…», `aria-label="Buscar productos"`.
- Selector de moneda: `S/` y `US$` (etiqueta «Moneda»). Cambia la visualización; el pedido se registra en la moneda base de la tienda (PEN) o según checkout.
- Carrito: «Tu carrito», vacío: «Tu carrito está vacío. Empieza por lo que más te gusta.»
- CTA: «Ver la tienda», «Comprar ahora», «Agregar al carrito», «Seguir comprando».

### Inicio
- Antetítulo: «Ropa funcional hecha en Perú».
- Titular hero: «Hecho para tu día a día.» / alterno: «Ropa que te acompaña, de Lima a los Andes.»
- Bajada: «Polos de algodón pima, casacas pensadas para el clima de la costa y la sierra, y pantalones cómodos para moverse. Precios en soles con equivalencia en dólares.»
- Beneficios (sin inventar): «Algodón pima peruano», «Envío a todo el Perú · gratis desde S/ 150», «Recojo en Miraflores», «Paga en soles o dólares».
- Categorías: Polos, Casacas, Pantalones, Accesorios (con sus descripciones reales del catálogo).
- Destacados: «Los favoritos de la tienda».
- Editorial: «Confeccionado con calma, pensado para durar.» (tono, sin cifras inventadas).
- Cierre: «¿Listo para tu próximo básico?» + «Ir a la tienda».

### Catálogo y ficha
- Título: «Tienda». Subtítulo: «Todo para vestirte sin pensarlo dos veces.»
- Filtros: Categoría, Talla, Precio (rango en soles), Orden («Relevancia», «Precio: menor a mayor», «Precio: mayor a menor», «Novedades»).
- Vacío: «No encontramos prendas con esos filtros. Prueba limpiar la búsqueda.»
- Error de carga: «No pudimos cargar el catálogo. Revisa tu conexión e inténtalo otra vez.»
- Ficha: «Elige color y talla», «Talla», «Color», «Cantidad», «Agotado en esta combinación», «Quedan pocas unidades», «Envío gratis desde S/ 150», «Pago seguro con MockPay (prueba)».
- Stock: mostrar stock real por variante; deshabilitar tallas/colores sin stock.

### Carrito y checkout
- Carrito: «Resumen del pedido», «Subtotal», «Envío», «Gratis», «IGV incluido (18 %)», «Total», «Ir a pagar».
- Checkout: «¿Cómo quieres recibirlo?» → «Envío a domicilio» / «Recojo en tienda» (Av. Larco 345, Miraflores, Lima). «Tus datos», «Dirección de entrega», «Método de pago» → «MockPay (pago de prueba)». Botón: «Confirmar pedido y pagar».
- Errores: «No pudimos procesar tu pedido. Revisa los datos e inténtalo de nuevo.» / stock: «Una prenda se quedó sin stock mientras comprabas. Actualiza tu carrito.»
- Gracias: «¡Gracias por tu compra!», «Tu pedido está confirmado cuando MockPay nos confirme el pago.» Mostrar número de pedido, estado y resumen.

### Cuenta
- Login: «Hola de nuevo», «Entrar», «Crear cuenta», «Recuperar contraseña no está disponible en la demo».
- Recuadro «Accesos de prueba» (solo para evaluar la demo): cliente@benavente.pe / Cliente123! (y admin/vendedor/almacén en la nota de demo).
- Registro: «Crea tu cuenta para seguir tus pedidos.»
- Mis pedidos: «Mis pedidos», vacío: «Todavía no tienes pedidos. Cuando hagas el primero, lo verás aquí.»
- Direcciones: «Tus direcciones», «Agregar dirección», «Predeterminada».
- Cancelación: «Cancelar pedido» (solo si el estado lo permite), confirmación: «Se devolverá el importe y repondremos el stock de cada prenda.»

### Admin / POS (Fase 5)
- Navegación: Dashboard, Pedidos, Productos, Inventario, POS, Ajustes, Usuarios (según rol).
- POS: «Abrir caja», «Cerrar caja», «Nueva venta», «Monto recibido», «Vuelto», «Efectivo», «Tarjeta», «Transferencia», «Venta registrada».
- Inventario: «Stock bajo», «Ajustar stock», «Kárdex», «Entrada», «Salida», «Ajuste», «Devolución».
- Ajustes: «Tipo de cambio (S/ por US$)», «Costo de envío (S/)», «Envío gratis desde (S/)», «IGV (%)», «Datos de la tienda».

### Estados y accesibilidad
- Cargando: «Cargando…» con `aria-busy`; nunca dejar la pantalla en blanco.
- Botones deshabilitados: explicar por qué (sin stock, falta dirección, etc.).
- Enlaces con foco visible; iconos acompañados de texto o `aria-label`; imágenes con `alt` de `design/README.md`.
- Fechas y moneda: formato Perú (`S/ 79.90`, `US$ 21.31`), sin inventar impuestos distintos a IGV 18 %.
