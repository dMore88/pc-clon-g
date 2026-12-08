// Servidor estático mínimo para abrir Clon PC en local (sin dependencias).
// Uso: npm start   (o: node scripts/servidor.js [puerto])
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TIPOS = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".csv": "text/csv; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".ico": "image/x-icon",
};

export function crearServidor() {
  return http.createServer(async (req, res) => {
    const ruta = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const archivo = path.join(RAIZ, ruta.endsWith("/") ? ruta + "index.html" : ruta);
    if (!archivo.startsWith(RAIZ + path.sep)) { res.writeHead(403).end(); return; }
    try {
      const cuerpo = await readFile(archivo);
      res.writeHead(200, { "Content-Type": TIPOS[path.extname(archivo)] || "application/octet-stream", "Cache-Control": "no-store" });
      res.end(cuerpo);
    } catch {
      res.writeHead(404).end("No encontrado");
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const puerto = Number(process.argv[2]) || 8080;
  crearServidor().listen(puerto, "127.0.0.1", () => console.log(`Clon PC en http://localhost:${puerto}`));
}
