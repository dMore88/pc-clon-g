# Clon PC

App personal para configurar un PC de bajo costo que hará de "consola" conectada al TV. El dueño del proyecto lo arma él mismo (DIY) y lo irá mejorando pieza por pieza. La app lo ayuda a elegir piezas, ver si encajan, estimar qué tan lejos llega y llevar la cuenta del presupuesto.

Estado actual: HTML, CSS y JS puros divididos en archivos, sin build ni framework (stack decidido en diciembre de 2026, ver `docs/decisiones.md`). Sistema propio de tokens (`css/tokens.css`) y componentes (`css/componentes.css`). Datos en `data/*.json`. Publicada en GitHub Pages desde `main`: https://dmore88.github.io/pc-clon-g/ (repo `dMore88/pc-clon-g`). Necesita servidor local para abrirse (`npm start`).

## Usuario y contexto

- Habla español (Colombia). Toda la interfaz y los textos van en español.
- Presupuesto: 1.000.000 COP como meta, hasta 1.500.000 COP. Precios en COP, sin decimales, formato `1.500.000`.
- Compra en Amazon de EE. UU. Por eso cada pieza trae un término de búsqueda **en inglés** para copiar y pegar (no hay enlace a Amazon). Los precios los escribe él en `data/precios.csv` porque Claude no puede consultar tiendas.
- Uso ocasional del equipo: no pagar potencia que no va a usar.
- Va conectado al TV por HDMI y se juega con un control de Xbox que ya tiene.
- A futuro lejano, quiere reemplazar su Xbox Series S por este PC mejorando una pieza a la vez.

## Decisiones tomadas (no reabrir sin que él lo pida)

- Solo el camino "PC armado". Mini PC y tablet se evaluaron en `docs/guia-pc.md` y quedaron fuera de la app.
- Sin columna de precio usado y sin periféricos (control, teclado, cable).
- Nada de nombrar juegos concretos en los niveles ni en los presets. Se habla de **grupos de consolas** y de **tipos de juego por exigencia**; los juegos van como ejemplos. (Debajo de cada chip de nivel van los emuladores y juegos de ejemplo de ese nivel, de `juegos.json` con su campo `nivel`: ahí sí se nombran, como "Football Life en ajustes bajos" bajo Ligeros.)
- Los precios viven solo en `data/precios.csv` (COP, los escribe el usuario; la app solo los muestra). Sin precio se ve un guion. No hay precios a mano en la app.
- Sin Compartir, sin enlace en la URL y sin Imprimir (quitados en el rediseño PS1). Solo **Copiar configuración**, que deja texto plano en el portapapeles para pegarlo en el chat.
- Sin indicador de "nivel" dentro de la tarjeta de configuración: los chips de nivel bajo el diagrama ya lo dicen.
- El estado de cada pieza va en el fondo de su ícono (verde encaja, ámbar con reservas, rojo no encaja, gris sin elegir). En el selector cada opción lleva su insignia y dice "No compatible" o "Con reservas" en texto.
- El selector de pieza se abre **solo** con el ícono de la pieza; la ficha se abre y cierra desde la segunda línea de la fila. "Escala propia" y "Cómo leer esto + Fuentes" van en ventanas flotantes. En el celular las ventanas salen como hoja desde abajo.

## Modelo de datos (`data/`)

`catalogo.json` tiene `categorias` (board, cpu, ram, gpu, ssd, case, psu, cool), cada una con sus `piezas`. Cada pieza lleva `id`, `n` (nombre), `mini` (descripción corta del menú), `sp` (ficha técnica), `pw` (etiqueta de potencia), `gama` (`baja`, `media` o `alta`: el color de la pieza en el diagrama 3D; vacía en los cases y en "usar la integrada"), `te` (término de búsqueda en inglés; vacío = no se compra), `tags` (etiquetas cortas de "Alcance") y campos propios según la categoría (socket, tipo de RAM, factor de forma, `cpu` y `gpu` en escala 0-100, vatios, largos, etc.). `niveles.json` guarda los niveles y umbrales (`marca` = en qué medidor se dibuja su rayita), `presets.json` los atajos, `juegos.json` los ejemplos que van bajo cada chip de nivel (`nivel` = nombre del nivel) y `precios.csv` los precios en COP (los llena el usuario; `npm run plantilla` lo sincroniza con el catálogo sin borrar precios). El título de cada categoría (`t`) es el que se ve en la lista: Motherboard, Chip, RAM, GPU, Disco, Case, Fuente, Disipador. Las reglas que usan esos campos viven en `js/reglas.js`.

Escala 0-100: es **estimación propia** para ordenar piezas entre sí, no mediciones. Debe decirse en la interfaz (ventana del ícono ⓘ junto a cada medidor). La gráfica integrada de un procesador usa su campo `ig` como puntaje de gráfica cuando la gráfica elegida es "Ninguna, usar la integrada".

## Niveles (umbrales mínimos, escala propia)

| Eje | Nivel | Qué agrupa | Procesador | Gráfica | RAM |
|---|---|---|---|---|---|
| Emulación | Clásicos | 8, 16 y 32 bits, N64, PSP | 30 | 5 | 8 GB |
| Emulación | Era PS2 | PS2, GameCube, Wii | 45 | 10 | 8 GB |
| Emulación | HD exigente | PS3 en nivel recomendado, Xbox original | 62 | 40 | 16 GB |
| Juegos de PC | Ligeros | indies, 2D, mods en ajustes bajos | 50 | 14 | 16 GB |
| Juegos de PC | Medios | mods en ajustes recomendados, modernos a 1080p medio | 60 | 42 | 16 GB |
| Juegos de PC | Nivel consola | lo que mueve una consola actual de gama de entrada | 62 | 50 | 16 GB |

Estado de un nivel: **Cumple** si todo llega al umbral, **Justo** si está entre 85% y 100% en alguna medida y ninguna cae por debajo, **No alcanza** si algo queda bajo 85%. Los umbrales salen de requisitos publicados (RPCS3, el mod de fútbol Football Life, tablas de fuente de ASUS y NZXT); ver "Fuentes" al pie de la app.

## Presets (atajos que llenan las 8 piezas)

Ninguno, Clásicos, Era PS2, HD exigente, Nivel consola. El selector muestra "Personalizado" cuando las piezas no coinciden con ninguno. Resultado esperado de los chips por preset en `tests/smoke.js` y `tests/reglas.test.js`.

## Reglas de compatibilidad que la app ya valida

Socket procesador-placa; BIOS de B450 con Ryzen 5000; tipo de RAM (DDR4/DDR5) y número de ranuras; módulo único = canal simple; procesador sin gráfica integrada y sin tarjeta; integrada muy básica; PCIe x8 en 8600G/8700G con tarjeta; factor de forma placa-caja; largo de la gráfica contra la caja; formato de fuente (SFX/ATX); vatios de la fuente contra la gráfica y el consumo total; ventilador incluido; altura del disipador contra la caja.

## Diseño

Referencia en Figma, ver `docs/figma.md`. Tema único PS1: fondo azul noche, tres zonas en horizontal (medidores, diagrama, configuración), tipografías Press Start 2P (títulos y cifras) y VT323 (todo lo demás), ventanas flotantes de plástico gris, íconos pixelarticons. Un solo acento azul; verde, ámbar y rojo solo para estado. Tokens en dos capas (primitivos por tono y roles), con los mismos nombres que las variables de Figma. Diagrama 3D de fondo (`lab/diagrama.js`, three.js en `vendor/three/`): lo diseña el laboratorio en la rama `diagrama-3d` y la app solo lo monta y le pasa datos desde `js/diagrama3d.js` (estado y gama de cada pieza, líneas de la etiqueta y case regular o SFF). Para actualizarlo se traen de esa rama `lab/diagrama.js`, `lab/piezas-3d.js`, `lab/diagrama.config.json` y `vendor/three/`; el contrato está al inicio de `lab/diagrama.js`. Si el 3D no carga, queda el diagrama SVG de `js/rig.js`.

## Cómo trabajar aquí

- Antes de cambiar el stack o la estructura, proponer opciones y esperar su visto bueno (ver `PROMPT_INICIAL.md`).
- Cambios de comportamiento: correr `npm test` y `npm run smoke` antes y después.
- Colores, tipografías, radios y sombras solo como variables de `css/tokens.css`; los componentes no llevan valores sueltos.
- Los datos del catálogo caducan (RAM y SSD están caros en 2026 por la demanda de IA). Si se agregan piezas, mantener `te` en inglés y la escala 0-100 coherente con las vecinas.
- No inventar precios. Los precios los escribe el usuario.
- Texto de interfaz en español; se aceptan términos en inglés comunes en Colombia (MOTHERBOARD, GPU, CASE...).
- Respuestas al usuario: concisas y en español; si pide opinión, en pocas líneas.
