// Modelos de las piezas con formas simples (cajas, cilindros, aros).
// Medidas en milímetros, aproximadas a piezas reales:
// Se modela como torre y al final se acuesta (giro de 90°) para que quede como consola:
//   x: el vidrio en x negativa (queda como tapa) y la motherboard atornillada al panel
//      de x positiva (queda como piso), con las piezas mirando hacia -x (hacia arriba).
//   y: a lo largo del case (de izquierda a derecha al acostarlo).
//   z: frente (+) / atrás (-).
// Cada objeto que se separa en la vista explotada lleva userData.explode (mm).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";
import { LineSegments2 } from "three/addons/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/LineMaterial.js";

// Mismo orden y títulos que la lista de la app.
export const PIEZAS = [
  { k: "board", t: "Motherboard" },
  { k: "cpu", t: "Chip" },
  { k: "ram", t: "RAM" },
  { k: "gpu", t: "GPU" },
  { k: "ssd", t: "Disco" },
  { k: "case", t: "Case" },
  { k: "psu", t: "Fuente" },
  { k: "cool", t: "Disipador" },
];

// Material de cada parte según el estilo. Los colores son variables de css/tokens.css.
// real: [variable, metalness, roughness]; lp (low-poly): variable; arcilla: 1 = claro, 2 = oscuro.
// "lowpoly-gris" usa las caras planas y el borde del low-poly con los grises de arcilla.
const MAT = {
  caja: { real: ["--d3-real-caja", 0.6, 0.5], lp: "--metal-2", arcilla: 1 },
  malla: { real: ["--d3-real-malla", 0.4, 0.8], lp: "--dark-1", arcilla: 2 },
  vidrio: { real: ["--d3-real-vidrio", 0, 0.05], lp: "--blue-400", arcilla: 1 },
  acero: { real: ["--d3-real-acero", 0.9, 0.35], lp: "--metal-1", arcilla: 1 },
  aluminio: { real: ["--d3-real-aluminio", 0.85, 0.3], lp: "--metal-1", arcilla: 1 },
  pcb: { real: ["--d3-real-pcb", 0, 0.55], lp: "--pcb-1", arcilla: 1 },
  plastico: { real: ["--d3-real-plastico", 0, 0.6], lp: "--dark-1", arcilla: 2 },
  aspa: { real: ["--d3-real-aspa", 0, 0.5], lp: "--fan-hub", arcilla: 2 },
  oro: { real: ["--d3-real-oro", 1, 0.3], lp: "--gold-1", arcilla: 1 },
  cobre: { real: ["--d3-real-cobre", 1, 0.3], lp: "--gold-2", arcilla: 1 },
  ram: { real: ["--d3-real-ram", 0.7, 0.4], lp: "--dark-2", arcilla: 1 },
  ihs: { real: ["--d3-real-acero", 0.9, 0.25], lp: "--gold-1", arcilla: 1 },
  chip: { real: ["--d3-real-chip", 0, 0.4], lp: "--dark-3", arcilla: 2 },
  etiqueta: { real: ["--d3-real-etiqueta", 0, 0.7], lp: "--gray-300", arcilla: 1 },
  acento: { real: ["--d3-real-acento", 0, 0.4], lp: "--blue-400", arcilla: 2 },
  brillo: {}, // reflejo del vidrio
};

const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

export const ESTILOS = ["real", "lowpoly", "lowpoly-gris", "arcilla"];

function contexto(estilo, svg, formato) {
  const cache = {};
  const lowpoly = estilo === "lowpoly" || estilo === "lowpoly-gris";
  const gris = estilo === "arcilla" || estilo === "lowpoly-gris";
  const c = {
    estilo,
    svg,
    formato,
    sff: formato === "sff",
    lowpoly,
    seg: lowpoly ? 10 : estilo === "real" ? 48 : 32,
    bordes: lowpoly,
    // Borde grueso para la pantalla y uno simple, de igual grosor, para exportar a SVG.
    lineas: new LineMaterial({ color: css("--d3-borde"), linewidth: 2.2, transparent: true, opacity: 0.75 }),
    lineasSVG: new THREE.LineBasicMaterial({ color: css("--d3-borde"), linewidth: 2, transparent: true, opacity: 0.75 }),
    lineasVidrio: new THREE.LineBasicMaterial({ color: css("--d3-borde"), transparent: true, opacity: 0.6 }),
    rotores: [],
    m(key) {
      if (cache[key]) return cache[key];
      const d = MAT[key];
      let mat;
      if (key === "brillo") {
        mat = new THREE.MeshBasicMaterial({ color: css("--d3-brillo"), transparent: true, opacity: 0.09, depthWrite: false });
      } else if (key === "vidrio") {
        mat = new THREE.MeshStandardMaterial({
          color: css(estilo === "real" ? d.real[0] : gris ? "--d3-arcilla-2" : d.lp),
          metalness: 0, roughness: 0.05, transparent: true, depthWrite: false, side: THREE.DoubleSide,
          opacity: estilo === "real" ? 0.06 : 0.1, envMapIntensity: 0.6,
        });
      } else if (estilo === "real") {
        mat = new THREE.MeshStandardMaterial({ color: css(d.real[0]), metalness: d.real[1], roughness: d.real[2] });
        if (key === "acento") { mat.emissive.set(css(d.real[0])); mat.emissiveIntensity = 1.6; } // acentos encendidos
      } else if (lowpoly) {
        const color = gris ? (d.arcilla === 2 ? "--d3-arcilla-2" : "--d3-arcilla") : d.lp;
        mat = new THREE.MeshLambertMaterial({ color: css(color), flatShading: true });
      } else {
        mat = new THREE.MeshStandardMaterial({ color: css(d.arcilla === 2 ? "--d3-arcilla-2" : "--d3-arcilla"), metalness: 0, roughness: 0.95 });
      }
      return (cache[key] = mat);
    },
  };
  return c;
}

// ---- ayudas de geometría ----
function malla(c, geo, key, opt = {}) {
  const me = new THREE.Mesh(geo, c.m(key));
  const vidrio = key === "vidrio" || key === "brillo";
  me.castShadow = !vidrio;
  me.receiveShadow = !vidrio;
  if (vidrio) { me.renderOrder = key === "brillo" ? 11 : 10; me.userData.sinPick = true; }
  if (key === "vidrio") {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 40), c.lineasVidrio);
    e.raycast = () => {};
    me.add(e);
  } else if (key === "brillo") {
    // el reflejo no lleva borde
  } else if (c.bordes && opt.bordes !== false && c.svg) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 40), c.lineasSVG);
    e.raycast = () => {};
    me.add(e);
  } else if (c.bordes && opt.bordes !== false) {
    const aristas = new THREE.EdgesGeometry(geo, 40);
    const gruesa = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(aristas), c.lineas);
    gruesa.raycast = () => {};
    gruesa.userData.soloPantalla = true;
    const simple = new THREE.LineSegments(aristas, c.lineasSVG);
    simple.raycast = () => {};
    simple.visible = false;
    simple.userData.soloSVG = true;
    me.add(gruesa, simple);
  }
  return me;
}
// Para SVG las caras grandes se parten en cuadros de ~30 mm: el SVG no tiene
// profundidad y ordena triángulo por triángulo, y un triángulo grande queda mal ordenado.
const tramos = (n) => Math.max(1, Math.ceil(n / 30));
function caja(c, key, w, h, d, x, y, z, r = 0, opt) {
  const geo = c.svg ? new THREE.BoxGeometry(w, h, d, tramos(w), tramos(h), tramos(d))
    : r && !c.lowpoly ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  const me = malla(c, geo, key, opt);
  me.position.set(x, y, z);
  return me;
}
function cil(c, key, r, h, x, y, z, eje = "y", opt) {
  const geo = new THREE.CylinderGeometry(r, r, h, c.seg);
  if (eje === "x") geo.rotateZ(Math.PI / 2);
  if (eje === "z") geo.rotateX(Math.PI / 2);
  const me = malla(c, geo, key, opt);
  me.position.set(x, y, z);
  return me;
}
function grupo(...hijos) { const g = new THREE.Group(); hijos.forEach((h) => g.add(h)); return g; }
function explota(obj, x, y, z) { obj.userData.explode = new THREE.Vector3(x, y, z); return obj; }

// Placa plana (en XZ, grosor en y) con huecos redondos: [x, z, radio].
function placaConHuecos(c, key, w, d, grosor, huecos) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2); s.lineTo(-w / 2, d / 2); s.lineTo(-w / 2, -d / 2);
  huecos.forEach(([hx, hz, r]) => { const p = new THREE.Path(); p.absarc(hx, -hz, r, 0, Math.PI * 2, true); s.holes.push(p); });
  const geo = new THREE.ExtrudeGeometry(s, { depth: grosor, bevelEnabled: false, curveSegments: c.seg });
  geo.translate(0, 0, -grosor / 2);
  geo.rotateX(-Math.PI / 2);
  return malla(c, geo, key);
}

// Panel vertical (en XY, grosor en z) de x0..x1 y y0..y1, con huecos rectangulares
// [x, y, ancho, alto] y redondos [x, y, radio], todo en las mismas coordenadas del case.
function panelConHuecos(c, key, [x0, x1, y0, y1], grosor, rects, circs) {
  const s = new THREE.Shape();
  s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.lineTo(x0, y0);
  rects.forEach(([x, y, rw, rh]) => {
    const p = new THREE.Path();
    p.moveTo(x, y); p.lineTo(x, y + rh); p.lineTo(x + rw, y + rh); p.lineTo(x + rw, y); p.lineTo(x, y);
    s.holes.push(p);
  });
  circs.forEach(([x, y, r]) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(p); });
  const geo = new THREE.ExtrudeGeometry(s, { depth: grosor, bevelEnabled: false, curveSegments: c.seg });
  geo.translate(0, 0, -grosor / 2);
  return malla(c, geo, key);
}

// Franja de luz sobre el vidrio, en diagonal.
function reflejo(c, largo, ancho, x, y, z) {
  const me = malla(c, new THREE.PlaneGeometry(largo, ancho), "brillo");
  me.rotation.set(Math.PI / 4, -Math.PI / 2, 0); // primero mira a -x, luego gira 45° en el plano
  me.position.set(x, y, z);
  return me;
}

// Ventilador mirando hacia +y. marco: "cuadrado", "redondo" o null.
function ventilador(c, { d, t, marco = null, aspas = 7, matMarco = "plastico" }) {
  const g = new THREE.Group();
  const r = d / 2;
  if (marco) {
    const s = new THREE.Shape();
    if (marco === "cuadrado") { s.moveTo(-r, -r); s.lineTo(r, -r); s.lineTo(r, r); s.lineTo(-r, r); s.lineTo(-r, -r); }
    else s.absarc(0, 0, r, 0, Math.PI * 2, false);
    const hueco = new THREE.Path(); hueco.absarc(0, 0, r - 3, 0, Math.PI * 2, true); s.holes.push(hueco);
    const geo = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: c.seg });
    geo.translate(0, 0, -t / 2);
    geo.rotateX(-Math.PI / 2);
    g.add(malla(c, geo, matMarco));
  }
  const rotor = new THREE.Group();
  const rh = r * 0.34;
  rotor.add(cil(c, "plastico", rh, t * 0.8, 0, 0, 0));
  const largo = r - 5 - rh;
  for (let i = 0; i < aspas; i++) {
    const a = caja(c, "aspa", largo, 1.4, r * 0.42, rh + largo / 2 - 1, 0, 0, 0, { bordes: false });
    a.rotation.x = 0.55;
    const piv = new THREE.Group();
    piv.rotation.y = (i * Math.PI * 2) / aspas;
    piv.add(a);
    rotor.add(piv);
  }
  c.rotores.push(rotor);
  g.add(rotor);
  return g;
}

// ---- piezas ----
// Medidas de cada case (mm, en el sistema de la torre) y huecos del panel trasero.
// SFF compacto: motherboard mini-ITX, fuente SFX al lado de la placa y la GPU directo en
// su ranura; el case es más bajo, más corto y menos profundo, sin ventiladores de case.
const CASES = {
  regular: {
    x0: -105, x1: 105, y0: 0, y1: 420, z0: -200, z1: 200, ventiladores: true,
    huecos: [[60, 256, 33, 130], [-32, 204, 126, 48], [-76, 4, 152, 89]], aros: [[-35, 330, 56]],
  },
  sff: {
    x0: -45, x1: 105, y0: 92, y1: 404, z0: -200, z1: 30, ventiladores: false,
    huecos: [[60, 256, 33, 130], [-32, 204, 126, 48], [38, 102, 60, 96]], aros: [],
  },
};

function hacerCase(c) {
  const { x0, x1, y0, y1, z0, z1, ventiladores, huecos, aros } = CASES[c.formato];
  const W = x1 - x0, L = y1 - y0, D = z1 - z0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, e = 5;
  const s = Math.min(L / 420, D / 400); // para ubicar los reflejos según el tamaño
  // Por estética el case es casi todo vidrio: solo son de metal el panel trasero
  // (puertos y cables) y el de la motherboard, que al acostar el case queda de piso.
  const v = 3; // grosor del vidrio
  const base = explota(grupo(caja(c, "vidrio", W, v, D, cx, y0 + v / 2, cz)), 0, -120, 0);
  const techo = explota(grupo(caja(c, "vidrio", W, v, D, cx, y1 - v / 2, cz)), 0, 170, 0);
  const derecho = grupo(
    caja(c, "caja", e, L, D, x1 - e / 2, cy, cz, 2),
    caja(c, "acento", 4, L - 40, 2, x1 - e / 2, cy, z1 + 1, 0, { bordes: false }), // franja de luz
  );
  [[y0 + 60, z0 + 35], [y1 - 60, z0 + 35], [y0 + 60, z1 - 35], [y1 - 60, z1 - 35]]
    .forEach(([y, z]) => derecho.add(cil(c, "plastico", 14, 10, x1 + 5, y, z, "x")));
  const xv = x0 + v / 2;
  const vidrio = explota(grupo(
    caja(c, "vidrio", v, L, D, xv, cy, cz),
    reflejo(c, 220 * s, 46 * s, xv - 2, cy + 90 * s, cz + 80 * s),
    reflejo(c, 150 * s, 18 * s, xv - 2, cy + 40 * s, cz + 125 * s),
  ), -260, 0, 0);
  const brilloFrente = malla(c, new THREE.PlaneGeometry(160 * s, 30 * s), "brillo");
  brilloFrente.rotation.z = Math.PI / 4;
  brilloFrente.position.set(cx - 20 * (W / 210), cy + 110 * s, z1 + 1);
  const frente = explota(grupo(caja(c, "vidrio", W, L, v, cx, cy, z1 - v / 2), brilloFrente), 0, 0, 190);
  // Panel trasero con huecos: puertos de la placa, ranuras PCIe, fuente y ventilador.
  const trasero = panelConHuecos(c, "caja", [x0, x1, y0, y1], e, huecos, aros);
  trasero.position.z = z0 + e / 2;
  const atras = explota(grupo(trasero), 0, 0, -170);
  const g = grupo(base, techo, derecho, vidrio, frente, atras);
  if (ventiladores) {
    g.add(explota(grupo(
      ...[290, 160].map((y) => { const f = ventilador(c, { d: 120, t: 25, marco: "cuadrado" }); f.rotation.x = Math.PI / 2; f.position.set(0, y, z1 - 18); return f; }),
    ), 0, 0, 100));
    const f = ventilador(c, { d: 120, t: 25, marco: "cuadrado" });
    f.rotation.x = -Math.PI / 2;
    f.position.set(-35, 330, z0 + 18);
    g.add(explota(grupo(f), 0, 0, -90));
  }
  // Los paneles no dan sombra: si no, el interior queda a oscuras.
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  // Al pasar el cursor, el case solo responde en sus paredes de los lados (frente, atrás y
  // los dos extremos) y solo en las que quedan de espaldas a la cámara: así no tapa las
  // piezas. El piso (bandeja), la tapa de vidrio y los ventiladores no responden.
  // pared = hacia dónde mira la pared por fuera, en coordenadas del modelo.
  g.traverse((o) => { if (o.isMesh) o.userData.sinPick = true; });
  [[atras, [0, 0, -1]], [frente, [0, 0, 1]], [base, [0, -1, 0]], [techo, [0, 1, 0]]].forEach(([p, n]) => {
    p.userData.pared = new THREE.Vector3(...n);
    p.traverse((o) => { if (o.isMesh && (o.material === c.m("vidrio") || o.material === c.m("caja"))) delete o.userData.sinPick; });
  });
  return g;
}

// La mini-ITX (170 mm) comparte con la micro-ATX la esquina de los puertos, el zócalo y
// la ranura PCIe x16; se queda sin ranura x1, chipset aparte ni pila a la vista.
function hacerBoard(c) {
  const g = grupo(c.sff ? caja(c, "pcb", 1.6, 170, 170, 93.8, 309, -109) : caja(c, "pcb", 1.6, 244, 244, 93.8, 272, -72));
  g.add(caja(c, "plastico", 4, 62, 62, 91, 320, -120, 1));               // zócalo
  g.add(caja(c, "aluminio", 18, 18, 86, 84, 377, -122, 2));              // disipador VRM
  for (let y = 296; y <= 344; y += 12) g.add(caja(c, "acero", 6, 9, 9, 90, y, -166, 1)); // bobinas
  (c.sff ? [-62, -42] : [-72, -62, -52, -42]).forEach((z) => g.add(caja(c, "plastico", 7, 140, 6, 89.5, 300, z))); // ranuras RAM
  g.add(caja(c, "plastico", 12, 52, c.sff ? 10 : 14, 87, 300, c.sff ? -30 : 40, 1)); // conector de 24 pines
  g.add(caja(c, "plastico", 8, 8, 89, 89, 245, -144));                   // PCIe x16
  if (!c.sff) {
    g.add(caja(c, "plastico", 8, 8, 40, 89, 180, -168));                 // PCIe x1
    g.add(caja(c, "aluminio", 10, 40, 40, 88, 175, 10, 2));              // chipset
    g.add(cil(c, "acero", 10, 3, 91.5, 160, -60, "x"));                  // pila
  }
  g.add(caja(c, "plastico", 4, 24, 6, 91, 262, -153));                   // ranura M.2
  g.add(caja(c, "acero", 33, 145, 22, 76.5, 312, -187, 1));              // puertos traseros
  [262, 280, 298, 316, 352].forEach((y) => g.add(caja(c, "chip", 16, 8, 1.5, 76.5, y, -198.4)));
  for (let z = -150; z <= -95; z += 11) g.add(cil(c, "aluminio", 4, 10, 88, 280, z, "x"));  // condensadores
  return g;
}

function hacerCpu(c) {
  return explota(grupo(
    caja(c, "pcb", 1.5, 40, 40, 88.25, 320, -120),
    caja(c, "ihs", 4, 34, 34, 85.5, 320, -120, 1.5),
  ), -70, 0, 0);
}

// En el SFF va un disipador bajo: aletas de 22 mm y ventilador de 14 mm.
function hacerCool(c) {
  const aletas = c.sff ? 22 : 30, ancho = c.sff ? 14 : 16;
  const xa = 79.5 - aletas / 2;
  const g = grupo(caja(c, "cobre", 4, 40, 40, 81.5, 320, -120, 1));
  for (let i = 0; i < 13; i++) g.add(caja(c, "aluminio", aletas, 88, 1.2, xa, 320, -159 + i * 6.5));
  g.add(caja(c, "aluminio", aletas, 88, 4, xa, 320, -120));
  const v = ventilador(c, { d: 92, t: ancho, marco: "redondo" });
  v.rotation.z = Math.PI / 2;
  v.position.set(79.5 - aletas - ancho / 2, 320, -120);
  g.add(v);
  return explota(g, -170, 0, 0);
}

function hacerRam(c) {
  const g = new THREE.Group();
  [-62, -42].forEach((z) => {
    g.add(caja(c, "pcb", 30, 133, 1.2, 71, 300, z));
    g.add(caja(c, "ram", 26, 133, 6.5, 72, 300, z, 1));
    g.add(caja(c, "acento", 3, 133, 7, 57.5, 300, z, 1));
  });
  return explota(g, -120, 0, 0);
}

function hacerGpu(c) {
  const g = grupo(
    caja(c, "pcb", 120, 1.6, 200, 26, 245, -95),
    caja(c, "plastico", 118, 2.5, 196, 26, 247.5, -95, 1),
    caja(c, "aluminio", 104, 22, 180, 28, 233, -93),
    caja(c, "plastico", 3, 34, 200, -32.5, 227, -95, 1),
    caja(c, "acento", 3.4, 4, 150, -32.6, 230, -85),
    caja(c, "plastico", 3, 20, 200, 82, 233, -95),
    caja(c, "acero", 124, 42, 1.5, 24, 228, -196.5),
    caja(c, "chip", 16, 7, 1.5, 0, 228, -197.6),
    caja(c, "chip", 16, 7, 1.5, 24, 228, -197.6),
    caja(c, "chip", 16, 7, 1.5, 48, 228, -197.6),
    caja(c, "plastico", 16, 9, 12, -20, 253, -5, 1),
  );
  const tapa = placaConHuecos(c, "plastico", 120, 200, 4, [[0, -50, 40], [0, 50, 40]]);
  tapa.position.set(26, 208, -95);
  g.add(tapa);
  [-145, -45].forEach((z) => {
    const v = ventilador(c, { d: 78, t: 10 });
    v.rotation.x = Math.PI;
    v.position.set(26, 215, z);
    g.add(v);
  });
  return explota(g, -150, -30, 0);
}

function hacerSsd(c) {
  return explota(grupo(
    caja(c, "pcb", 1.2, 22, 80, 90, 262, -110),
    caja(c, "chip", 1.2, 15, 12, 88.8, 262, -136, 0.5),
    caja(c, "etiqueta", 0.4, 20, 52, 89.1, 262, -96),
  ), -90, 25, 0);
}

// ATX (150 × 86 × 140) en el regular; SFX (125 × 64 × 100) al lado de la placa en el SFF.
// La rejilla del ventilador mira al vidrio (arriba al acostar el case).
const FUENTES = {
  regular: { cx: 0, cy: 48, cz: -125, w: 150, h: 86, d: 140 },
  sff: { cx: 68, cy: 150, cz: -132.5, w: 64, h: 100, d: 125 },
};

function hacerPsu(c) {
  const { cx, cy, cz, w, h, d } = FUENTES[c.formato];
  const xr = cx - w / 2; // cara de la rejilla
  const r = Math.min(h, d) / 2 - 5;
  const g = grupo(
    caja(c, "caja", w, h, d, cx, cy, cz, 4),
    cil(c, "malla", r, 1, xr - 0.2, cy, cz, "x"),
    caja(c, "plastico", w * 0.66, h * 0.46, 3, cx, cy, cz + d / 2 + 1.5, 1),
    caja(c, "plastico", w * 0.2, h * 0.23, 3, cx - w * 0.27, cy + h * 0.14, cz - d / 2 - 1.5, 1),
    caja(c, "malla", w * 0.46, h * 0.7, 1, cx + w * 0.2, cy, cz - d / 2 - 0.6),
    caja(c, "etiqueta", w * 0.55, 0.5, d * 0.55, cx, cy + h / 2 + 0.3, cz),
  );
  [0.25, 0.45, 0.65, 0.85, 1].forEach((f) => {
    const geo = new THREE.TorusGeometry(r * f, 1.1, 6, c.seg);
    geo.rotateY(Math.PI / 2);
    const aro = malla(c, geo, "acero", { bordes: false });
    aro.position.set(xr - 1.3, cy, cz);
    g.add(aro);
  });
  g.add(caja(c, "acero", 1.5, 2 * r, 2.5, xr - 1.3, cy, cz, 0, { bordes: false }));
  g.add(caja(c, "acero", 1.5, 2.5, 2 * r, xr - 1.3, cy, cz, 0, { bordes: false }));
  [-0.2, 0, 0.2].forEach((f) => g.add(caja(c, "chip", w * 0.12, h * 0.12, 2, cx + f * w, cy, cz + d / 2 + 3.5)));
  // En el SFF la fuente se separa hacia la izquierda: hacia arriba chocaría con la GPU.
  return c.sff ? explota(g, -40, -140, 40) : explota(g, -130, 0, 90);
}

const HACER = { case: hacerCase, board: hacerBoard, cpu: hacerCpu, cool: hacerCool, ram: hacerRam, gpu: hacerGpu, ssd: hacerSsd, psu: hacerPsu };

// Arma el equipo completo para un estilo. Devuelve la raíz (en metros/100),
// un grupo por pieza, los rotores de los ventiladores y lo que se separa.
// formato: "regular" o "sff". También devuelve el centro (m) y la escala para encuadrar.
export function construir(estilo, { svg = false, formato = "regular" } = {}) {
  const c = contexto(estilo, svg, formato);
  const { x0, x1, y0, y1, z0, z1 } = CASES[formato];
  const raiz = new THREE.Group();
  raiz.scale.setScalar(0.01);
  // Acostado como consola: -x (vidrio) queda arriba y +x (motherboard) abajo.
  // Se centra en x y z, y el panel de abajo queda 10 mm sobre el piso (las patas).
  const modelo = new THREE.Group();
  modelo.rotation.z = -Math.PI / 2;
  modelo.position.set(-(y0 + y1) / 2, x1 + 10, -(z0 + z1) / 2);
  raiz.add(modelo);
  const grupos = {};
  PIEZAS.forEach(({ k, t }) => {
    const g = HACER[k](c);
    g.userData.pieza = k;
    g.userData.titulo = t;
    grupos[k] = g;
    modelo.add(g);
  });
  const explotables = [];
  raiz.traverse((o) => { if (o.userData.explode) { o.userData.base = o.position.clone(); explotables.push(o); } });
  const centro = new THREE.Vector3(0, ((x1 - x0) / 2 + 10) / 100, 0);
  const escala = Math.max(y1 - y0, z1 - z0) / 420;
  return { raiz, grupos, rotores: c.rotores, explotables, lineas: c.lineas, centro, escala };
}
