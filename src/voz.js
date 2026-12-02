const fs = require('node:fs');
const path = require('node:path');
const AUDIOS_DIR = path.join(__dirname, '..', 'audios');
async function generarVoz(verso) {
  const { VOZ_API_KEY: clave, VOZ_URL: url, VOZ_MODELO: model, VOZ_NOMBRE: voice } = process.env;
  if (!clave || !url || !model || !voice) throw new Error('Faltan variables de voz en .env.');
  const respuesta = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${clave}` }, body: JSON.stringify({ model, input: verso, voice, response_format: 'wav' }), signal: AbortSignal.timeout(60000) });
  if (!respuesta.ok) {
    const detalle = (await respuesta.text()).replace(/gsk_[A-Za-z0-9_-]+/g, '[clave oculta]').slice(0, 300);
    const error = new Error(`La API de voz respondió con HTTP ${respuesta.status}.`);
    error.status = respuesta.status;
    error.retryAfter = respuesta.headers.get('retry-after');
    error.detalle = detalle;
    throw error;
  }
  const bytes = Buffer.from(await respuesta.arrayBuffer());
  if (!bytes.length) throw new Error('La API de voz devolvió bytes vacíos.');
  if (bytes.toString('ascii', 0, 4) !== 'RIFF') throw new Error('La API de voz no devolvió un WAV válido.');
  return bytes;
}
function guardarVoz(mundo, bytes) { fs.mkdirSync(AUDIOS_DIR, { recursive: true }); const ruta = path.join(AUDIOS_DIR, `mundo_${mundo.id}.wav`); fs.writeFileSync(ruta, bytes); return ruta; }
module.exports = { generarVoz, guardarVoz };
