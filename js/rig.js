// Diagrama isométrico en SVG: caja translúcida, piezas fantasma punteadas y
// piezas sólidas que "caen" al elegirse. Los colores salen de css/tokens.css.
const K = 0.866, OX = 260, OY = 130, NS = "http://www.w3.org/2000/svg";

function P(x, y, z) { return [OX + (x - z) * K, OY + (x + z) * 0.5 - y]; }
function pl(pts) { return pts.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" "); }
function faces(x, y, z, w, h, d) {
  return {
    t: pl([P(x, y + h, z), P(x + w, y + h, z), P(x + w, y + h, z + d), P(x, y + h, z + d)]),
    r: pl([P(x + w, y + h, z), P(x + w, y + h, z + d), P(x + w, y, z + d), P(x + w, y, z)]),
    l: pl([P(x, y + h, z + d), P(x + w, y + h, z + d), P(x + w, y, z + d), P(x, y, z + d)]),
  };
}
// Tono de cada material: cara superior, izquierda y derecha (variables CSS).
function tone(name) { return [1, 2, 3].map((i) => "fill:var(--" + name + "-" + i + ")"); }

const RIG = {
  board: { boxes: [[10, 6, 10, 120, 4, 102], [20, 10, 98, 80, 2, 6, "gold"]], tone: "pcb", lx: 96, ly: 200, ax: 178, ay: 177, anchor: "end" },
  cpu: { boxes: [[24, 10, 24, 24, 6, 24]], tone: "gold", lx: 96, ly: 124, ax: 236, ay: 150, anchor: "end" },
  cool: { boxes: [[16, 32, 16, 40, 26, 40]], tone: "metal", lx: 96, ly: 86, ax: 222, ay: 108, anchor: "end" },
  ram: { boxes: [[66, 10, 20, 5, 28, 64], [78, 10, 20, 5, 28, 64]], tone: "dark", lx: 424, ly: 134, ax: 316, ay: 144, anchor: "start" },
  ssd: { boxes: [[22, 10, 56, 40, 5, 16]], tone: "metal", lx: 96, ly: 162, ax: 214, ay: 163, anchor: "end" },
  gpu: { boxes: [[20, 10, 106, 100, 8, 40]], tone: "dark", lx: 96, ly: 238, ax: 150, ay: 196, anchor: "end" },
  psu: { boxes: [[150, 0, 96, 58, 44, 68]], tone: "metal", lx: 424, ly: 199, ax: 308, ay: 209, anchor: "start" },
  case: { boxes: [], tone: "", lx: 200, ly: 16, ax: 256, ay: 29, anchor: "end" },
};
const ORDER = ["board", "cpu", "cool", "ssd", "ram", "gpu", "psu"];
const LBL = { board: "Placa", cpu: "CPU", cool: "Disipador", ram: "RAM", ssd: "Disco", gpu: "GPU", psu: "Fuente", case: "Caja" };

function el(t, a) {
  const e = document.createElementNS(NS, t);
  for (const k in a) e.setAttribute(k, a[k]);
  return e;
}

export function buildRig(svg) {
  const CX0 = -12, CZ0 = -12, CX1 = 216, CZ1 = 172, CH = 88;
  const gCase = el("g", {});
  gCase.appendChild(el("polygon", { class: "caseface", points: pl([P(CX0, 0, CZ0), P(CX1, 0, CZ0), P(CX1, 0, CZ1), P(CX0, 0, CZ1)]) }));
  gCase.appendChild(el("polygon", { class: "caseface", points: pl([P(CX0, 0, CZ0), P(CX1, 0, CZ0), P(CX1, CH, CZ0), P(CX0, CH, CZ0)]) }));
  gCase.appendChild(el("polygon", { class: "caseface", points: pl([P(CX0, 0, CZ0), P(CX0, 0, CZ1), P(CX0, CH, CZ1), P(CX0, CH, CZ0)]) }));
  [[P(CX1, CH, CZ0), P(CX1, CH, CZ1)], [P(CX0, CH, CZ1), P(CX1, CH, CZ1)], [P(CX1, 0, CZ1), P(CX1, CH, CZ1)]].forEach((s) => {
    gCase.appendChild(el("line", { class: "caseedge d", x1: s[0][0], y1: s[0][1], x2: s[1][0], y2: s[1][1] }));
  });
  svg.appendChild(gCase);
  const gParts = el("g", {}); svg.appendChild(gParts);
  const gLab = el("g", {}); svg.appendChild(gLab);
  ORDER.forEach((k) => {
    const d = RIG[k], gh = el("g", { class: "gh", id: "gh-" + k }), pt = el("g", { class: "pt", id: "pt-" + k });
    d.boxes.forEach((b) => {
      const f = faces(b[0], b[1], b[2], b[3], b[4], b[5]), tn = tone(b[6] || d.tone);
      gh.appendChild(el("polygon", { class: "ghs", points: f.t }));
      gh.appendChild(el("polygon", { class: "ghs", points: f.l }));
      gh.appendChild(el("polygon", { class: "ghs", points: f.r }));
      pt.appendChild(el("polygon", { points: f.t, style: tn[0] }));
      pt.appendChild(el("polygon", { points: f.l, style: tn[1] }));
      pt.appendChild(el("polygon", { points: f.r, style: tn[2] }));
    });
    if (k === "cool") {
      for (let i = 1; i <= 5; i++) {
        const yy = 32 + i * 4.2;
        pt.appendChild(el("line", { x1: P(16, yy, 56)[0], y1: P(16, yy, 56)[1], x2: P(56, yy, 56)[0], y2: P(56, yy, 56)[1], style: "stroke:var(--fin)", "stroke-width": "1" }));
      }
      const a = P(36, 32, 36), b2 = P(36, 16, 36);
      gParts.appendChild(el("line", { class: "axis", x1: a[0], y1: a[1], x2: b2[0], y2: b2[1] }));
    }
    if (k === "gpu") {
      const fg = el("g", { transform: "matrix(0.866,0.5,-0.866,0.5," + OX + "," + (OY - 18) + ")" });
      [48, 95].forEach((fx) => {
        fg.appendChild(el("circle", { cx: fx, cy: 126, r: 14, style: "fill:var(--fan)" }));
        fg.appendChild(el("circle", { cx: fx, cy: 126, r: 4.5, style: "fill:var(--fan-hub)" }));
      });
      pt.appendChild(fg);
    }
    if (k === "psu") {
      const pg = el("g", { transform: "matrix(0.866,0.5,-0.866,0.5," + OX + "," + (OY - 44) + ")" });
      pg.appendChild(el("circle", { cx: 179, cy: 130, r: 23, style: "fill:var(--psu-fan)" }));
      pg.appendChild(el("circle", { cx: 179, cy: 130, r: 6, style: "fill:var(--psu-hub)" }));
      pt.appendChild(pg);
    }
    gParts.appendChild(gh); gParts.appendChild(pt);
  });
  Object.keys(RIG).forEach((k) => {
    const d = RIG[k];
    gLab.appendChild(el("line", { class: "lead", id: "ld-" + k, x1: d.lx + (d.anchor === "end" ? 4 : -4), y1: d.ly + 3, x2: d.ax, y2: d.ay }));
    const t = el("text", { class: "lbl", id: "lb-" + k, x: d.lx, y: d.ly + 6, "text-anchor": d.anchor });
    t.textContent = LBL[k]; gLab.appendChild(t);
    // segunda línea: nombre de la pieza elegida
    const n = el("text", { class: "lbl nm", id: "nm-" + k, x: d.lx, y: d.ly + 20, "text-anchor": d.anchor });
    gLab.appendChild(n);
  });
}

// Muestra u oculta cada pieza, escribe su nombre y lo pinta en rojo si no encaja.
export function paintRig(sel, gpu, flags, nombres = {}) {
  const igpu = !!(gpu && gpu.id === "igpu");
  ORDER.forEach((k) => {
    let on = !!sel[k];
    if (k === "gpu" && igpu) on = false;
    document.getElementById("pt-" + k).classList.toggle("on", on);
    document.getElementById("gh-" + k).classList.toggle("hide", on);
  });
  Object.keys(RIG).forEach((k) => {
    const lb = document.getElementById("lb-" + k), f = flags[k];
    const nm = document.getElementById("nm-" + k);
    const n = nombres[k] || "";
    nm.textContent = n.length > 20 ? n.slice(0, 19) + "…" : n;
    nm.setAttribute("class", "lbl nm" + (f === "bad" ? " bad" : ""));
    lb.setAttribute("class", "lbl");
    if (k === "gpu") { lb.textContent = igpu ? "Ranura libre" : "GPU"; if (igpu) nm.textContent = ""; }
  });
}
