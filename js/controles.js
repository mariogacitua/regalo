/*
 * controles.js
 * Descripción de cada control del AKAI MPK Mini mk3: qué es, qué hace,
 * qué mensaje MIDI envía (con la configuración de fábrica) y qué
 * acciones/atajos se pueden hacer con él.
 *
 * Es la "fuente de verdad" de la guía: si quieres corregir un texto
 * o agregar un control, se hace aquí, sin tocar el resto del código.
 */
window.MPK = window.MPK || {};

(function (MPK) {
  'use strict';

  // ---------- Mapeo MIDI de fábrica (Programa por defecto) ----------
  // Canales en base 1 (como los muestra el controlador).
  // Si tu controlador envía otra cosa, usa "Aprender MIDI" en la app:
  // lo que aprendas se guarda en el navegador y reemplaza esto.
  MPK.MAPEO_FABRICA = {
    canalTeclas: 1,
    canalPads: 10,
    notaBaseTeclas: 48,          // C3: primera tecla con octava en 0
    padsBancoA: [36, 37, 38, 39, 40, 41, 42, 43],   // pads 1..8
    padsBancoB: [44, 45, 46, 47, 48, 49, 50, 51],
    perillasCC: [70, 71, 72, 73, 74, 75, 76, 77],   // perillas 1..8
    joystickY_CC: 1,             // arriba = Modulación (CC 1)
    sustainCC: 64
  };

  // ---------- Fichas de cada control ----------
  // id: identificador usado por la maqueta (data-id en el HTML)
  // grupo: para filtrar/agrupar en la guía
  // midi: qué envía (texto para humanos)
  // acciones: lista de cosas que puedes hacer
  // techno: idea concreta de uso en producción de techno
  MPK.CONTROLES = {
    joystick: {
      nombre: 'Joystick (Pitch / Modulación)',
      grupo: 'Expresión',
      que: 'Palanca de 4 direcciones que reemplaza las ruedas de pitch y modulación de un teclado grande.',
      midi: 'Izquierda/derecha: Pitch Bend. Arriba: CC 1 (Modulación). Al soltarlo vuelve al centro.',
      acciones: [
        'Muévelo a la izquierda o derecha para subir/bajar la afinación de la nota que suena.',
        'Empújalo hacia arriba para enviar modulación (normalmente vibrato o filtro, según el sonido).',
        'Los ejes se pueden reasignar a otros CC desde el software MPK Mini mk3 Program Editor de AKAI.'
      ],
      techno: 'Úsalo para "risers": sube el pitch de un ruido blanco antes del drop, o abre un filtro con el eje vertical.'
    },
    arp: {
      nombre: 'Arpeggiator (Arp On/Off)',
      grupo: 'Botones',
      que: 'Activa el arpegiador: al mantener un acorde, el MPK toca las notas una por una al tempo actual.',
      midi: 'El botón no envía MIDI por sí mismo; lo que envía son las notas arpegiadas (como si las tocaras tú).',
      acciones: [
        'Pulsa una vez para encender/apagar el arpegiador (se ilumina cuando está activo).',
        'Mantén pulsado ARP y presiona una tecla para cambiar ajustes. Las opciones están impresas sobre las teclas: división de tiempo (1/4, 1/8, 1/16, 1/32 y sus tresillos), modo (Up, Down, Incl, Excl, Order, Rand), rango de octavas (1 a 4), Latch y Swing.',
        'Con Latch activado, el arpegio sigue sonando aunque sueltes las teclas.',
        'Se sincroniza con Tap Tempo o con el reloj MIDI externo (cuando nuestra app envíe reloj).'
      ],
      techno: 'Arpegio 1/16 en modo Up con Latch sobre un acorde menor = base clásica de techno melódico.'
    },
    tap: {
      nombre: 'Tap Tempo',
      grupo: 'Botones',
      que: 'Define el tempo (BPM) del arpegiador y del Note Repeat golpeando el botón al ritmo.',
      midi: 'No envía MIDI. Solo cambia el tempo interno del controlador.',
      acciones: [
        'Golpéalo 3 o más veces al ritmo que quieres; el tempo se ajusta al promedio.',
        'El valor de BPM aparece en la pantalla.',
        'Si el controlador recibe reloj MIDI externo, ese reloj manda sobre el tap.'
      ],
      techno: 'El techno vive entre 125 y 140 BPM. Prueba a marcar 130.'
    },
    octMenos: {
      nombre: 'Octave − (bajar octava)',
      grupo: 'Botones',
      que: 'Baja todo el teclado una octava (12 semitonos). Se puede bajar hasta 4 octavas.',
      midi: 'No envía MIDI. Cambia qué número de nota mandan las teclas.',
      acciones: [
        'Púlsalo para bajar una octava; el botón se ilumina cuando la octava no es la central.',
        'Pulsa Oct − y Oct + a la vez para volver a la octava central.'
      ],
      techno: 'Baja 1 o 2 octavas para tocar líneas de bajo y sub-bajo con solo 25 teclas.'
    },
    octMas: {
      nombre: 'Octave + (subir octava)',
      grupo: 'Botones',
      que: 'Sube todo el teclado una octava. Se puede subir hasta 4 octavas.',
      midi: 'No envía MIDI. Cambia qué número de nota mandan las teclas.',
      acciones: [
        'Púlsalo para subir una octava.',
        'Pulsa Oct − y Oct + a la vez para volver a la octava central.'
      ],
      techno: 'Sube octavas para leads y stabs agudos.'
    },
    fullLevel: {
      nombre: 'Full Level',
      grupo: 'Botones',
      que: 'Hace que los pads siempre envíen velocidad máxima (127), sin importar qué tan fuerte golpees.',
      midi: 'No envía MIDI. Cambia la velocidad de las notas de los pads a 127.',
      acciones: [
        'Púlsalo para activar/desactivar (se ilumina cuando está activo).',
        'Útil para que cada golpe del kick tenga exactamente el mismo volumen.'
      ],
      techno: 'Actívalo al programar kicks y claps: el techno suele querer golpes parejos.'
    },
    noteRepeat: {
      nombre: 'Note Repeat',
      grupo: 'Botones',
      que: 'Mientras mantienes un pad, lo repite automáticamente al ritmo del tempo y la división del arpegiador.',
      midi: 'No envía MIDI propio; envía las notas del pad repetidas.',
      acciones: [
        'Mantén Note Repeat y golpea un pad: se repite en la división de tiempo configurada (1/16, 1/32...).',
        'La división se cambia igual que la del arpegiador (ARP + tecla).',
        'Toca más suave o más fuerte para cambiar la intensidad de las repeticiones.'
      ],
      techno: 'Hi-hats a 1/16 o redobles a 1/32 para un build-up antes del drop.'
    },
    bank: {
      nombre: 'Pad Bank A/B',
      grupo: 'Botones',
      que: 'Cambia entre dos bancos de pads: así tienes 16 sonidos con solo 8 pads.',
      midi: 'No envía MIDI. Banco A = notas 36–43, Banco B = notas 44–51 (canal 10).',
      acciones: [
        'Púlsalo para alternar entre el banco A y el B (se ilumina en B).',
        'En la maqueta verás qué banco está activo al tocar un pad real.'
      ],
      techno: 'Banco A para la batería (kick, clap, hats), banco B para percusiones o samples de voz.'
    },
    cc: {
      nombre: 'CC (pads en modo Control Change)',
      grupo: 'Botones',
      que: 'Convierte los pads en botones que envían Control Change en vez de notas.',
      midi: 'Con el modo activo, cada pad envía un mensaje CC (el número depende del programa).',
      acciones: [
        'Púlsalo para que los pads envíen CC; vuelve a pulsarlo para regresar a notas.',
        'Sirve para usar los pads como interruptores: activar efectos, silenciar pistas, etc.'
      ],
      techno: 'Más adelante en nuestra app: un pad en modo CC puede silenciar el kick para un break.'
    },
    progChange: {
      nombre: 'Prog Change (pads en modo Program Change)',
      grupo: 'Botones',
      que: 'Convierte los pads en botones que envían Program Change (cambio de preset/sonido).',
      midi: 'Con el modo activo, cada pad envía un Program Change (pad 1 = programa 1, etc.).',
      acciones: [
        'Púlsalo y luego toca un pad para mandar ese cambio de programa.',
        'Útil para cambiar de preset en un sintetizador.'
      ],
      techno: 'En nuestra app servirá para saltar entre patrones o kits.'
    },
    progSelect: {
      nombre: 'Prog Select (elegir programa)',
      grupo: 'Botones',
      que: 'Cambia el "programa" interno del MPK: una configuración completa de canales, notas y CC.',
      midi: 'No envía MIDI. Cambia el mapeo de todo el controlador.',
      acciones: [
        'Mantén Prog Select y pulsa un pad (1 a 8) para cargar ese programa.',
        'Ojo: si cambias de programa, las perillas y pads pueden enviar otros números. La app tiene "Aprender MIDI" para eso.',
        'Los programas se editan con el MPK Mini mk3 Program Editor (software gratuito de AKAI).'
      ],
      techno: 'Para esta guía usa el programa de fábrica (el que viene al encender).'
    },
    pantalla: {
      nombre: 'Pantalla OLED',
      grupo: 'Información',
      que: 'Muestra el programa activo, el tempo y el valor de la perilla o control que estás moviendo.',
      midi: 'No envía MIDI.',
      acciones: [
        'Mueve una perilla y mira la pantalla: muestra su número de CC y su valor (0–127).',
        'Cuando cambias tempo, octava o ajustes del arpegiador también aparecen aquí.'
      ],
      techno: 'Mírala cuando ajustes el BPM con Tap Tempo.'
    },
    sustain: {
      nombre: 'Pedal de sustain (entrada trasera)',
      grupo: 'Expresión',
      que: 'Entrada para conectar un pedal de sustain opcional.',
      midi: 'CC 64: 127 al pisar, 0 al soltar.',
      acciones: [
        'Pisa el pedal para que las notas sigan sonando aunque sueltes las teclas.'
      ],
      techno: 'Opcional. Para pads y acordes largos de ambient techno.'
    }
  };

  // Fichas generadas para los grupos repetidos (8 perillas, 8 pads, 25 teclas).
  MPK.fichaPerilla = function (i, cc) {
    return {
      nombre: 'Perilla ' + (i + 1),
      grupo: 'Perillas',
      que: 'Potenciómetro rotativo de 270° (giro limitado, no infinito) para controlar parámetros continuos.',
      midi: 'Control Change CC ' + cc + ', valores de 0 a 127, canal 1.',
      acciones: [
        'Gírala a la derecha para subir el valor, a la izquierda para bajarlo.',
        'La pantalla muestra el valor mientras la mueves.',
        'En nuestra app la asignaremos a parámetros del sonido.'
      ],
      techno: [
        'Corte del filtro (cutoff): la perilla más usada en techno.',
        'Resonancia del filtro: el "chillido" del acid.',
        'Decay / duración del sonido.',
        'Envío a reverb.',
        'Envío a delay.',
        'Distorsión / drive.',
        'Afinación (tune) del kick.',
        'Volumen general.'
      ][i]
    };
  };

  MPK.fichaPad = function (i) {
    var a = MPK.MAPEO_FABRICA.padsBancoA[i];
    var b = MPK.MAPEO_FABRICA.padsBancoB[i];
    return {
      nombre: 'Pad ' + (i + 1),
      grupo: 'Pads',
      que: 'Pad de goma sensible a la velocidad (y a la presión) con luz RGB, estilo MPC.',
      midi: 'Nota ' + a + ' en Banco A, nota ' + b + ' en Banco B (canal 10). La velocidad depende de la fuerza del golpe.',
      acciones: [
        'Golpéalo para disparar un sonido; más fuerte = más volumen (salvo con Full Level).',
        'Mantén Note Repeat + este pad para repetirlo al tempo.',
        'Mantén Prog Select + este pad para cargar el programa ' + (i + 1) + '.',
        'Con CC o Prog Change activos, envía CC o Program Change en vez de nota.'
      ],
      techno: ['Kick', 'Clap', 'Hi-hat cerrado', 'Hi-hat abierto',
               'Snare / rim', 'Percusión', 'Ride / crash', 'FX / sample'][i] +
              ' es una buena asignación para empezar.'
    };
  };

  var NOMBRES_NOTAS = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
  var NOMBRES_EN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  // Nombre de nota MIDI. Convención: 60 = C4 = Do central.
  MPK.nombreNota = function (n) {
    var oct = Math.floor(n / 12) - 1;
    return NOMBRES_NOTAS[n % 12] + oct + ' (' + NOMBRES_EN[n % 12] + oct + ')';
  };

  MPK.fichaTecla = function (i, nota) {
    return {
      nombre: 'Tecla ' + (i + 1) + ' · ' + MPK.nombreNota(nota),
      grupo: 'Teclado',
      que: 'Una de las 25 mini teclas sensibles a la velocidad (2 octavas + 1 nota).',
      midi: 'Nota ' + nota + ' en canal 1 (con la octava central). Cada tecla a la derecha suma 1 semitono.',
      acciones: [
        'Tócala para enviar la nota; más fuerte = más velocidad.',
        'Usa Oct − / Oct + para mover todo el teclado una octava.',
        'Con ARP mantenido, algunas teclas cambian ajustes del arpegiador (mira lo impreso sobre ellas).'
      ],
      techno: 'Las teclas negras forman la escala pentatónica: suenan bien juntas para improvisar.'
    };
  };
})(window.MPK);
