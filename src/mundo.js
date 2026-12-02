const fs = require('node:fs');
const path = require('node:path');
const objectHash = require('object-hash');

const DATA_DIR = path.join(__dirname, '..', 'data');
const TOTAL_ARGUMENTOS = 5;
const TOTAL_SENTIMIENTOS = 3;

function validarCantidadArgumentos(args) {
  if (!Array.isArray(args) || args.length !== TOTAL_ARGUMENTOS) {
    throw new Error(
      'Debes indicar exactamente 5 argumentos: situación, mundo y tres sentimientos.\n' +
      'Ejemplo: npm start -- "Una tormenta" "Una ciudad flotante" miedo esperanza asombro'
    );
  }
}

function limpiarArgumentos(args) {
  const valores = args.map((valor) => String(valor).trim());

  if (valores.some((valor) => valor.length === 0)) {
    throw new Error(
      'La situación, el mundo y los sentimientos no pueden estar vacíos.'
    );
  }

  return valores;
}

function validarSentimientos(sentimientos) {
  const sentimientosEnMinuscula = sentimientos.map((sentimiento) =>
    sentimiento.toLowerCase()
  );

  const sonDistintos = new Set(sentimientosEnMinuscula).size === TOTAL_SENTIMIENTOS;

  if (!sonDistintos) {
    throw new Error(
      'Los tres sentimientos deben ser distintos, sin diferenciar mayúsculas y minúsculas.'
    );
  }
}

function crearMundo(args) {
  validarCantidadArgumentos(args);

  const valores = limpiarArgumentos(args);
  const [situacion, mundo, ...sentimientos] = valores;

  validarSentimientos(sentimientos);

  const datosParaHash = {
    situacion,
    mundo,
    sentimientos,
  };

  return {
    id: objectHash(datosParaHash).slice(0, 8),
    situacion,
    mundo,
    sentimientos,
    creadoEn: new Date().toISOString(),
  };
}

function guardarMundo(mundo) {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const nombreArchivo = `mundo_${mundo.id}.json`;
  const ruta = path.join(DATA_DIR, nombreArchivo);
  const contenido = JSON.stringify(mundo, null, 2);

  fs.writeFileSync(ruta, contenido, 'utf8');

  return ruta;
}

function leerMundo(ruta) {
  const contenido = fs.readFileSync(ruta, 'utf8');
  return JSON.parse(contenido);
}

module.exports = {
  crearMundo,
  guardarMundo,
  leerMundo,
};
