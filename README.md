# Conquista el Conocimiento

Juego de trivia por equipos para el salón de clase. Dos o tres equipos se turnan para conquistar territorios de un mapamundi respondiendo preguntas. Hay ayudas, pero cuestan: acertar con ayuda da menos puntos y fallar con ayuda quita más. Al final, el juego revela qué equipo usó más apoyos y celebra al que menos dependió de ellos.

La pregunta de fondo es cómo usar la IA como herramienta y no como dependencia que limite el pensamiento propio.

**Autor:** Ajiacooo · **Licencia:** MIT

## Cómo jugar

1. **Portada:** «¡Juguemos!».
2. **Número de conquistadores:** 2 o 3 equipos.
3. **Perfiles:** cada equipo elige su nombre, su color (8 opciones, sin repetir) y un accesorio para su carita: corona, casco vikingo, sombrero vueltiao, explorador, bicornio, laurel o gafas. Los perfiles quedan guardados para la siguiente partida.
4. **Instrucciones:** una lista de reglas que los equipos deben marcar, una por una, para poder empezar, y una sección grande con el precio de cada ayuda. El botón «Escuchar instrucciones» hace que el narrador las lea en voz alta.
5. **Mapa:** en su turno, cada equipo elige un territorio resaltado. El primero puede ser cualquiera; después solo se puede avanzar a territorios vecinos (por tierra o por los puentes marítimos punteados), estén libres o sean de otro equipo.
6. **Pregunta:** cuatro opciones (a, b, c, d), un reloj por pregunta y cuatro ayudas.
7. **Final:** cuando se acaba el tiempo aparecen el podio por puntos, el «Pero ¡ojo!», el conteo de quién usó más apoyos y la felicitación al equipo que menos ayuda usó.

### Puntaje (valores por defecto)

| Situación | Puntos |
|---|---|
| Acierto sin ayuda | +100 |
| Acierto con ayuda | +100 − 30 por cada ayuda usada (mínimo +10) |
| Fallo sin ayuda | −25 |
| Fallo con ayuda | −50 |
| Territorio marcado ×2 | duplica los puntos del acierto |

Al acertar, el territorio pasa a ser del equipo, aunque antes fuera de otro. Si se acaba el tiempo de la pregunta, cuenta como fallo. Si el tiempo de la partida se acaba durante una pregunta, el equipo termina de responderla.

### Ayudas (3 usos de cada una por equipo)

- **Pista:** orienta sin regalar la respuesta.
- **50/50:** elimina dos opciones incorrectas.
- **Votación:** muestra cómo votaría el público. Suele acertar, pero no siempre (igual que la IA).
- **+15 s:** suma tiempo a la pregunta.

### Narrador

Un cronista narra la partida como si fuera una crónica histórica: anuncia los turnos, las marchas, las guerras entre equipos, las victorias, las retiradas, los últimos 30 segundos y el final. Usa la voz del navegador (Web Speech API), así que no necesita internet ni instalar nada. La calidad depende del navegador: en Edge y Chrome hay voces en español bastante naturales. Se puede apagar con el botón **Narrador** durante el juego, y en Ajustes se puede activar que también lea cada pregunta.

Todo se cambia desde **Ajustes** en la portada: minutos de partida, segundos por pregunta, puntos, usos de cada ayuda, sonido, narrador y qué bancos de preguntas usar. Se guarda en el navegador.

## Probarlo en tu computador

No necesita instalación. Descarga la carpeta y abre `index.html` con doble clic en Chrome, Edge o Firefox. Las fuentes se cargan de Google Fonts; sin internet el juego funciona con fuentes del sistema.

## Editar las preguntas

Están en `js/datos/preguntas.js`: 237 preguntas en tres bancos, **Colombia** (32), **Cultura general** (189) e **IA y aprendizaje** (16).

El juego recuerda en cada navegador qué preguntas ya salieron y no repite ninguna hasta agotar los bancos elegidos; después vuelve a empezar. En **Ajustes** se ve cuántas han salido y se puede reiniciar ese conteo. Cada pregunta se escribe así:

```js
{ p: '¿Cuál es la capital de Colombia?', r: 'Bogotá', x: ['Medellín', 'Cali', 'Cartagena'], pista: 'Está en el altiplano, a unos 2.600 metros de altura.', dato: 'Bogotá fue fundada en 1538.' },
```

- `p`: la pregunta.
- `r`: la respuesta correcta.
- `x`: de una a tres respuestas incorrectas.
- `pista`: debe orientar, no dar la respuesta.
- `dato` (opcional): aparece después de responder.

Las opciones se barajan en cada partida.

Cuida el largo de las opciones: si la correcta suele ser la más larga (o nunca lo es), los jugadores aprenden a adivinar por el tamaño. Para revisarlo:

```bash
npm run revisar
```

El revisor marca un banco cuando la respuesta correcta es la más larga en más del 25 % de sus preguntas o en menos del 10 %, o la más corta en más del 25 %. Para crear un banco nuevo, copia un bloque `{ id, nombre, preguntas: [...] }` y cámbiale el `id`.

## Publicarlo en GitHub Pages

1. Crea un repositorio, por ejemplo `conquista-el-conocimiento`, y sube todos los archivos (la carpeta `node_modules` no hace falta; ya está en `.gitignore`).
2. En el repositorio, ve a **Settings → Pages**.
3. En **Build and deployment**, elige **Deploy from a branch**, la rama `main` y la carpeta `/ (root)`. Guarda.
4. En uno o dos minutos el juego queda en `https://ajiacooo.github.io/conquista-el-conocimiento/`.

## Insertarlo en Genially

En el editor de Genially, usa **Insertar → Otros (o «Insertar contenido externo»)** y pega la dirección de GitHub Pages. Si prefieres el código, pega:

```html
<iframe src="https://ajiacooo.github.io/conquista-el-conocimiento/" width="100%" height="100%" style="border:0" allowfullscreen></iframe>
```

## Volver a generar el mapa

El mapa (`js/datos/mapa.js`) ya viene generado. Solo hace falta regenerarlo si cambias los territorios, sus vecinos o los puentes en `herramientas/generar-mapa.mjs`:

```bash
npm install
npm run mapa
```

## Estructura

```
index.html                  pantallas del juego
css/estilos.css             estilos
js/juego.js                 lógica del juego
js/datos/preguntas.js       bancos de preguntas
js/datos/mapa.js            mapa generado (32 territorios)
herramientas/generar-mapa.mjs     generador del mapa
herramientas/revisar-preguntas.mjs revisa el largo de las respuestas
```

## Créditos

- Mapa: [Natural Earth](https://www.naturalearthdata.com/) (dominio público), vía el paquete [world-atlas](https://github.com/topojson/world-atlas).
- Fuentes: Permanent Marker y Changa, de Google Fonts (licencia SIL Open Font).
- Dato del final: Kosmyna, N. y otros (2025). *Your Brain on ChatGPT: Accumulation of Cognitive Debt when Using an AI Assistant for Essay Writing Task*. MIT Media Lab, arXiv:2506.08872. Es un estudio preliminar (54 participantes, sin revisión de pares) que midió hasta un 55 % menos de conectividad cerebral en quienes escribieron con ChatGPT.
- Las preguntas de cultura general se adaptaron de la lista pública «235 preguntas de cultura general y sus respuestas». Se descartaron las repetidas y las de temas muy locales de España, y se corrigieron las desactualizadas (por ejemplo, el país más poblado del mundo ya es India). Las opciones incorrectas, las pistas y los datos son propios.
