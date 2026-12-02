# Registro de uso de IA

## A. Declaración

Sí, se utilizó IA (Codex) como apoyo para implementar y revisar este proyecto.

## B. Herramienta y modelo

Herramienta: Codex dentro de ChatGPT. Modelo/version exactos: **Codex, GPT-5, 5.6 Luna**.

## C. Prompt inicial completo

El prompt inicial real fue: **Usa el plan de trabajo que te deje en "Trabajo2.md" e implementa el cambio de flujo que se especifica en el archivo, no hagas nada que no este en el .md y cada paso que hagas espera mi confirmacion para el siguiente.**.

## D. Prompts siguientes

Completa al menos tres entradas con el historial real. No inventes respuestas.

1. Prompt: **me tiro un error el paso 3.  Error: La petición fue rechazada. Revisa el modelo, el verso y los parámetros.**. Respuesta recibida: **Me respondio que lo mas probable era que Groq no habia habilitado todavia Orpheus para mi cuenta.**. Uso que hice: **Active Orpheus dandole permisos en la consola de groq como me especifico la IA**.


2. Prompt: **Que modelo de IA usamos para esto**. Respuesta recibida: **Texto/Verso : openai/gpt-oss-20b, Voz/Audio : canopylabs/orpheus-v1-english, con la voz hannah**. Uso que hice: **Hice ese prompt con el fin de llenar este archivo**.


## E. Cambios propios

1. **Principalmente la IA habia hecho el plan de trabajo con con nvidia, yo lo cambie a groq y pollinations porque nvidia me dio muchos problemas en Mundos Imaginarios**.


## F. Comprensión

Línea que al principio no entendía: **const datos = await respuesta.json(); let verso = datos?.choices?.[0]?.message?.content?.trim();**. Explicación con mis palabras: **primero declaramos una constante datos. await respuesta.json convierte la respuesta de la API en un objeto javascript, no lo entendia porque tenia un ";" y despues un let, luego de estudiarlo me di cuenta que eran dos lineas diferentes escritas en una. Lo que hace la segunda es declarar verso, primero accede a los datos si existen con datos?. luego con choices?. accede al array de respuestas, [0] toma la primera respuesta, message?.content obtiene el contenido generado y la funcion .trim elimina los espacios al inicio y final. finalmente los versos quedan asi "Lightning crosses the silent sky" (ejemplo)**.

## G. Error resuelto

Error real: **No creaba el audio en el paso 3**. Solución aplicada: **Investigar porque no funcionaba y luego de un rato llegar a la solucion, solo habia que darle permisos a Orpheus en la consola de groq con la sesion iniciada de nuestra API key**.

Este archivo no contiene claves API ni secretos.
