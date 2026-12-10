# Clon PC

App personal para configurar un PC de bajo costo que hace de consola en el TV: eliges placa, procesador, memoria, gráfica, disco, caja, fuente y disipador, ves si encajan, qué tan lejos llega (emulación y juegos de PC) y llevas la cuenta del presupuesto en COP.

Publicada en **https://dmore88.github.io/pc-clon-g/** (se actualiza sola con cada push a `main`).

## Cómo se usa

Tres zonas en horizontal (en el celular, una columna):

- **Izquierda:** medidores de procesador y gráfica. El ícono ⓘ explica la escala; el botón **?** de abajo abre "Cómo leer esto" y las fuentes.
- **Centro:** presupuesto (se edita con el lápiz) y total, el diagrama isométrico y los seis niveles en columnas, cada uno con sus emuladores y juegos de ejemplo debajo (lo que no corre se ve apagado).
- **Derecha:** el preset y las 8 piezas. El **ícono** de cada pieza abre el selector; su color dice el estado (verde encaja, ámbar con reservas, rojo no encaja, gris sin elegir). La **segunda línea** abre la ficha: precio, ficha técnica, término de búsqueda para Amazon (en inglés, se selecciona para copiar) y avisos.
- **Copiar configuración** deja en el portapapeles un resumen de texto con piezas, precios, total, avisos y niveles.

Los precios salen solo de `data/precios.csv`; si una pieza no tiene precio se ve un guion. El presupuesto y las piezas elegidas se guardan en el navegador.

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
| `css/tokens.css` | Tema PS1: primitivos por tono, roles, tipografía, radios y bordes (mismos nombres que en Figma). |
| `css/base.css` | Reglas generales. |
| `css/componentes.css` | Botones, menús, chips, medidores, fichas de pieza, insignias y ventanas flotantes. |
| `css/app.css` | Distribución de la página y el diagrama. |
| `js/app.js` | Interfaz: estado, eventos y pintado. |
| `js/reglas.js` | Compatibilidad, recomendaciones, puntajes y niveles (funciones puras). |
| `js/rig.js` | Diagrama isométrico SVG (respaldo si el 3D no carga). |
| `js/diagrama3d.js` | Puente con el diagrama 3D: le pasa estado, gama y datos de cada pieza. |
| `lab/diagrama.js`, `lab/piezas-3d.js`, `lab/diagrama.config.json` | Diagrama 3D, hecho en el laboratorio (rama `diagrama-3d`). |
| `vendor/three/` | three.js (MIT), copiado sin npm. |
| `js/datos.js`, `js/formato.js` | Carga de datos y formato COP. |
| `js/precios.js` | Lectura y escritura de `precios.csv`. |
| `js/iconos.js` | Íconos en pixel art ([pixelarticons](https://github.com/halfmage/pixelarticons), MIT) y los de pieza y estado. |
| `data/catalogo.json` | Piezas por categoría, con sus etiquetas de Alcance (`tags`) y su `gama` (baja, media, alta) para el color del diagrama 3D. |
| `data/niveles.json` | Niveles y umbrales. `marca` pone la rayita del nivel en el medidor. |
| `data/presets.json` | Atajos que llenan las 8 piezas. |
| `data/juegos.json` | Emuladores y juegos de ejemplo; `nivel` dice bajo qué chip van. |
| `data/precios.csv` | Precios en COP, uno por pieza que se compra. |
| `tests/` | Pruebas de reglas (`npm test`) y prueba de humo en navegador (`npm run smoke`). |
| `scripts/servidor.js` | Servidor local sin dependencias. |
| `CLAUDE.md`, `ROADMAP.md`, `docs/` | Contexto, pendientes, guía y decisiones. |

## Actualizar el catálogo

Edita los JSON de `data/` y corre `npm test`: revisa que los ids no se repitan, que los presets usen piezas que existen y que la escala esté entre 0 y 100. Luego haz push.

## Precios

`data/precios.csv` tiene una fila por pieza que se compra: `id,categoria,nombre,busqueda,precio_cop,fecha`. Llena `precio_cop` en COP, con o sin puntos (`1.500.000` o `1500000`); vacío = sin precio. `fecha` es opcional, para recordar cuándo lo revisaste. Se puede editar en GitHub (también desde el celular) o en Sheets y exportarlo como CSV. No cambies las columnas `id`.

Si agregas o quitas piezas del catálogo, pon la lista al día sin perder los precios escritos:

```bash
npm run plantilla
```

## Pruebas

```bash
npm install
npx playwright install chromium
npm test
npm run smoke
```

`npm test` revisa las reglas y los datos sin navegador. `npm run smoke` abre la app, recorre los presets y el estado esperado de cada nivel, el selector, la ficha, las ventanas, el presupuesto, Copiar configuración, los precios del CSV, la vista de celular y que no haya errores en consola.

## Datos al día de

Catálogo y umbrales revisados en diciembre de 2026. Los precios de RAM y SSD cambian rápido por la demanda de IA; confirma antes de comprar.
