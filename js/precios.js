// Precios desde data/precios.csv (columnas: id,categoria,nombre,busqueda,precio_cop,fecha).
// El precio se escribe en COP, con o sin puntos: 1.500.000 o 1500000. Vacío = sin precio.
import { digits } from "./formato.js";

export const COLUMNAS = ["id", "categoria", "nombre", "busqueda", "precio_cop", "fecha"];

// Lee CSV con comillas ("a, b") y comillas dobles escapadas (""). Devuelve filas como arreglos.
export function leerCSV(texto) {
  const filas = [];
  let fila = [], campo = "", comillas = false;
  const t = texto.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (comillas) {
      if (ch === '"' && t[i + 1] === '"') { campo += '"'; i++; }
      else if (ch === '"') comillas = false;
      else campo += ch;
    } else if (ch === '"') comillas = true;
    else if (ch === ",") { fila.push(campo); campo = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      fila.push(campo); filas.push(fila); fila = []; campo = "";
    } else campo += ch;
  }
  if (campo !== "" || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter((f) => f.some((c) => c.trim() !== ""));
}

// Convierte filas en objetos usando la primera fila como encabezado.
export function filasConEncabezado(texto) {
  const [enc, ...resto] = leerCSV(texto);
  if (!enc) return [];
  const cols = enc.map((c) => c.trim());
  return resto.map((f) => Object.fromEntries(cols.map((c, i) => [c, (f[i] || "").trim()])));
}

// { id: precio } solo con las filas que tienen precio.
export function preciosDesdeCSV(texto) {
  const out = {};
  filasConEncabezado(texto).forEach((r) => {
    const d = digits(r.precio_cop || "");
    if (r.id && d && +d > 0) out[r.id] = parseInt(d, 10);
  });
  return out;
}

function celda(v) {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function escribirCSV(filas) {
  return [COLUMNAS, ...filas.map((r) => COLUMNAS.map((c) => r[c]))].map((f) => f.map(celda).join(",")).join("\n") + "\n";
}
