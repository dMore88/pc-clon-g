// Prueba de humo de Clon PC: abre la app en un navegador real y recorre lo principal.
// Uso: npm install && npx playwright install chromium && npm run smoke
import { chromium } from "playwright";
import { crearServidor } from "../scripts/servidor.js";

// Orden de los chips: Clásicos, Era PS2, HD exigente, Ligeros, Medios, Nivel consola
const ESPERADO = {
  '-1': { preset: 'Ninguno',        chips: ['bad', 'bad', 'bad', 'bad', 'bad', 'bad'] },
  '0':  { preset: 'Clásicos',       chips: ['ok', 'bad', 'bad', 'warn', 'bad', 'bad'] },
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
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errores = [];
page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
page.on('pageerror', e => errores.push('pageerror: ' + e.message));

await page.goto(URL, { waitUntil: 'load' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'load' });
await page.waitForSelector('html[data-listo]', { timeout: 10000 });

// 1. Presets y niveles
for (const [id, exp] of Object.entries(ESPERADO)) {
  await page.click('#presetbtn');
  await page.click(`#presetmenu .mi[data-p="${id}"]`);
  const r = await page.evaluate(() => ({
    preset: document.getElementById('presetlab').textContent,
    chips: [...document.querySelectorAll('.chip')].map(c => c.className.replace('chip ', '')),
    malos: [...document.querySelectorAll('.pitem .st.bad')].length,
  }));
  check(r.preset === exp.preset, `preset "${exp.preset}" se muestra`);
  check(JSON.stringify(r.chips) === JSON.stringify(exp.chips), `niveles de "${exp.preset}": ${r.chips.join(',')}`);
  if (id !== '-1') check(r.malos === 0, `"${exp.preset}" no tiene piezas incompatibles`);
}

// 2. Cambiar una pieza pasa a "Personalizado"
await page.click('.pick[data-k="gpu"] .pickbtn');
await page.click('.pick[data-k="gpu"] .mi[data-id="rx6600"]');
check((await page.textContent('#presetlab')) === 'Personalizado', 'cambiar una pieza muestra "Personalizado"');

// 3. Combinación incompatible: placa AM5 con procesador AM4
await page.click('#presetbtn');
await page.click('#presetmenu .mi[data-p="1"]');
await page.click('.pick[data-k="board"] .pickbtn');
await page.click('.pick[data-k="board"] .mi[data-id="b650m"]');
const malos = await page.$$eval('.pitem .st.bad', els => els.length);
check(malos >= 2, 'placa AM5 con procesador AM4 marca incompatibilidad en ambas piezas');

// 4. Precio escrito, total y acordeón
await page.click('#presetbtn');
await page.click('#presetmenu .mi[data-p="0"]');
await page.fill('.pitem[data-k="cpu"] input[data-price]', '450000');
check((await page.textContent('#total')).includes('450.000'), 'el total suma el precio escrito');
const abierto = await page.evaluate(() => document.querySelector('.pitem[data-k="cpu"]').classList.contains('open'));
await page.click('.pitem[data-k="cpu"] .phead .pn');
const abierto2 = await page.evaluate(() => document.querySelector('.pitem[data-k="cpu"]').classList.contains('open'));
check(abierto !== abierto2, 'hacer clic en la pieza abre o cierra el desplegable');

// 5. Precio fijo desde precios.csv (lista de prueba servida solo a esta página)
const pagina2 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
pagina2.on('pageerror', e => errores.push('pageerror: ' + e.message));
await pagina2.route('**/data/precios.csv', r => r.fulfill({ contentType: 'text/csv',
  body: 'id,categoria,nombre,busqueda,precio_cop,fecha\nr5600g,Procesador,Ryzen 5 5600G,x,"1.000",\n' }));
await pagina2.goto(URL, { waitUntil: 'load' });
await pagina2.evaluate(() => localStorage.clear());
await pagina2.reload({ waitUntil: 'load' });
await pagina2.waitForSelector('html[data-listo]');
await pagina2.click('#presetbtn');
await pagina2.click('#presetmenu .mi[data-p="0"]');
const fijo = await pagina2.evaluate(() => ({
  txt: document.querySelector('.pitem[data-k="cpu"] .pp.fijo')?.textContent,
  campo: !!document.querySelector('.pitem[data-k="cpu"] input[data-price]'),
  otro: !!document.querySelector('.pitem[data-k="board"] input[data-price]'),
  total: document.getElementById('total').textContent,
}));
check(fijo.txt === '$1.000' && !fijo.campo, 'el precio de precios.csv se muestra fijo, sin campo para escribir');
check(fijo.otro, 'las piezas sin precio en el CSV siguen con campo para escribir');
check(fijo.total === '$1.000', 'el total suma el precio de precios.csv');
await pagina2.close();

// 6. Abrir un enlace compartido no toca lo guardado hasta elegir "Quedarme con esta"
const pagina3 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
pagina3.on('pageerror', e => errores.push('pageerror: ' + e.message));
await pagina3.goto(URL, { waitUntil: 'load' });
await pagina3.evaluate(() => { localStorage.clear(); localStorage.setItem('armador3.sel', JSON.stringify({ board: 'b650m' })); });
await pagina3.goto(URL + '#c=b550m.r5600.d4_16.rtx3050.nvme1t.matxc.w550.stock&t=1200000&p=r5600:450000', { waitUntil: 'load' });
await pagina3.waitForSelector('html[data-listo]');
const comp = await pagina3.evaluate(() => ({
  aviso: !document.getElementById('compartido').hidden,
  preset: document.getElementById('presetlab').textContent,
  total: document.getElementById('total').textContent,
  tope: document.getElementById('budget').value,
  guardado: localStorage.getItem('armador3.sel'),
}));
check(comp.aviso && comp.preset === 'HD exigente', 'el enlace abre la configuración compartida con su aviso');
check(comp.total === '$450.000' && comp.tope === '1.200.000', 'el enlace trae precios escritos y tope');
check(comp.guardado === JSON.stringify({ board: 'b650m' }), 'ver un enlace no cambia lo guardado en el navegador');
await pagina3.click('#quedarme');
const adoptado = await pagina3.evaluate(() => ({ sel: JSON.parse(localStorage.getItem('armador3.sel')), hash: location.hash, aviso: !document.getElementById('compartido').hidden }));
check(adoptado.sel.cpu === 'r5600' && adoptado.hash === '' && !adoptado.aviso, '"Quedarme con esta" la guarda y quita el aviso');

// 7. Imprimir: solo se ve la lista de compra, con piezas, términos de búsqueda y enlace
await pagina3.evaluate(() => { window.print = () => {}; });
await pagina3.click('#print');
await pagina3.emulateMedia({ media: 'print' });
const imp = await pagina3.evaluate(() => ({
  visible: getComputedStyle(document.getElementById('impresion')).display !== 'none',
  oculta: getComputedStyle(document.querySelector('.topwrap')).display === 'none',
  filas: document.querySelectorAll('#impresion tbody tr').length,
  texto: document.getElementById('impresion').textContent,
}));
check(imp.visible && imp.oculta && imp.filas === 8, 'la vista de impresión muestra solo la lista de 8 piezas');
check(imp.texto.includes('AMD Ryzen 5 5600 processor') && imp.texto.includes('$450.000') && imp.texto.includes('#c=b550m.r5600'), 'la lista trae término de búsqueda, precio y enlace');
await pagina3.close();

// 8. Sin errores de consola
check(errores.length === 0, 'sin errores en consola' + (errores.length ? ': ' + errores.join(' | ') : ''));

await browser.close();
servidor.close();
console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
