// Interfaz de Clon PC: estado, eventos y pintado.
import { cargarDatos } from "./datos.js";
import { fmt, digits } from "./formato.js";
import { emptySel, cur, check, tip, scores, goalState, gameState, presetName, totals, summaryText } from "./reglas.js";
import { buildRig, paintRig } from "./rig.js";
import { enlaceDe, leerEnlace } from "./compartir.js";
import { htmlImpresion } from "./imprimir.js";

/* ============ guardado en el navegador ============ */
const LS = { s: "armador3.sel", p: "armador3.precios", b: "armador3.tope" };
function load(k, f) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }

/* ============ iconos ============ */
const CH = '<svg class="ch" width="11" height="11" viewBox="0 0 11 11" aria-hidden="true"><path d="M2 4l3.5 3.5L9 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const CHEV = '<svg class="chv" width="11" height="11" viewBox="0 0 11 11" aria-hidden="true"><path d="M2 4l3.5 3.5L9 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const INFO = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 7.2v4M8 4.8v.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const FLAGTXT = { ok: "Compatible", warn: "Con reservas", bad: "No compatible", none: "Sin elegir" };

const $ = (id) => document.getElementById(id);
function el2(t, c) { const e = document.createElement(t); if (c) e.className = c; return e; }

function iniciar(D) {
  const { CATS, PRESETS, LEVELS, GAMES } = D;
  const EMPTY = emptySel(D);
  let sel = Object.assign({}, EMPTY, load(LS.s, {}));
  // Precios: los de data/precios.csv mandan; los escritos en la app quedan solo en este navegador.
  const fijos = D.PRECIOS;
  const prices = load(LS.p, {});
  const todos = () => Object.assign({}, prices, fijos);
  let budget = load(LS.b, 1500000);
  let openp = {};

  /* ---- configuración compartida por enlace ---- */
  // Mientras se ve una configuración ajena no se guarda nada: lo de este navegador queda intacto
  // hasta que la persona elija "Quedarme con esta".
  const enlace = leerEnlace(D, location.hash);
  let compartido = !!enlace;
  function guardar(k, v) { if (!compartido) save(k, v); }
  if (enlace) {
    sel = Object.assign({}, EMPTY, enlace.sel);
    Object.assign(prices, enlace.prices);
    if (enlace.budget !== null) budget = enlace.budget;
    $("compartido").hidden = false;
  }
  function quitarHash() { history.replaceState(null, "", location.pathname + location.search); }
  $("quedarme").addEventListener("click", () => {
    compartido = false;
    save(LS.s, sel); save(LS.p, prices); save(LS.b, budget);
    $("compartido").hidden = true; quitarHash();
  });
  $("volver").addEventListener("click", () => { quitarHash(); location.reload(); });
  window.addEventListener("hashchange", () => { if (leerEnlace(D, location.hash)) location.reload(); });
  const urlActual = () => location.origin + location.pathname + enlaceDe(D, sel, budget, prices);
  const C = (k) => cur(D, sel, k);

  /* ---- selectores de pieza ---- */
  const picksEl = $("picks");
  CATS.forEach((cat) => {
    const w = el2("div", "pick"); w.dataset.k = cat.k;
    let mi = "";
    cat.piezas.forEach((o) => {
      mi += '<button type="button" class="mi" data-id="' + o.id + '"><span class="mn">' + o.n +
        '<span class="pw">' + o.pw + '</span></span><span class="md">' + o.mini + "</span></button>";
    });
    w.innerHTML = '<button type="button" class="pickbtn" aria-expanded="false">' +
      '<span class="tx"><span class="k">' + cat.t + '</span><span class="v empty">Sin elegir</span></span>' +
      CH + "</button>" + '<div class="menu" hidden>' + mi + "</div>";
    picksEl.appendChild(w);
  });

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
    const box = el2("div", "chips");
    LEVELS.forEach((lv, i) => {
      if (lv.g !== grp) return;
      const c = el2("div", "chip"); c.dataset.g = i; c.innerHTML = "<i></i>" + lv.s; box.appendChild(c);
    });
    if (gi === grupos.length - 1) {
      const db = el2("button", "lnk"); db.type = "button"; db.id = "gtoggle"; db.textContent = "Descripción"; box.appendChild(db);
    }
    goalsEl.appendChild(box);
  });
  buildRig($("rig"));

  /* ---- menús de pieza ---- */
  function closeMenus(except) {
    picksEl.querySelectorAll(".pick").forEach((p) => {
      if (p === except) return;
      p.querySelector(".menu").hidden = true;
      p.querySelector(".pickbtn").setAttribute("aria-expanded", "false");
    });
  }
  // Marca cada opción del menú según cómo quedaría la compatibilidad si se eligiera.
  function refreshMenu(pk) {
    const k = pk.dataset.k, old = sel[k];
    pk.querySelectorAll(".mi").forEach((it) => {
      const id = it.dataset.id;
      const f = check(D, Object.assign({}, sel, { [k]: id })).flags[k];
      it.classList.toggle("w", f === "warn");
      it.classList.toggle("b", f === "bad");
      it.classList.toggle("on", old === id);
    });
  }
  picksEl.addEventListener("click", (e) => {
    const pb = e.target.closest(".pickbtn");
    if (pb) {
      const pk = pb.parentNode, m = pk.querySelector(".menu"), open = !m.hidden;
      closeMenus(pk); m.hidden = open; pb.setAttribute("aria-expanded", open ? "false" : "true");
      if (!open) refreshMenu(pk);
      return;
    }
    const it = e.target.closest(".mi");
    if (it) {
      const k = it.closest(".pick").dataset.k;
      sel[k] = it.dataset.id; openp[k] = true; guardar(LS.s, sel); closeMenus(null); render();
    }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".pick")) closeMenus(null); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenus(null); });

  $("gtoggle").addEventListener("click", function () {
    const o = $("gdetail").classList.toggle("open");
    this.textContent = o ? "Ocultar descripción" : "Descripción";
  });

  // Al cargar un preset se abren las piezas con avisos; si no hay, la placa.
  function openFromFlags() {
    const ck = check(D, sel); openp = {};
    CATS.forEach((c) => { if (ck.flags[c.k] === "warn" || ck.flags[c.k] === "bad") openp[c.k] = true; });
    if (!Object.keys(openp).length && sel.board) openp.board = true;
  }

  /* ---- presets ---- */
  const pBtn = $("presetbtn"), pMenu = $("presetmenu");
  let h = '<button type="button" class="mi" data-p="-1"><span class="mn">Ninguno</span><span class="md">Empezar desde cero.</span></button>';
  PRESETS.forEach((p, i) => { h += '<button type="button" class="mi" data-p="' + i + '"><span class="mn">' + p.n + '</span><span class="md">' + p.d + "</span></button>"; });
  pMenu.innerHTML = h;
  function closePreset() { pMenu.hidden = true; pBtn.setAttribute("aria-expanded", "false"); }
  pBtn.addEventListener("click", () => {
    const open = !pMenu.hidden; closeMenus(null);
    if (open) { closePreset(); return; }
    pMenu.hidden = false; pBtn.setAttribute("aria-expanded", "true");
  });
  pMenu.addEventListener("click", (e) => {
    const it = e.target.closest(".mi"); if (!it) return;
    const i = +it.dataset.p;
    sel = i < 0 ? Object.assign({}, EMPTY) : Object.assign({}, PRESETS[i].s);
    guardar(LS.s, sel); openFromFlags(); closePreset(); render();
  });
  document.addEventListener("click", (e) => { if (!e.target.closest("#presetdd")) closePreset(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePreset(); });

  /* ---- tope ---- */
  const bEl = $("budget");
  bEl.value = budget ? fmt(budget) : "";
  bEl.addEventListener("input", () => {
    const d = digits(bEl.value); budget = d ? parseInt(d, 10) : 0; bEl.value = d ? fmt(budget) : ""; guardar(LS.b, budget); render();
  });

  /* ============ pintar ============ */
  function render() {
    const ck = check(D, sel), s = scores(D, sel);
    const c = C("cpu"), g = C("gpu");

    CATS.forEach((cat) => {
      const pk = picksEl.querySelector('.pick[data-k="' + cat.k + '"]'), o = C(cat.k);
      const v = pk.querySelector(".v");
      v.textContent = o ? o.n : "Sin elegir"; v.classList.toggle("empty", !o);
      if (!pk.querySelector(".menu").hidden) refreshMenu(pk);
    });

    paintRig(sel, g, ck.flags);

    $("m-cpu").style.width = Math.min(100, s.cpu) + "%";
    $("m-gpu").style.width = Math.min(100, s.gpu) + "%";
    $("ml-cpu").textContent = c ? (s.cpu + " / 100 · " + c.n) : "Sin elegir";
    $("ml-gpu").textContent = g ? (s.gpu + " / 100 · " + (g.id === "igpu" ? (c ? (c.igN || "sin integrada") : "integrada") : g.n)) : "Sin elegir";

    let gh = "";
    const chipEls = goalsEl.querySelectorAll(".chip");
    LEVELS.forEach((lv, i) => {
      const st = goalState(s, lv);
      chipEls[i].className = "chip " + st.lv;
      gh += '<div class="gcard"><h4>' + lv.s + '<span class="vd ' + st.lv + '">' + st.lbl + "</span></h4><p>" + lv.ex + ".</p><p>" +
        (st.by ? "<b>" + st.by + "</b> " : "") + lv.why + '</p><span class="nd">Procesador ' + lv.need.cpu + " · Gráfica " + lv.need.gpu + " · RAM " + lv.need.ram + "GB</span></div>";
    });
    $("gdetail").innerHTML = gh;

    let rows = "";
    CATS.forEach((cat) => {
      const o = C(cat.k);
      if (!o) { rows += '<div class="pitem"><div class="phead static"><span class="pk">' + cat.t + '</span><div class="pmain"><div class="pline"><i class="st"></i><span class="pn empty">Sin elegir</span></div></div></div></div>'; return; }
      const f = ck.flags[cat.k], isOpen = !!openp[cat.k];
      const pr = prices[o.id], needs = !!o.te, fijo = fijos[o.id];
      const price = !needs ? '<span class="pp">incluido</span>'
        : fijo ? '<span class="pp fijo" title="Precio de data/precios.csv">$' + fmt(fijo) + "</span>"
        : '<label class="pp"><span class="cur">$</span><input type="text" inputmode="numeric" data-price="' + o.id +
          '" placeholder="sin precio" aria-label="Precio de ' + o.n + '" value="' + (pr ? fmt(pr) : "") + '"></label>';
      let h2 = '<div class="pitem' + (isOpen ? " open" : "") + '" data-k="' + cat.k + '"><div class="phead" role="button" tabindex="0" aria-expanded="' + isOpen + '">' +
        '<span class="pk">' + cat.t + '</span><div class="pmain"><div class="pline"><i class="st ' + f + '" role="img" aria-label="' + FLAGTXT[f] + '" title="' + FLAGTXT[f] + '"></i>' +
        '<span class="pn">' + o.n + "</span>" + price + CHEV + '</div><div class="ps">' + o.sp + '</div></div></div><div class="pbody">';
      h2 += '<div class="alc"><b>Alcance</b>' + (o.tags || []).map((t) => '<span class="tag">' + t + "</span>").join("") + "</div>";
      ck.msgs[cat.k].forEach((m) => { h2 += '<div class="msg ' + m.lv + '">' + m.txt + "</div>"; });
      const tp = tip(D, sel, cat.k);
      if (tp) h2 += '<div class="info">' + INFO + "<span>" + tp + "</span></div>";
      if (needs) h2 += '<div class="copyrow"><code title="' + o.te + '">' + o.te + '</code><button type="button" class="cp" data-copy="' + o.te + '">Copiar</button></div>';
      rows += h2 + "</div></div>";
    });
    $("plist").innerHTML = rows;

    const { total, missing } = totals(D, sel, todos());
    const tEl = $("total");
    tEl.textContent = total ? "$" + fmt(total) : "—";
    tEl.classList.toggle("over", budget > 0 && total > budget);
    $("totlab").textContent = total ? (missing ? ("Faltan " + missing + " precio" + (missing > 1 ? "s" : "")) : "Total de las 8 piezas") : "Sin precios todavía";
    const pct = budget > 0 ? Math.min(100, Math.round(total / budget * 100)) : 0;
    const bf = $("bfill"); bf.style.width = pct + "%";
    bf.classList.toggle("over", budget > 0 && total > budget);
    const bn = $("bnote");
    if (!total) bn.textContent = "";
    else if (budget > 0 && total > budget) bn.textContent = "Te pasas por $" + fmt(total - budget) + " del tope" + (missing ? ", y aún faltan precios." : ".");
    else if (budget > 0) bn.textContent = "Te quedan $" + fmt(budget - total) + " del tope" + (missing ? ", pero aún faltan precios." : ".");
    else bn.textContent = "";

    const cols = [[], [], []];
    GAMES.forEach((ga, i) => {
      const st = gameState(s, ga);
      cols[i % 3].push('<div class="grow"><span>' + ga.n + '</span><b class="' + st.lv + '">' + st.lbl + "</b></div>");
    });
    $("games").innerHTML = cols.map((c2) => "<div>" + c2.join("") + "</div>").join("");

    const pn = presetName(D, sel);
    $("presetlab").textContent = pn;
    pMenu.querySelectorAll(".mi").forEach((it) => {
      const idx = +it.dataset.p;
      it.classList.toggle("on", idx < 0 ? pn === "Ninguno" : PRESETS[idx].n === pn);
    });
  }

  /* ---- copiar ---- */
  function copyText(txt, done) {
    function fb() {
      const ta = document.createElement("textarea"); ta.value = txt;
      ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { /* sin portapapeles */ }
      document.body.removeChild(ta);
    }
    try { navigator.clipboard.writeText(txt).then(done, fb); } catch (e) { fb(); }
  }

  /* ---- lista de piezas ---- */
  const plistEl = $("plist");
  function togglePiece(hd) {
    const k = hd.parentNode.dataset.k; openp[k] = !openp[k]; render();
    const again = plistEl.querySelector('.pitem[data-k="' + k + '"] .phead'); if (again) again.focus();
  }
  plistEl.addEventListener("click", (e) => {
    if (e.target.closest("input,.pp")) return;
    const cp = e.target.closest(".cp");
    if (cp) { copyText(cp.dataset.copy, () => { cp.textContent = "Copiado"; setTimeout(() => { cp.textContent = "Copiar"; }, 1400); }); return; }
    const hd = e.target.closest(".phead");
    if (hd && !hd.classList.contains("static")) togglePiece(hd);
  });
  plistEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.closest("input[data-price]")) { e.preventDefault(); return; }
    if (e.target.closest("input,.pp")) return;
    if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("phead")) { e.preventDefault(); togglePiece(e.target); }
  });
  plistEl.addEventListener("input", (e) => {
    const inp = e.target.closest("input[data-price]"); if (!inp) return;
    const id = inp.dataset.price, d = digits(inp.value), pos = inp.selectionStart;
    if (d) prices[id] = parseInt(d, 10); else delete prices[id];
    guardar(LS.p, prices);
    const before = inp.value.length; render();
    const again = document.querySelector('input[data-price="' + id + '"]');
    if (again) {
      again.focus(); const dl = again.value.length - before;
      try { again.setSelectionRange(pos + dl, pos + dl); } catch (err) { /* campo sin selección */ }
    }
  });

  /* ---- copiar, compartir e imprimir ---- */
  function avisar(txt) {
    const tag = $("copied");
    tag.textContent = txt; tag.hidden = false;
    clearTimeout(avisar.t); avisar.t = setTimeout(() => { tag.hidden = true; }, 1800);
  }
  $("copy").addEventListener("click", () => {
    copyText(summaryText(D, sel, todos(), budget, urlActual()), () => avisar("Copiado"));
  });
  // En el celular abre el menú Compartir del sistema (WhatsApp, correo...). Si no existe, copia.
  $("share").addEventListener("click", () => {
    const texto = summaryText(D, sel, todos(), budget, urlActual());
    if (navigator.share) {
      navigator.share({ title: "Clon PC · " + presetName(D, sel), text: texto }).catch(() => { /* cancelado */ });
    } else {
      copyText(texto, () => avisar("Copiado con enlace"));
    }
  });
  $("print").addEventListener("click", () => {
    $("impresion").innerHTML = htmlImpresion(D, sel, todos(), budget, urlActual(),
      new Date().toLocaleDateString("es-CO", { dateStyle: "long" }));
    window.print();
  });

  openFromFlags();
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
