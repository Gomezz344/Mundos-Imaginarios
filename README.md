# versos-ia

Programa de consola en Node.js que recibe una situación, un mundo y tres sentimientos; guarda el mundo como JSON, genera un verso breve en inglés y lo convierte en audio WAV. Los archivos existentes se reutilizan para ahorrar cuota.

## Instalación y configuración

Requiere Node.js 20.12 o superior.

```bash
npm install
copy .env.example .env
```

Completa las variables de `.env` con una clave de Groq. Acepta en la consola de Groq los términos del modelo Orpheus antes de generar audio. No compartas `.env`.

## Uso

```bash
npm start -- "Una tormenta eléctrica amenaza la ciudad flotante" "Aerópolis, islas sobre las nubes" nostalgia miedo esperanza
```

El verso se genera en `VERSO_IDIOMA` (por defecto, English, porque Orpheus requiere inglés), el JSON queda en `data/`, el texto en `versos/` y el WAV en `audios/`.

## Servicios

- Texto y voz: [Groq](https://console.groq.com/docs).
- Respaldo opcional de texto: [Pollinations](https://pollinations.ai/).

## Estructura

`src/mundo.js` valida y persiste el JSON; `src/verso.js` genera y guarda el verso; `src/voz.js` genera y guarda bytes WAV; `src/index.js` orquesta los pasos y sus cachés. `object-hash` es la única dependencia externa.

## Verificación

```bash
npm test
npm publish --dry-run
```

No se ejecuta `npm publish` real. Quitar `.gitignore` durante un dry-run puede incluir `.env` y resultados privados; por eso debe restaurarse inmediatamente.

## Reflexión

1. El ID no incluye `creadoEn`, por lo que los mismos datos conservan el mismo nombre y permiten reutilizar resultados.
2. El inglés se usa porque el modelo Orpheus seleccionado ofrece esa voz; por eso el idioma del verso coincide con el audio.
3. `Buffer.from(await respuesta.arrayBuffer())` convierte la respuesta binaria de la API en bytes que Node puede guardar sin alterarlos.
4. Guardar un WAV con UTF-8 lo corrompería porque UTF-8 es texto, no una copia exacta de bytes.
5. La caché evita gastar cuota: si existe el verso o audio del ID, no se vuelve a llamar a la API.
6. Para una entrega final se deben anexar las capturas de ejecuciones, reutilización y errores en `evidencias/`.
