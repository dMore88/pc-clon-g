// Pruebas de las reglas y de la coherencia de los datos. Sin navegador.
// Uso: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { armarDatos } from "../js/datos.js";
import { check, scores, goalState, presetName, totals, summaryText, emptySel } from "../js/reglas.js";

const leer = (f) => JSON.parse(readFileSync(new URL("../data/" + f, import.meta.url)));
const D = armarDatos({
  catalogo: leer("catalogo.json"), niveles: leer("niveles.json"),
  presets: leer("presets.json"), juegos: leer("juegos.json"),
});
const nivelesDe = (sel) => D.LEVELS.map((l) => goalState(scores(D, sel), l).lv);

test("cada preset da los niveles esperados y no tiene piezas incompatibles", () => {
  const esperado = {
    "Clásicos": ["ok", "bad", "bad", "warn", "bad", "bad"],
    "Era PS2": ["ok", "ok", "bad", "ok", "bad", "bad"],
    "HD exigente": ["ok", "ok", "ok", "ok", "ok", "bad"],
    "Nivel consola": ["ok", "ok", "ok", "ok", "ok", "ok"],
  };
  for (const p of D.PRESETS) {
    assert.deepEqual(nivelesDe(p.s), esperado[p.n], p.n);
    const malos = Object.entries(check(D, p.s).flags).filter(([, f]) => f === "bad");
    assert.deepEqual(malos, [], p.n);
    assert.equal(presetName(D, p.s), p.n);
  }
});

test("sin piezas, nada alcanza y el preset es Ninguno", () => {
  const sel = emptySel(D);
  assert.deepEqual(nivelesDe(sel), ["bad", "bad", "bad", "bad", "bad", "bad"]);
  assert.equal(presetName(D, sel), "Ninguno");
});

test("cambiar una pieza de un preset lo vuelve Personalizado", () => {
  assert.equal(presetName(D, { ...D.PRESETS[0].s, gpu: "rx6600" }), "Personalizado");
});

test("socket distinto entre placa y procesador marca ambas piezas", () => {
  const f = check(D, { ...D.PRESETS[1].s, board: "b650m" }).flags;
  assert.equal(f.board, "bad");
  assert.equal(f.cpu, "bad");
});

test("procesador sin integrada y sin tarjeta no da imagen", () => {
  const f = check(D, { ...D.PRESETS[1].s, gpu: "igpu" }).flags;
  assert.equal(f.cpu, "bad");
  assert.equal(f.gpu, "bad");
});

test("caja mini-ITX: placa micro-ATX, fuente ATX y disipador de torre no caben", () => {
  const f = check(D, { ...D.PRESETS[3].s, case: "itx" }).flags;
  assert.equal(f.case, "bad");
  assert.equal(f.psu, "bad");
  assert.equal(f.cool, "bad");
});

test("5700X con el ventilador incluido avisa que no trae", () => {
  const f = check(D, { ...D.PRESETS[1].s, cpu: "r5700x", cool: "stock" }).flags;
  assert.equal(f.cool, "bad");
});

test("con la integrada, la gráfica usa el puntaje ig del procesador", () => {
  const s = scores(D, { ...D.PRESETS[0].s, cpu: "r8600g", board: "b650m", ram: "d5_16" });
  assert.equal(s.gpu, 22);
});

test("umbral Justo: entre 85% y 100% en alguna medida", () => {
  const nivel = { need: { cpu: 100, gpu: 100, ram: 16 } };
  assert.equal(goalState({ cpu: 100, gpu: 100, ram: 16 }, nivel).lv, "ok");
  assert.equal(goalState({ cpu: 85, gpu: 100, ram: 16 }, nivel).lv, "warn");
  assert.equal(goalState({ cpu: 84, gpu: 100, ram: 16 }, nivel).lv, "bad");
});

test("el total suma solo piezas con precio y cuenta las que faltan", () => {
  const sel = D.PRESETS[0].s;
  assert.deepEqual(totals(D, sel, { r5600g: 450000 }), { total: 450000, missing: 5 });
  assert.match(summaryText(D, sel, { r5600g: 450000 }, 1500000), /Total: \$450\.000 \(faltan 5 precios\) · tope \$1\.500\.000/);
});

test("datos: ids únicos, términos de búsqueda en texto y escala 0-100", () => {
  const ids = new Set();
  for (const c of D.CATS) for (const o of c.piezas) {
    assert.ok(!ids.has(o.id), "id repetido: " + o.id); ids.add(o.id);
    assert.equal(typeof o.te, "string", o.id);
    assert.ok(Array.isArray(o.tags), o.id);
    for (const k of ["cpu", "gpu", "ig"]) if (k in o && o[k] >= 0) assert.ok(o[k] <= 100, o.id + "." + k);
  }
  for (const p of D.PRESETS) for (const c of D.CATS) assert.ok(ids.has(p.s[c.k]), p.n + " usa una pieza que no existe: " + p.s[c.k]);
});

/* ============ precios.csv ============ */
import { leerCSV, preciosDesdeCSV, escribirCSV } from "../js/precios.js";

test("CSV: comillas, comas dentro del nombre y precios con o sin puntos", () => {
  assert.deepEqual(leerCSV('a,"b, c","d ""e"""\r\n1,2,3\n'), [["a", "b, c", 'd "e"'], ["1", "2", "3"]]);
  const csv = "id,categoria,nombre,busqueda,precio_cop,fecha\n" +
    'r5600,Procesador,"Ryzen 5, 5600",x,1.250.000,2026-12\nb550m,Placa,B550M,x,480000,\nd4_16,Memoria,16GB,x,,\n';
  assert.deepEqual(preciosDesdeCSV(csv), { r5600: 1250000, b550m: 480000 });
});

test("CSV: escribir y volver a leer da lo mismo", () => {
  const filas = [{ id: "igpu", categoria: "Gráfica", nombre: "Ninguna, usar la integrada", busqueda: "", precio_cop: "", fecha: "" }];
  assert.equal(preciosDesdeCSV(escribirCSV(filas)).igpu, undefined);
  assert.deepEqual(leerCSV(escribirCSV(filas))[1], ["igpu", "Gráfica", "Ninguna, usar la integrada", "", "", ""]);
});

test("data/precios.csv tiene cada pieza que se compra, sin ids de más", () => {
  const filas = leerCSV(readFileSync(new URL("../data/precios.csv", import.meta.url), "utf8"));
  assert.deepEqual(filas[0], ["id", "categoria", "nombre", "busqueda", "precio_cop", "fecha"]);
  const enCSV = filas.slice(1).map((f) => f[0]).sort();
  const compra = D.CATS.flatMap((c) => c.piezas.filter((o) => o.te).map((o) => o.id)).sort();
  assert.deepEqual(enCSV, compra, "corre npm run plantilla para ponerlo al día");
});

/* ============ compartir ============ */
import { enlaceDe, leerEnlace } from "../js/compartir.js";

test("enlace: ida y vuelta conserva piezas, tope y precios escritos", () => {
  const sel = { ...D.PRESETS[1].s, ssd: null };
  const h = enlaceDe(D, sel, 1200000, { r5600: 450000, w550: 200000, rx6600: 999 });
  assert.equal(h, "#c=b550m.r5600.d4_16.gtx1650.-.matxc.w550.stock&t=1200000&p=r5600:450000,w550:200000");
  assert.deepEqual(leerEnlace(D, h), { sel, budget: 1200000, prices: { r5600: 450000, w550: 200000 } });
});

test("enlace: ignora ids que no existen, precios raros y hashes ajenos", () => {
  const r = leerEnlace(D, "#c=zzz.r5600&p=r5600:abc,b550m:100&t=-5");
  assert.equal(r.sel.board, null);
  assert.equal(r.sel.cpu, "r5600");
  assert.equal(r.sel.ram, null);
  assert.equal(r.budget, null);
  assert.deepEqual(r.prices, {});
  assert.equal(leerEnlace(D, ""), null);
  assert.equal(leerEnlace(D, "#otra-cosa"), null);
});
