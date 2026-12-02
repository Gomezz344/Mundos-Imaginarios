const fs = require('node:fs');
const path = require('node:path');
const objectHash = require('object-hash');
const DATA_DIR = path.join(__dirname, '..', 'data');

function crearMundo(args) {
  if (!Array.isArray(args) || args.length !== 5) throw new Error('Debes indicar exactamente 5 argumentos: situación, mundo y tres sentimientos.\nEjemplo: npm start -- "Una tormenta" "Una ciudad flotante" miedo esperanza asombro');
  const valores = args.map((valor) => String(valor).trim());
  if (valores.some((valor) => valor.length === 0)) throw new Error('La situación, el mundo y los sentimientos no pueden estar vacíos.');
  const [situacion, mundo, ...sentimientos] = valores;
  if (new Set(sentimientos.map((sentimiento) => sentimiento.toLowerCase())).size !== 3) throw new Error('Los tres sentimientos deben ser distintos, sin diferenciar mayúsculas y minúsculas.');
  return { id: objectHash({ situacion, mundo, sentimientos }).slice(0, 8), situacion, mundo, sentimientos, creadoEn: new Date().toISOString() };
}
function guardarMundo(mundo) { fs.mkdirSync(DATA_DIR, { recursive: true }); const ruta = path.join(DATA_DIR, `mundo_${mundo.id}.json`); fs.writeFileSync(ruta, JSON.stringify(mundo, null, 2), 'utf8'); return ruta; }
function leerMundo(ruta) { return JSON.parse(fs.readFileSync(ruta, 'utf8')); }
module.exports = { crearMundo, guardarMundo, leerMundo };
