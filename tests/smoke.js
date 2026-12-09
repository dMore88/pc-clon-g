// Prueba de humo de Clon PC: abre la app en un navegador real y recorre lo principal.
// Uso: npm install && npx playwright install chromium && npm run smoke
import { chromium } from "playwright";
import { crearServidor } from "../scripts/servidor.js";

// Orden de los chips: Clásicos, Era PS2, HD exigente, Ligeros, Medios, Nivel consola
const ESPERADO = {
  '-1': { preset: 'Ninguno',        chips: ['bad', 'bad', 'bad', 'bad', 'bad', 'bad'] },
  '0':  { preset: 'Clásicos',       chips: ['ok', 'ok', 'bad', 'warn', 'bad', 'bad'] },
  '1':  { preset: 'Era PS2',        chips: ['ok', 'ok', 'bad', 'ok', 'bad', 'bad'] },
  '2':  { preset: 'HD exigente',    chips: ['ok', 'ok', 'ok', 'ok', 'ok', 'bad'] },
  '3':  { preset: 'Nivel consola',  chips: ['ok', 'ok', 'ok', 'ok', 'ok', 'ok'] },
};

let fallos = 0;
function check(cond, msg) {
  if (!cond) { fallos++; console.error('FALLO:', msg); } else { console.log('ok   ', msg); }
}

const servidor = crearServidor();
await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
const URL = `http://127.0.0.1:${servidor.address().port}/`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: URL.slice(0, -1) });
const page = await ctx.newPage();
const errores = [];
const vigilar = (p) => {
  p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  p.on('pageerror', e => errores.push('pageerror: ' + e.message));
};
vigilar(page);

await page.goto(URL, { waitUntil: 'load' });
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('armador3.precios', '{"r5600":1}'); });
await page.reload({ waitUntil: 'load' });
await page.waitForSelector('html[data-listo]', { timeout: 10000 });
check(await page.evaluate(() => localStorage.getItem('armador3.precios') === null), 'se borran los precios escritos a mano que quedaron guardados');
check(await page.evaluate(() => !document.querySelector('#share,#print,input[data-price]')), 'ya no hay Compartir, Imprimir ni campos de precio');

// 1. Presets y niveles
for (const [id, exp] of Object.entries(ESPERADO)) {
  await page.click('#presetbtn');
  await page.click(`#presetmenu .mi[data-p="${id}"]`);
  const r = await page.evaluate(() => ({
    preset: document.getElementById('presetlab').textContent,
    chips: [...document.querySelectorAll('.chip')].map(c => c.className.replace('chip ', '')),
    malos: document.querySelectorAll('.tile.bad').length,
  }));
  check(r.preset === exp.preset, `preset "${exp.preset}" se muestra`);
  check(JSON.stringify(r.chips) === JSON.stringify(exp.chips), `niveles de "${exp.preset}": ${r.chips.join(',')}`);
  if (id !== '-1') check(r.malos === 0, `"${exp.preset}" no tiene piezas incompatibles`);
}

// 2. El ícono de la pieza abre el selector; elegir otra pasa a "Personalizado"
await page.click('.tile[data-k="gpu"]');
check(await page.isVisible('#pop-sel'), 'el ícono de la pieza abre el selector flotante');
await page.click('#pop-sel .opt[data-id="rx6600"]');
check(!(await page.isVisible('#pop-sel')), 'elegir una opción cierra el selector');
check((await page.textContent('#presetlab')) === 'Personalizado', 'cambiar una pieza muestra "Personalizado"');

// 3. Combinación incompatible: placa AM5 con procesador AM4
await page.click('#presetbtn');
await page.click('#presetmenu .mi[data-p="1"]');
await page.click('.tile[data-k="board"]');
const etiqueta = await page.textContent('#pop-sel .opt[data-id="b650m"] .opt-l');
check(etiqueta === 'No compatible', 'el selector marca las placas que no encajan');
await page.click('#pop-sel .opt[data-id="b650m"]');
const malos = await page.$$eval('.tile.bad', els => els.length);
check(malos >= 2, 'placa AM5 con procesador AM4 marca incompatibilidad en ambas piezas');

// 4. La ficha se abre y se cierra desde la segunda línea
await page.click('.pl2[data-k="cpu"]');
const ficha = await page.evaluate(() => ({ visible: !document.getElementById('pop-ficha').hidden, txt: document.getElementById('pop-ficha').textContent }));
check(ficha.visible && ficha.txt.includes('AMD Ryzen 5 5600 processor'), 'la ficha muestra el término de búsqueda');
await page.click('.pl2[data-k="cpu"]');
check(!(await page.isVisible('#pop-ficha')), 'otro clic en la misma línea cierra la ficha');

// 5. Ayuda y escala, una ventana a la vez; Escape cierra
await page.click('#ayuda');
check(await page.isVisible('#pop-ayuda'), 'el botón de ayuda abre "Cómo leer esto"');
await page.click('.ib[data-pop="escala"]');
check(await page.isVisible('#pop-escala') && !(await page.isVisible('#pop-ayuda')), 'abrir la escala cierra la ayuda');
await page.keyboard.press('Escape');
check(!(await page.isVisible('#pop-escala')), 'Escape cierra la ventana');

// 6. Presupuesto con el lápiz
await page.click('#budgetedit');
await page.fill('#budget', '1200000');
await page.keyboard.press('Enter');
const presu = await page.evaluate(() => ({ v: document.getElementById('budgetv').textContent, ls: localStorage.getItem('armador3.tope') }));
check(presu.v === '$1.200.000' && presu.ls === '1200000', 'el presupuesto se edita con el lápiz y queda guardado');

// 7. Copiar configuración: texto plano, sin enlace
await page.click('#copy');
const copiado = await page.evaluate(() => navigator.clipboard.readText());
check(copiado.startsWith('CONFIGURACIÓN') && !copiado.includes('http'), 'Copiar configuración deja texto plano sin enlace');

// 8. Precio fijo desde precios.csv; sin precio se ve un guion
const pagina2 = await ctx.newPage(); vigilar(pagina2);
await pagina2.route('**/data/precios.csv', r => r.fulfill({ contentType: 'text/csv',
  body: 'id,categoria,nombre,busqueda,precio_cop,fecha\nr5600g,Chip,Ryzen 5 5600G,x,"1.000",\n' }));
await pagina2.goto(URL, { waitUntil: 'load' });
await pagina2.evaluate(() => localStorage.clear());
await pagina2.reload({ waitUntil: 'load' });
await pagina2.waitForSelector('html[data-listo]');
await pagina2.click('#presetbtn');
await pagina2.click('#presetmenu .mi[data-p="0"]');
const fijo = await pagina2.evaluate(() => ({
  cpu: document.querySelector('.pitem[data-k="cpu"] .pp').textContent,
  board: document.querySelector('.pitem[data-k="board"] .pp').textContent,
  total: document.getElementById('total').textContent,
}));
check(fijo.cpu === '$1.000', 'el precio de precios.csv se muestra');
check(fijo.board === '$ –', 'una pieza sin precio muestra un guion');
check(fijo.total === '$1.000', 'el total suma el precio de precios.csv');
await pagina2.close();

// 9. Celular: una columna, sin desborde, el selector sale como hoja desde abajo
const cel = await ctx.newPage(); vigilar(cel);
await cel.setViewportSize({ width: 390, height: 844 });
await cel.goto(URL, { waitUntil: 'load' });
await cel.waitForSelector('html[data-listo]');
await cel.click('#presetbtn');
await cel.click('#presetmenu .mi[data-p="2"]');
const ancho = await cel.evaluate(() => document.documentElement.scrollWidth);
check(ancho <= 390, 'en el celular no hay desborde horizontal (' + ancho + 'px)');
await cel.click('.tile[data-k="ram"]');
const hoja = await cel.evaluate(() => {
  const r = document.getElementById('pop-sel').getBoundingClientRect();
  return { abajo: Math.round(r.bottom) === innerHeight, ancho: Math.round(r.width) === innerWidth, velo: !document.getElementById('velo').hidden };
});
check(hoja.abajo && hoja.ancho && hoja.velo, 'en el celular el selector es una hoja inferior con velo');
await cel.click('#velo', { position: { x: 20, y: 20 } });
check(!(await cel.isVisible('#pop-sel')), 'tocar el velo cierra la hoja');
await cel.close();

// 10. Sin errores de consola
check(errores.length === 0, 'sin errores en consola' + (errores.length ? ': ' + errores.join(' | ') : ''));

await browser.close();
servidor.close();
console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
