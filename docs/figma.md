# Referencia de diseño en Figma

Archivo: https://www.figma.com/design/naYRVxyZ2sNekFgv5Z2w8W/PC-Builder?node-id=1-2

Página "UI 1". Contiene dos frames:

- **Armador de consola PC** (`4:2`): réplica fiel de la app antes de los últimos cambios de diseño, con el SVG real del diagrama.
- **Clon PC** (`1:431`): la versión que diseñó el dueño del proyecto, **es la referencia vigente**. Cambios clave frente a la réplica: título "Clon PC", presets en un desplegable arriba a la derecha, selectores sin puntos, tope y total dentro del diagrama, objetivos como chips bajo los medidores con botón "Descripción", configuración en acordeón con punto de estado junto al nombre, etiquetas de "Alcance", recomendación en cuadro azul y caja de texto de Amazon con botón "Copiar".

La app actual (`index.html`) ya implementa esa versión, con una diferencia a propósito: los chips de nivel son seis (tres de emulación y tres de juegos de PC) en lugar de los cuatro del frame.

Si Claude Code tiene el conector de Figma, puede leer el frame con `get_design_context` y `get_screenshot` usando la clave de archivo `naYRVxyZ2sNekFgv5Z2w8W` y el nodo `1:431`.
