/*
 * lecciones.js
 * Contenido del curso "De cero a tu primera canción".
 *
 * Cada lección:
 *   modulo, titulo, vista ('maqueta' | 'estudio'), resaltar (ids de la maqueta),
 *   intro (HTML), consejo (texto), alEntrar(estudio) opcional,
 *   tareas: [{ texto, midi(ev, r, mem) | estudio(e, mem) | proyecto(P) | cond() }]
 *
 * Una tarea se marca sola cuando su función devuelve true.
 *  - midi:     se revisa con cada mensaje del MPK (r = control resuelto por mapeo.js)
 *  - estudio:  se revisa con cada acción del grabador (play, grabar, exportar…)
 *  - proyecto: se revisa mirando lo que hay grabado en las pistas
 *  - cond:     se revisa cada segundo
 */
window.MPK = window.MPK || {};

(function (MPK) {
  'use strict';

  function pc(n) { return ((n % 12) + 12) % 12; }
  function esTecla(r) { return r && r.tipoControl === 'tecla'; }
  function esPad(r) { return r && r.tipoControl === 'pad'; }
  function on(ev) { return ev.tipo === 'noteon'; }
  var NEGRAS = [1, 3, 6, 8, 10];

  // ¿Las últimas notas tocadas forman esta secuencia de clases de nota?
  function secuencia(mem, nota, objetivo) {
    mem.sec = (mem.sec || []).concat(pc(nota)).slice(-objetivo.length);
    return mem.sec.join(',') === objetivo.join(',');
  }
  // Teclas mantenidas ahora mismo
  function mantenidas(ev, r, mem) {
    mem.m = mem.m || {};
    if (!esTecla(r)) return null;
    if (on(ev)) mem.m[ev.nota] = true; else delete mem.m[ev.nota];
    return Object.keys(mem.m).map(Number);
  }
  function acorde(notas) {
    return function (ev, r, mem) {
      var h = mantenidas(ev, r, mem);
      if (!h || !on(ev)) return false;
      var pcs = h.map(pc);
      return notas.every(function (x) { return pcs.indexOf(x) >= 0; });
    };
  }
  // Golpes repetidos a ritmo parejo (note repeat / arpegiador)
  function regular(mem, ventanaMs, cuantos, filtro) {
    var ahora = performance.now();
    mem.t = (mem.t || []).filter(function (x) { return ahora - x.t < ventanaMs; });
    mem.t.push({ t: ahora, k: filtro });
    if (mem.t.length < cuantos) return false;
    var ult = mem.t.slice(-cuantos), d = [];
    for (var i = 1; i < ult.length; i++) d.push(ult[i].t - ult[i - 1].t);
    var max = Math.max.apply(null, d), min = Math.min.apply(null, d);
    return min > 30 && max / min < 1.4;
  }
  function notasDe(P, id) {
    for (var i = 0; i < P.pistas.length; i++) if (P.pistas[i].id === id) return P.pistas[i].notas;
    return [];
  }
  function posiciones(notas, filtro) {
    var s = {};
    notas.forEach(function (n) { if (filtro(n)) s[n.i] = true; });
    return Object.keys(s).map(Number);
  }

  MPK.LECCIONES = [
    // =============== MÓDULO 1 ===============
    {
      modulo: '1 · Conoce tu MPK',
      titulo: 'Conecta tu MPK',
      vista: 'maqueta',
      intro:
        '<p>Bienvenida. En este curso vas a aprender a usar tu <b>AKAI MPK Mini mk3</b> desde cero y vas a terminar con <b>tu primera canción grabada</b> en un archivo que puedes escuchar en cualquier lado.</p>' +
        '<p>El MPK no tiene sonidos propios: es un <b>controlador MIDI</b>. Cuando tocas algo, le manda un mensaje al computador ("tocaste la nota Do con esta fuerza") y el software es el que suena. Aquí ese software es esta página.</p>' +
        '<ol><li>Conecta el MPK con el cable USB. Se enciende solo.</li>' +
        '<li>Usa <b>Google Chrome</b> o <b>Microsoft Edge</b> (en Windows y en Mac). Safari no sirve.</li>' +
        '<li>Pulsa <b>Conectar MIDI</b> arriba y acepta el permiso.</li>' +
        '<li>Pulsa <b>Activar sonido</b> y sube el volumen del computador.</li></ol>',
      tareas: [
        { texto: 'Toca cualquier pad o tecla y mira cómo se ilumina la maqueta', midi: function (ev) { return on(ev) || ev.tipo === 'cc'; } },
        { texto: 'Activa el sonido', cond: function () { return MPK.estudio.sonidoListo(); } }
      ],
      consejo: 'Si no pasa nada, revisa que la píldora de arriba diga "MPK conectado". Si dice otra cosa, elige el MPK en la lista que aparece al lado.'
    },
    {
      modulo: '1 · Conoce tu MPK',
      titulo: 'Los pads',
      vista: 'maqueta', resaltar: 'pads',
      intro:
        '<p>Los <b>8 pads</b> son para tocar batería y sonidos cortos. Aquí cada pad tiene un sonido de batería electrónica:</p>' +
        '<p class="tabla-pads"><span>5 · Rim</span><span>6 · Tom</span><span>7 · Ride</span><span>8 · FX</span><span>1 · Kick</span><span>2 · Clap</span><span>3 · Hat cerrado</span><span>4 · Hat abierto</span></p>' +
        '<p>Son <b>sensibles a la velocidad</b>: mientras más fuerte golpeas, más fuerte suena. Esa fuerza va de 1 a 127.</p>',
      tareas: [
        { texto: 'Toca los 8 pads (uno por uno)', midi: function (ev, r, mem) { if (!on(ev) || !esPad(r)) return false; mem.s = mem.s || {}; mem.s[r.indice] = 1; return Object.keys(mem.s).length === 8; } },
        { texto: 'Toca un pad muy suave (velocidad menor a 40)', midi: function (ev, r) { return on(ev) && esPad(r) && ev.velocidad < 40; } },
        { texto: 'Ahora golpéalo fuerte (velocidad 110 o más)', midi: function (ev, r) { return on(ev) && esPad(r) && ev.velocidad >= 110; } }
      ],
      consejo: 'El pad 1 (abajo a la izquierda) es el kick, el "bombo" que marca el pulso en casi toda la música electrónica.'
    },
    {
      modulo: '1 · Conoce tu MPK',
      titulo: 'El teclado y las notas',
      vista: 'maqueta', resaltar: 'teclado',
      intro:
        '<p>El teclado tiene <b>25 teclas</b>. Las notas se repiten cada 12 teclas (blancas y negras juntas). A ese grupo se le llama <b>octava</b>.</p>' +
        '<p>Las teclas blancas son las 7 notas naturales. En español y en inglés:</p>' +
        '<p class="tabla-notas"><span>Do<small>C</small></span><span>Re<small>D</small></span><span>Mi<small>E</small></span><span>Fa<small>F</small></span><span>Sol<small>G</small></span><span>La<small>A</small></span><span>Si<small>B</small></span></p>' +
        '<p>La <b>primera tecla de la izquierda es un Do</b>. Las negras son las notas "intermedias" (sostenidos, #). Fíjate que las negras van en grupos de 2 y de 3: el Do siempre está justo a la izquierda del grupo de 2.</p>',
      tareas: [
        { texto: 'Toca Do, Re, Mi, Fa, Sol en orden (5 blancas seguidas desde la primera)', midi: function (ev, r, mem) { return on(ev) && esTecla(r) && secuencia(mem, ev.nota, [0, 2, 4, 5, 7]); } },
        { texto: 'Toca dos Do a la vez (el primero y el que está 12 teclas más arriba)', midi: function (ev, r, mem) { var h = mantenidas(ev, r, mem); return !!h && h.filter(function (n) { return pc(n) === 0; }).length >= 2; } },
        { texto: 'Toca una tecla negra', midi: function (ev, r) { return on(ev) && esTecla(r) && NEGRAS.indexOf(pc(ev.nota)) >= 0; } }
      ],
      consejo: 'La pantalla de la maqueta y la ficha muestran el nombre de cada nota que tocas. Úsalas para ubicarte.'
    },
    {
      modulo: '1 · Conoce tu MPK',
      titulo: 'Octavas y perillas',
      vista: 'maqueta', resaltar: ['octMenos', 'octMas', 'perilla0'],
      intro:
        '<p>Con solo 25 teclas no alcanzas todas las notas. Los botones <b>OCT −</b> y <b>OCT +</b> mueven el teclado una octava hacia abajo o hacia arriba. Úsalos para tocar <b>bajos</b> (abajo) o <b>melodías agudas</b> (arriba).</p>' +
        '<p>Las <b>8 perillas</b> (K1 a K8) mandan un valor de 0 a 127 mientras las giras. En este curso:</p>' +
        '<ul><li><b>K1</b> = brillo del sonido de la pista seleccionada (abre o cierra un filtro).</li><li><b>K5, K6, K7, K8</b> = volumen de Batería, Bajo, Acordes y Melodía (lo verás en la mezcla).</li></ul>',
      tareas: [
        { texto: 'Pulsa OCT + y toca una tecla (suena más agudo)', midi: function (ev, r) { return on(ev) && esTecla(r) && ev.nota > 72; } },
        { texto: 'Pulsa OCT − (dos veces) y toca una tecla (suena más grave)', midi: function (ev, r) { return on(ev) && esTecla(r) && ev.nota < 48; } },
        { texto: 'Mantén una tecla y gira K1 de punta a punta', midi: function (ev, r, mem) {
          if (!(r && r.id === 'perilla0')) return false;
          mem.min = Math.min(mem.min == null ? 127 : mem.min, r.valor); mem.max = Math.max(mem.max == null ? 0 : mem.max, r.valor);
          return mem.max - mem.min > 90; } }
      ],
      consejo: 'Al terminar, deja el teclado en la octava central: pulsa OCT + o OCT − hasta que ninguno de los dos esté iluminado.'
    },
    {
      modulo: '1 · Conoce tu MPK',
      titulo: 'El joystick',
      vista: 'maqueta', resaltar: 'joystick',
      intro:
        '<p>El joystick tiene dos funciones:</p>' +
        '<ul><li><b>Izquierda / derecha</b> = <i>Pitch Bend</i>: desafina la nota hacia abajo o hacia arriba, como cuando un guitarrista estira la cuerda. Al soltarlo vuelve al centro.</li>' +
        '<li><b>Arriba</b> = <i>Modulación</i>: un valor extra que el software puede usar para lo que quiera (vibrato, filtro…).</li></ul>',
      tareas: [
        { texto: 'Mantén una tecla y mueve el joystick a la izquierda y a la derecha', midi: function (ev, r, mem) {
          if (ev.tipo !== 'pitchbend') return false;
          if (ev.valor < -4000) mem.izq = 1; if (ev.valor > 4000) mem.der = 1; return mem.izq && mem.der; } },
        { texto: 'Empuja el joystick hacia arriba (modulación)', midi: function (ev, r) { return r && r.id === 'joystick' && r.eje === 'y' && r.valor > 100; } }
      ],
      consejo: 'Un "pitch bend" corto al final de una nota de melodía le da mucha expresión.'
    },
    {
      modulo: '1 · Conoce tu MPK',
      titulo: 'Banco B y Full Level',
      vista: 'maqueta', resaltar: ['bank', 'fullLevel'],
      intro:
        '<p><b>BANK A/B</b> cambia los pads a un segundo grupo de 8 (en total 16 sonidos posibles). En este curso los dos bancos tocan la misma batería, pero en otros programas cada banco puede tener sonidos distintos.</p>' +
        '<p><b>FULL LEVEL</b> hace que los pads siempre suenen a máxima fuerza (127), sin importar cuán fuerte golpees. Útil para que el kick suene siempre parejo.</p>',
      tareas: [
        { texto: 'Pulsa BANK y toca un pad del banco B', midi: function (ev, r) { return on(ev) && esPad(r) && r.banco === 'B'; } },
        { texto: 'Activa FULL LEVEL y toca tres golpes suaves: deben salir a 127', midi: function (ev, r, mem) {
          if (!on(ev) || !esPad(r)) return false; mem.n = ev.velocidad === 127 ? (mem.n || 0) + 1 : 0; return mem.n >= 3; } },
        { texto: 'Apaga FULL LEVEL y vuelve al banco A', midi: function (ev, r) { return on(ev) && esPad(r) && r.banco === 'A' && ev.velocidad < 127; } }
      ],
      consejo: 'Para grabar la batería del curso usa el banco A y FULL LEVEL apagado, así tus golpes tienen dinámica.'
    },
    {
      modulo: '1 · Conoce tu MPK',
      titulo: 'Note Repeat',
      vista: 'maqueta', resaltar: ['noteRepeat', 'tap', 'pads'],
      intro:
        '<p><b>NOTE REPEAT</b> repite el pad que mantienes apretado, a tiempo, solo. Es perfecto para hi-hats rápidos o redobles.</p>' +
        '<ul><li>Mantén NOTE REPEAT y mantén un pad (o actívalo y mantén solo el pad).</li>' +
        '<li>La velocidad de repetición sigue el <b>tempo</b> del MPK. Cámbialo golpeando <b>TAP TEMPO</b> 3 o 4 veces al ritmo que quieras.</li>' +
        '<li>La división (1/8, 1/16, 1/32…) es la misma del arpegiador: mantén ARP y pulsa la tecla marcada con la división.</li></ul>',
      tareas: [
        { texto: 'Usa Note Repeat para que un pad se repita solo (8 golpes parejos)', midi: function (ev, r, mem) { return on(ev) && esPad(r) && regular(mem, 4000, 8, r.indice); } },
        { texto: 'Golpea TAP TEMPO para cambiar la velocidad de repetición', manual: true }
      ],
      consejo: 'Note Repeat con el pad 3 (hat cerrado) a 1/16 es el clásico hi-hat de techno.'
    },
    {
      modulo: '1 · Conoce tu MPK',
      titulo: 'El arpegiador',
      vista: 'maqueta', resaltar: ['arp', 'teclado'],
      intro:
        '<p>El <b>arpegiador</b> toma las notas que mantienes y las toca <b>una por una</b>, en orden y a tiempo. Con un acorde de 3 dedos obtienes una melodía rápida.</p>' +
        '<ul><li>Pulsa <b>ARP</b> para encenderlo (se ilumina) y mantén 2 o 3 teclas.</li>' +
        '<li>Mantén ARP y pulsa las teclas marcadas para cambiar: modo (Up, Down, Incl, Excl, Order, Rand), octavas (1 a 4), división de tiempo, Swing y <b>Latch</b> (sigue sonando aunque sueltes).</li>' +
        '<li>El tempo se ajusta con TAP TEMPO.</li></ul>',
      tareas: [
        { texto: 'Enciende ARP y mantén un acorde: el MPK debe tocar las notas solo (8 notas parejas)', midi: function (ev, r, mem) {
          if (!on(ev) || !esTecla(r)) return false; mem.s = mem.s || {}; mem.s[ev.nota] = 1;
          return regular(mem, 5000, 8) && Object.keys(mem.s).length >= 2; } },
        { texto: 'Prueba Latch o cambia el modo, y luego apaga ARP', manual: true }
      ],
      consejo: 'Deja el ARP apagado para el resto del curso, salvo que quieras grabar una melodía arpegiada (¡se vale!).'
    },

    // =============== MÓDULO 2 ===============
    {
      modulo: '2 · Ritmo',
      titulo: 'Pulso, BPM y compás',
      vista: 'estudio',
      alEntrar: function (E) { E.seleccionar('bateria'); },
      intro:
        '<p>La música bailable se mueve sobre un <b>pulso</b> parejo, como un reloj. Cada golpe del pulso es un <b>tiempo</b>.</p>' +
        '<ul><li><b>BPM</b> = tiempos por minuto. El techno suele ir entre 120 y 135. Aquí partes en 124.</li>' +
        '<li>Los tiempos se agrupan de a 4: eso es un <b>compás</b>. El metrónomo marca más agudo el tiempo 1.</li>' +
        '<li>Cada tiempo se divide en 4 <b>semicorcheas</b> (1/16). Un compás tiene 16 casillas: las líneas finas de las pistas.</li></ul>' +
        '<p>Abajo está tu <b>estudio de grabación</b>. Pulsa <b>▶ Bucle</b> (o la barra espaciadora) para escuchar el metrónomo.</p>',
      tareas: [
        { texto: 'Pulsa ▶ Bucle para que suene el metrónomo', estudio: function (e) { return e.accion === 'play'; } },
        { texto: 'Toca el kick (pad 1) junto con el metrónomo: 8 golpes a tiempo', midi: function (ev, r, mem) {
          if (!on(ev) || !esPad(r) || r.indice !== 0) return false;
          var b = MPK.estudio.beatActual(); if (b == null || b < 0) return false;
          var err = Math.abs(b - Math.round(b)) * 60 / MPK.estudio.proyecto().bpm;
          mem.ok = err < 0.08 ? (mem.ok || 0) + 1 : (mem.ok || 0);
          return mem.ok >= 8; } },
        { texto: 'Cambia el BPM (prueba 128) y vuelve a tocar', estudio: function (e) { return e.accion === 'bpm'; } }
      ],
      consejo: 'Si te cuesta, cuenta en voz alta "1, 2, 3, 4" y golpea en cada número.'
    },
    {
      modulo: '2 · Ritmo',
      titulo: 'Tu primer beat',
      vista: 'estudio',
      alEntrar: function (E) { E.seleccionar('bateria'); },
      intro:
        '<p>El ritmo base del techno y del house se llama <b>four on the floor</b> ("cuatro en el piso"):</p>' +
        '<ul><li><b>Kick</b> (pad 1) en los 4 tiempos: 1, 2, 3, 4.</li>' +
        '<li><b>Clap</b> (pad 2) en los tiempos 2 y 4.</li>' +
        '<li><b>Hat</b> (pad 3 o 4) entre medio de cada tiempo, el "y": 1 <i>y</i> 2 <i>y</i> 3 <i>y</i> 4 <i>y</i>.</li></ul>' +
        '<p><b>Cómo grabar:</b> con la pista Batería seleccionada pulsa <b>● Grabar</b> (o la tecla R). Suenan 4 clics de cuenta y empieza. El bucle se repite y <b>cada vuelta suma lo que tocas</b>, así que puedes grabar primero el kick, en la vuelta siguiente el clap y después los hats. Pulsa ■ Parar cuando termines.</p>' +
        '<p><b>Cuantizar</b> (activado) acomoda tus golpes a la casilla más cercana, así queda perfecto aunque toques un poco antes o después.</p>',
      tareas: [
        { texto: 'Graba el kick en los 4 tiempos', proyecto: function (P) { return posiciones(notasDe(P, 'bateria'), function (n) { return n.n === 0 && n.i % 1 === 0; }).length >= 4; } },
        { texto: 'Graba el clap en los tiempos 2 y 4', proyecto: function (P) { return posiciones(notasDe(P, 'bateria'), function (n) { return n.n === 1 && (n.i % 4 === 1 || n.i % 4 === 3); }).length >= 2; } },
        { texto: 'Graba hats entre los tiempos (en el "y")', proyecto: function (P) { return posiciones(notasDe(P, 'bateria'), function (n) { return (n.n === 2 || n.n === 3) && n.i % 1 === 0.5; }).length >= 4; } }
      ],
      consejo: '¿Te equivocaste? Pulsa ↶ Deshacer para quitar la última toma, o Borrar en la pista para empezar esa pista de nuevo.'
    },
    {
      modulo: '2 · Ritmo',
      titulo: 'Tus propios samples',
      vista: 'estudio',
      alEntrar: function (E) { E.seleccionar('bateria'); E.abrirSamples(); },
      intro:
        '<p>Un <b>sample</b> es un archivo de audio corto: un kick, un golpe de caja, una voz, un ruido que grabaste con el celular… Puedes poner tus propios sonidos en cualquiera de los 8 pads.</p>' +
        '<ol><li>Abre <b>Sonidos de los pads</b> en el estudio (abajo).</li>' +
        '<li>Pulsa <b>Cargar</b> en un pad y elige un archivo (WAV, MP3, AIFF…), o arrástralo encima del pad.</li>' +
        '<li>Desde ese momento el pad suena con tu sample: en vivo, en lo que ya grabaste y al exportar.</li>' +
        '<li>La ✕ devuelve el pad a su sonido original.</li></ol>' +
        '<p>Tus samples quedan guardados en el navegador, así que siguen ahí la próxima vez.</p>',
      tareas: [
        { texto: 'Carga un sample en un pad', estudio: function (e) { return e.accion === 'sample-cargado'; } },
        { texto: 'Tócalo desde el MPK', midi: function (ev, r) { return on(ev) && esPad(r) && !!MPK.samples.buffer(r.indice); } }
      ],
      consejo: 'Hay muchos packs de samples gratis y libres de derechos en sitios como freesound.org o en los "sample packs" gratuitos de las marcas. Para techno busca "909 kick", "rumble", "techno hat".',
      opcional: true
    },

    // =============== MÓDULO 3 ===============
    {
      modulo: '3 · Notas que suenan bien',
      titulo: 'La escala de La menor',
      vista: 'estudio',
      alEntrar: function (E) { E.seleccionar('melodia'); },
      intro:
        '<p>Una <b>escala</b> es un grupo de notas que suenan bien juntas. Si tocas solo esas notas, es casi imposible "desafinar".</p>' +
        '<p>La más fácil para empezar es <b>La menor</b> (A minor): <b>todas las teclas blancas, empezando desde La</b>.</p>' +
        '<p class="tabla-notas"><span>La<small>A</small></span><span>Si<small>B</small></span><span>Do<small>C</small></span><span>Re<small>D</small></span><span>Mi<small>E</small></span><span>Fa<small>F</small></span><span>Sol<small>G</small></span><span>La<small>A</small></span></p>' +
        '<p>Suena un poco oscura y emotiva: ideal para techno. El La es la sexta tecla blanca desde la izquierda.</p>',
      tareas: [
        { texto: 'Toca la escala subiendo: La, Si, Do, Re, Mi, Fa, Sol, La', midi: function (ev, r, mem) { return on(ev) && esTecla(r) && secuencia(mem, ev.nota, [9, 11, 0, 2, 4, 5, 7, 9]); } },
        { texto: 'Improvisa: 16 notas seguidas solo con teclas blancas', midi: function (ev, r, mem) {
          if (!on(ev) || !esTecla(r)) return false;
          mem.n = NEGRAS.indexOf(pc(ev.nota)) >= 0 ? 0 : (mem.n || 0) + 1; return mem.n >= 16; } }
      ],
      consejo: 'Pon ▶ Bucle con tu beat sonando e improvisa encima. Termina tus frases en La y sonarán "resueltas".'
    },
    {
      modulo: '3 · Notas que suenan bien',
      titulo: 'Acordes',
      vista: 'estudio',
      alEntrar: function (E) { E.seleccionar('acordes'); },
      intro:
        '<p>Un <b>acorde</b> son 3 o más notas tocadas a la vez. El truco fácil: pon un dedo, <b>salta una tecla blanca</b>, pon otro, salta otra, pon el tercero.</p>' +
        '<p>Vas a usar 4 acordes, una progresión muy usada en música electrónica:</p>' +
        '<p class="tabla-acordes"><span><b>Am</b>La · Do · Mi</span><span><b>F</b>Fa · La · Do</span><span><b>C</b>Do · Mi · Sol</span><span><b>G</b>Sol · Si · Re</span></p>' +
        '<p>Las teclas suenan ahora con el sonido de la pista <b>Acordes</b>.</p>',
      tareas: [
        { texto: 'Toca Am (La, Do, Mi)', midi: acorde([9, 0, 4]) },
        { texto: 'Toca F (Fa, La, Do)', midi: acorde([5, 9, 0]) },
        { texto: 'Toca C (Do, Mi, Sol)', midi: acorde([0, 4, 7]) },
        { texto: 'Toca G (Sol, Si, Re)', midi: acorde([7, 11, 2]) }
      ],
      consejo: 'Practica el cambio Am → F → C → G contando 4 tiempos en cada uno, con el metrónomo.'
    },
    {
      modulo: '3 · Notas que suenan bien',
      titulo: 'Graba el bajo',
      vista: 'estudio',
      alEntrar: function (E) { E.seleccionar('bajo'); },
      intro:
        '<p>El <b>bajo</b> sigue la nota principal (la que da nombre) de cada acorde. Con el bucle de 4 compases:</p>' +
        '<p class="tabla-acordes"><span><b>Compás 1</b>La</span><span><b>Compás 2</b>Fa</span><span><b>Compás 3</b>Do</span><span><b>Compás 4</b>Sol</span></p>' +
        '<ol><li>Selecciona la pista <b>Bajo</b> (ya está) y revisa que el bucle sea de <b>4 compases</b>.</li>' +
        '<li>Pulsa <b>OCT −</b> una vez para que suene grave.</li>' +
        '<li>Pulsa ● Grabar y toca la nota de cada compás. Puedes mantenerla todo el compás o, más techno, tocarla en cada "y" (entre los kicks).</li></ol>',
      tareas: [
        { texto: 'Graba el bajo con La, Fa, Do y Sol', proyecto: function (P) {
          var pcs = notasDe(P, 'bajo').map(function (n) { return pc(n.n); });
          return [9, 5, 0, 7].every(function (x) { return pcs.indexOf(x) >= 0; }); } },
        { texto: 'Escúchalo con el beat (▶ Bucle)', estudio: function (e) { return e.accion === 'play' && notasDe(MPK.estudio.proyecto(), 'bajo').length > 0; } }
      ],
      consejo: 'Gira K1 para darle más o menos brillo al bajo. Más oscuro = más profundo; más brillante = más ácido.'
    },

    // =============== MÓDULO 4 ===============
    {
      modulo: '4 · Tu canción',
      titulo: 'Graba los acordes',
      vista: 'estudio',
      alEntrar: function (E) { E.seleccionar('acordes'); },
      intro:
        '<p>Ahora graba la progresión en la pista <b>Acordes</b>: <b>Am</b> en el compás 1, <b>F</b> en el 2, <b>C</b> en el 3 y <b>G</b> en el 4.</p>' +
        '<p>Puedes mantener cada acorde todo el compás (sonido de "colchón") o tocarlo en golpes cortos, por ejemplo en los "y" como el bajo.</p>' +
        '<p>Vuelve el teclado a la octava central (OCT +) antes de grabar.</p>',
      tareas: [
        { texto: 'Graba al menos dos acordes (3 notas a la vez)', proyecto: function (P) {
          var porPos = {}; notasDe(P, 'acordes').forEach(function (n) { var k = n.i.toFixed(2); porPos[k] = (porPos[k] || 0) + 1; });
          return Object.keys(porPos).filter(function (k) { return porPos[k] >= 3; }).length >= 2; } },
        { texto: 'Completa los 4 acordes (12 notas o más)', proyecto: function (P) { return notasDe(P, 'acordes').length >= 12; } }
      ],
      consejo: 'Si Cuantizar está activado, aunque no aprietes las 3 teclas exactamente a la vez quedarán alineadas.'
    },
    {
      modulo: '4 · Tu canción',
      titulo: 'Graba una melodía',
      vista: 'estudio',
      alEntrar: function (E) { E.seleccionar('melodia'); },
      intro:
        '<p>La <b>melodía</b> es la parte que la gente tararea. Usa la escala de La menor (solo teclas blancas) y súbela una octava con <b>OCT +</b>.</p>' +
        '<ul><li>Menos es más: 4 a 8 notas que se repiten funcionan muy bien en techno.</li>' +
        '<li>Prueba primero sin grabar con ▶ Bucle, y cuando te guste, ● Grabar.</li>' +
        '<li>También puedes grabar con el <b>arpegiador</b> encendido manteniendo los acordes.</li></ul>',
      tareas: [
        { texto: 'Graba una melodía de al menos 6 notas', proyecto: function (P) { return notasDe(P, 'melodia').length >= 6; } },
        { texto: 'Que todas sus notas sean de La menor (teclas blancas)', proyecto: function (P) {
          var n = notasDe(P, 'melodia'); return n.length >= 6 && n.every(function (x) { return NEGRAS.indexOf(pc(x.n)) < 0; }); } }
      ],
      consejo: 'Repetir la misma frase en los compases 1 y 3, y cambiar solo el final en 2 y 4, hace que la melodía se recuerde.'
    },
    {
      modulo: '4 · Tu canción',
      titulo: 'La mezcla',
      vista: 'estudio',
      intro:
        '<p><b>Mezclar</b> es equilibrar los volúmenes para que todo se escuche claro. La regla de oro en techno: <b>el kick y el bajo mandan</b>, lo demás acompaña.</p>' +
        '<ul><li><b>K5, K6, K7, K8</b> controlan el volumen de Batería, Bajo, Acordes y Melodía (también puedes usar los deslizadores).</li>' +
        '<li><b>M</b> silencia una pista. <b>S</b> (solo) deja sonando solo esa pista.</li>' +
        '<li><b>K1</b> o el deslizador Brillo cambian el color de la pista seleccionada.</li></ul>',
      tareas: [
        { texto: 'Con ▶ Bucle sonando, ajusta un volumen con K5 a K8', estudio: function (e) { return e.accion === 'volumen'; } },
        { texto: 'Escucha una pista sola con S (y luego quítalo)', estudio: function (e) { return e.accion === 'solo' && e.on; } },
        { texto: 'Cambia el brillo de alguna pista', estudio: function (e) { return e.accion === 'brillo'; } }
      ],
      consejo: 'Baja todo un poco antes de subir algo. Si suena saturado o "aplastado", el problema casi siempre es volumen de más.'
    },
    {
      modulo: '4 · Tu canción',
      titulo: 'Arma la canción',
      vista: 'estudio',
      alEntrar: function (E) { E.abrirArreglo(); },
      intro:
        '<p>Un bucle repetido no es todavía una canción. Una canción tiene <b>partes</b>: empieza simple, crece, explota (el <i>drop</i>), descansa (el <i>break</i>) y termina.</p>' +
        '<p>En <b>Arreglo de la canción</b> cada columna es una parte del mismo largo que tu bucle, y cada fila una pista. Enciende o apaga casillas para decidir qué suena en cada parte. Ya viene un <b>arreglo sugerido</b> de 8 partes.</p>' +
        '<p>Pulsa <b>▶ Canción</b> para escucharla completa.</p>',
      tareas: [
        { texto: 'Cambia al menos una casilla del arreglo', estudio: function (e) { return e.accion === 'arreglo'; } },
        { texto: 'Escucha la canción completa con ▶ Canción hasta el final', estudio: function (e, mem) {
          if (e.accion === 'play') mem.t = e.modo === 'cancion' ? performance.now() : null;
          if (e.accion === 'parar' && mem.t) {
            var P = MPK.estudio.proyecto(), dur = P.arreglo.length * P.compases * 4 * 60 / P.bpm * 1000;
            return performance.now() - mem.t > dur * 0.9;
          }
          return false; } }
      ],
      consejo: 'Un truco clásico: deja la parte anterior al drop sin kick (break) para que, cuando vuelva, pegue más fuerte.'
    },
    {
      modulo: '4 · Tu canción',
      titulo: 'Exporta tu canción',
      vista: 'estudio',
      intro:
        '<p>Último paso: sacar tu canción de aquí.</p>' +
        '<ul><li>Ponle <b>nombre</b>.</li>' +
        '<li><b>Descargar WAV</b> crea el audio final en alta calidad. Puedes escucharlo en el celular, mandarlo por WhatsApp o subirlo a SoundCloud.</li>' +
        '<li><b>Descargar MIDI</b> guarda las notas (no el sonido) en 4 pistas. Lo puedes abrir en GarageBand, Ableton, FL Studio o Logic para seguir trabajando con otros instrumentos.</li>' +
        '<li><b>Guardar proyecto</b> crea un archivo .mpk.json para abrirlo después aquí mismo, en este u otro computador (Windows o Mac).</li></ul>' +
        '<p>Los archivos quedan en tu carpeta de <b>Descargas</b>.</p>',
      tareas: [
        { texto: 'Descarga tu canción en WAV', estudio: function (e) { return e.accion === 'export-wav'; } },
        { texto: 'Descarga el MIDI', estudio: function (e) { return e.accion === 'export-midi'; } },
        { texto: 'Guarda el proyecto', estudio: function (e) { return e.accion === 'guardar-archivo'; } }
      ],
      consejo: 'Los samples propios no van dentro del archivo de proyecto: si abres el proyecto en otro computador, vuelve a cargarlos en los mismos pads.',
      final: true
    }
  ];
})(window.MPK);
