# Clon PC

App personal para configurar un PC de bajo costo que hace de consola en el TV: eliges placa, procesador, memoria, gráfica, disco, caja, fuente y disipador, ves si encajan, qué tan lejos llega (emulación y juegos de PC) y llevas la cuenta del presupuesto en COP.

Publicada en **https://dmore88.github.io/pc-clon-g/** (se actualiza sola con cada push a `main`).

## Cómo se usa

- Elige un preset o arma pieza por pieza desde la barra superior.
- El diagrama isométrico se va llenando; los medidores y los chips de nivel muestran hasta dónde llega.
- En **Configuración** abre cada pieza para ver su alcance, recomendaciones y el término de búsqueda para Amazon (en inglés, botón Copiar). Escribe el precio que encuentres.
- **Copiar configuración** deja un resumen de texto con piezas, precios, total, avisos y niveles.

Los precios se guardan solo en el navegador donde los escribes.

## Abrirla en tu PC

La app carga sus datos desde `data/`, así que no funciona con doble clic sobre `index.html`. Hay que abrirla con un servidor local:

```bash
npm start
```

y entrar a http://localhost:8080. (Sin Node: `python3 -m http.server 8080`.)

## Estructura

| Ruta | Qué es |
|---|---|
| `index.html` | Estructura de la página. |
| `css/tokens.css` | Colores, tipografías, radios y sombras. Un tema nuevo solo cambia este archivo. |
| `css/base.css` | Reglas generales. |
| `css/componentes.css` | Botones, menús, chips, medidores, avisos. |
| `css/app.css` | Distribución de la página y el diagrama. |
| `js/app.js` | Interfaz: estado, eventos y pintado. |
| `js/reglas.js` | Compatibilidad, recomendaciones, puntajes y niveles (funciones puras). |
| `js/rig.js` | Diagrama isométrico. |
| `js/datos.js`, `js/formato.js` | Carga de datos y formato COP. |
| `data/catalogo.json` | Piezas por categoría, con sus etiquetas de Alcance (`tags`). |
| `data/niveles.json` | Niveles y umbrales. `marca` pone la rayita del nivel en el medidor. |
| `data/presets.json` | Atajos que llenan las 8 piezas. |
| `data/juegos.json` | Lista de "Qué podrías correr". |
| `tests/` | Pruebas de reglas (`npm test`) y prueba de humo en navegador (`npm run smoke`). |
| `scripts/servidor.js` | Servidor local sin dependencias. |
| `CLAUDE.md`, `ROADMAP.md`, `docs/` | Contexto, pendientes, guía y decisiones. |

## Actualizar el catálogo

Edita los JSON de `data/` y corre `npm test`: revisa que los ids no se repitan, que los presets usen piezas que existen y que la escala esté entre 0 y 100. Luego haz push.

## Pruebas

```bash
npm install
npx playwright install chromium
npm test
npm run smoke
```

`npm test` revisa las reglas y los datos sin navegador. `npm run smoke` abre la app, recorre los presets, revisa el estado esperado de cada nivel, una combinación incompatible y que no haya errores en consola.

## Datos al día de

Catálogo y umbrales revisados en diciembre de 2026. Los precios de RAM y SSD cambian rápido por la demanda de IA; confirma antes de comprar.
