// Enlace para compartir una configuración: todo va en la parte de la URL después de #,
// que no se envía a ningún servidor. Formato:
//   #c=b550m.r5600.d4_16.rtx3050.nvme1t.matxc.w550.stock&t=1500000&p=r5600:450000,b550m:480000
// c = una pieza por categoría en el orden del catálogo ("-" = sin elegir)
// t = tope en COP · p = precios escritos a mano (solo de las piezas elegidas)
import { cur } from "./reglas.js";

export function enlaceDe(D, sel, budget, manuales) {
  const ids = D.CATS.map((c) => sel[c.k] || "-").join(".");
  const p = D.CATS.map((c) => cur(D, sel, c.k))
    .filter((o) => o && o.te && manuales[o.id] && !D.PRECIOS[o.id])
    .map((o) => o.id + ":" + manuales[o.id]).join(",");
  return "#c=" + ids + (budget ? "&t=" + budget : "") + (p ? "&p=" + p : "");
}

// Devuelve { sel, budget, prices } o null si el hash no es un enlace de Clon PC.
// Ignora ids que no existen en el catálogo y valores que no sean números.
export function leerEnlace(D, hash) {
  const q = new URLSearchParams(String(hash || "").replace(/^#/, ""));
  const c = q.get("c");
  if (!c) return null;
  const partes = c.split(".");
  const sel = {};
  D.CATS.forEach((cat, i) => {
    const id = partes[i];
    sel[cat.k] = id && cat.piezas.some((o) => o.id === id) ? id : null;
  });
  const t = /^\d+$/.test(q.get("t") || "") ? parseInt(q.get("t"), 10) : null;
  const prices = {};
  (q.get("p") || "").split(",").forEach((par) => {
    const [id, v] = par.split(":");
    if (id && /^\d+$/.test(v || "") && +v > 0 && Object.values(sel).includes(id)) prices[id] = parseInt(v, 10);
  });
  return { sel, budget: t, prices };
}
