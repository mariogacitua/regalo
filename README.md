# MPK Studio

Software propio para producir techno con el **AKAI MPK Mini mk3**, hecho con tecnologías web.
Corre 100 % local en Mac y Windows, sin instalar nada y sin internet.

## Página de inicio (`inicio.html`)

Cuatro tarjetas para entrar a cada parte: Curso, Teoría, Estudio y Guía del MPK. Al pie, un ícono pequeño de sobre
abre la nota (la dedicatoria de `js/est/dedicatoria.js`). Si la nota queda vacía, el ícono no aparece.
Los lanzadores (`iniciar-mac.command` / `iniciar-windows.bat`) abren esta página.

## Estudio completo (`estudio.html`)

Para crear y grabar música con el MPK después del curso. Todo en español y pensado para quien empieza.

- **Pistas ilimitadas**: batería (pads, 16 sonidos en banco A y B), sintes para bajo, acordes, melodías y atmósferas
  (15 sonidos), sampler (tus sonidos en todas las teclas) y pistas de **audio** para grabar voz o guitarra con micrófono.
- **Grabación MIDI** de pads y teclas con cuenta de 4, ciclo (bucle) para grabar por capas y corrección de tiempo.
- **Grabación de audio** desde el micrófono o una interfaz, con medidor de entrada y opción de escucharse.
- **Línea de tiempo** con clips: mover, alargar, copiar (Alt), duplicar, cortar, repetir. Zoom con Ctrl/Cmd + rueda.
- **Editor de notas** (piano roll): dibujar, mover, alargar, borrar, alinear a la rejilla, transponer.
- **Mezclador**: volumen, paneo, mute/solo, medidores, filtro DJ, envíos a reverb y eco compartidos.
- **Efectos** por pista y en la salida general: ecualizador, filtro, distorsión, compresor, eco, reverb, chorus, lo-fi.
- **Perillas K1–K8** asignables (por defecto: brillo, resonancia, eco, reverb, volumen, paneo, filtro DJ, volumen general).
- **Mis sonidos**: biblioteca de samples propios y grabaciones; se arrastran a pads o a la línea de tiempo.
  **Importar carpeta** trae un pack completo y lo ordena por tipo según los nombres; salta repetidos y canciones completas.
- **Proyectos**: se guardan solos en el navegador; varios proyectos; archivo `.mpkestudio` con todo (incluido el audio)
  para llevarlo a otro computador. Abre también el `.mpk.json` del curso.
- **Traer la canción del curso** (y los samples de sus pads) con un clic en la bienvenida.
- **Exportar**: WAV de la canción o del ciclo, cada pista por separado, MIDI y el proyecto completo.

Atajos: espacio (reproducir/parar), R (grabar), L (ciclo), K (metrónomo), Ctrl/Cmd+Z (deshacer), Ctrl/Cmd+D (duplicar clip),
Supr (borrar), 1–4 (paneles).

Es un sitio estático: se puede abrir con doble clic, con el lanzador (`localhost`) o publicar tal cual en cualquier
hosting con HTTPS. Necesita Chrome o Edge (Web MIDI). Para grabar audio el navegador pedirá permiso de micrófono.

## Teoría con libreta (`libreta.html`)

Curso para quien aprende escribiendo a mano: 50 temas en 3 niveles (básico, intermedio, avanzado) y 11 unidades.
Cada tema es una página de una libreta de papel y tiene 4 pasos: Escucha, Anota, Practica, Recuerda.
Incluye anécdotas de historia con su fuente, repaso por unidad, repaso de 3 preguntas y "Mi libreta".
Es el que abren `inicio.html` y `curso.html`. El primer curso sigue en `teoria.html`, con su propio progreso.

```
libreta.html              página
css/libreta.css           hoja de papel, dibujos y anécdotas (se suma a css/teoria.css)
js/libreta/temas.js       los 50 temas: qué se anota, dibujo y pregunta   ← para editar el curso
js/libreta/historia.js    anécdotas y fuentes
js/libreta/dibujos.js     dibujos para copiar a mano
js/libreta/audio.js       motor de js/teoria/audio.js más unísono y FM
js/libreta/app.js         mapa, pasos, repasos y progreso
```

Comparte `js/teoria/lecciones.js` y `js/teoria/piezas.js` con el primer curso: un cambio ahí afecta a los dos.

## Teoría para hacer música electrónica (`teoria.html`)

36 lecciones muy cortas en 7 módulos: los sonidos, ritmo, notas, acordes y melodía, sonido, mezcla y canción.
Todas tienen los mismos 4 pasos (Escucha, Toca, Adivina, Te llevas) y una sola idea.
Se guarda en el paso exacto. Funciona con mouse o teclado del computador, y con el MPK si está conectado.
Incluye un repaso de 3 preguntas y un diccionario con las palabras de las lecciones hechas.

```
teoria.html               página
css/teoria.css            estilos
js/teoria/lecciones.js    textos, sonidos y metas de cada lección     ← para editar el curso
js/teoria/audio.js        motor: bucles, laboratorio de sinte, efectos y sidechain
js/teoria/piezas.js       ejercicios (pasos, perillas, teclado, capas, línea de tiempo)
js/teoria/app.js          mapa, navegación, repaso, diccionario y progreso
```

## Curso: de cero a tu primera canción (`curso.html`)

Curso interactivo de 19 lecciones en 4 módulos. Detecta en vivo lo que tocas en el MPK y marca solas
las misiones cuando las cumples. Termina con tu canción exportada en WAV y MIDI.

1. **Conoce tu MPK**: conexión, pads y velocidad, teclado y notas, octavas y perillas, joystick, banco B y Full Level, Note Repeat, arpegiador.
2. **Ritmo**: pulso, BPM y compás (tocar a tiempo con metrónomo), tu primer beat four-on-the-floor, tus propios samples.
3. **Notas que suenan bien**: escala de La menor, acordes Am-F-C-G, grabar el bajo.
4. **Tu canción**: grabar acordes y melodía, mezcla con K5–K8, arreglo de la canción, exportar.

**Estudio** (abajo del curso):
- 4 pistas: Batería (pads), Bajo, Acordes y Melodía (teclas). La pista seleccionada es la que suena en las teclas y la que se graba.
- Grabación en bucle (1, 2, 4 u 8 compases) con cuenta de 4 tiempos, sobregrabación por vueltas, cuantizar a 1/16 y deshacer.
- Perillas: K1 = brillo de la pista seleccionada; K5–K8 = volumen de cada pista. M / S para silenciar o escuchar sola.
- **Samples propios**: en "Sonidos de los pads" carga o arrastra un WAV/MP3/AIFF a cualquier pad. Quedan guardados en el navegador.
- Arreglo de 8 partes (qué pista suena en cada parte) y ▶ Canción para escucharla completa.
- Exportar: **WAV** (audio final), **MIDI** (4 pistas, batería en canal 10 General MIDI) y proyecto `.mpk.json` para abrirlo en otro computador.
  Los samples propios no van dentro del proyecto: vuelve a cargarlos en el otro computador.
- Atajos: barra espaciadora = reproducir/parar, R = grabar.

El progreso del curso y la canción se guardan solos en el navegador.

## Módulo 1: Guía interactiva del controlador (`index.html`)

Maqueta del MPK Mini mk3 que reacciona en vivo a tu controlador real y explica cada control.

### Cómo abrirla

1. Conecta el MPK por USB.
2. Abre `index.html` con **Google Chrome** o **Microsoft Edge** (clic derecho → Abrir con).
   Safari no soporta Web MIDI.
3. Acepta el permiso de "Dispositivos MIDI" cuando el navegador lo pida.

(Lo mismo vale para `curso.html`.)

Si el navegador no muestra el permiso al abrir el archivo directamente, usa el lanzador,
que sirve la carpeta en `http://localhost:8765`:

- Mac: doble clic en `iniciar-mac.command` (abre la página de inicio)
- Windows: doble clic en `iniciar-windows.bat` (abre la página de inicio)

(Ambos necesitan Python 3 instalado.)

### Qué incluye

- **Explorar**: haz clic en cualquier control de la maqueta para ver qué es, qué envía por MIDI,
  qué puedes hacer con él y una idea de uso en techno. Si tocas el MPK real, la ficha cambia sola.
- **Recorrido guiado**: 15 pasos. Los que se pueden comprobar por MIDI se marcan solos cuando los haces.
- **Monitor MIDI**: todo lo que envía el controlador, traducido.
- **Sonido de prueba**: pads con batería sintetizada y teclas con un sintetizador simple
  (perilla K1 = filtro, K2 = resonancia, joystick = pitch).
- **Aprender MIDI**: si cambiaste de programa y algo no se ilumina, pulsa "Aprender MIDI",
  haz clic en el control de la maqueta y muévelo en el MPK. Se guarda en el navegador.

### Estructura del código

```
index.html          página
css/estilos.css     estilos (tokens de color arriba)
js/controles.js     textos de cada control + mapeo MIDI de fábrica  ← para corregir textos
js/midi.js          acceso Web MIDI y eventos normalizados          ← el futuro motor de audio se suscribe aquí
js/mapeo.js         evento MIDI → control físico (+ lo aprendido)
js/sonido.js        sonido de prueba (se reemplazará por Tone.js)
js/maqueta.js       dibujo y animación de la maqueta
js/recorrido.js     pasos del recorrido guiado
js/app.js           une todo (guía)

curso.html          curso + estudio
css/curso.css       estilos del curso y del estudio
js/lecciones.js     texto y misiones de cada lección     ← para editar el curso
js/curso.js         une el curso (progreso, revisión de misiones)
js/estudio.js       grabador de 4 pistas, arreglo, exportar WAV/MIDI
js/motor.js         instrumentos sintetizados (sirven en vivo y al exportar)
js/samples.js       samples propios en los pads (IndexedDB)

estudio.html        estudio completo
css/estudio.css     estilos del estudio
js/est/dedicatoria.js  nota de la página de inicio  ← para escribir la dedicatoria
js/est/base.js         utilidades y eventos
js/est/bd.js           almacenamiento (IndexedDB "mpk-estudio")
js/est/sintes.js       batería, sintes y sampler     ← para agregar sonidos
js/est/efectos.js      efectos
js/est/proyecto.js     modelo de la canción, plantillas, deshacer, traer del curso
js/est/ordenar.js      ordena los samples por tipo   ← para agregar palabras (kick, clap, hat…)
js/est/biblioteca.js   "Mis sonidos" (samples y grabaciones)
js/est/audio.js        mezcla, transporte, grabación MIDI/audio, exportar
js/est/ui-*.js         interfaz: línea de tiempo, editor de notas, paneles, app
```

Sin dependencias ni build: scripts clásicos para que funcione abriendo el archivo con doble clic.

### Mapeo de fábrica asumido

| Control | Mensaje |
|---|---|
| Teclas | Notas, canal 1 (primera tecla = 48 / C3 en octava central) |
| Pads banco A / B | Notas 36–43 / 44–51, canal 10 |
| Perillas K1–K8 | CC 70–77, canal 1 |
| Joystick X / Y | Pitch Bend / CC 1 |
| Pedal sustain | CC 64 |

## Próximos módulos

- Batería de techno en los pads (kick, clap, hats) con Tone.js
- Secuenciador de 16 pasos con perillas para cutoff, resonancia y decay
