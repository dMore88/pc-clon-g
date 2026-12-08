# Prompt para la primera sesión de Claude Code

Pega esto tal cual al abrir Claude Code en la carpeta del proyecto.

---

Este repo es "Clon PC": una app personal para configurar un PC económico que hará de consola conectada al TV. Hoy es un único `index.html` autocontenido que ya está aprobado como prototipo. Lee primero `CLAUDE.md` (contexto, decisiones tomadas, niveles y reglas), luego `README.md`, `ROADMAP.md`, `docs/guia-pc.md` y `docs/figma.md`. Abre `index.html` en el navegador y corre `tests/smoke.js` para ver cómo se comporta hoy.

**Objetivo de esta sesión: decidir el stack y la estructura antes de escribir código.**

Es una app para una sola persona, sin backend, que debe poder publicarse gratis (GitHub Pages u otro hosting estático) y abrirse también desde el navegador del celular o del TV. Los datos que más cambian son el catálogo de piezas y los umbrales, y quiero poder actualizarlos sin tocar la interfaz. Los precios los escribo yo, y hoy solo viven en el navegador.

Propón dos o tres opciones de stack y estructura (puede ser seguir con HTML, CSS y JS puros dividido en archivos, o un framework ligero con herramienta de build). Para cada una dime en pocas líneas:
- qué ganamos y qué perdemos,
- cuánto trabajo es migrar desde el `index.html` actual,
- cómo quedaría el despliegue,
- cómo se actualiza el catálogo.

Dime cuál recomiendas y por qué. Si la mejor opción es no cambiar casi nada, dilo. **Espera mi respuesta antes de migrar nada.**

Cuando yo apruebe, el orden de trabajo es:

1. Dividir sin cambiar el comportamiento: separar estilos, lógica y catálogo. El catálogo (piezas, `TAGS`, `LEVELS`, `PRESETS`) pasa a ser datos aparte de la interfaz. Verificar con `tests/smoke.js` y con una captura antes y después.
2. Publicar en GitHub Pages.
3. Resolver el guardado de precios: exportar e importar en JSON, y que se pueda abrir la misma configuración en otro dispositivo.
4. Atender `ROADMAP.md` en el orden que yo diga.

Reglas del proyecto:
- Interfaz y textos en español (Colombia). Precios en COP con el formato `1.500.000`.
- Los términos de búsqueda para Amazon van en inglés; no hay enlaces a Amazon.
- No inventes precios ni mediciones. La escala 0-100 es una estimación propia y así se dice.
- No reabras las decisiones de `CLAUDE.md` sin preguntarme.
- Respóndeme corto y en español. Si te pido una opinión, en pocas líneas.
