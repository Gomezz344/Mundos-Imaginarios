const fs = require('node:fs');
const path = require('node:path');

const VERSOS_DIR = path.join(__dirname, '..', 'versos');
const MAXIMO_CARACTERES = 200;

function crearErrorHttp(respuesta, servicio) {
  const error = new Error(
    `La API de ${servicio} respondió con HTTP ${respuesta.status}.`
  );

  error.status = respuesta.status;
  error.retryAfter = respuesta.headers.get('retry-after');

  return error;
}

function crearMensajeSistema() {
  const idioma = process.env.VERSO_IDIOMA || 'English';

  return `Eres un poeta para pantallas de carga de videojuegos.
Recibirás un JSON con una situación, un mundo y 3 sentimientos.
Escribe UN solo verso literario de 2 a 4 líneas en ${idioma}.
Máximo 180 caracteres en total, contando espacios y saltos de línea.
Evoca la situación y el mundo con imágenes y metáforas.
Sugiere los 3 sentimientos con imágenes; no los enumeres.
Responde solo con el verso: sin título, sin markdown, sin comillas,
sin corchetes, sin emojis y sin notas aclaratorias.`;
}

function recortarVerso(verso) {
  if (verso.length <= MAXIMO_CARACTERES) {
    return verso;
  }

  console.warn('Aviso: el verso superó 200 caracteres y fue recortado.');

  const posicionSalto = verso.lastIndexOf('\n', MAXIMO_CARACTERES);
  const limite = posicionSalto > 0 ? posicionSalto : MAXIMO_CARACTERES;

  return verso.slice(0, limite).trim();
}

async function pedirVerso(url, clave, modelo, mundo) {
  const respuesta = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${clave}`,
    },
    body: JSON.stringify({
      model: modelo,
      messages: [
        { role: 'system', content: crearMensajeSistema() },
        { role: 'user', content: JSON.stringify(mundo) },
      ],
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!respuesta.ok) {
    throw crearErrorHttp(respuesta, 'texto');
  }

  const datos = await respuesta.json();
  let verso = datos?.choices?.[0]?.message?.content?.trim();

  if (!verso) {
    throw new Error('La API de texto devolvió un verso vacío.');
  }

  verso = recortarVerso(verso);

  return verso;
}

async function escribirVerso(mundo) {
  const {
    TEXTO_URL: url,
    TEXTO_API_KEY: clave,
    TEXTO_MODELO: modelo,
  } = process.env;

  if (!url || !clave || !modelo) {
    throw new Error(
      'Faltan TEXTO_API_KEY, TEXTO_URL o TEXTO_MODELO en .env.'
    );
  }

  try {
    return await pedirVerso(url, clave, modelo, mundo);
  } catch (error) {
    const urlRespaldo = process.env.TEXTO_RESPALDO_URL;

    if (!urlRespaldo || error.status === 400) {
      throw error;
    }

    const modeloRespaldo = process.env.TEXTO_RESPALDO_MODELO || 'openai';
    const claveRespaldo = process.env.TEXTO_RESPALDO_API_KEY || 'pollinations';

    return pedirVerso(
      urlRespaldo,
      claveRespaldo,
      modeloRespaldo,
      mundo
    );
  }
}

function guardarVerso(mundo, verso) {
  fs.mkdirSync(VERSOS_DIR, { recursive: true });

  const nombreArchivo = `mundo_${mundo.id}.txt`;
  const ruta = path.join(VERSOS_DIR, nombreArchivo);

  fs.writeFileSync(ruta, verso, 'utf8');

  return ruta;
}

function leerVerso(ruta) {
  return fs.readFileSync(ruta, 'utf8');
}

module.exports = {
  escribirVerso,
  guardarVerso,
  leerVerso,
  errorHttp: crearErrorHttp,
};
