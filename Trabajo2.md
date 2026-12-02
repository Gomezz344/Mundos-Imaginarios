# Plan de trabajo — versos-ia

Programa de consola en Node.js: **parámetros → JSON → verso (IA de texto) → audio (IA de voz)**.
Servicios elegidos: **Groq** (texto y voz). **Pollinations** solo como respaldo de texto. **Sin NVIDIA.**

---

## 0. Decisiones previas (tómalas antes de escribir código)

| Decisión | Elección | Motivo |
|---|---|---|
| Texto | Groq `openai/gpt-oss-20b` | 30 pet/min y 1.000/día gratis; ya tienes clave del Taller 2 |
| Voz | Groq Orpheus `canopylabs/orpheus-v1-english`, voz `hannah` | Misma clave de Groq, solo 1 clave que cuidar |
| Idioma del verso | **English** (`VERSO_IDIOMA=English`) | Orpheus solo habla inglés (y árabe saudí); el verso debe coincidir con la voz |
| Respaldo de texto | Pollinations (`openai`, sin clave) | Solo si Groq falla o se agota; límite: 1 respuesta cada 30 s por IP |
| Voz con Pollinations | **No usar** | El taller indica que su API de audio está cambiando y no se pudo confirmar su uso gratis |
| Sistema de módulos | CommonJS (`require` / `module.exports`) | Usado en clase; úsalo en TODOS los archivos |

> ⚠️ Si quisieras el verso **en español**, Groq no sirve para la voz; haría falta Cloudflare Aura-2. Con tu elección actual, el verso queda en inglés y debes explicarlo en la reflexión.

### Antes de empezar (15 min)
- [ ] `node -v` ≥ 20.12, `npm -v`, `git --version`
- [ ] Entrar a la consola de Groq: confirmar que tu clave `gsk_...` sirve
- [ ] En la consola de Groq, **aceptar los términos del modelo Orpheus** (si no, da error 400)
- [ ] Revisar tus límites de voz (son mucho más pequeños que los de texto)
- [ ] Tener un reproductor de `.wav`

---

## 1. Cronograma sugerido

| Fase | Contenido | Tiempo estimado | Commit |
|---|---|---|---|
| 1 | Proyecto base (Parte 1) | 45 min | `feat: estructura base del proyecto` |
| 2 | Argumentos + JSON (Parte 2) | 1 h 30 | `feat: validar argumentos y guardar mundo JSON` |
| 3 | Verso con modelo de texto (Parte 3) | 1 h 30 | `feat: generar verso con Groq` |
| 4 | Audio con modelo de voz (Parte 4) | 1 h 30 | `feat: generar audio con Orpheus` |
| 5 | Orquestación, errores y ahorro de cuota (Parte 5) | 2 h | `feat: orquestacion y manejo de errores` |
| 6 | README, package.json, dry-run (Parte 6) | 1 h | `docs: README y preparacion para publicar` |
| 7 | PROMPT.md y evidencias (Parte 7 + entregables) | 1 h 30 | `docs: PROMPT.md y evidencias` |
| 8 | Repaso para la sustentación (Parte 8) | 1 h | — |

Son 8 commits, por encima del mínimo de 6.

---

## 2. Fase 1 — Proyecto base

**Tareas**
- [ ] Crear carpeta `versos-ia`, entrar y correr `git init` y `npm init -y`
- [ ] `npm i object-hash` (único paquete externo permitido)
- [ ] Editar `package.json`: `name`, `description`, `keywords`, `author`, `license`, `main: "src/index.js"`, script `"start": "node src/index.js"`
- [ ] Crear `.gitignore` (una entrada por línea): `node_modules/`, `.env`, `data/`, `versos/`, `audios/`
- [ ] Crear `.env` con tus claves y `.env.example` con los mismos nombres **sin claves reales**
- [ ] Crear estructura: `src/index.js`, `src/mundo.js`, `src/verso.js`, `src/voz.js`, `README.md`
- [ ] Primer commit

**`.env` / `.env.example`**
```
TEXTO_API_KEY=pega_aqui_tu_clave
TEXTO_URL=https://api.groq.com/openai/v1/chat/completions
TEXTO_MODELO=openai/gpt-oss-20b
VOZ_API_KEY=pega_aqui_tu_clave
VOZ_URL=https://api.groq.com/openai/v1/audio/speech
VOZ_MODELO=canopylabs/orpheus-v1-english
VOZ_NOMBRE=hannah
VERSO_IDIOMA=English
```

**Respaldo con Pollinations** (solo cambias el `.env`, no el código):
```
TEXTO_API_KEY=cualquier_texto
TEXTO_URL=https://text.pollinations.ai/openai
TEXTO_MODELO=openai
```

**Rutas:** `path.join(__dirname, '..', 'data')` (y lo mismo para `versos` y `audios`).

**Listo cuando:** `git status` no muestra `.env` y `npm start` ejecuta `index.js` sin error.

---

## 3. Fase 2 — De los parámetros al JSON (`mundo.js`)

**Funciones a exportar:** `crearMundo(args)`, `guardarMundo(mundo)`, `leerMundo(ruta)`

**Tareas**
- [ ] Validar (mensaje en español + ejemplo de uso + `process.exitCode = 1`):
  - exactamente 5 argumentos (`process.argv.slice(2)`)
  - ninguno vacío ni solo espacios (`trim()`)
  - 3 sentimientos distintos, sin importar mayúsculas (`toLowerCase()`)
- [ ] `id` = primeros 8 caracteres de `hash({ situacion, mundo, sentimientos })` — **sin `creadoEn`**
- [ ] Objeto: `id`, `situacion`, `mundo`, `sentimientos` (arreglo de 3), `creadoEn` (`new Date().toISOString()`)
- [ ] `fs.mkdirSync(ruta, { recursive: true })` y guardar con `JSON.stringify(obj, null, 2)` en `data/mundo_<id>.json`
- [ ] `leerMundo`: `readFileSync` + `JSON.parse`

**Pruebas rápidas**
| Comando | Resultado esperado |
|---|---|
| `npm start` (sin args) | mensaje de uso, no stack trace |
| `npm start -- "a" "b" miedo miedo esperanza` | error: sentimientos repetidos |
| `npm start -- "  " "b" a b c` | error: argumento vacío |
| Mismo comando 2 veces | **mismo id** |

**Listo cuando:** se crea `data/mundo_<id>.json` y el id no cambia entre ejecuciones.

---

## 4. Fase 3 — Verso con el modelo de texto (`verso.js`)

**Tareas**
- [ ] En `index.js`, después de guardar, **releer** el JSON con `leerMundo(ruta)` (no usar el objeto en memoria)
- [ ] `escribirVerso(mundo)` async con `fetch` POST:
  - cabeceras `Content-Type: application/json` y `Authorization: Bearer <clave>`
  - cuerpo: `model`, `messages` = [system, user]
  - mensaje de usuario: `JSON.stringify(mundo)`
  - `signal: AbortSignal.timeout(30000)` y revisar `respuesta.ok`
  - texto: `datos.choices[0].message.content`
- [ ] Escribir el **mensaje de sistema** (template literal con `VERSO_IDIOMA`). Debe pedir:
  - un solo verso de 2 a 4 líneas, poesía (no explicación ni cuento)
  - en el idioma de `VERSO_IDIOMA`
  - máximo **180 caracteres** contando espacios y saltos de línea
  - evocar situación y mundo con imágenes y metáforas
  - sugerir los 3 sentimientos con imágenes, no como lista
  - sin título, markdown, comillas, corchetes, emojis ni notas (la voz lo leería todo)
- [ ] Validar respuesta: vacía → `throw new Error(...)`; más de 200 caracteres → recortar con `lastIndexOf('\n', 200)` o `slice(0, 200)` y avisar
- [ ] Guardar en `versos/mundo_<id>.txt` (crear carpeta si no existe)

**Borrador del mensaje de sistema (ajústalo a tu estilo)**
```js
const sistema = `Eres un poeta para pantallas de carga de videojuegos.
Recibirás un JSON con una situación, un mundo y 3 sentimientos.
Escribe UN solo verso literario de 2 a 4 líneas en ${idioma}.
Máximo 180 caracteres en total, contando espacios y saltos de línea.
Evoca la situación y el mundo con imágenes y metáforas.
Sugiere los 3 sentimientos con imágenes; no los enumeres.
Responde solo con el verso: sin título, sin markdown, sin comillas,
sin corchetes, sin emojis y sin notas aclaratorias.`;
```

**Listo cuando:** el `.txt` tiene un verso coherente, en inglés, de ≤ 200 caracteres y sin símbolos raros.

---

## 5. Fase 4 — Audio con el modelo de voz (`voz.js`)

**Tareas**
- [ ] `generarVoz(verso)` async: el verso se **lee del `.txt`** guardado
- [ ] `fetch` POST a `https://api.groq.com/openai/v1/audio/speech`
  - cuerpo: `{ model, input: verso, voice: VOZ_NOMBRE, response_format: "wav" }`
  - `signal: AbortSignal.timeout(60000)`
- [ ] Obtener bytes: `Buffer.from(await respuesta.arrayBuffer())` (la respuesta NO es JSON)
- [ ] Validar: `respuesta.ok`, bytes no vacíos y `bytes.toString('ascii', 0, 4) === 'RIFF'`
- [ ] Guardar con `fs.writeFileSync(rutaAudio, bytes)` — **sin `'utf-8'`**
- [ ] Carpeta `audios/mundo_<id>.wav`; reproducirlo para confirmar que lee el verso completo

**Cuidados**
- Límite de 200 caracteres de entrada: si da 400, revisa la longitud del verso
- Error mencionando términos del modelo: acéptalos en la consola de Groq
- La cuota de voz es pequeña: **no ejecutes en ciclos** y prueba pocas veces

**Listo cuando:** el `.wav` se escucha completo y nítido.

---

## 6. Fase 5 — Orquestación, errores y ahorro de cuota (`index.js`)

**Tareas**
- [ ] `async function main()` con `try / catch` y mensajes `Paso N: ...` como en el enunciado
- [ ] Paso 2: si `versos/mundo_<id>.txt` existe (`existsSync`) → no llamar al modelo y usar su contenido
- [ ] Paso 3: si `audios/mundo_<id>.wav` existe → no llamar a la voz
- [ ] Resultados parciales: si un paso falla, los archivos anteriores se conservan; al reejecutar continúa desde ahí
- [ ] Manejo de errores en español (sin mostrar clave):

| Caso | Cómo detectarlo |
|---|---|
| Clave inválida | estado 401 / 403 |
| Límite de uso | 402 / 429 (mencionar `retry-after` si existe) |
| Modelo o URL incorrectos | 404 / 410 |
| Petición rechazada | 400 |
| Sin conexión / URL mal escrita | `TypeError` |
| Tiempo agotado | `error.name === 'TimeoutError'` |

- [ ] `process.exitCode = 1` cuando falle
- [ ] Verificar que **ninguna clave** se imprime en consola ni en errores

**Provocar errores para la evidencia (mínimo 3)**
1. Clave alterada en `.env` → 401
2. Nombre de modelo inventado → 404 / 400
3. URL mal escrita → `TypeError` (sin conexión)
4. (Opcional) Timeout muy corto para ver `TimeoutError`

**Listo cuando:** la 2.ª ejecución del mismo comando no llama a ninguna API, y cada error provocado muestra un mensaje claro.

---

## 7. Fase 6 — Listo para publicar

- [ ] `README.md`: qué hace, configuración (copiar `.env.example` a `.env`), ejemplo del comando, estructura de carpetas, servicios elegidos con enlaces
- [ ] `package.json` completo: `name`, `version`, `description`, `main`, `scripts.start`, `keywords`, `author`, `license`
- [ ] `npm publish --dry-run` → revisar que **no** aparezcan `.env`, `data/`, `versos/`, `audios/` → captura
- [ ] **Experimento:** renombrar `.gitignore` → `.gitignore.off`, repetir el dry-run, capturar qué aparece, anotar en el README por qué es peligroso (se publicaría el `.env` con tus claves) y **restaurar el nombre**
- [ ] Responder las 6 preguntas de reflexión en el README (2–4 líneas cada una)

---

## 8. Fase 7 — PROMPT.md y evidencias

**PROMPT.md** (obligatorio, en la raíz)
- [ ] A. Declaración: "Usé IA: sí / no"
- [ ] B. Herramienta y modelo usados
- [ ] C. Prompt inicial **literal y completo** (usa la plantilla del taller con Groq texto + Groq Orpheus voz)
- [ ] D. Mínimo 3 prompts siguientes: qué respondió la IA y qué hiciste
- [ ] E. Mínimo 3 cambios tuyos y por qué
- [ ] F. Una línea de código que no entendías, explicada con tus palabras (ej. `Buffer.from(await respuesta.arrayBuffer())`)
- [ ] G. Un error: mensaje y cómo lo resolviste
- [ ] **Sin claves** en ningún prompt ni captura. Si alguna se filtra: revócala y crea otra

**Carpeta `evidencias/` — checklist de capturas**
- [ ] Ejecución completa del **mundo 1** (comando + salida)
- [ ] Ejecución completa del **mundo 2** (distinto)
- [ ] Archivos generados de cada mundo (JSON, verso, audio con tamaño/duración)
- [ ] Segunda ejecución reutilizando archivos
- [ ] 3 errores provocados con su mensaje
- [ ] `npm publish --dry-run` con y sin `.gitignore`
- [ ] `git ls-files` (sin `.env`)
- [ ] Los dos audios copiados en `evidencias/`

**Mundos de prueba sugeridos**
```
npm start -- "Una tormenta eléctrica amenaza la ciudad flotante" "Aerópolis, un archipiélago de islas que flotan sobre las nubes" nostalgia miedo esperanza
npm start -- "Un volcán despierta bajo el bosque de cristal" "Cristalia, un bosque donde los árboles son de vidrio" asombro tristeza valentía
```
(Con tu configuración Groq el verso saldrá en inglés aunque los datos estén en español: es lo esperado.)

---

## 9. Revisión final antes de entregar

- [ ] Ninguna clave en código, commits, capturas ni `PROMPT.md`
- [ ] `.env` está en `.gitignore` y `git ls-files` no lo muestra
- [ ] Clonar el repo en una carpeta limpia → copiar `.env.example` a `.env` → `npm install` → `npm start` funciona
- [ ] Al menos 6 commits con mensajes claros
- [ ] Un solo sistema de módulos y sin librerías prohibidas (`axios`, `dotenv`, SDKs, `readline`, etc.)
- [ ] Comentarios en español numerados por paso (`// Paso 1: ...`)

---

## 10. Preparación para la sustentación (5–10 min)

Practica explicar el flujo completo y estos cambios en vivo:
1. Recibir 5 sentimientos en vez de 3 (¿qué toca cambiar en la validación, el JSON y el prompt?)
2. Agregar el campo `epoca` al JSON y que llegue al verso (¿afecta el `id`? sí, entra al hash)
3. Pedir que el verso sea un haiku (mensaje de sistema)
4. Cambiar `VOZ_NOMBRE` (¿por qué no vuelve a llamar la API si el audio ya existe? porque el nombre del archivo depende solo del `id`)
5. Qué pasa si cambias el modelo o borras `audios/mundo_<id>.wav`

---

## 11. Riesgos y soluciones rápidas

| Problema | Solución |
|---|---|
| `Cannot read properties of undefined (reading '0')` | La API devolvió error: imprime `respuesta.status` y el cuerpo antes de leer `choices` |
| 400 en la voz | Verso > 200 caracteres, voz mal escrita o términos de Orpheus sin aceptar |
| 429 en Groq | Espera; si urge, cambia temporalmente a Pollinations para el texto |
| Audio que no suena | Guardaste con `'utf-8'` o guardaste un error en vez de los bytes |
| `id` distinto en cada ejecución | Metiste `creadoEn` en el hash |
| `npm start` ignora los argumentos | Falta el doble guion: `npm start -- "..." "..." ...` |
| Argumentos de más | Faltan comillas en situación o mundo |
| Voz ininteligible | El verso no está en inglés: revisa `VERSO_IDIOMA` |
| Voz lee símbolos | Refuerza el mensaje de sistema (sin markdown, comillas, emojis) |