# Roadmap

Orden sugerido; el dueño del proyecto decide la prioridad.

## Base técnica
- [ ] Decidir stack y estructura (ver `PROMPT_INICIAL.md`).
- [ ] Separar estilos, lógica y catálogo sin cambiar comportamiento.
- [ ] Catálogo, `TAGS`, `LEVELS` y `PRESETS` como datos aparte.
- [ ] Publicar en GitHub Pages.
- [ ] Prueba de humo en cada cambio (`tests/smoke.js`).

## Datos y precios
- [ ] Exportar e importar la configuración y los precios en JSON, para usarla en otro dispositivo.
- [ ] Aviso visible de "datos al día de" con la fecha de revisión del catálogo.
- [ ] Revisar el catálogo: RAM y SSD cambian de precio y disponibilidad con frecuencia.
- [ ] Piezas nuevas: más procesadores AM5 y Intel, otras tarjetas de video.

## Producto
- [ ] Ver si el nivel "Clásicos" debería dejar fuera el Xbox original (hoy el Ryzen 5 5600G con integrada queda justo en Era PS2 por esa sola razón).
- [ ] Recuperar un preset "sin tarjeta de video" (Ryzen 7 8700G con DDR5) si se quiere un atajo aparte.
- [ ] Historial de versiones de una configuración (comparar dos armados).
- [ ] Vista para imprimir o compartir la lista de compra.

## Ideas descartadas por ahora
- Columna de precio usado.
- Periféricos (control, teclado, cables).
- Rutas de mini PC y tablet dentro de la app (la comparación vive en `docs/guia-pc.md`).
