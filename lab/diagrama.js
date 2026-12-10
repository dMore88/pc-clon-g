// Diagrama 3D de Clon PC: módulo que la app monta y alimenta con datos.
// ES module sin build. Usa three.js de vendor/three/ (la página que lo carga define el
// import map: "three" → vendor/three/three.module.js y "three/addons/" → vendor/three/).
//
// ---- Uso (contrato con la app; no cambia entre versiones) ----
//   import { montar, cargarConfig } from "./lab/diagrama.js";
//   const config = await cargarConfig();              // lab/diagrama.config.json
//   const d = montar(contenedor, { ...config, centroX: 35 });
//   d.ponerTonos({ cpu: { estado: "ok", gama: "alta" }, psu: { estado: "no" } });
//   d.ponerDatos({ cpu: ["Ryzen 5 5600G", "6 núcleos"], psu: "550W Bronze" });
//   d.ponerFormato("sff");                             // "regular" | "sff"
//   d.pausar(); d.reanudar();                          // al abrir y cerrar el selector o la ficha
//   d.destruir();
//
// Claves de pieza: board, cpu, ram, gpu, ssd, case, psu, cool (las de data/catalogo.json).
// ponerTonos: { estado, gama } por pieza. estado: "ok" | "reservas" | "no" | "vacio".
//   gama (opcional): "baja" | "media" | "alta". Solo se cambian las piezas que vengan.
//   no → rojo con halo que pulsa (le gana a la gama) · reservas → contorno punteado naranja
//   vacio → fantasma (casi transparente, bordes punteados) · ok → colores normales o el
//   metal de su gama; la gama alta lleva halo dorado suave.
// ponerDatos: líneas de la ficha de cada pieza (texto o lista de textos). La ficha muestra
//   arriba el nombre de la categoría (Fuente, GPU...) y debajo estas líneas. Sin datos, o
//   con la pieza vacía, dice "Sin elegir".
//
// config: lo de diagrama.config.json (estilo, vista, elevación, lado, cercanía, giro,
//   vueltasPorMinuto, ventiladores, piso, cuadrícula, separación, halos) y además, si se quiere:
//   centroX: dónde queda el centro del modelo, en % del ancho del contenedor (50 = centrado).
//   orbita: true deja girar con el mouse y hacer zoom (solo el lab). Por defecto solo hay hover.
//
// El lienzo llena el contenedor, sigue su tamaño y tiene fondo transparente. Las etiquetas
// las dibuja el módulo (VT323 y colores de css/tokens.css). El giro y los pulsos se detienen
// con "reducir movimiento", con la pestaña oculta, cuando el contenedor no se ve y con pausar().
import * as THREE from "three";
import { OrbitControls } from "three/addons/OrbitControls.js";
import { RoomEnvironment } from "three/addons/RoomEnvironment.js";
import { SVGRenderer } from "three/addons/SVGRenderer.js";
import { LineSegments2 } from "three/addons/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/LineMaterial.js";
import { construir, PIEZAS } from "./piezas-3d.js";

export { PIEZAS };

// Valores por defecto (los mismos de diagrama.config.json), por si falta alguno.
export const CONFIG_BASE = {
  estilo: "lowpoly", vista: "lateral", elevacion: 30, lado: -30, cercania: 0.7,
  giro: true, vueltasPorMinuto: 0.5, ventiladores: true, piso: true, cuadricula: true,
  separacion: 0.74, halos: { intensidad: 1.5, pulso: 1.7 },
};

export async function cargarConfig(url = new URL("./diagrama.config.json", import.meta.url)) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("No se pudo leer " + url);
  return { ...CONFIG_BASE, ...(await r.json()) };
}

const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

// ---- estilos de la etiqueta (se ponen una vez en la página) ----
// Línea punteada que sale de la parte de arriba de la pieza y lleva a una ficha.
// Animación: sube la línea, corre hacia el lado y la ficha se despliega de arriba hacia abajo.
// --subida y --tramo son el largo de cada parte de la línea.
const ESTILOS_MARCA = `
.d3-marca{--subida:44px;--tramo:150px;--grueso:4px;--fila:16px;position:absolute;left:0;top:0;z-index:2;pointer-events:none;font-family:var(--font-body)}
.d3-marca[hidden]{display:none}
.d3-marca-v,.d3-marca-h{position:absolute;display:block}
.d3-marca-v{left:calc(var(--grueso) / -2);bottom:0;width:var(--grueso);height:var(--subida);
  background:repeating-linear-gradient(0deg,var(--color-accent) 0 6px,transparent 6px 10px)}
.d3-marca-h{left:0;top:calc(var(--subida) * -1 - var(--grueso) / 2);width:var(--tramo);height:var(--grueso);
  background:repeating-linear-gradient(90deg,var(--color-accent) 0 6px,transparent 6px 10px)}
.d3-marca-tag{position:absolute;left:var(--tramo);top:calc(var(--subida) * -1 - var(--fila));min-width:120px;max-width:260px;padding:4px 12px 6px;
  background:var(--color-surface);border:var(--border-width) solid var(--color-accent);color:var(--color-text);
  font-size:var(--font-size-lg);line-height:var(--line-height-md-tight);white-space:nowrap;text-align:left}
.d3-marca-tag p{margin:0;overflow:hidden;text-overflow:ellipsis}
.d3-marca-titulo{color:var(--color-text-muted)}
.d3-marca.izq .d3-marca-h{left:auto;right:0}
.d3-marca.izq .d3-marca-tag{left:auto;right:var(--tramo)}
.d3-marca.abajo .d3-marca-v{bottom:auto;top:0}
.d3-marca.abajo .d3-marca-h{top:calc(var(--subida) - var(--grueso) / 2)}
.d3-marca.abajo .d3-marca-tag{top:calc(var(--subida) - var(--fila))}
.d3-marca.anima .d3-marca-v{animation:d3-sube .14s steps(5) both}
.d3-marca.anima .d3-marca-h{animation:d3-corre .22s steps(10) .14s both}
.d3-marca.anima.izq .d3-marca-h{animation-name:d3-corre-izq}
.d3-marca.anima.abajo .d3-marca-v{animation-name:d3-baja}
.d3-marca.anima .d3-marca-tag{animation:d3-despliega .2s steps(6) .38s both}
@keyframes d3-sube{from{clip-path:inset(100% 0 0 0)}to{clip-path:inset(0)}}
@keyframes d3-baja{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0)}}
@keyframes d3-corre{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
@keyframes d3-corre-izq{from{clip-path:inset(0 0 0 100%)}to{clip-path:inset(0)}}
@keyframes d3-despliega{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0)}}
@media (prefers-reduced-motion:reduce){.d3-marca.anima *{animation:none!important}}
.d3-lienzo{position:absolute;inset:0;display:block;width:100%;height:100%}
`;
function ponerEstilos() {
  if (document.getElementById("d3-estilos")) return;
  const st = document.createElement("style");
  st.id = "d3-estilos";
  st.textContent = ESTILOS_MARCA;
  document.head.appendChild(st);
}

// ---- estado de cada pieza: colores, halos, contorno y fantasma ----
// TINTES: mezcla = cuánto se acerca cada material al color (conserva algo del detalle).
// HALOS: mm = grosor del resplandor, fuerza = opacidad, pulso = segundos por latido.
const TINTES = {
  no: { color: "--d3-no-compatible", mezcla: 0.85, metal: 0.2, rugoso: 0.5 },
  baja: { color: "--d3-gama-baja", mezcla: 0.8, metal: 1, rugoso: 0.4 },
  media: { color: "--d3-gama-media", mezcla: 0.8, metal: 1, rugoso: 0.3 },
  alta: { color: "--d3-gama-alta", mezcla: 0.85, metal: 1, rugoso: 0.2 },
};
const HALOS = {
  no: { color: "--d3-no-compatible", mm: 7, fuerza: 0.9, pulso: 1.1 },
  alta: { color: "--d3-gama-alta", mm: 7, fuerza: 0.6, pulso: 4 },
};
// Contorno de "con reservas": grosor en píxeles, trazo y hueco en mm, y segundos por latido.
const RESERVAS = { color: "--d3-con-reservas", grosor: 2.5, trazo: 7, hueco: 5, mm: 1.5, fuerza: 1, pulso: 2.4 };
export const tinteDe = ({ estado: e, gama }) => (e === "no" ? "no" : e === "vacio" ? "" : gama || "");
export const haloDe = ({ estado: e, gama }) => (e === "no" ? "no" : (e === "ok" || e === "reservas") && gama === "alta" ? "alta" : "");

// Las partes grandes de una pieza (los detalles pegados no llevan halo ni bordes extra).
function partesGrandes(partes, minimo) {
  const medidas = partes.map((o) => {
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const tam = o.geometry.boundingBox.getSize(new THREE.Vector3()).multiply(o.getWorldScale(new THREE.Vector3()));
    return { o, vol: tam.x * tam.y * tam.z };
  });
  const mayor = Math.max(...medidas.map((m) => m.vol));
  return medidas.filter((m) => m.vol >= mayor * minimo).map((m) => m.o);
}
// Escala y posición para que una copia de la parte crezca mm hacia afuera desde su centro.
function crecer(obj, caja, mm) {
  const centro = caja.getCenter(new THREE.Vector3()), tam = caja.getSize(new THREE.Vector3());
  const esc = new THREE.Vector3(1, 1, 1).addScaledVector(new THREE.Vector3(1 / Math.max(tam.x, 1), 1 / Math.max(tam.y, 1), 1 / Math.max(tam.z, 1)), 2 * mm);
  obj.scale.copy(esc);
  obj.position.copy(centro).multiply(new THREE.Vector3(1, 1, 1).sub(esc));
}
function agregar(padre, hijo, orden) {
  hijo.raycast = () => {};
  if (orden) hijo.renderOrder = orden;
  hijo.userData.agregado = true;
  padre.add(hijo);
}

// Halo: una copia de cada parte, un poco más grande, que solo muestra sus caras de atrás.
// La pieza tapa el centro y queda visible el borde que sobresale; se suma a la luz de la escena.
// Dos capas (una cerca y una más ancha y tenue) hacen que se difumine hacia afuera.
function ponerHalo(partes, h, color) {
  const capas = [{ mm: h.mm * 0.45, op: h.fuerza * 0.55 }, { mm: h.mm, op: h.fuerza * 0.22 }].map((c) => ({
    ...c,
    mat: new THREE.MeshBasicMaterial({ color, transparent: true, opacity: c.op, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false }),
  }));
  partesGrandes(partes, 0.08).forEach((o) => {
    capas.forEach(({ mm, mat }) => {
      const sh = new THREE.Mesh(o.geometry, mat);
      crecer(sh, o.geometry.boundingBox, mm);
      agregar(o, sh, 12);
    });
  });
  return capas.map((c) => ({ mat: c.mat, fuerza: c.op, pulso: h.pulso }));
}

// Fantasma: bordes punteados (en mm, como el modelo).
function ponerFantasma(partes) {
  const borde = new THREE.LineDashedMaterial({ color: css("--d3-fantasma"), dashSize: 5, gapSize: 4, transparent: true, opacity: 0.85 });
  partesGrandes(partes, 0.01).forEach((o) => {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 40), borde);
    e.computeLineDistances();
    agregar(o, e);
  });
}

// Contorno punteado de "con reservas" sobre una línea oscura continua (como cinta de aviso),
// un poco hacia afuera para que la superficie no lo tape. En el SVG va como línea simple.
function ponerContorno(partes, svg, resolucion, lineasExtra) {
  const color = css(RESERVAS.color);
  const mat = svg
    ? new THREE.LineDashedMaterial({ color, dashSize: RESERVAS.trazo, gapSize: RESERVAS.hueco })
    : new LineMaterial({ color, linewidth: RESERVAS.grosor, dashed: true, dashSize: RESERVAS.trazo, gapSize: RESERVAS.hueco, transparent: true, opacity: RESERVAS.fuerza });
  const fondo = !svg && new LineMaterial({ color: css("--d3-borde"), linewidth: RESERVAS.grosor + 3, transparent: true, opacity: 0.85 });
  if (!svg) [mat, fondo].forEach((m) => { m.resolution.copy(resolucion); lineasExtra.push(m); });
  partesGrandes(partes, 0.08).forEach((o) => {
    // Las piezas de esquinas redondeadas no tienen aristas marcadas: se usa su caja.
    let aristas = new THREE.EdgesGeometry(o.geometry, 40);
    if (aristas.attributes.position.count < 24) {
      aristas.dispose();
      const c = o.geometry.boundingBox, t = c.getSize(new THREE.Vector3()), m = c.getCenter(new THREE.Vector3());
      const caja = new THREE.BoxGeometry(t.x, t.y, t.z).translate(m.x, m.y, m.z);
      aristas = new THREE.EdgesGeometry(caja);
      caja.dispose();
    }
    const e = svg ? new THREE.LineSegments(aristas, mat) : new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(aristas), mat);
    if (!svg) aristas.dispose();
    e.computeLineDistances();
    crecer(e, o.geometry.boundingBox, RESERVAS.mm);
    agregar(o, e, 14);
    if (fondo) {
      const f = new LineSegments2(e.geometry, fondo);
      f.scale.copy(e.scale);
      f.position.copy(e.position);
      agregar(o, f, 13);
    }
  });
  return svg ? [] : [{ mat, fuerza: RESERVAS.fuerza, pulso: RESERVAS.pulso, contorno: true }];
}

// Cambia los materiales de la pieza k y le pone o quita halo, contorno y fantasma.
// El vidrio y los reflejos no se tocan. Devuelve los materiales que laten en cada cuadro.
function tenir(eq, k, tono, estilo, { svg = false, resolucion, lineasExtra = [] } = {}) {
  const t = TINTES[tinteDe(tono)], h = HALOS[haloDe(tono)], fantasma = tono.estado === "vacio";
  const clones = new Map(), salida = [], partes = [];
  const destino = t && new THREE.Color(css(t.color));
  const viejos = [];
  eq.grupos[k].traverse((o) => { if (o.userData.agregado) viejos.push(o); });
  viejos.forEach((o) => {
    o.removeFromParent();
    if (o.isLineSegments || o.isLineSegments2) o.geometry.dispose(); // el halo comparte la geometría de su parte
    o.material.dispose();
    const i = lineasExtra.indexOf(o.material);
    if (i >= 0) lineasExtra.splice(i, 1);
  });
  const matFantasma = fantasma && new THREE.MeshBasicMaterial({ color: css("--d3-fantasma"), transparent: true, opacity: 0.06, depthWrite: false });
  eq.grupos[k].traverse((o) => {
    if (o.userData.soloPantalla) { o.visible = !fantasma; return; } // bordes del estilo: no en el fantasma
    if (!o.isMesh || o.material.isLineMaterial || (o.material.transparent && !o.userData.matBase)) return;
    partes.push(o);
    const base = o.userData.matBase || o.material;
    if (o.userData.matBase) o.material.dispose();
    if (o.userData.sombra !== undefined) { o.castShadow = o.userData.sombra; delete o.userData.sombra; }
    if (fantasma) {
      o.userData.sombra = o.castShadow;
      o.castShadow = false;
      o.userData.matBase = base;
      o.material = matFantasma;
      return;
    }
    if (!t) { o.material = base; delete o.userData.matBase; return; }
    let m = clones.get(base);
    if (!m) {
      m = base.clone();
      m.color.lerp(destino, t.mezcla);
      if (estilo === "real" && m.isMeshStandardMaterial) {
        m.metalness = t.metal;
        m.roughness = t.rugoso;
        m.envMapIntensity = 3; // el metal vive de lo que refleja
      }
      if (tinteDe(tono) === "alta" && estilo === "real") { m.emissive.copy(destino); m.emissiveIntensity = 0.12; } // destello del oro
      if (tinteDe(tono) === "no" && m.emissive) { m.emissive.copy(destino); salida.push({ mat: m, rojo: true, pulso: HALOS.no.pulso }); }
      clones.set(base, m);
    }
    o.userData.matBase = base;
    o.material = m;
  });
  if (fantasma) ponerFantasma(partes);
  else {
    if (h && !svg) salida.push(...ponerHalo(partes, h, new THREE.Color(css(h.color))));
    if (tono.estado === "reservas") salida.push(...ponerContorno(partes, svg, resolucion, lineasExtra));
  }
  return salida;
}

function liberar(obj) {
  const vistos = new Set();
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    [o.material, o.userData.matBase].forEach((m) => { if (m && !vistos.has(m)) { vistos.add(m); m.dispose(); } });
  });
}
function visibleDeVerdad(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }

// ---- cámaras ----
const MEDIA_ALTURA = 3.3; // mitad de lo que se ve en vertical con la cámara ortográfica a zoom 1
const DIST = 13; // distancia de la cámara en perspectiva
// Vistas: desde qué lado se mira. Las fijas usan cámara sin perspectiva y un giro de 30°
// para que domine una cara: el frente, el lado derecho (botón de encendido) o la parte de
// atrás (puertos). La libre va con perspectiva y su lado se escoge con "lado".
const LADOS = { frontal: -30, lateral: 60, trasera: 150 };
const encuadre = (e) => 1 + 0.75 * e; // cuánto más lejos se mira con las piezas separadas

// ======================================================================================
export function montar(contenedor, configEntrada = {}) {
  const cfg = { ...CONFIG_BASE, ...configEntrada, halos: { ...CONFIG_BASE.halos, ...configEntrada.halos } };
  cfg.centroX = cfg.centroX ?? 50;
  ponerEstilos();
  if (getComputedStyle(contenedor).position === "static") contenedor.style.position = "relative";

  const lienzo = document.createElement("canvas");
  lienzo.className = "d3-lienzo";
  lienzo.setAttribute("aria-hidden", "true");
  contenedor.appendChild(lienzo);
  const marca = document.createElement("div");
  marca.className = "d3-marca";
  marca.hidden = true;
  marca.setAttribute("aria-hidden", "true");
  marca.innerHTML = '<span class="d3-marca-v"></span><span class="d3-marca-h"></span><div class="d3-marca-tag"><p class="d3-marca-titulo"></p><div class="d3-marca-datos"></div></div>';
  contenedor.appendChild(marca);

  // ---- motor ----
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  } catch (e) {
    lienzo.remove(); marca.remove();
    throw new Error("Sin WebGL");
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0); // fondo transparente
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const ambiente = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  // Piso: recibe sombras y lleva una cuadrícula tenue.
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color: css("--navy-950"), opacity: 0.5 }));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  scene.add(piso);
  const rejilla = new THREE.GridHelper(16, 32, css("--color-line-strong"), css("--color-line"));
  rejilla.material.transparent = true;
  rejilla.material.opacity = 0.45;
  rejilla.position.y = 0.001;
  scene.add(rejilla);

  const CENTRO = new THREE.Vector3(0, 1.1, 0);
  const persp = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  const orto = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  persp.position.copy(CENTRO).add(new THREE.Vector3(-0.55, 0.75, 1).setLength(DIST));
  let cam = persp;
  // Sin órbita los controles no escuchan el mouse: solo hacen el giro automático.
  const controls = new OrbitControls(persp, cfg.orbita ? lienzo : null);
  controls.target.copy(CENTRO);
  controls.enableDamping = true;
  controls.minDistance = 3;
  controls.maxDistance = 30;
  controls.minZoom = 0.4;
  controls.maxZoom = 5;
  controls.maxPolarAngle = Math.PI * 0.6;
  controls.update();
  const tanMedia = () => Math.tan(THREE.MathUtils.degToRad(persp.fov / 2));

  // ---- estado ----
  const est = {
    formato: "regular",
    visibles: Object.fromEntries(PIEZAS.map((p) => [p.k, true])),
    tonos: Object.fromEntries(PIEZAS.map((p) => [p.k, { estado: "ok", gama: "" }])),
    datos: {},
    explosionVista: cfg.separacion,
  };
  let equipo = null, luces = null, viaje = null, latidos = [], lineasExtra = [];
  let señalada = null, ultimoMov = null;
  let pausado = false, enPantalla = true, destruido = false, corriendo = false, raf = 0;
  const reducir = matchMedia("(prefers-reduced-motion: reduce)");
  const resolucion = new THREE.Vector2(1, 1);

  // Distancia relativa de la cámara: crece al separar piezas, baja con el case SFF y la
  // cercanía de la configuración la acerca o la aleja.
  const marco = () => (encuadre(est.explosionVista) * (equipo ? equipo.escala : 1)) / cfg.cercania;

  function dirVista(nombre) {
    const a = THREE.MathUtils.degToRad(nombre === "libre" ? cfg.lado : LADOS[nombre]);
    const e = THREE.MathUtils.degToRad(cfg.elevacion);
    return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  }
  function usarCamara(nueva) {
    if (nueva === cam) return;
    const dir = cam.position.clone().sub(controls.target);
    if (nueva === orto) {
      orto.zoom = MEDIA_ALTURA / (dir.length() * tanMedia());
      orto.position.copy(controls.target).add(dir.setLength(25));
    } else {
      const dist = THREE.MathUtils.clamp(MEDIA_ALTURA / orto.zoom / tanMedia(), controls.minDistance, controls.maxDistance);
      persp.position.copy(controls.target).add(dir.setLength(dist));
    }
    nueva.updateProjectionMatrix();
    cam = nueva;
    controls.object = cam;
    controls.update();
  }
  // OrbitControls guarda el giro y el zoom pendientes (amortiguación). Si quedan al
  // empezar o terminar una transición, la cámara sigue moviéndose sola: se borran.
  function frenarControles() {
    controls._sphericalDelta.set(0, 0, 0);
    controls._panOffset.set(0, 0, 0);
    controls._scale = 1;
  }
  function irAVista(nombre, dur = 650) {
    cfg.vista = nombre;
    frenarControles();
    controls.enabled = false;
    usarCamara(nombre === "libre" ? persp : orto);
    const desde = new THREE.Spherical().setFromVector3(cam.position.clone().sub(controls.target));
    const hasta = new THREE.Spherical().setFromVector3(dirVista(nombre).setLength(cam === orto ? 25 : DIST * marco()));
    let dt = hasta.theta - desde.theta;
    if (dt > Math.PI) dt -= Math.PI * 2;
    if (dt < -Math.PI) dt += Math.PI * 2;
    viaje = { t0: performance.now(), dur: Math.max(dur, 1), desde, dt, hasta, target0: controls.target.clone(), zoom0: orto.zoom };
    if (dur <= 0) avanzarViaje(viaje.t0 + 1);
    pedirCuadro();
  }
  // Elevación y cercanía nuevas sin cambiar el lado desde el que se mira (sirve mientras gira).
  function encuadrar() {
    if (viaje) { irAVista(cfg.vista, 200); return; }
    frenarControles();
    const s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(controls.target));
    s.phi = Math.PI / 2 - THREE.MathUtils.degToRad(cfg.elevacion);
    if (cam === persp) s.radius = DIST * marco();
    else { orto.zoom = 1 / marco(); orto.updateProjectionMatrix(); }
    cam.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s));
    cam.lookAt(controls.target);
    controls.update();
    pedirCuadro();
  }
  function avanzarViaje(ahora) {
    if (!viaje) return;
    const t = THREE.MathUtils.clamp((ahora - viaje.t0) / viaje.dur, 0, 1);
    const k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const s = new THREE.Spherical(
      THREE.MathUtils.lerp(viaje.desde.radius, viaje.hasta.radius, k),
      THREE.MathUtils.lerp(viaje.desde.phi, viaje.hasta.phi, k),
      viaje.desde.theta + viaje.dt * k,
    );
    controls.target.lerpVectors(viaje.target0, CENTRO, k);
    cam.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s));
    cam.lookAt(controls.target); // sin esto la cámara se mueve sin girar y el modelo se va de lado
    if (cam === orto) { orto.zoom = THREE.MathUtils.lerp(viaje.zoom0, 1 / marco(), k); orto.updateProjectionMatrix(); }
    if (t === 1) {
      viaje = null;
      frenarControles();
      controls.enabled = true;
      controls.update();
    }
  }

  // ---- luces y modelo ----
  function hacerLuces(estilo) {
    const g = new THREE.Group();
    const fuerza = { real: 2.8, lowpoly: 1.7, "lowpoly-gris": 1.6, arcilla: 2.2 };
    const sol = new THREE.DirectionalLight(css("--navy-50"), fuerza[estilo]);
    sol.position.set(-3, 9, 5);
    sol.target.position.copy(CENTRO);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 25 });
    sol.shadow.bias = -0.0004;
    sol.shadow.normalBias = 0.02;
    g.add(sol, sol.target);
    if (estilo === "real") {
      // Luz dramática: poco ambiente, contraluz azul desde atrás y un brillo azul adentro.
      const contra = new THREE.DirectionalLight(css("--blue-400"), 3.5);
      contra.position.set(5, 4, -7);
      const adentro = new THREE.PointLight(css("--blue-400"), 4, 4, 2);
      adentro.position.set(0, 1.3, 0.3);
      g.add(contra, adentro);
    }
    if (estilo === "lowpoly") g.add(new THREE.HemisphereLight(css("--navy-50"), css("--navy-700"), 2.2));
    if (estilo === "lowpoly-gris") g.add(new THREE.HemisphereLight(css("--navy-50"), css("--navy-500"), 1.8));
    if (estilo === "arcilla") g.add(new THREE.HemisphereLight(css("--navy-50"), css("--navy-500"), 1.4));
    return g;
  }
  function rearmar() {
    señalar(null); // la pieza señalada era del modelo anterior
    lineasExtra = [];
    const estilo = cfg.estilo;
    if (equipo) { scene.remove(equipo.raiz); liberar(equipo.raiz); }
    if (luces) scene.remove(luces);
    equipo = construir(estilo, { formato: est.formato });
    CENTRO.copy(equipo.centro);
    luces = hacerLuces(estilo);
    scene.add(equipo.raiz, luces);
    scene.environment = estilo === "real" ? ambiente : null;
    scene.environmentIntensity = 0.35;
    piso.material.opacity = estilo === "real" ? 0.75 : 0.5;
    renderer.toneMapping = estilo.startsWith("lowpoly") ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = estilo === "arcilla" ? 1.1 : 1;
    equipo.lineas.resolution.copy(resolucion);
    PIEZAS.forEach(({ k }) => (equipo.grupos[k].visible = est.visibles[k]));
    aplicarTonos();
    ubicarExplosion(est.explosionVista);
    pedirCuadro();
  }
  function aplicarTonos() {
    latidos = [];
    PIEZAS.forEach(({ k }) => latidos.push(...tenir(equipo, k, est.tonos[k], cfg.estilo, { resolucion, lineasExtra })));
    if (señalada) llenarMarca(señalada);
    pedirCuadro();
  }
  function ubicarExplosion(e) {
    equipo.explotables.forEach((o) => o.position.copy(o.userData.base).addScaledVector(o.userData.explode, e));
  }

  // ---- etiqueta al pasar el cursor ----
  const rayo = new THREE.Raycaster();
  const puntero = new THREE.Vector2();
  const cajaPieza = new THREE.Box3();
  const ancla = new THREE.Vector3();
  const alMover = (ev) => { ultimoMov = ev; pedirCuadro(); };
  const alSalir = () => { ultimoMov = null; señalar(null); };
  lienzo.addEventListener("pointermove", alMover);
  lienzo.addEventListener("pointerleave", alSalir);

  function lineasDe(k) {
    if (est.tonos[k].estado === "vacio") return ["Sin elegir"];
    const d = est.datos[k];
    if (d == null || d === "" || (Array.isArray(d) && !d.length)) return ["Sin elegir"];
    return Array.isArray(d) ? d.map(String) : [String(d)];
  }
  function llenarMarca(g) {
    marca.querySelector(".d3-marca-titulo").textContent = g.userData.titulo;
    marca.querySelector(".d3-marca-datos").replaceChildren(...lineasDe(g.userData.pieza).map((t) => Object.assign(document.createElement("p"), { textContent: t })));
  }
  function señalar(g) {
    if (g === señalada) return;
    señalada = g;
    lienzo.style.cursor = g ? "help" : "";
    if (!g) { marca.hidden = true; return; }
    llenarMarca(g);
    marca.hidden = false;
    ubicarMarca(true);
    marca.classList.remove("anima");
    void marca.offsetWidth; // reinicia la animación al cambiar de pieza
    marca.classList.add("anima");
  }
  // Ubica la marca en la parte de arriba de la pieza. El lado (derecha o izquierda) y el
  // sentido (arriba o abajo) se eligen al aparecer, para que la ficha quepa, y se mantienen
  // mientras siga la misma pieza: así no salta al girar.
  function ubicarMarca(elegirLado = false) {
    if (!señalada) return;
    if (!visibleDeVerdad(señalada)) { señalar(null); return; }
    cajaPieza.makeEmpty();
    señalada.traverse((o) => { if (o.isMesh && !o.userData.agregado && !o.userData.sinPick && !o.material.isLineMaterial) cajaPieza.expandByObject(o, false); });
    if (cajaPieza.isEmpty()) return;
    cajaPieza.getCenter(ancla);
    ancla.y = cajaPieza.max.y;
    ancla.project(cam);
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    const x = (ancla.x * 0.5 + 0.5) * w, y = (-ancla.y * 0.5 + 0.5) * h;
    marca.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    if (elegirLado) {
      const ficha = marca.querySelector(".d3-marca-tag").getBoundingClientRect();
      const cs = getComputedStyle(marca);
      const tramo = parseFloat(cs.getPropertyValue("--tramo")) || 150;
      const subida = parseFloat(cs.getPropertyValue("--subida")) || 40;
      marca.classList.toggle("izq", x + tramo + ficha.width + 16 > w);
      marca.classList.toggle("abajo", y - subida - 16 < 0);
    }
  }
  // Un golpe del cursor cuenta si la parte es visible y se puede señalar. En el case solo
  // cuentan las paredes de los lados que quedan de espaldas a la cámara (el fondo de la vista).
  const normalPared = new THREE.Vector3(), haciaCamara = new THREE.Vector3();
  function sePuedeSeñalar(h) {
    const o = h.object;
    if (o.userData.sinPick || o.userData.agregado || !visibleDeVerdad(o)) return false;
    let p = o;
    while (p && !p.userData.pared && !p.userData.pieza) p = p.parent;
    if (!p || !p.userData.pared) return true;
    normalPared.copy(p.userData.pared).transformDirection(p.matrixWorld);
    if (cam.isOrthographicCamera) cam.getWorldDirection(haciaCamara).negate();
    else haciaCamara.copy(cam.position).sub(h.point);
    return normalPared.dot(haciaCamara) < 0;
  }
  function piezaEn(clientX, clientY) {
    const r = lienzo.getBoundingClientRect();
    puntero.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    scene.updateMatrixWorld();
    rayo.setFromCamera(puntero, cam);
    const golpe = rayo.intersectObject(equipo.raiz, true).find(sePuedeSeñalar);
    let o = golpe?.object;
    while (o && !o.userData.pieza) o = o.parent;
    return o || null;
  }
  function revisarEtiqueta() {
    // Mientras se arrastra para girar no se cambia de pieza: la marca sigue a la que estaba.
    if (ultimoMov && !ultimoMov.buttons) {
      const ev = ultimoMov; ultimoMov = null;
      señalar(piezaEn(ev.clientX, ev.clientY));
    }
    ubicarMarca();
  }

  // ---- tamaño ----
  // centroX corre el modelo a un lado sin cambiar la cámara: se desplaza la ventana de vista.
  function ajustar() {
    const w = contenedor.clientWidth, h = contenedor.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const a = w / h;
    persp.aspect = a;
    Object.assign(orto, { left: -MEDIA_ALTURA * a, right: MEDIA_ALTURA * a, top: MEDIA_ALTURA, bottom: -MEDIA_ALTURA });
    const corrimiento = (0.5 - cfg.centroX / 100) * w;
    [persp, orto].forEach((c) => {
      if (corrimiento) c.setViewOffset(w, h, corrimiento, 0, w, h);
      else c.clearViewOffset();
      c.updateProjectionMatrix();
    });
    resolucion.set(w, h);
    if (equipo) equipo.lineas.resolution.copy(resolucion);
    lineasExtra.forEach((m) => m.resolution.copy(resolucion));
    pedirCuadro();
  }
  const ro = new ResizeObserver(ajustar);
  ro.observe(contenedor);

  // ---- bucle: solo dibuja cuando se ve y hay algo que mover ----
  const io = new IntersectionObserver(([e]) => { enPantalla = e.isIntersecting; if (enPantalla) arrancar(); }, { threshold: 0 });
  io.observe(contenedor);
  const alCambiarPestaña = () => { if (!document.hidden) arrancar(); };
  document.addEventListener("visibilitychange", alCambiarPestaña);
  const alCambiarMovimiento = () => { controls.autoRotate = movimiento() && cfg.giro; arrancar(); pedirCuadro(); };
  reducir.addEventListener("change", alCambiarMovimiento);

  const movimiento = () => !pausado && !reducir.matches;
  const debeCorrer = () => !destruido && enPantalla && !document.hidden && !pausado;
  const reloj = new THREE.Clock();
  let unCuadro = false;
  function arrancar() {
    if (corriendo || !debeCorrer()) return;
    corriendo = true;
    reloj.getDelta();
    raf = requestAnimationFrame(cuadro);
  }
  // Pide un cuadro suelto cuando algo cambia con el bucle parado (por ejemplo, en pausa).
  function pedirCuadro() {
    if (corriendo || unCuadro || destruido) return;
    unCuadro = true;
    raf = requestAnimationFrame((t) => { unCuadro = false; if (!corriendo) dibujar(t, 0); });
  }
  function dibujar(ahora, dt) {
    avanzarViaje(ahora);
    if (!viaje) controls.update(dt || undefined);
    if (Math.abs(cfg.separacion - est.explosionVista) > 0.0005) {
      const antes = encuadre(est.explosionVista);
      est.explosionVista += (cfg.separacion - est.explosionVista) * (dt ? Math.min(1, dt * 8) : 1);
      ubicarExplosion(est.explosionVista);
      // La cámara se aleja al separar las piezas para que todo quepa.
      const r = encuadre(est.explosionVista) / antes;
      if (cam === orto) { orto.zoom /= r; orto.updateProjectionMatrix(); }
      else cam.position.sub(controls.target).multiplyScalar(r).add(controls.target);
    }
    const { intensidad, pulso } = cfg.halos;
    const late = movimiento() && pulso > 0;
    latidos.forEach((l) => {
      const onda = late ? 0.5 + 0.5 * Math.sin((ahora / 1000) * (2 * Math.PI * pulso / l.pulso)) : 1; // 0..1
      if (l.rojo) l.mat.emissiveIntensity = (0.15 + 0.4 * onda) * Math.min(intensidad, 1.5);
      else if (l.contorno) l.mat.opacity = 0.45 + 0.55 * onda; // el contorno late, pero no se apaga
      else l.mat.opacity = Math.min(1, l.fuerza * intensidad * (0.35 + 0.65 * onda));
    });
    if (cfg.ventiladores && movimiento() && dt) equipo.rotores.forEach((r) => (r.rotation.y -= dt * 3));
    revisarEtiqueta();
    renderer.render(scene, cam);
  }
  function cuadro(ahora) {
    if (!debeCorrer()) { corriendo = false; return; }
    const dt = Math.min(reloj.getDelta(), 0.05);
    controls.autoRotate = cfg.giro && movimiento();
    dibujar(ahora, dt);
    raf = requestAnimationFrame(cuadro);
  }

  // ---- configuración visual ----
  // Aplica solo lo que venga. El lab la usa para cambiar en vivo; la app, al montar.
  function ponerVisual(cambios = {}) {
    const antes = { ...cfg };
    Object.assign(cfg, cambios);
    if (cambios.halos) cfg.halos = { ...antes.halos, ...cambios.halos };
    if (cambios.estilo !== undefined && cambios.estilo !== antes.estilo) rearmar();
    piso.visible = cfg.piso;
    rejilla.visible = cfg.cuadricula;
    controls.autoRotateSpeed = cfg.vueltasPorMinuto; // OrbitControls: vueltas por minuto
    controls.autoRotate = cfg.giro && movimiento();
    if (cambios.centroX !== undefined) ajustar();
    if (cambios.vista !== undefined && cambios.vista !== antes.vista) irAVista(cfg.vista);
    else if (cambios.lado !== undefined && cfg.vista === "libre") irAVista("libre", 0);
    else if (cambios.elevacion !== undefined || cambios.cercania !== undefined) encuadrar();
    pedirCuadro();
  }
  function configuracion() {
    const { estilo, vista, elevacion, lado, cercania, giro, vueltasPorMinuto, ventiladores, piso: p, cuadricula, separacion, halos } = cfg;
    return { estilo, vista, elevacion, lado, cercania, giro, vueltasPorMinuto, ventiladores, piso: p, cuadricula, separacion, halos: { ...halos } };
  }

  // ---- exportar la vista actual a SVG (lab, para llevarla a Figma) ----
  // SVGRenderer dibuja cada triángulo como un trazo plano: sin sombras ni reflejos, y no
  // entiende la luz de hemisferio ni el ambiente del estilo realista, así que se pone una
  // luz ambiente mientras exporta. Se dibuja una copia del modelo preparada para SVG
  // (caras partidas y bordes simples) con las mismas piezas visibles y la misma separación.
  function exportarSVG() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    const svgR = new SVGRenderer();
    svgR.setSize(w, h);
    svgR.setQuality("high");
    const copia = construir(cfg.estilo, { svg: true, formato: est.formato });
    PIEZAS.forEach(({ k }) => {
      copia.grupos[k].visible = est.visibles[k];
      // En el SVG no hay halo (no sabe sumar luz): solo el color, con el rojo a media intensidad.
      tenir(copia, k, est.tonos[k], cfg.estilo, { svg: true }).forEach((l) => l.rojo && (l.mat.emissiveIntensity = 0.4));
    });
    copia.explotables.forEach((o) => o.position.copy(o.userData.base).addScaledVector(o.userData.explode, est.explosionVista));
    const amb = new THREE.AmbientLight(0xffffff, cfg.estilo === "arcilla" ? 0.7 : 0.9);
    const visPiso = piso.visible, visRejilla = rejilla.visible;
    piso.visible = rejilla.visible = equipo.raiz.visible = false;
    scene.add(copia.raiz, amb);
    try {
      scene.updateMatrixWorld();
      // Los bordes se acercan 6 mm a la cámara: así no quedan medio tapados por sus caras.
      const haciaCam = new THREE.Vector3();
      cam.getWorldDirection(haciaCam).negate().multiplyScalar(0.06);
      copia.raiz.traverse((o) => {
        if (!o.isLineSegments) return;
        const inv = new THREE.Matrix4().copy(o.parent.matrixWorld).invert();
        const origen = new THREE.Vector3().applyMatrix4(inv);
        o.position.add(haciaCam.clone().applyMatrix4(inv).sub(origen));
      });
      scene.updateMatrixWorld();
      svgR.render(scene, cam);
    } finally {
      scene.remove(copia.raiz, amb);
      liberar(copia.raiz);
      piso.visible = visPiso;
      rejilla.visible = visRejilla;
      equipo.raiz.visible = true;
    }
    const svg = svgR.domElement;
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svg.removeAttribute("style"); // fondo transparente
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(svg);
  }

  // ---- arranque ----
  rearmar();
  ponerVisual({});
  ajustar();
  irAVista(cfg.vista, 0);
  arrancar();

  const claves = new Set(PIEZAS.map((p) => p.k));
  return {
    // Contrato con la app
    ponerDatos(datos = {}) {
      Object.entries(datos).forEach(([k, v]) => { if (claves.has(k)) est.datos[k] = v; });
      if (señalada) llenarMarca(señalada);
    },
    ponerTonos(tonos = {}) {
      Object.entries(tonos).forEach(([k, v]) => { if (claves.has(k) && v) est.tonos[k] = { estado: v.estado || "ok", gama: v.gama || "" }; });
      aplicarTonos();
    },
    ponerFormato(formato) {
      if (formato !== "regular" && formato !== "sff") return;
      if (formato === est.formato) return;
      est.formato = formato;
      rearmar();
      irAVista(cfg.vista);
    },
    pausar() { pausado = true; controls.autoRotate = false; pedirCuadro(); },
    reanudar() { pausado = false; arrancar(); },
    destruir() {
      destruido = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", alCambiarPestaña);
      reducir.removeEventListener("change", alCambiarMovimiento);
      lienzo.removeEventListener("pointermove", alMover);
      lienzo.removeEventListener("pointerleave", alSalir);
      if (cfg.orbita) controls.dispose(); // sin órbita nunca se conectó al lienzo
      if (equipo) liberar(equipo.raiz);
      ambiente.dispose();
      renderer.dispose();
      lienzo.remove();
      marca.remove();
    },
    // Extras para el lab (la app no los necesita)
    ponerVisual,
    configuracion,
    verPiezas(visibles) {
      Object.assign(est.visibles, visibles);
      PIEZAS.forEach(({ k }) => (equipo.grupos[k].visible = est.visibles[k]));
      pedirCuadro();
    },
    exportarSVG,
    piezaEn: (x, y) => piezaEn(x, y)?.userData.pieza ?? null,
    get formato() { return est.formato; },
    get tonos() { return structuredClone(est.tonos); },
  };
}
