# Bitácora de decisiones

Orden cronológico, diciembre de 2026.

- **Camino elegido: PC armado.** Frente a un mini PC (CPU soldada, solo se mejora RAM y SSD) y una tablet (sin juegos de PC), el PC armado es el único que crece por piezas y reemplaza a la Series S a futuro. Ver `guia-pc.md`.
- **Plataforma:** AM4 es barata pero está al final de su línea (techo Ryzen 7 5800X con DDR4). AM5 tiene más camino pero la DDR5 está cara por la escasez de memoria. La app deja elegir y avisa del techo en la sugerencia de la placa.
- **Gráfica integrada como arranque:** los Ryzen 8600G y 8700G (Radeon 760M y 780M) permiten empezar sin tarjeta de video y dejar la ranura PCIe libre. Corren la tarjeta en PCIe x8.
- **Precios a mano:** Claude no puede consultar Amazon, así que el usuario busca el término en inglés y escribe el precio. Se guarda en `localStorage`. Para compartirlo, **Copiar configuración**.
- **Sin precio usado, sin periféricos, solo PC armado en la app.**
- **De objetivos con nombre de juego a niveles.** Antes: chips "Retro", "Football Life", "PS3", "Series S". Ahora: seis niveles en dos ejes (emulación y juegos de PC), porque la emulación pesa sobre el procesador y los juegos de PC sobre la gráfica. Los ejemplos se dejan en la descripción, no como categorías.
- **Nombres de nivel:** Clásicos, Era PS2, HD exigente / Ligeros, Medios, Nivel consola. "Era PS2" reemplazó a "128 bits".
- **"Medios" fusiona** el mod de fútbol en ajustes recomendados (gráfica 36) con juegos modernos a 1080p medio (gráfica 42) usando el umbral más exigente.
- **Presets como atajos**, no como objetivos. El selector muestra "Personalizado" al cambiar una pieza.
- **Chips de nivel como resultado**, sin pedir clic para ver detalle: la descripción va en un botón aparte.
- **Sin indicador de nivel en la tarjeta de configuración:** sería redundante con los chips.
- **Escala 0-100 propia:** ordena piezas entre sí; los umbrales de cada nivel salen de requisitos publicados. No son mediciones.
- **Stack:** HTML, CSS y JS puros divididos en archivos, sin build ni framework. Se descartó React + shadcn/ui: para una app pequeña, un sistema propio de tokens y componentes basta y el tema PS1 se hará cambiando tokens.
- **Datos aparte:** catálogo, niveles, presets y juegos en `data/*.json`, versionados en el repo. Las etiquetas de Alcance viven dentro de cada pieza (`tags`).
- **Publicación:** repo público `dMore88/pc-clon-g` con GitHub Pages desde `main`.
- **Precios:** en COP directo, en un CSV del repo que la app solo lee (pendiente). Sin API de precios: no hay una pública y gratis para Amazon.
- **Compartir:** enlace con la configuración en la URL, Compartir del celular y vista para imprimir (pendiente).
- **Rediseño:** look and feel PS1, al final, como tema. (Hecho, ver abajo.)
- **Xbox original pasa de Era PS2 a HD exigente.** Era PS2 tomaba su umbral (procesador 52, gráfica 15) solo por el Xbox original; ahora usa el de PS2 y GameCube/Wii (45 y 10). El Ryzen 5 5600G con integrada pasa a cumplir Era PS2. El Xbox original sigue con su propia fila en "Qué podrías correr".
- **Rediseño PS1 (8 de diciembre de 2026).** Diseñado por el usuario en Figma (página UI2) y pasado a la web. Tres zonas en horizontal; selector flotante que abre el ícono de la pieza; ficha flotante desde la segunda línea; escala y ayuda en ventanas; presupuesto con lápiz. Solo tema PS1 por ahora.
- **Se quitan los precios a mano, Compartir, el enlace en la URL e Imprimir.** Los precios salen solo de `data/precios.csv` (guion si falta). Copiar configuración deja texto plano, sin enlace. Las configuraciones viejas compartidas por enlace ya no se abren.
- **Términos en inglés aceptados** cuando son los comunes en Colombia: Motherboard, Chip, GPU, Case.
- **Íconos pixelarticons** (MIT) copiados como trazos en `js/iconos.js`, sin dependencia de npm.
- **Diagrama 3D en la app (9 de diciembre de 2026).** El laboratorio (rama `diagrama-3d`) diseña el diagrama y entrega `lab/diagrama.js`; la app lo carga aparte, lo pone de fondo detrás de las tres columnas en escritorio (corrido a la izquierda, `centroX` 40) y en lugar del SVG en pantallas chicas. La app solo pasa datos (`js/diagrama3d.js`): estado de cada pieza, su `gama` del catálogo, nombre y ficha para la etiqueta, y case SFF si es el mini-ITX. Gira solo, sin arrastre; se pausa con una ventana flotante abierta. El SVG queda de respaldo.
