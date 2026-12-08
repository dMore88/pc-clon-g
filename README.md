# Clon PC

App personal para configurar un PC de bajo costo que hace de consola en el TV: eliges placa, procesador, memoria, gráfica, disco, caja, fuente y disipador, ves si encajan, qué tan lejos llega (emulación y juegos de PC) y llevas la cuenta del presupuesto en COP.

## Cómo se usa

Abre `index.html` en el navegador. No necesita servidor ni instalación.

- Elige un preset o arma pieza por pieza desde la barra superior.
- El diagrama isométrico se va llenando; los medidores y los chips de nivel muestran hasta dónde llega.
- En **Configuración** abre cada pieza para ver su alcance, recomendaciones y el término de búsqueda para Amazon (en inglés, botón Copiar). Escribe el precio que encuentres.
- **Copiar configuración** deja un resumen de texto con piezas, precios, total, avisos y niveles.

Los precios se guardan solo en el navegador donde los escribes.

## Contenido

| Ruta | Qué es |
|---|---|
| `index.html` | La app (HTML, CSS y JS en línea). |
| `CLAUDE.md` | Contexto y decisiones para Claude Code. |
| `PROMPT_INICIAL.md` | Prompt para arrancar la primera sesión. |
| `ROADMAP.md` | Pendientes y ideas. |
| `docs/guia-pc.md` | Por qué un PC armado frente a mini PC o tablet. |
| `docs/figma.md` | Referencia de diseño. |
| `docs/decisiones.md` | Bitácora de decisiones. |
| `tests/smoke.js` | Prueba de humo con Playwright. |

## Pruebas

```bash
npm install --no-save playwright
npx playwright install chromium
node tests/smoke.js
```

La prueba abre `index.html`, recorre los presets, revisa el estado esperado de cada nivel, una combinación incompatible y que no haya errores en consola.

## Datos al día de

Catálogo y umbrales revisados en diciembre de 2026. Los precios de RAM y SSD cambian rápido por la demanda de IA; confirma antes de comprar.
