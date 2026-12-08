// Crea o actualiza data/precios.csv a partir del catálogo.
// Conserva los precios y fechas ya escritos; agrega las piezas nuevas con precio vacío
// y quita las que ya no están en el catálogo. Solo incluye piezas que se compran (te no vacío).
// Uso: npm run plantilla
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { filasConEncabezado, escribirCSV } from "../js/precios.js";

const CATALOGO = new URL("../data/catalogo.json", import.meta.url);
const CSV = new URL("../data/precios.csv", import.meta.url);

const catalogo = JSON.parse(readFileSync(CATALOGO, "utf8"));
const previas = existsSync(CSV) ? filasConEncabezado(readFileSync(CSV, "utf8")) : [];
const porId = Object.fromEntries(previas.map((r) => [r.id, r]));

const filas = [];
for (const cat of catalogo.categorias) {
  for (const o of cat.piezas) {
    if (!o.te) continue;
    const prev = porId[o.id] || {};
    filas.push({ id: o.id, categoria: cat.t, nombre: o.n, busqueda: o.te, precio_cop: prev.precio_cop || "", fecha: prev.fecha || "" });
    delete porId[o.id];
  }
}
const quitadas = Object.keys(porId).filter((id) => id);
writeFileSync(CSV, escribirCSV(filas));
console.log(`precios.csv: ${filas.length} piezas, ${filas.filter((f) => f.precio_cop).length} con precio.`);
if (quitadas.length) console.log("Quitadas (ya no están en el catálogo): " + quitadas.join(", "));
