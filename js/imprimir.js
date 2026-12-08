// Lista de compra para imprimir o guardar como PDF.
import { fmt } from "./formato.js";
import { cur, check, scores, goalState, presetName, totals } from "./reglas.js";

export function htmlImpresion(D, sel, prices, budget, url, fecha) {
  const ck = check(D, sel), s = scores(D, sel), { total, missing } = totals(D, sel, prices);
  const filas = D.CATS.map((cat) => {
    const o = cur(D, sel, cat.k);
    if (!o) return "<tr><th>" + cat.t + '</th><td colspan="3" class="vacio">Sin elegir</td></tr>';
    const pr = prices[o.id];
    return "<tr><th>" + cat.t + "</th><td>" + o.n + "<small>" + o.sp + "</small></td><td><code>" + (o.te || "—") + "</code></td>" +
      '<td class="n">' + (o.te ? (pr ? "$" + fmt(pr) : "sin precio") : "incluido") + "</td></tr>";
  }).join("");
  const notas = ck.notes.length
    ? ck.notes.map((n) => '<li class="' + n.lv + '">' + n.txt + "</li>").join("")
    : '<li class="ok">Todo encaja.</li>';
  const niveles = D.LEVELS.map((lv) => {
    const st = goalState(s, lv);
    return '<li class="' + st.lv + '"><b>' + lv.g + " · " + lv.s + ":</b> " + st.lbl + (st.by ? " — " + st.by : "") + "</li>";
  }).join("");
  return '<h1>Clon PC · Lista de compra</h1>' +
    '<p class="meta">Configuración: ' + presetName(D, sel) + " · " + fecha + "</p>" +
    '<table><thead><tr><th>Pieza</th><th>Elegida</th><th>Buscar en Amazon (en inglés)</th><th class="n">Precio (COP)</th></tr></thead>' +
    "<tbody>" + filas + "</tbody><tfoot>" +
    '<tr><th colspan="3">Total' + (missing ? " (faltan " + missing + " precio" + (missing > 1 ? "s" : "") + ")" : "") + '</th><td class="n">' + (total ? "$" + fmt(total) : "—") + "</td></tr>" +
    '<tr><th colspan="3">Tope</th><td class="n">' + (budget ? "$" + fmt(budget) : "—") + "</td></tr></tfoot></table>" +
    "<h2>Compatibilidad</h2><ul>" + notas + "</ul>" +
    "<h2>Niveles</h2><ul>" + niveles + "</ul>" +
    '<p class="meta">Potencia en escala propia de 0 a 100, estimada para comparar piezas entre sí (no son mediciones): procesador ' +
    s.cpu + ", gráfica " + s.gpu + ", RAM " + s.ram + "GB.</p>" +
    '<p class="meta">Abrir esta configuración: <span class="url">' + url + "</span></p>";
}
