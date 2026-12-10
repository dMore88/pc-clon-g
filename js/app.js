// Interfaz de Clon PC: estado, eventos y pintado.
import { cargarDatos } from "./datos.js";
import { fmt, digits } from "./formato.js";
import { emptySel, cur, check, tip, scores, goalState, gameState, presetName, totals, summaryText } from "./reglas.js";
import { buildRig, paintRig } from "./rig.js";
import { iniciar3D, pintar3D, pausa3D } from "./diagrama3d.js";
import { icono, iconoPieza, insignia } from "./iconos.js";

/* ============ guardado en el navegador ============ */
const LS = { s: "armador3.sel", b: "armador3.tope", viejo: "armador3.precios" };
function load(k, f) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }

// Los estados de pieza: verde encaja, ámbar con reservas, rojo no encaja, gris sin elegir.
const ESTADO = { ok: "ok", warn: "warn", bad: "bad", none: "neutral" };
const FLAGTXT = { ok: "Encaja", warn: "Con reservas", bad: "No encaja con esta config.", none: "Sin elegir" };

const $ = (id) => document.getElementById(id);
function el2(t, c) { const e = document.createElement(t); if (c) e.className = c; return e; }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function iniciar(D) {
  const { CATS, PRESETS, LEVELS, GAMES } = D;
  const EMPTY = emptySel(D);
  let sel = Object.assign({}, EMPTY, load(LS.s, {}));
  const precios = D.PRECIOS; // solo los de data/precios.csv
  let budget = load(LS.b, 1500000);
  // Los precios escritos a mano ya no existen: se borra lo que haya quedado guardado.
  try { localStorage.removeItem(LS.viejo); } catch (e) { /* sin almacenamiento */ }
  const C = (k) => cur(D, sel, k);
  const catDe = (k) => CATS.find((c) => c.k === k);
  const precioTxt = (o) => !o.te ? "incluido" : precios[o.id] ? "$" + fmt(precios[o.id]) : "$ –";

  /* ---- íconos fijos ---- */
  document.querySelectorAll(".ib[data-pop=escala]").forEach((b) => { b.innerHTML = icono("info-box"); });
  $("ayuda").innerHTML = icono("question");
  $("budgetedit").innerHTML = icono("pencil");
  $("presetch").innerHTML = icono("chevron-down");
  document.querySelectorAll(".pop .cerrar").forEach((b) => { b.innerHTML = icono("close"); });

  /* ---- marcas de nivel en los medidores ---- */
  ["cpu", "gpu"].forEach((eje) => {
    const marcas = LEVELS.filter((l) => l.marca === eje).sort((a, b) => a.need[eje] - b.need[eje]);
    const track = $("m-" + eje).parentNode, tks = $("tks-" + eje);
    marcas.forEach((l, i) => {
      const x = l.need[eje] + "%";
      const tk = el2("i", "tk"); tk.style.left = x; track.appendChild(tk);
      const em = el2("em", i === 0 && marcas.length > 1 ? "l" : "r"); em.style.left = x; em.textContent = l.s; tks.appendChild(em);
    });
  });

  /* ---- chips de nivel ---- */
  const goalsEl = $("goals");
  [...new Set(LEVELS.map((l) => l.g))].forEach((grp, gi, grupos) => {
    const lab = el2("span"); lab.textContent = grp; goalsEl.appendChild(lab);
    const box = el2("div", "lvcols");
    LEVELS.forEach((lv, i) => {
      if (lv.g !== grp) return;
      const col = el2("div", "lvcol");
      const c = el2("span", "chip"); c.dataset.g = i; c.textContent = lv.s; col.appendChild(c);
      const ul = el2("ul", "glist"); ul.dataset.nivel = lv.s; col.appendChild(ul);
      box.appendChild(col);
    });
    goalsEl.appendChild(box);
    if (gi === grupos.length - 1) {
      const db = el2("button", "lnk gtoggle"); db.type = "button"; db.id = "gtoggle"; db.textContent = "Descripción"; goalsEl.appendChild(db);
    }
  });
  $("gtoggle").addEventListener("click", function () {
    const o = $("gdetail").classList.toggle("open");
    this.textContent = o ? "Ocultar descripción" : "Descripción";
  });
  buildRig($("rig"));
  // el 3D carga aparte; mientras tanto (o si falla) se ve el SVG
  iniciar3D($("d3"), (si) => $("diag").classList.toggle("con3d", si));

  /* ============ ventanas flotantes ============ */
  // Una sola abierta a la vez. En pantalla ancha flotan junto a lo que las abrió;
  // en el celular salen como hoja desde abajo (ver css/app.css).
  let abierta = null; // { pop, btn, clave }
  const velo = $("velo");
  const esHoja = () => matchMedia("(max-width:699px)").matches;
  function cerrarPop() {
    if (!abierta) return;
    abierta.pop.hidden = true;
    pausa3D(false);
    if (abierta.btn) abierta.btn.setAttribute("aria-expanded", "false");
    velo.hidden = true;
    const { pop, btn } = abierta; abierta = null;
    // si el foco estaba dentro de la ventana, vuelve al botón que la abrió
    if (btn && pop.contains(document.activeElement)) btn.focus();
  }
  // lado: "izq" a la izquierda del ancla; "abajo" debajo; "debajo-der" debajo y alineada a la derecha; "arriba" encima.
  function abrirPop(pop, btn, clave, ancla, lado) {
    cerrarPop();
    pop.hidden = false;
    if (btn) btn.setAttribute("aria-expanded", "true");
    abierta = { pop, btn, clave };
    pausa3D(true);
    if (esHoja()) { velo.hidden = false; pop.style.left = pop.style.top = ""; }
    else {
      const r = ancla.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
      const sx = scrollX, sy = scrollY, m = 12;
      let x, y;
      if (lado === "izq") { x = r.left - m - w; y = r.top; }
      else if (lado === "debajo-der") { x = r.right - w; y = r.bottom + 6; }
      else if (lado === "arriba") { x = r.left; y = r.top - 8 - h; }
      else { x = r.left; y = r.bottom + 8; }
      x = Math.max(m, Math.min(x, innerWidth - w - m));
      y = Math.max(m, Math.min(y, innerHeight - h - m));
      pop.style.left = (x + sx) + "px"; pop.style.top = (y + sy) + "px";
    }
    const foco = pop.querySelector(".opt.on") || pop.querySelector(".cerrar");
    if (foco) foco.focus({ preventScroll: true });
  }
  function alternar(pop, btn, clave, ancla, lado, llenar) {
    if (abierta && abierta.clave === clave) { cerrarPop(); return; }
    if (llenar) llenar();
    abrirPop(pop, btn, clave, ancla, lado);
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest(".cerrar")) { cerrarPop(); return; }
    if (!abierta) return;
    if (e.target.closest(".pop") || e.target.closest("[data-pop],.tile,.pl2")) return;
    cerrarPop();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { cerrarPop(); closePreset(); cancelarPresu(); } });
  addEventListener("resize", () => { if (abierta && !esHoja()) cerrarPop(); });
  // las ventanas flotantes van fijas a la página: si se desplaza una columna, se cierran
  document.querySelectorAll(".centro,.der").forEach((z) => z.addEventListener("scroll", () => { if (abierta && !esHoja()) cerrarPop(); }, { passive: true }));

  // escala y ayuda
  document.querySelectorAll(".ib[data-pop=escala]").forEach((b) => {
    b.addEventListener("click", () => alternar($("pop-escala"), b, "escala", b.closest(".mh"), "abajo"));
  });
  $("ayuda").addEventListener("click", () => alternar($("pop-ayuda"), $("ayuda"), "ayuda", $("ayuda"), "abajo"));

  // ficha de una pieza: se abre desde la segunda línea de su fila
  function llenarFicha(k) {
    const cat = catDe(k), o = C(k), ck = check(D, sel), f = ck.flags[k];
    let h = '<div class="pop-h"><span id="pop-ficha-t">' + esc(cat.t) + " · " + FLAGTXT[f] + '</span><button type="button" class="cerrar" aria-label="Cerrar">' + icono("close") + "</button></div>";
    h += '<div class="ficha-n">' + insignia(ESTADO[f]) + "<span>" + esc(o.n) + "</span></div>";
    h += '<div class="fila">' + icono("dollar") + "<span>" + (o.te ? (precios[o.id] ? "$" + fmt(precios[o.id]) : "–") : "Incluido") + "</span></div>";
    h += '<div class="fila">' + icono("info-box") + "<span>" + esc(o.sp) + "</span></div>";
    if (o.te) h += '<div class="fila">' + icono("search") + '<span class="termino" title="Término de búsqueda en Amazon">' + esc(o.te) + "</span></div>";
    ck.msgs[k].forEach((m) => { h += '<div class="fila ' + m.lv + '">' + icono("warning-diamond") + "<span>" + m.txt + "</span></div>"; });
    const tp = tip(D, sel, k);
    if (tp) h += '<div class="fila">' + icono("info-box") + "<span>" + tp + "</span></div>";
    $("pop-ficha").innerHTML = h;
  }

  // selector de una pieza: se abre con el ícono de su fila
  function llenarSelector(k) {
    const cat = catDe(k);
    let h = '<div class="pop-h"><span id="pop-sel-t">' + esc(cat.t) + ' · Elige una pieza</span><button type="button" class="cerrar" aria-label="Cerrar">' + icono("close") + '</button></div><div class="opts" role="listbox" aria-labelledby="pop-sel-t">';
    cat.piezas.forEach((o) => {
      const f = check(D, Object.assign({}, sel, { [k]: o.id })).flags[k];
      const on = sel[k] === o.id;
      const lab = f === "bad" ? "No compatible" : f === "warn" ? "Con reservas" : "";
      h += '<button type="button" class="opt' + (on ? " on" : "") + '" role="option" aria-selected="' + on + '" data-k="' + k + '" data-id="' + o.id + '">' +
        insignia(f === "none" ? "neutral" : ESTADO[f]) + '<span class="opt-tx"><span class="opt-1"><span class="opt-n">' + esc(o.n) + "</span>" +
        (lab ? '<span class="opt-l">' + lab + "</span>" : "") + '<span class="opt-p">' + precioTxt(o) + '</span></span><span class="opt-m">' + esc(o.mini) + "</span></span></button>";
    });
    $("pop-sel").innerHTML = h + "</div>";
  }
  $("pop-sel").addEventListener("click", (e) => {
    const op = e.target.closest(".opt"); if (!op) return;
    const k = op.dataset.k;
    sel[k] = op.dataset.id; save(LS.s, sel);
    cerrarPop(); render();
    const t = document.querySelector('.tile[data-k="' + k + '"]'); if (t) t.focus();
  });

  const plistEl = $("plist");
  plistEl.addEventListener("click", (e) => {
    const t = e.target.closest(".tile");
    if (t) { const k = t.dataset.k; alternar($("pop-sel"), t, "sel-" + k, t, "izq", () => llenarSelector(k)); return; }
    const l = e.target.closest(".pl2");
    if (l && !l.classList.contains("static")) {
      const k = l.dataset.k;
      alternar($("pop-ficha"), l, "ficha-" + k, l, "debajo-der", () => llenarFicha(k));
    }
  });

  /* ---- presets ---- */
  const pBtn = $("presetbtn"), pMenu = $("presetmenu");
  let h = '<button type="button" class="mi" data-p="-1"><span class="mn">Ninguno</span><span class="md">Empezar desde cero.</span></button>';
  PRESETS.forEach((p, i) => { h += '<button type="button" class="mi" data-p="' + i + '"><span class="mn">' + p.n + '</span><span class="md">' + p.d + "</span></button>"; });
  pMenu.innerHTML = h;
  function closePreset() { pMenu.hidden = true; pBtn.setAttribute("aria-expanded", "false"); }
  pBtn.addEventListener("click", () => {
    const open = !pMenu.hidden; cerrarPop();
    if (open) { closePreset(); return; }
    pMenu.hidden = false; pBtn.setAttribute("aria-expanded", "true");
  });
  pMenu.addEventListener("click", (e) => {
    const it = e.target.closest(".mi"); if (!it) return;
    const i = +it.dataset.p;
    sel = i < 0 ? Object.assign({}, EMPTY) : Object.assign({}, PRESETS[i].s);
    save(LS.s, sel); closePreset(); render();
  });
  document.addEventListener("click", (e) => { if (!e.target.closest("#presetdd")) closePreset(); });

  /* ---- presupuesto: se edita con el lápiz ---- */
  const bEl = $("budget"), bVal = $("budgetv"), bBtn = $("budgetedit");
  let editando = false;
  function pintarPresu() {
    bVal.textContent = budget ? "$" + fmt(budget) : "—";
    bVal.hidden = editando; bEl.hidden = !editando;
    bBtn.innerHTML = icono(editando ? "check" : "pencil");
    bBtn.classList.toggle("on", editando);
    bBtn.setAttribute("aria-label", editando ? "Guardar presupuesto" : "Editar presupuesto");
  }
  function editarPresu() {
    editando = true; bEl.value = budget ? fmt(budget) : ""; pintarPresu(); bEl.focus(); bEl.select();
  }
  function guardarPresu() {
    const d = digits(bEl.value); budget = d ? parseInt(d, 10) : 0; save(LS.b, budget);
    editando = false; pintarPresu(); render(); bBtn.focus();
  }
  function cancelarPresu() { if (!editando) return; editando = false; pintarPresu(); }
  bBtn.addEventListener("click", () => { if (editando) guardarPresu(); else editarPresu(); });
  bEl.addEventListener("input", () => { const d = digits(bEl.value); bEl.value = d ? fmt(parseInt(d, 10)) : ""; });
  bEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); guardarPresu(); }
    if (e.key === "Escape") { e.stopPropagation(); cancelarPresu(); bBtn.focus(); }
  });
  bEl.addEventListener("blur", (e) => { if (editando && e.relatedTarget !== bBtn) guardarPresu(); });
  pintarPresu();

  /* ============ pintar ============ */
  function render() {
    const ck = check(D, sel), s = scores(D, sel);
    const c = C("cpu"), g = C("gpu");

    const nombres = {};
    CATS.forEach((cat) => { const o = C(cat.k); nombres[cat.k] = o ? o.n : ""; });
    paintRig(sel, g, ck.flags, nombres);
    pintar3D(CATS, C, ck.flags);

    $("m-cpu").style.width = Math.min(100, s.cpu) + "%";
    $("m-gpu").style.width = Math.min(100, s.gpu) + "%";
    $("ml-cpu").textContent = c ? (s.cpu + " / 100 · " + c.n) : "Sin elegir";
    $("ml-gpu").textContent = g ? (s.gpu + " / 100 · " + (g.id === "igpu" ? (c ? (c.igN || "sin integrada") : "integrada") : g.n)) : "Sin elegir";

    let gh = "";
    const chipEls = goalsEl.querySelectorAll(".chip");
    LEVELS.forEach((lv, i) => {
      const st = goalState(s, lv);
      chipEls[i].className = "chip " + st.lv;
      chipEls[i].title = st.lbl;
      gh += '<div class="gcard"><h4>' + lv.s + '<span class="vd ' + st.lv + '">' + st.lbl + "</span></h4><p>" + lv.ex + ".</p><p>" +
        (st.by ? "<b>" + st.by + "</b> " : "") + lv.why + '</p><span class="nd">Procesador ' + lv.need.cpu + " · Gráfica " + lv.need.gpu + " · RAM " + lv.need.ram + "GB</span></div>";
    });
    $("gdetail").innerHTML = gh;

    let rows = "";
    CATS.forEach((cat) => {
      const o = C(cat.k), f = ck.flags[cat.k], st = o ? ESTADO[f] : "neutral";
      const tile = '<button type="button" class="tile ' + st + '" data-k="' + cat.k + '" aria-haspopup="dialog" aria-expanded="false" aria-label="Elegir ' + esc(cat.t) + " (" + (o ? FLAGTXT[f] : "sin elegir") + ')" title="' + (o ? FLAGTXT[f] : "Sin elegir") + '">' + iconoPieza(cat.k) + "</button>";
      const linea1 = '<div class="pl1"><span class="pk">' + esc(cat.t) + '</span><span class="pn' + (o ? "" : " empty") + '">' + (o ? esc(o.n) : "Sin elegir") + "</span>" +
        (o ? '<span class="pp num">' + precioTxt(o) + "</span>" : "") + "</div>";
      const linea2 = o
        ? '<button type="button" class="pl2" data-k="' + cat.k + '" aria-haspopup="dialog" aria-expanded="false" aria-label="Ver ficha de ' + esc(o.n) + '">' + icono("info-box") + '<span class="ps" title="' + esc(o.sp) + '">' + esc(o.sp) + "</span></button>"
        : '<span class="pl2 static"><span class="ps">Elige con el ícono</span></span>';
      rows += '<div class="pitem" data-k="' + cat.k + '"><div class="ptx">' + linea1 + linea2 + "</div>" + tile + "</div>";
    });
    plistEl.innerHTML = rows;

    const { total, missing } = totals(D, sel, precios);
    const tEl = $("total");
    tEl.textContent = total ? "$" + fmt(total) : "—";
    tEl.classList.toggle("over", budget > 0 && total > budget);
    $("totlab").textContent = total && missing ? "Total · faltan " + missing : "Total";
    tEl.title = budget > 0 && total > budget ? "Te pasas por $" + fmt(total - budget) : "";

    goalsEl.querySelectorAll(".glist").forEach((ul) => {
      ul.innerHTML = GAMES.filter((ga) => ga.nivel === ul.dataset.nivel).map((ga) => {
        const st = gameState(s, ga);
        return '<li class="g ' + st.lv + '" title="' + st.lbl + '">' + esc(ga.n) + "</li>";
      }).join("");
    });

    const pn = presetName(D, sel);
    $("presetlab").textContent = pn;
    pMenu.querySelectorAll(".mi").forEach((it) => {
      const idx = +it.dataset.p;
      it.classList.toggle("on", idx < 0 ? pn === "Ninguno" : PRESETS[idx].n === pn);
    });
  }

  /* ---- copiar configuración como texto ---- */
  function copyText(txt, done) {
    function fb() {
      const ta = document.createElement("textarea"); ta.value = txt;
      ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { /* sin portapapeles */ }
      document.body.removeChild(ta);
    }
    try { navigator.clipboard.writeText(txt).then(done, fb); } catch (e) { fb(); }
  }
  $("copy").addEventListener("click", () => {
    const b = $("copy");
    copyText(summaryText(D, sel, precios, budget), () => {
      b.textContent = "Copiado"; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = "Copiar configuración"; }, 1600);
    });
  });

  render();
}

cargarDatos()
  .then((D) => { iniciar(D); document.documentElement.dataset.listo = "1"; })
  .catch((err) => {
    const p = $("errordatos");
    p.textContent = "No se pudieron cargar los datos del catálogo. " + err.message +
      ". Si abriste el archivo con doble clic, usa el servidor local (ver README).";
    p.hidden = false;
    console.error(err);
  });

