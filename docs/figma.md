# Referencia de diseño en Figma

Archivo: https://www.figma.com/design/naYRVxyZ2sNekFgv5Z2w8W/PC-Builder (clave `naYRVxyZ2sNekFgv5Z2w8W`)

Página **UI2**, referencia vigente (rediseño PS1, diciembre de 2026):

- **Escritorio · base** (`7:3`), más los estados: ficha abierta, selector abierto, ayuda abierta, escala abierta y editando presupuesto.
- **Celular · base** y **Celular · selector abierto** (hoja inferior).
- **Componentes · PS1**: íconos pixelarticons, íconos de pieza, insignia "Estado", "Pieza ícono" y el encabezado de ventana.
- **Tokens · PS1**: hoja de tokens.

Variables: colección **Primitives** (tonos `navy`, `gray`, `slate`, `blue`, `green`, `red`, `amber`, `pink` y `part/*`) y **Theme** (roles `color/*`, `diagram/*`, `font/*`, `radius/*`, `border/width`). `css/tokens.css` usa los mismos nombres.

La página "UI 1" guarda las versiones anteriores (tema claro).

Si Claude Code tiene el conector de Figma, puede leer los frames con `get_screenshot` y `use_figma`.
