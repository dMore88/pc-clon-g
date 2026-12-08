// Reglas de Clon PC: compatibilidad, recomendaciones, puntajes y niveles.
// Funciones puras: reciben los datos (D) y la selección (sel), no tocan la página.
import { fmt, sinHtml } from "./formato.js";

export function emptySel(D) {
  const s = {};
  D.CATS.forEach((c) => { s[c.k] = null; });
  return s;
}

export function catOf(D, k) {
  return D.CATS.find((c) => c.k === k) || null;
}

// Pieza elegida en la categoría k, o null.
export function cur(D, sel, k) {
  const c = catOf(D, k), id = sel[k];
  if (!id) return null;
  return c.piezas.find((o) => o.id === id) || null;
}

/* ============ compatibilidad ============ */
export function check(D, sel) {
  const b = cur(D, sel, "board"), c = cur(D, sel, "cpu"), r = cur(D, sel, "ram"), g = cur(D, sel, "gpu"),
    cs = cur(D, sel, "case"), p = cur(D, sel, "psu"), cl = cur(D, sel, "cool");
  const out = [], flags = {}, msgs = {};
  D.CATS.forEach((x) => { flags[x.k] = sel[x.k] ? "ok" : "none"; msgs[x.k] = []; });
  function add(lv, txt, keys) {
    out.push({ lv, txt, keys });
    keys.forEach((k) => {
      msgs[k].push({ lv, txt });
      if (lv === "bad" || flags[k] !== "bad") flags[k] = lv;
    });
  }
  if (b && c) {
    if (c.socket !== b.socket) add("bad", "El <b>" + c.n + "</b> es socket " + c.socket + " y la " + b.n + " es " + b.socket + ". No entra.", ["cpu", "board"]);
    else if (b.bios && /^Ryzen/.test(c.n)) add("warn", "Esta placa B450 puede necesitar un <b>BIOS actualizado</b> para el " + c.n + ". Pregunta al vendedor si ya lo trae.", ["board"]);
  }
  if (b && r) {
    if (r.type !== b.ram) add("bad", "La placa usa <b>" + b.ram + "</b> y escogiste " + r.type + ". Son físicamente distintas.", ["ram", "board"]);
    if (r.st > b.slots) add("bad", "La placa solo tiene " + b.slots + " ranuras de RAM.", ["ram", "board"]);
  }
  if (r && r.st === 1) add("warn", "Un solo módulo deja la RAM en <b>canal simple</b>. La gráfica integrada pierde bastante así.", ["ram"]);
  if (c && g) {
    if (g.id === "igpu" && c.ig === 0) add("bad", "El <b>" + c.n + "</b> no tiene gráfica integrada: sin tarjeta de video no vas a tener imagen.", ["cpu", "gpu"]);
    else if (g.id === "igpu" && c.ig <= 5) add("warn", "La integrada del " + c.n + " <b>solo da imagen</b>. Sirve para prender el equipo, no para jugar.", ["gpu"]);
    if (g.id !== "igpu" && c.pcie8) add("warn", "El " + c.n + " conecta la gráfica a <b>PCIe x8</b>, no x16. Se pierde un poco con tarjetas grandes.", ["cpu"]);
  }
  if (b && cs && cs.fits.indexOf(b.ff) < 0) add("bad", "La caja <b>" + cs.n + "</b> solo acepta placas " + cs.fits.join(" y ") + ", y la tuya es " + b.ff + ".", ["case", "board"]);
  if (g && cs && g.len > 0) {
    if (g.len > cs.gmax) add("bad", "La " + g.n + " mide unos " + g.len + "mm y esta caja admite hasta " + cs.gmax + "mm.", ["gpu", "case"]);
    else if (g.len > cs.gmax - 20) add("warn", "La " + g.n + " entra <b>muy justa</b>: " + g.len + "mm de " + cs.gmax + "mm. Mide antes de comprar.", ["gpu", "case"]);
  }
  if (cs && p) {
    if (cs.psu === "SFX" && p.form === "ATX") add("bad", "Una fuente ATX no entra en una caja mini-ITX. Necesitas una <b>SFX</b>.", ["psu", "case"]);
    else if (cs.psu === "ATX" && p.form === "SFX") add("warn", "Una fuente SFX en caja ATX suele necesitar un <b>adaptador</b>. Revisa si viene incluido.", ["psu"]);
  }
  const draw = (c ? c.tdp : 0) + (g ? g.w : 0) + 70;
  if (p && g) {
    if (p.w < g.psu) add("bad", "Para la " + g.n + " el fabricante recomienda <b>" + g.psu + "W</b> y escogiste " + p.w + "W.", ["psu", "gpu"]);
    else if (c && p.w < draw * 1.3) add("warn", "La fuente queda justa: el equipo pide unos <b>" + draw + "W</b> de pico y tienes " + p.w + "W.", ["psu"]);
  }
  if (c && cl && cl.id === "stock" && !c.box) add("bad", "El <b>" + c.n + "</b> no trae ventilador en la caja. Hay que comprar disipador.", ["cool", "cpu"]);
  if (cs && cl && cl.h > cs.cmax) add("bad", "El " + cl.n.toLowerCase() + " mide " + cl.h + "mm y esta caja admite hasta " + cs.cmax + "mm.", ["cool", "case"]);
  return { notes: out, flags, msgs, draw };
}

/* ============ recomendación por pieza ============ */
export function tip(D, sel, k) {
  const b = cur(D, sel, "board"), c = cur(D, sel, "cpu"), r = cur(D, sel, "ram"), g = cur(D, sel, "gpu"),
    cs = cur(D, sel, "case"), p = cur(D, sel, "psu"), cl = cur(D, sel, "cool"), s = cur(D, sel, "ssd");
  if (k === "board" && b) {
    if (b.socket === "AM4") return "AM4 ya no recibe procesadores nuevos: el techo es el Ryzen 7 5800X con DDR4. Después toca cambiar placa, procesador y RAM juntos.";
    if (b.socket === "LGA1700") return "Socket descontinuado: el ahorro está en usar DDR4, no en mejoras futuras.";
    if (b.slots === 2) return "Con 2 ranuras, ampliar RAM después significa botar los módulos actuales. Compra de una vez la capacidad que quieras.";
    return "AM5 sigue recibiendo procesadores nuevos: es la plataforma con más camino por delante.";
  }
  if (k === "cpu" && c) {
    if (c.ig === 0) return (g && g.id !== "igpu") ? null : "Sin integrada no hay imagen: la tarjeta de video deja de ser opcional.";
    if (c.ig >= 20) return "Con esta integrada puedes empezar sin tarjeta de video y añadirla solo si te quedas corto.";
    if (!c.box) return "Súmale el disipador al presupuesto: no viene en la caja.";
    return null;
  }
  if (k === "ram" && r && b) {
    if (r.gb === 16 && b.slots === 4) return "Con 4 ranuras puedes añadir otros 16GB después sin botar estos módulos.";
    if (r.st === 1) return "Dos módulos de 8GB cuestan casi lo mismo que uno de 8 y rinden bastante más en la integrada.";
    return null;
  }
  if (k === "gpu" && g) {
    if (g.id === "igpu") return "Esta es la mejora que más se va a notar después. Deja la fuente y la caja listas para recibirla.";
    if (g.id === "rx580") return "Al ser usada, pídele al vendedor que la pruebe encendida antes de pagar.";
    return null;
  }
  if (k === "ssd" && s) {
    if (s.id === "sata480") return "Un NVMe de 500GB cuesta poco más y carga los juegos bastante más rápido.";
    return null;
  }
  if (k === "case" && cs) {
    if (cs.id === "itx") return "Mide la gráfica y el disipador contra la ficha de la caja antes de comprar: 200mm y 70mm se llenan rápido.";
    if (cs.id === "atx") return "Si lo quieres junto al TV, una micro-ATX compacta hace lo mismo y ocupa bastante menos.";
    return null;
  }
  if (k === "psu" && p) {
    if (p.w <= 450 && g && g.id === "igpu") return "Si piensas añadir tarjeta de video después, una de 550W hoy te evita comprar fuente dos veces.";
    if (p.w >= 750) return "Con este equipo vas a usar menos de la mitad. Una de 650W rinde igual y cuesta menos.";
    return null;
  }
  if (k === "cool" && cl && c) {
    if (cl.id === "stock" && c.tdp >= 105) return "El ventilador incluido se queda corto en un procesador de 105W. Un disipador de torre baja temperatura y ruido.";
    if (cl.id === "stock") return "El incluido alcanza, pero suena. Un disipador de torre es la mejora más barata en comodidad.";
    return null;
  }
  return null;
}

/* ============ puntajes y niveles ============ */
// Escala propia 0-100. Si la gráfica es "Ninguna, usar la integrada", cuenta la integrada del procesador (ig).
export function scores(D, sel) {
  const c = cur(D, sel, "cpu"), g = cur(D, sel, "gpu"), r = cur(D, sel, "ram");
  let gs = 0;
  if (g) gs = (g.id === "igpu") ? (c ? c.ig : 0) : g.gpu;
  return { cpu: c ? c.cpu : 0, gpu: gs, ram: r ? r.gb : 0 };
}

// Cumple si todo llega al umbral; Justo si algo queda entre 85% y 100%; No alcanza si algo cae bajo 85%.
export function goalState(s, gl) {
  const miss = [], tight = [];
  function t(h, n, l) { if (h >= n) return; if (h >= n * 0.85) tight.push(l); else miss.push(l); }
  t(s.cpu, gl.need.cpu, "procesador"); t(s.gpu, gl.need.gpu, "gráfica"); t(s.ram, gl.need.ram, "RAM");
  if (miss.length) return { lv: "bad", lbl: "No alcanza", by: "Le falta " + miss.join(" y ") + "." };
  if (tight.length) return { lv: "warn", lbl: "Justo", by: "Queda al límite en " + tight.join(" y ") + "." };
  return { lv: "ok", lbl: "Cumple", by: "" };
}

// "Qué podrías correr": solo procesador y gráfica.
export function gameState(s, ga) {
  const ok = s.cpu >= ga.c && s.gpu >= ga.g;
  const near = !ok && s.cpu >= ga.c * 0.85 && s.gpu >= ga.g * 0.85;
  return { lv: ok ? "ok" : (near ? "warn" : "bad"), lbl: ok ? "Sí" : (near ? "Justo" : "No") };
}

export function presetName(D, sel) {
  const any = D.CATS.some((c) => sel[c.k]);
  if (!any) return "Ninguno";
  const p = D.PRESETS.find((pr) => D.CATS.every((c) => sel[c.k] === pr.s[c.k]));
  return p ? p.n : "Personalizado";
}

/* ============ presupuesto ============ */
// Suma los precios escritos. Las piezas sin término de búsqueda (te vacío) vienen incluidas.
export function totals(D, sel, prices) {
  let total = 0, missing = 0;
  D.CATS.forEach((cat) => {
    const o = cur(D, sel, cat.k);
    if (!o || !o.te) return;
    const pr = prices[o.id];
    if (pr) total += pr; else missing++;
  });
  return { total, missing };
}

/* ============ resumen para copiar ============ */
export function summaryText(D, sel, prices, budget, url) {
  const ck = check(D, sel), s = scores(D, sel), L = ["CONFIGURACIÓN (" + presetName(D, sel) + ")"];
  D.CATS.forEach((cat) => {
    const o = cur(D, sel, cat.k);
    if (!o) { L.push("- " + cat.t + ": sin elegir"); return; }
    const pr = prices[o.id];
    L.push("- " + cat.t + ": " + o.n + " — " + (o.te ? (pr ? "$" + fmt(pr) : "sin precio") : "incluido"));
  });
  const { total, missing } = totals(D, sel, prices);
  L.push("", "Total: " + (total ? "$" + fmt(total) : "—") + (missing ? " (faltan " + missing + " precios)" : "") + " · tope $" + fmt(budget));
  L.push("Potencia: procesador " + s.cpu + "/100, gráfica " + s.gpu + "/100, RAM " + s.ram + "GB", "", "COMPATIBILIDAD");
  if (!ck.notes.length) L.push("- [ok] Todo encaja.");
  ck.notes.forEach((n) => { L.push("- [" + n.lv + "] " + sinHtml(n.txt)); });
  L.push("", "NIVELES");
  D.LEVELS.forEach((lv) => {
    const st = goalState(s, lv);
    L.push("- " + lv.g + " · " + lv.s + ": " + st.lbl + (st.by ? " — " + st.by : ""));
  });
  if (url) L.push("", "Ver en Clon PC: " + url);
  return L.join("\n");
}
