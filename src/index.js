const fs = require('node:fs');
const path = require('node:path');
const { crearMundo, guardarMundo, leerMundo } = require('./mundo');
const { escribirVerso, guardarVerso, leerVerso } = require('./verso');
const { generarVoz, guardarVoz } = require('./voz');

function cargarEnv() {
  const ruta = path.join(__dirname, '..', '.env');
  if (typeof process.loadEnvFile !== 'function') return;
  try { process.loadEnvFile(ruta); } catch (error) { if (error.code !== 'ENOENT') throw error; }
}

function mensajeError(error) {
  if (error.status === 401 || error.status === 403) return 'La clave API no es válida. Revisa tu archivo .env.';
  if (error.status === 402 || error.status === 429) return `Superaste el límite de uso.${error.retryAfter ? ` Reintenta en ${error.retryAfter} segundos.` : ' Espera y vuelve a intentar.'}`;
  if (error.status === 404 || error.status === 410) return 'El modelo o la URL no existen. Revisa tu configuración.';
  if (error.status === 400) return `La petición fue rechazada. Revisa el modelo, el verso y los parámetros.${error.detalle ? ` Detalle de Groq: ${error.detalle}` : ''}`;
  if (error.name === 'TimeoutError') return 'El servicio tardó demasiado en responder.';
  if (error.name === 'TypeError') return 'No se pudo conectar. Revisa tu internet o la URL.';
  return error.message || 'Ocurrió un error inesperado.';
}

async function main() {
  cargarEnv();

  // Paso 1: validar, guardar y volver a leer el mundo desde JSON.
  const mundo = crearMundo(process.argv.slice(2));
  const rutaJson = guardarMundo(mundo);
  const guardado = leerMundo(rutaJson);
  console.log(`Paso 1: mundo guardado en ${path.relative(process.cwd(), rutaJson)}`);

  // Paso 2: generar el verso solo si todavía no existe.
  const rutaVerso = path.join(__dirname, '..', 'versos', `mundo_${guardado.id}.txt`);
  if (fs.existsSync(rutaVerso)) console.log('Paso 2: verso reutilizado desde el disco.');
  else { guardarVerso(guardado, await escribirVerso(guardado)); console.log('Paso 2: verso generado y guardado.'); }

  // Paso 3: leer el verso guardado y generar el audio solo si falta.
  const verso = leerVerso(rutaVerso);
  const rutaAudio = path.join(__dirname, '..', 'audios', `mundo_${guardado.id}.wav`);
  if (fs.existsSync(rutaAudio)) console.log('Paso 3: audio reutilizado desde el disco.');
  else { guardarVoz(guardado, await generarVoz(verso)); console.log('Paso 3: audio generado y guardado.'); }
  console.log('Listo.');
}

if (require.main === module) main().catch((error) => { console.error(`Error: ${mensajeError(error)}`); process.exitCode = 1; });
module.exports = { main, mensajeError };
