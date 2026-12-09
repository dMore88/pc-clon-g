// Íconos en pixel art. Los trazos salen de pixelarticons 2.4.2
// (https://github.com/halfmage/pixelarticons, licencia MIT, © Gerrit Halfmann).
// Los íconos de pieza y de estado son versiones propias hechas en Figma con esos trazos.

const UI = {
  "chevron-down": "M17 9v2h-2v2h-2v2h-2v-2H9v-2H7V9h10Z",
  "info-box": "M4 2h16v2H4zm0 18h16v2H4zM2 4h2v16H2zm18 0h2v16h-2zm-9 5h2V7h-2zm0 8h2v-6h-2z",
  close: "M7 19H5V17H7V19ZM19 19H17V17H19V19ZM9 15V17H7V15H9ZM17 17H15V15H17V17ZM11 15H9V13H11V15ZM15 15H13V13H15V15ZM13 13H11V11H13V13ZM11 11H9V9H11V11ZM15 11H13V9H15V11ZM9 9H7V7H9V9ZM17 9H15V7H17V9ZM7 7H5V5H7V7ZM19 7H17V5H19V7Z",
  dollar: "M17 18h-4v4h-2v-4H7v-2h10v2Zm2-2h-2v-3h2v3Zm-2-3H7v-2h10v2ZM7 11H5V8h2v3Zm6-5h4v2H7V6h4V2h2v4Z",
  search: "M22 22h-2v-2h2v2Zm-2-2h-2v-2h2v2Zm-6-2H6v-2h8v2Zm4 0h-2v-2h2v2ZM6 16H4v-2h2v2Zm10 0h-2v-2h2v2ZM4 14H2V6h2v8Zm14 0h-2V6h2v8ZM6 6H4V4h2v2Zm10 0h-2V4h2v2Zm-2-2H6V2h8v2Z",
  "warning-diamond": "M2 10h2v2H2zm0 4h2v-2H2zm20-4h-2v2h2zm0 4h-2v-2h2zM4 8h2v2H4zm0 8h2v-2H4zm16-8h-2v2h2zm0 8h-2v-2h2zM6 6h2v2H6zm0 12h2v-2H6zM18 6h-2v2h2zm0 12h-2v-2h2zM8 4h2v2H8zm0 16h2v-2H8zm8-16h-2v2h2zm0 16h-2v-2h2zM10 2h2v2h-2zm0 20h2v-2h-2zm4-20h-2v2h2zm0 20h-2v-2h2zm-3-5h2v-2h-2zm0-4h2V7h-2z",
  siren: "M6 11h2v5H6zm2-2h2v2H8zm2-2h4v2h-4zm4 2h2v2h-2zm2 2h2v5h-2zM6 16h12v2H6zm-2 4h16v2H4zm0-2h2v2H4zm14 0h2v2h-2zm-7-6h2v4h-2zm9-1h3v2h-3zM1 11h3v2H1zm5-6h2v2H6zm10 0h2v2h-2zm2-2h2v2h-2zM4 3h2v2H4zm7-1h2v3h-2z",
  "thumbs-up": "M2 10h2v12H2zm2 10h14v2H4zm14-4h2v4h-2zm2-4h2v4h-2zm-6-2h6v2h-6zm0-2h2v2h-2zm2-4h2v4h-2zm-2-2h2v2h-2zm-2 2h2v2h-2zm-2 2h2v2h-2zM8 8h2v2H8zm-4 2h4v2H4zm2 2h2v8H6z",
  "question-solid": "M18 4H20V6H22V18H20V20H18V22H6V20H4V18H2V6H4V4H6V2H18V4ZM11 18H13V16H11V18ZM11 15H13V13H15V11H11V15ZM15 11H17V8H15V11ZM7 10H9V8H7V10ZM9 8H15V6H9V8Z",
  question: "M18 22H6V20H18V22ZM6 20H4V18H6V20ZM20 20H18V18H20V20ZM4 18H2V6H4V18ZM13 18H11V16H13V18ZM22 18H20V6H22V18ZM15 13H13V15H11V11H15V13ZM17 11H15V8H17V11ZM9 10H7V8H9V10ZM15 8H9V6H15V8ZM6 6H4V4H6V6ZM20 6H18V4H20V6ZM18 4H6V2H18V4Z",
  pencil: "M4 16H6V18H8V20H10V22H2V14H4V16ZM12 20H10V18H12V20ZM14 18H12V16H14V18ZM10 16H8V14H10V16ZM16 16H14V14H16V16ZM6 14H4V12H6V14ZM12 14H10V12H12V14ZM18 14H16V12H18V14ZM8 12H6V10H8V12ZM14 12H12V10H14V12ZM20 12H18V10H20V12ZM10 10H8V8H10V10ZM18 10H16V8H18V10ZM22 10H20V8H22V10ZM12 8H10V6H12V8ZM16 8H14V6H16V8ZM20 8H18V6H20V8ZM14 6H12V4H14V6ZM18 6H16V4H18V6ZM16 4H14V2H16V4Z",
  check: "M10 18H8v-2h2v2Zm-2-2H6v-2h2v2Zm4-2v2h-2v-2h2Zm-6 0H4v-2h2v2Zm8 0h-2v-2h2v2Zm2-2h-2v-2h2v2Zm2-2h-2V8h2v2Zm2-2h-2V6h2v2Z",
};

// Ícono de una sola tinta: toma el color del texto (currentColor).
export function icono(nombre, clase = "ic") {
  return '<svg class="' + clase + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + UI[nombre] + '"/></svg>';
}

// Íconos de pieza a color: relleno, contorno y detalle con los tonos del diagrama.
const PIEZA = {
  board: [["M3 5h18v14H3z", "pcb-1"], ["M21 21H3v-2h18v2ZM3 19H1V5h2v14Zm20 0h-2V5h2v14ZM21 5H3V3h18v2Z", "dark-3"], ["M7 9H5V7h2v2Zm4 0H9V7h2v2Zm4 0h-2V7h2v2Zm4 0h-2V7h2v2ZM9 13H7v-2h2v2Zm4 0h-2v-2h2v2Zm4 0h-2v-2h2v2ZM18 17H6v-2h12v2Z", "gold-1"]],
  cpu: [["M5 5h14v14H5z", "dark-1"], ["M5 3h14v2H5zm0 16h14v2H5zM3 5h2v14H3zm16 0h2v14h-2zm-8-4h2v2h-2zm0 20h2v2h-2zM1 11h2v2H1zm20 0h2v2h-2zm0-4h2v2h-2zm0 8h2v2h-2zM1 15h2v2H1zm0-8h2v2H1zm6-6h2v2H7zm8 0h2v2h-2zm0 20h2v2h-2zm-8 0h2v2H7z", "dark-3"], ["M9 7h6v2H9zm0 8h6v2H9zM7 9h2v6H7zm8 0h2v6h-2z", "gold-1"]],
  ram: [["M3 6h18v8H3z", "fin"], ["M1 4h22v2H1zm0 2h2v3H1zm0 5h2v7H1zm20 0h2v7h-2zM3 9h2v2H3zm16 0h2v2h-2zm2-3h2v3h-2zM1 18h22v2H1zm2-4h18v2H3zM7 8h2v4H7zm4 0h2v4h-2zm4 0h2v4h-2zM3 16h2v2H3zm4 0h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2zm4 0h2v2h-2z", "dark-3"], ["M5 16h2v2H5zm4 0h2v2H9zm4 0h2v2h-2zm4 0h2v2h-2z", "gold-1"]],
  gpu: [["M3 6h18v10H3z", "fin"], ["M1 2h2v20H1zm2 2h18v2H3zm18 2h2v10h-2zM3 16h18v2H3zm4 2h2v2H7zm2 2h6v2H9zm6-2h2v2h-2zM7 8h2v2H7zm8 0h2v2h-2zM5 10h2v2H5zm8 0h2v2h-2zm-6 2h2v2H7zm8 0h2v2h-2zm-6-2h2v2H9zm8 0h2v2h-2z", "dark-3"]],
  ssd: [["M4 4h14v2h2v14H4z", "fin"], ["M20 22H4V20H6V14H8V20H16V14H18V20H20V22ZM4 20H2V4H4V20ZM22 20H20V6H22V20ZM16 14H8V12H16V14ZM12 10H6V6H12V10ZM20 6H18V4H20V6ZM18 4H4V2H18V4Z", "dark-3"]],
  case: [["M4 8h2V6h4V4h4v2h4v2h2v8h-2v2h-4v2h-4v-2H6v-2H4z", "dark-1"], ["M14 4h4v2h-4zm-4-2h4v2h-4zM6 8h4v2H6zm0 10h4v2H6zm4-8h4v2h-4zm0 10h4v2h-4zm4-12h4v2h-4zm0 10h4v2h-4zM6 4h4v2H6zM2 6h4v2H2zm0 10h4v2H2zM18 6h4v2h-4zm0 10h4v2h-4zM2 6h2v12H2zm18 0h2v12h-2zm-8 6h2v8h-2z", "dark-3"]],
  psu: [["M6 9h12v5h-2v2H8v-2H6z", "dark-1"], ["M16 18h-3v4h-2v-4H8v-2h8v2Zm-8-2H6v-2h2v2Zm10 0h-2v-2h2v2Zm-8-9h4V2h2v5h5v2h-1v5h-2V9H6v5H4V9H3V7h5V2h2v5Z", "dark-3"]],
  cool: [["M2 21h4v-2H2zm0-6h4v-2H2zm4 8h4v-2H6zm0-6h4v-2H6zm4 4h4v-2h-4zm4 2h4v-2h-4zm0-6h4v-2h-4zm-4-2h4v-2h-4zm8 6h4v-2h-4zm0-6h4v-2h-4zm-7-4h2V1h-2zM9 5h6V3H9zM7 7h10V5H7z", "dark-3"]],
};

export function iconoPieza(k) {
  return '<svg class="pic" viewBox="0 0 24 24" aria-hidden="true">' +
    PIEZA[k].map(([d, c]) => '<path d="' + d + '" style="fill:var(--' + c + ')"/>').join("") + "</svg>";
}

// Insignia de estado: marco pixelado con el ícono adentro (ok, bad, warn o neutral).
const MARCO = "M5 0h14v2H5zM5 22h14v2H5zM0 5h2v14H0zM22 5h2v14h-2zM2 2h3v3H2zM19 2h3v3h-3zM2 19h3v3H2zM19 19h3v3h-3z";
const FONDO = "M5 2h14v3h3v14h-3v3H5v-3H2V5h3z";
const GLIFO = { ok: "thumbs-up", bad: "siren", warn: "warning-diamond", neutral: "question-solid" };
export function insignia(estado) {
  return '<svg class="badge ' + estado + '" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path class="fondo" d="' + FONDO + '"/><path class="marco" d="' + MARCO + '"/>' +
    '<svg x="5" y="5" width="14" height="14" viewBox="0 0 24 24"><path class="glifo" d="' + UI[GLIFO[estado]] + '"/></svg></svg>';
}
