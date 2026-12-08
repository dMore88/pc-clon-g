// Formato de números en pesos colombianos: 1.500.000, sin decimales.
export function fmt(n) {
  return n.toLocaleString("es-CO", { maximumFractionDigits: 0 });
}

// Deja solo los dígitos de un texto escrito a mano.
export function digits(s) {
  return String(s).replace(/[^0-9]/g, "");
}

// Quita etiquetas HTML de los textos del catálogo.
export function sinHtml(s) {
  return s.replace(/<[^>]+>/g, "");
}
