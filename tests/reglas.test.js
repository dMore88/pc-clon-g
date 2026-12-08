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
