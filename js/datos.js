// Carga los datos de /data. El catálogo, los niveles y los presets se editan
// en esos archivos JSON, sin tocar la interfaz.
const ARCHIVOS = {
  catalogo: "catalogo.json",
  niveles: "niveles.json",
  presets: "presets.json",
  juegos: "juegos.json",
};

// Arma el objeto que usa la app a partir de los JSON ya leídos.
export function armarDatos({ catalogo, niveles, presets, juegos }) {
  return {
    revisado: catalogo.revisado,
    CATS: catalogo.categorias,
    LEVELS: niveles,
    PRESETS: presets,
    GAMES: juegos,
  };
}

export async function cargarDatos(base = "data/") {
  const leidos = {};
  await Promise.all(
    Object.entries(ARCHIVOS).map(async ([clave, archivo]) => {
      const r = await fetch(base + archivo, { cache: "no-cache" });
      if (!r.ok) throw new Error(`No se pudo leer ${archivo} (${r.status})`);
      leidos[clave] = await r.json();
    })
  );
  return armarDatos(leidos);
}
