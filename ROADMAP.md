# Roadmap

Orden sugerido; el dueño del proyecto decide la prioridad.

## Base técnica
- [x] Decidir stack y estructura (ver `PROMPT_INICIAL.md`).
- [x] Separar estilos, lógica y catálogo sin cambiar comportamiento.
- [x] Catálogo, `TAGS`, `LEVELS` y `PRESETS` como datos aparte.
- [x] Publicar en GitHub Pages.
- [x] Prueba de humo en cada cambio (`tests/smoke.js`).

## Datos y precios
- [x] Precios desde `data/precios.csv` en COP, editados por el dueño; la app solo los muestra.
- [ ] Llenar los precios de `data/precios.csv`.
- [x] Compartir una configuración: enlace con la configuración en la URL, botón Compartir del celular y lista para imprimir o PDF.
- [x] ~~Exportar e importar en JSON~~: lo cubre el enlace para compartir (configuración, tope y precios escritos).
- [ ] Aviso visible de "datos al día de" con la fecha de revisión del catálogo.
- [ ] Revisar el catálogo: RAM y SSD cambian de precio y disponibilidad con frecuencia.
- [ ] Piezas nuevas: más procesadores AM5 y Intel, otras tarjetas de video.

## Producto
- [x] Sacar el Xbox original de Era PS2 (lo subía a 52/15 y dejaba al Ryzen 5 5600G con integrada en No alcanza). Pasó a HD exigente.
- [ ] Recuperar un preset "sin tarjeta de video" (Ryzen 7 8700G con DDR5) si se quiere un atajo aparte.
- [ ] Historial de versiones de una configuración (comparar dos armados).
- [x] ~~Vista para imprimir o compartir la lista de compra~~: quitada en el rediseño PS1; queda Copiar configuración.

## Interfaz
- [x] Tema visual PS1 sobre los tokens de `css/tokens.css` (rediseño del usuario en Figma).
- [ ] Revisar el estilo gráfico del diagrama isométrico.
- [ ] Escala 0-100 anclada a un benchmark público citado (propuesta, sin decidir).

## Ideas descartadas por ahora
- Columna de precio usado.
- Periféricos (control, teclado, cables).
- Rutas de mini PC y tablet dentro de la app (la comparación vive en `docs/guia-pc.md`).
