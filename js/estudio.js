/*
 * estudio.js
 * Grabador de 4 pistas en bucle + arreglo de canción + exportar WAV / MIDI.
 *
 *   MPK.estudio.crear(contenedor)   dibuja la interfaz
 *   MPK.estudio.midi(ev, r)         recibe cada evento MIDI ya resuelto por mapeo.js
 *   MPK.estudio.on(fn)              avisa de lo que pasa: { tipo:'estudio', accion, ... }
 *   MPK.estudio.proyecto()          datos actuales (para que el curso los revise)
 *   MPK.estudio.beatActual()        posición en tiempos (null si está parado)
 *
 * Modelo de una nota grabada: { n: nota (o pad 0-7), v: velocidad, i: inicio en tiempos, d: duración en tiempos }
 */
window.MPK = window.MPK || {};

(function (MPK) {
  'use strict';

  var CLAVE = 'mpk-studio.proyecto.v1';
  var LOOKAHEAD = 0.12;
  var PISTAS_BASE = [
    { id: 'bateria', nombre: 'Batería', instr: 'bateria', fuente: 'pads', color: '#ff5a36' },
    { id: 'bajo', nombre: 'Bajo', instr: 'bajo', fuente: 'teclas', color: '#39c6ff' },
    { id: 'acordes', nombre: 'Acordes', instr: 'acordes', fuente: 'teclas', color: '#b78cff' },
    { id: 'melodia', nombre: 'Melodía', instr: 'melodia', fuente: 'teclas', color: '#4ade80' }
  ];
  var SECCIONES = ['Intro', 'Entra el bajo', 'Crece', 'Drop', 'Break', 'Drop 2', 'Drop 2', 'Salida'];
  var ARREGLO_SUGERIDO = [
    [1, 0, 0, 0], [1, 1, 0, 0], [1, 1, 1, 0], [1, 1, 1, 1],
    [0, 0, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 0, 0]
  ];

  function nuevoProyecto() {
    return {
      version: 1,
      nombre: 'Mi primera canción',
      bpm: 124,
      compases: 4,
      cuantizar: true,
      metronomo: true,
      pistas: PISTAS_BASE.map(function (p) {
        return { id: p.id, volumen: 0.8, brillo: 0.5, mute: false, solo: false, notas: [] };
      }),
      arreglo: ARREGLO_SUGERIDO.map(function (f) { return f.map(Boolean); })
    };
  }

  var P = cargar() || nuevoProyecto();
  var historial = [];
  var oyentes = [];

  // ---------------- Audio ----------------
  var ctx = null, master = null, metroGain = null;
  var ganPista = [], busPista = [];
  var vivas = {};                 // voces que estás tocando en vivo (por nota)
  var pitchCents = 0;

  function audio() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
    master = MPK.motor.master(ctx);
    metroGain = ctx.createGain(); metroGain.gain.value = 0.6; metroGain.connect(master);
    PISTAS_BASE.forEach(function (_, i) {
      ganPista[i] = ctx.createGain(); ganPista[i].connect(master);
      busPista[i] = nuevoBus(i);
    });
    aplicarVolumenes();
    return ctx;
  }
  function nuevoBus(i) { var b = ctx.createGain(); b.connect(ganPista[i]); return b; }
  function despertar() { if (audio() && ctx.state === 'suspended') ctx.resume(); }
  function latencia() { return ctx ? (ctx.baseLatency || 0) + (ctx.outputLatency || 0) : 0; }

  function hayAlgunSolo() { return P.pistas.some(function (p) { return p.solo; }); }
  function gananciaEfectiva(p) {
    var suena = hayAlgunSolo() ? p.solo : !p.mute;
    return suena ? p.volumen * p.volumen * 1.2 : 0;
  }
  function aplicarVolumenes() {
    if (!ctx) return;
    P.pistas.forEach(function (p, i) { ganPista[i].gain.setTargetAtTime(gananciaEfectiva(p), ctx.currentTime, 0.02); });
  }

  // ---------------- Transporte ----------------
  var estado = 'parado';          // 'parado' | 'loop' | 'cancion'
  var grabando = false;
  var tInicio = 0;                // tiempo de audio del tiempo 0
  var cursor = 0;                 // hasta qué tiempo (beat) ya se programó
  var reloj = null;
  var finCancion = null;
  var pendientes = {};            // notas de teclas que se están grabando
  var seleccion = 3;              // pista seleccionada (índice). Melodía por defecto
  var ultimaTeclado = 3;          // última pista de teclas seleccionada

  function spb() { return 60 / P.bpm; }
  function largoLoop() { return P.compases * 4; }

  function iniciar(modo, conConteo) {
    despertar();
    if (!ctx) return;
    pararInterno(true);
    estado = modo;
    cursor = conConteo ? -4 : 0;
    tInicio = ctx.currentTime + 0.08 - cursor * spb();
    finCancion = null;
    clearInterval(reloj);
    reloj = setInterval(tick, 25);
    tick();
    emitir({ accion: 'play', modo: modo });
    pintarTransporte();
  }

  function pararInterno(silencioso) {
    clearInterval(reloj); reloj = null;
    if (ctx) busPista.forEach(function (b, i) {
      b.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
      setTimeout(function () { try { b.disconnect(); } catch (e) {} }, 200);
      busPista[i] = nuevoBus(i);
    });
    var estabaGrabando = grabando;
    estado = 'parado'; grabando = false; pendientes = {};
    if (!silencioso) {
      emitir({ accion: 'parar' });
      if (estabaGrabando) emitir({ accion: 'fin-grabacion' });
    }
  }
  function parar() { pararInterno(false); pintarTransporte(); }

  function tick() {
    if (estado === 'parado') return;
    var hasta = (ctx.currentTime + LOOKAHEAD - tInicio) / spb();
    while (cursor < hasta) {
      var fin = Math.min(hasta, Math.floor(cursor) + 1);
      programar(cursor, fin);
      cursor = fin;
      if (estado === 'parado') return;
    }
    if (finCancion != null && ctx.currentTime > finCancion) parar();
  }

  function programar(b0, b1) {
    var L = largoLoop(), s = spb();
    var esEntero = b0 === Math.floor(b0);
    if (b0 < 0) {                                       // cuenta regresiva
      if (esEntero) MPK.motor.clic(ctx, metroGain, tInicio + b0 * s, b0 === -4);
      return;
    }
    var pase = Math.floor(b0 / L);
    if (estado === 'cancion' && pase >= P.arreglo.length) {
      if (finCancion == null) finCancion = tInicio + b0 * s + 2.5;
      return;
    }
    if (estado === 'loop' && P.metronomo && esEntero) MPK.motor.clic(ctx, metroGain, tInicio + b0 * s, b0 % 4 === 0);
    var l0 = b0 - pase * L, l1 = b1 - pase * L;
    P.pistas.forEach(function (p, i) {
      if (estado === 'cancion' && !P.arreglo[pase][i]) return;
      var instr = PISTAS_BASE[i].instr;
      p.notas.forEach(function (n) {
        if (n.i < l0 || n.i >= l1 || n.saltar === pase) return;
        var t = tInicio + (pase * L + n.i) * s;
        var v = MPK.motor.tocar(ctx, busPista[i], instr, n.n, n.v / 127, t, { brillo: p.brillo });
        v.soltar(t + n.d * s);
      });
    });
  }

  function beatOido() {
    if (estado === 'parado' || !ctx) return null;
    return (ctx.currentTime - latencia() - tInicio) / spb();
  }

  // ---------------- Grabación ----------------
  function guardarHistorial() {
    historial.push(JSON.stringify(P.pistas.map(function (p) { return p.notas; })));
    if (historial.length > 30) historial.shift();
  }
  function deshacer() {
    var h = historial.pop();
    if (!h) return;
    var notas = JSON.parse(h);
    P.pistas.forEach(function (p, i) { p.notas = notas[i]; });
    guardar(); pintarCarriles();
    emitir({ accion: 'deshacer' });
  }

  function alternarGrabar() {
    despertar();
    if (estado === 'loop') {
      grabando = !grabando;
      if (grabando) guardarHistorial(); else { pendientes = {}; emitir({ accion: 'fin-grabacion' }); }
      if (grabando) emitir({ accion: 'grabar', pista: P.pistas[seleccion].id });
      pintarTransporte();
      return;
    }
    guardarHistorial();
    iniciar('loop', true);
    grabando = true;
    emitir({ accion: 'grabar', pista: P.pistas[seleccion].id });
    pintarTransporte();
  }

  function cuantizar(x) { return P.cuantizar ? Math.round(x * 4) / 4 : Math.round(x * 96) / 96; }

  function agregarNota(i, nota, vel, bAbs, dur) {
    var L = largoLoop();
    if (bAbs < 0) { if (bAbs > -0.3) bAbs = 0; else return; }   // tocaste justo antes del "1"
    var pase = Math.floor(bAbs / L);
    var q = cuantizar(bAbs - pase * L);
    var absQ = pase * L + q;
    if (q >= L) { q -= L; }
    var n = { n: nota, v: vel, i: q, d: Math.max(0.12, P.cuantizar && dur > 0.2 ? Math.max(0.25, Math.round(dur * 4) / 4) : dur) };
    if (absQ >= cursor) n.saltar = Math.floor(absQ / L);   // ya la oíste en vivo: no repetirla en este pase
    var p = P.pistas[i];
    // si ya hay una nota igual en el mismo lugar (cuantizada), reemplázala
    p.notas = p.notas.filter(function (o) { return !(o.n === n.n && Math.abs(o.i - n.i) < 0.01); });
    p.notas.push(n);
    guardarPronto(); pintarCarril(i);
    emitir({ accion: 'nota-grabada', pista: p.id, nota: n });
  }

  // ---------------- MIDI en vivo ----------------
  function pistaTeclado() { return PISTAS_BASE[seleccion].fuente === 'teclas' ? seleccion : ultimaTeclado; }

  function midi(ev, r) {
    if (!r) return;
    if ((ev.tipo === 'noteon' || ev.tipo === 'cc') && !ctx) audio();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    if (!ctx) return;
    var ahora = ctx.currentTime;
    var b = beatOido();

    if (r.tipoControl === 'pad' && ev.tipo === 'noteon') {
      MPK.motor.tocar(ctx, ganPista[0], 'bateria', r.indice, ev.velocidad / 127, ahora, {});
      if (grabando && seleccion === 0 && b != null) agregarNota(0, r.indice, ev.velocidad, b, 0.25);
      return;
    }
    if (r.tipoControl === 'tecla') {
      var i = pistaTeclado();
      if (ev.tipo === 'noteon') {
        if (vivas[ev.nota]) vivas[ev.nota].v.soltar(ahora);
        var v = MPK.motor.tocar(ctx, ganPista[i], PISTAS_BASE[i].instr, ev.nota, ev.velocidad / 127, ahora, { brillo: P.pistas[i].brillo });
        if (v.osciladores) v.osciladores.forEach(function (o) { o.detune.value += pitchCents; });
        vivas[ev.nota] = { v: v };
        if (grabando && i === seleccion && b != null) pendientes[ev.nota] = { b: b, vel: ev.velocidad };
      } else {
        if (vivas[ev.nota]) { vivas[ev.nota].v.soltar(ahora); delete vivas[ev.nota]; }
        var pd = pendientes[ev.nota];
        if (pd && grabando && b != null) { agregarNota(seleccion, ev.nota, pd.vel, pd.b, b - pd.b); }
        delete pendientes[ev.nota];
      }
      return;
    }
    if (r.tipoControl === 'perilla') {
      var x = r.valor / 127;
      if (r.indice === 0) { P.pistas[seleccion].brillo = x; pintarDeslizadores(); emitir({ accion: 'brillo', pista: P.pistas[seleccion].id }); }
      if (r.indice >= 4) {
        var k = r.indice - 4;
        P.pistas[k].volumen = x; aplicarVolumenes(); pintarDeslizadores();
        emitir({ accion: 'volumen', pista: P.pistas[k].id, valor: x });
      }
      guardarPronto();
      return;
    }
    if (r.tipoControl === 'joystick' && r.eje === 'x') {
      var nuevo = r.valor / 8192 * 200;
      var delta = nuevo - pitchCents; pitchCents = nuevo;
      for (var n in vivas) if (vivas[n].v.osciladores) vivas[n].v.osciladores.forEach(function (o) { o.detune.value += delta; });
    }
  }

  // ---------------- Exportar ----------------
  function duracionCancion() { return P.arreglo.length * largoLoop() * spb() + 2.5; }

  function renderizar() {
    var sr = 44100;
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var off = new OAC(2, Math.ceil(sr * duracionCancion()), sr);
    var m = MPK.motor.master(off);
    var L = largoLoop(), s = spb();
    P.pistas.forEach(function (p, i) {
      var g = off.createGain(); g.gain.value = gananciaEfectiva(p); g.connect(m);
      P.arreglo.forEach(function (fila, sec) {
        if (!fila[i]) return;
        p.notas.forEach(function (n) {
          var t = 0.05 + (sec * L + n.i) * s;
          MPK.motor.tocar(off, g, PISTAS_BASE[i].instr, n.n, n.v / 127, t, { brillo: p.brillo }).soltar(t + n.d * s);
        });
      });
    });
    return off.startRendering();
  }

  function wav(buf) {
    var ch = buf.numberOfChannels, len = buf.length, datos = len * ch * 2;
    var ab = new ArrayBuffer(44 + datos), dv = new DataView(ab), o = 0;
    function str(s) { for (var i = 0; i < s.length; i++) dv.setUint8(o++, s.charCodeAt(i)); }
    function u32(x) { dv.setUint32(o, x, true); o += 4; }
    function u16(x) { dv.setUint16(o, x, true); o += 2; }
    str('RIFF'); u32(36 + datos); str('WAVE'); str('fmt '); u32(16); u16(1); u16(ch);
    u32(buf.sampleRate); u32(buf.sampleRate * ch * 2); u16(ch * 2); u16(16); str('data'); u32(datos);
    var canales = []; for (var c = 0; c < ch; c++) canales.push(buf.getChannelData(c));
    for (var i = 0; i < len; i++) for (c = 0; c < ch; c++) {
      var x = Math.max(-1, Math.min(1, canales[c][i]));
      dv.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7FFF, true); o += 2;
    }
    return new Blob([ab], { type: 'audio/wav' });
  }

  // MIDI tipo 1: una pista por instrumento, batería en el canal 10 con notas General MIDI.
  var GM_BATERIA = [36, 39, 42, 46, 37, 45, 51, 49];
  var GM_PROGRAMA = { bajo: 38, acordes: 89, melodia: 80 };
  function midiArchivo() {
    var PPQ = 480, L = largoLoop();
    function vlq(n) { var b = [n & 0x7F]; while ((n >>= 7)) b.unshift((n & 0x7F) | 0x80); return b; }
    function texto(tipo, s) { var b = [0x00, 0xFF, tipo]; var bytes = Array.from(new TextEncoder().encode(s)); return b.concat(vlq(bytes.length), bytes); }
    function chunk(bytes) { var n = bytes.length; return [0x4D, 0x54, 0x72, 0x6B, (n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].concat(bytes); }
    var pistas = [];
    var us = Math.round(60000000 / P.bpm);
    pistas.push(chunk([].concat(texto(0x03, P.nombre), [0x00, 0xFF, 0x51, 0x03, (us >> 16) & 255, (us >> 8) & 255, us & 255],
      [0x00, 0xFF, 0x58, 0x04, 4, 2, 24, 8], [0x00, 0xFF, 0x2F, 0x00])));
    P.pistas.forEach(function (p, i) {
      var base = PISTAS_BASE[i], canal = base.instr === 'bateria' ? 9 : i - 1;
      var evs = [];
      P.arreglo.forEach(function (fila, sec) {
        if (!fila[i]) return;
        p.notas.forEach(function (n) {
          var nota = base.instr === 'bateria' ? GM_BATERIA[n.n] : n.n;
          var ini = Math.round((sec * L + n.i) * PPQ), fin = Math.round((sec * L + n.i + n.d) * PPQ);
          evs.push({ t: ini, o: 1, b: [0x90 | canal, nota, Math.max(1, n.v)] });
          evs.push({ t: fin, o: 0, b: [0x80 | canal, nota, 0] });
        });
      });
      evs.sort(function (a, b) { return a.t - b.t || a.o - b.o; });
      var bytes = texto(0x03, base.nombre);
      if (GM_PROGRAMA[base.instr] != null) bytes = bytes.concat([0x00, 0xC0 | canal, GM_PROGRAMA[base.instr]]);
      var ult = 0;
      evs.forEach(function (e) { bytes = bytes.concat(vlq(e.t - ult), e.b); ult = e.t; });
      bytes = bytes.concat([0x00, 0xFF, 0x2F, 0x00]);
      pistas.push(chunk(bytes));
    });
    var cab = [0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, pistas.length, (PPQ >> 8) & 255, PPQ & 255];
    var todo = cab; pistas.forEach(function (c) { todo = todo.concat(c); });
    return new Blob([new Uint8Array(todo)], { type: 'audio/midi' });
  }

  function descargar(blob, nombre) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function nombreArchivo(ext) {
    var base = (P.nombre || 'cancion').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-');
    return (base || 'cancion') + '.' + ext;
  }
  function totalNotas() { return P.pistas.reduce(function (a, p) { return a + p.notas.length; }, 0); }

  function exportarWav() {
    if (!totalNotas()) { avisar('Todavía no hay nada grabado.'); return; }
    var b = $q('[data-a="wav"]'); b.disabled = true; b.textContent = 'Creando WAV…';
    renderizar().then(function (buf) {
      descargar(wav(buf), nombreArchivo('wav'));
      emitir({ accion: 'export-wav' });
      avisar('Listo: ' + nombreArchivo('wav') + ' quedó en tu carpeta de Descargas.');
    }).catch(function (e) { console.error(e); avisar('No se pudo crear el WAV: ' + e.message); })
      .then(function () { b.disabled = false; b.textContent = 'Descargar WAV'; });
  }
  function exportarMidi() {
    if (!totalNotas()) { avisar('Todavía no hay nada grabado.'); return; }
    descargar(midiArchivo(), nombreArchivo('mid'));
    emitir({ accion: 'export-midi' });
    avisar('Listo: ' + nombreArchivo('mid') + ' quedó en tu carpeta de Descargas.');
  }
  function guardarArchivo() {
    descargar(new Blob([JSON.stringify(P, null, 1)], { type: 'application/json' }), nombreArchivo('mpk.json'));
    emitir({ accion: 'guardar-archivo' });
  }
  function abrirArchivo(file) {
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var d = JSON.parse(fr.result);
        if (!d.pistas || d.pistas.length !== 4) throw new Error('formato');
        parar(); guardarHistorial(); P = normalizar(d); guardar(); pintarTodo();
        avisar('Proyecto abierto.');
      } catch (e) { avisar('Ese archivo no es un proyecto de MPK Studio.'); }
    };
    fr.readAsText(file);
  }

  // ---------------- Guardado automático ----------------
  function normalizar(d) {
    var base = nuevoProyecto();
    for (var k in base) if (d[k] == null) d[k] = base[k];
    return d;
  }
  function cargar() {
    try { var d = JSON.parse(localStorage.getItem(CLAVE)); return d && d.pistas ? normalizar(d) : null; } catch (e) { return null; }
  }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(P, function (k, v) { return k === 'saltar' ? undefined : v; })); } catch (e) {}
  }
  var tGuardar;
  function guardarPronto() { clearTimeout(tGuardar); tGuardar = setTimeout(guardar, 400); }

  // ---------------- Eventos para el curso ----------------
  function emitir(e) {
    e.tipo = 'estudio';
    oyentes.forEach(function (fn) { try { fn(e); } catch (x) { console.error(x); } });
  }

  // ---------------- Interfaz ----------------
  var raiz = null;
  function $q(s) { return raiz.querySelector(s); }
  function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }

  function plantilla() {
    var filas = PISTAS_BASE.map(function (b, i) {
      return '<div class="pista" data-i="' + i + '" style="--color:' + b.color + '">' +
        '<div class="pista-ctl">' +
          '<button class="pista-nombre" data-a="sel" title="Seleccionar para tocar y grabar"><span class="punto"></span>' + b.nombre +
            '<small>' + (b.fuente === 'pads' ? 'pads' : 'teclas') + '</small></button>' +
          '<div class="pista-botones">' +
            '<button class="mini-b" data-a="mute" title="Silenciar">M</button>' +
            '<button class="mini-b" data-a="solo" title="Escuchar solo esta">S</button>' +
            '<button class="mini-b" data-a="borrar" title="Borrar todo lo grabado en esta pista">Borrar</button>' +
          '</div>' +
          '<label class="desliz">Vol <input type="range" min="0" max="1" step="0.01" data-a="vol"></label>' +
          '<label class="desliz">Brillo <input type="range" min="0" max="1" step="0.01" data-a="brillo"></label>' +
        '</div>' +
        '<div class="carril"><canvas></canvas><div class="cabezal"></div></div>' +
      '</div>';
    }).join('');
    var arreglo = '<div class="arreglo"><div class="arr-cab"><span></span>' +
      SECCIONES.map(function (s, j) { return '<span class="arr-sec" title="' + esc(s) + '">' + (j + 1) + '<small>' + esc(s) + '</small></span>'; }).join('') + '</div>' +
      PISTAS_BASE.map(function (b, i) {
        return '<div class="arr-fila" style="--color:' + b.color + '"><span class="arr-nombre">' + b.nombre + '</span>' +
          SECCIONES.map(function (_, j) { return '<button class="arr-celda" data-i="' + i + '" data-j="' + j + '" aria-label="' + b.nombre + ' en sección ' + (j + 1) + '"></button>'; }).join('') + '</div>';
      }).join('') + '</div>';

    return '<div class="estudio">' +
      '<div class="transporte">' +
        '<button class="btn t-btn" data-a="loop" title="Reproduce el bucle (barra espaciadora)">▶ Bucle</button>' +
        '<button class="btn t-btn" data-a="cancion" title="Reproduce la canción completa con el arreglo">▶ Canción</button>' +
        '<button class="btn t-btn" data-a="parar">■ Parar</button>' +
        '<button class="btn t-btn grabar" data-a="grabar" title="Graba en la pista seleccionada (tecla R)">● Grabar</button>' +
        '<span class="pos" data-v="pos">—</span>' +
        '<label class="campo">BPM <input type="number" min="60" max="180" data-a="bpm"></label>' +
        '<label class="campo">Bucle <select data-a="compases"><option value="1">1 compás</option><option value="2">2 compases</option><option value="4">4 compases</option><option value="8">8 compases</option></select></label>' +
        '<label class="chk"><input type="checkbox" data-a="metronomo"> Metrónomo</label>' +
        '<label class="chk"><input type="checkbox" data-a="cuantizar"> Cuantizar</label>' +
        '<button class="btn suave" data-a="deshacer" title="Deshace la última toma o borrado">↶ Deshacer</button>' +
      '</div>' +
      '<div class="pistas" data-v="pistas">' + filas + '</div>' +
      '<details class="seccion-samples" data-v="det-samples"><summary>Sonidos de los pads <small>usa tus propios samples</small></summary>' +
        '<div class="samples" data-v="samples">' + [0,1,2,3,4,5,6,7].map(function (k) {
          return '<div class="slot" data-pad="' + k + '"><span class="slot-num">Pad ' + (k + 1) + '</span>' +
            '<span class="slot-nombre" data-v="sn' + k + '"></span>' +
            '<div class="slot-botones"><button class="mini-b" data-a="probar">▶</button>' +
            '<label class="mini-b">Cargar<input type="file" accept="audio/*,.wav,.mp3,.aif,.aiff,.ogg,.m4a,.flac" data-a="sample" hidden></label>' +
            '<button class="mini-b" data-a="quitar-sample" title="Volver al sonido sintetizado">✕</button></div></div>';
        }).join('') + '</div>' +
        '<p class="nota-ayuda">Haz clic en <b>Cargar</b> o arrastra un archivo de audio (WAV, MP3, AIFF…) sobre un pad. Se guarda en este navegador. Lo que ya grabaste usa el nuevo sonido automáticamente, también al exportar.</p>' +
      '</details>' +
      '<details class="seccion-arreglo" data-v="det-arreglo"><summary>Arreglo de la canción <small>qué pistas suenan en cada parte</small></summary>' +
        arreglo +
        '<div class="arr-acciones"><button class="btn suave" data-a="sugerido">Arreglo sugerido</button><button class="btn suave" data-a="todo">Todo encendido</button>' +
        '<span class="nota-ayuda">Cada columna dura lo mismo que tu bucle. La canción completa dura <b data-v="dur"></b>.</span></div>' +
      '</details>' +
      '<div class="exportar">' +
        '<label class="campo nombre">Nombre <input type="text" maxlength="60" data-a="nombre"></label>' +
        '<button class="btn primario" data-a="wav">Descargar WAV</button>' +
        '<button class="btn" data-a="midi">Descargar MIDI</button>' +
        '<button class="btn suave" data-a="guardar">Guardar proyecto</button>' +
        '<label class="btn suave">Abrir proyecto<input type="file" accept=".json,application/json" data-a="abrir" hidden></label>' +
        '<button class="btn suave" data-a="nuevo">Empezar de cero</button>' +
      '</div>' +
      '<div class="estudio-aviso" data-v="aviso" hidden></div>' +
    '</div>';
  }

  function pintarTodo() {
    if (!raiz) return;
    $q('[data-a="bpm"]').value = P.bpm;
    $q('[data-a="compases"]').value = String(P.compases);
    $q('[data-a="metronomo"]').checked = P.metronomo;
    $q('[data-a="cuantizar"]').checked = P.cuantizar;
    $q('[data-a="nombre"]').value = P.nombre;
    pintarSeleccion(); pintarDeslizadores(); pintarBotonesPista(); pintarArreglo(); pintarCarriles(); pintarTransporte(); pintarSamples();
  }
  function pintarSamples() {
    if (!raiz) return;
    for (var k = 0; k < 8; k++) {
      var nom = MPK.samples && MPK.samples.nombre(k);
      var el = $q('[data-v="sn' + k + '"]');
      el.textContent = nom || MPK.motor.NOMBRES_BATERIA[k] + ' (sintetizado)';
      el.title = nom || '';
      el.parentNode.classList.toggle('propio', !!nom);
    }
  }
  function cargarSample(k, archivo) {
    if (!archivo) return;
    despertar();
    MPK.samples.cargar(k, archivo).then(function () {
      avisar('Pad ' + (k + 1) + ' ahora suena con "' + archivo.name + '".');
      MPK.motor.tocar(ctx, ganPista[0], 'bateria', k, 0.9, ctx.currentTime + 0.02, {});
      emitir({ accion: 'sample-cargado', pad: k });
    }).catch(function (e) { avisar(e.message); });
  }
  function pintarSeleccion() {
    raiz.querySelectorAll('.pista').forEach(function (f, i) { f.classList.toggle('sel', i === seleccion); });
  }
  function pintarDeslizadores() {
    if (!raiz) return;
    raiz.querySelectorAll('.pista').forEach(function (f, i) {
      f.querySelector('[data-a="vol"]').value = P.pistas[i].volumen;
      f.querySelector('[data-a="brillo"]').value = P.pistas[i].brillo;
    });
  }
  function pintarBotonesPista() {
    raiz.querySelectorAll('.pista').forEach(function (f, i) {
      f.querySelector('[data-a="mute"]').classList.toggle('on', P.pistas[i].mute);
      f.querySelector('[data-a="solo"]').classList.toggle('on', P.pistas[i].solo);
      f.classList.toggle('callada', gananciaEfectiva(P.pistas[i]) === 0);
    });
  }
  function pintarArreglo() {
    raiz.querySelectorAll('.arr-celda').forEach(function (c) {
      c.classList.toggle('on', !!P.arreglo[+c.dataset.j][+c.dataset.i]);
    });
    var seg = Math.round(duracionCancion() - 2.5);
    $q('[data-v="dur"]').textContent = Math.floor(seg / 60) + ':' + ('0' + seg % 60).slice(-2) + ' min';
  }
  function pintarTransporte() {
    if (!raiz) return;
    $q('[data-a="loop"]').classList.toggle('on', estado === 'loop');
    $q('[data-a="cancion"]').classList.toggle('on', estado === 'cancion');
    $q('[data-a="grabar"]').classList.toggle('on', grabando);
    raiz.classList.toggle('grabando', grabando);
    if (estado === 'parado') { $q('[data-v="pos"]').textContent = '—'; $q('[data-v="pistas"]').style.setProperty('--pos', 0); }
  }

  function pintarCarriles() { P.pistas.forEach(function (_, i) { pintarCarril(i); }); }
  function pintarCarril(i) {
    if (!raiz) return;
    var cv = raiz.querySelectorAll('.pista canvas')[i];
    var w = cv.clientWidth, h = cv.clientHeight, dpr = window.devicePixelRatio || 1;
    if (!w) return;
    cv.width = w * dpr; cv.height = h * dpr;
    var g = cv.getContext('2d'); g.scale(dpr, dpr);
    var L = largoLoop();
    g.clearRect(0, 0, w, h);
    for (var b = 0; b <= L * 4; b++) {                       // rejilla en semicorcheas
      g.fillStyle = b % 16 === 0 ? 'rgba(255,255,255,.28)' : b % 4 === 0 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.04)';
      g.fillRect(Math.round(b / (L * 4) * w), 0, 1, h);
    }
    var notas = P.pistas[i].notas, color = PISTAS_BASE[i].color;
    if (!notas.length) {
      g.fillStyle = 'rgba(255,255,255,.35)'; g.font = '12px system-ui'; g.textBaseline = 'middle';
      g.fillText(i === seleccion ? 'Pulsa Grabar y toca ' + (i === 0 ? 'los pads' : 'las teclas') : 'Vacía', 8, h / 2);
      return;
    }
    var min, max;
    if (i === 0) { min = 0; max = 7; }
    else {
      min = Math.min.apply(null, notas.map(function (n) { return n.n; })) - 1;
      max = Math.max.apply(null, notas.map(function (n) { return n.n; })) + 1;
      if (max - min < 12) { var c = (max + min) / 2; min = Math.floor(c - 6); max = min + 12; }
    }
    var alto = h / (max - min + 1);
    notas.forEach(function (n) {
      var x = n.i / L * w, ancho = Math.max(3, n.d / L * w - 1);
      var y = h - (n.n - min + 1) * alto;
      g.globalAlpha = 0.45 + 0.55 * n.v / 127;
      g.fillStyle = color;
      g.fillRect(x, y + 1, ancho, Math.max(2, alto - 2));
    });
    g.globalAlpha = 1;
  }

  function animar() {
    if (raiz && estado !== 'parado') {
      var b = beatOido();
      if (b != null) {
        var pos = $q('[data-v="pos"]');
        if (b < 0) { pos.textContent = 'Cuenta: ' + (Math.floor(b) + 5); $q('[data-v="pistas"]').style.setProperty('--pos', 0); }
        else {
          var L = largoLoop(), sec = Math.floor(b / L), local = b - sec * L;
          pos.textContent = (estado === 'cancion' ? 'Parte ' + (sec + 1) + ' · ' : '') + 'Compás ' + (Math.floor(local / 4) + 1) + ' · Tiempo ' + (Math.floor(local % 4) + 1);
          $q('[data-v="pistas"]').style.setProperty('--pos', (local / L).toFixed(4));
          raiz.querySelectorAll('.arr-sec').forEach(function (s, j) { s.classList.toggle('activa', estado === 'cancion' && j === sec); });
        }
      }
    }
    requestAnimationFrame(animar);
  }

  var tAviso;
  function avisar(t) {
    var a = $q('[data-v="aviso"]'); a.textContent = t; a.hidden = !t;
    clearTimeout(tAviso); tAviso = setTimeout(function () { a.hidden = true; }, 6000);
  }

  function seleccionar(i) {
    seleccion = i;
    if (PISTAS_BASE[i].fuente === 'teclas') ultimaTeclado = i;
    if (grabando) pendientes = {};
    if (raiz) { pintarSeleccion(); pintarCarriles(); }
    emitir({ accion: 'seleccionar', pista: P.pistas[i].id });
  }

  function enlazar() {
    raiz.addEventListener('click', function (e) {
      var t = e.target.closest('[data-a], .arr-celda'); if (!t) return;
      despertar();
      var fila = t.closest('.pista'), i = fila ? +fila.dataset.i : -1;
      if (t.classList.contains('arr-celda')) {
        var a = +t.dataset.i, j = +t.dataset.j;
        P.arreglo[j][a] = !P.arreglo[j][a]; guardar(); pintarArreglo();
        emitir({ accion: 'arreglo' }); return;
      }
      switch (t.dataset.a) {
        case 'loop': iniciar('loop', false); break;
        case 'cancion': iniciar('cancion', false); break;
        case 'parar': parar(); break;
        case 'grabar': alternarGrabar(); break;
        case 'deshacer': deshacer(); break;
        case 'probar': MPK.motor.tocar(ctx, ganPista[0], 'bateria', +t.closest('.slot').dataset.pad, 0.9, ctx.currentTime + 0.01, {}); break;
        case 'quitar-sample': MPK.samples.quitar(+t.closest('.slot').dataset.pad); break;
        case 'sel': seleccionar(i); break;
        case 'mute': P.pistas[i].mute = !P.pistas[i].mute; aplicarVolumenes(); pintarBotonesPista(); guardar(); emitir({ accion: 'mute', pista: P.pistas[i].id }); break;
        case 'solo': P.pistas[i].solo = !P.pistas[i].solo; aplicarVolumenes(); pintarBotonesPista(); guardar(); emitir({ accion: 'solo', pista: P.pistas[i].id, on: P.pistas[i].solo }); break;
        case 'borrar':
          if (!P.pistas[i].notas.length) break;
          guardarHistorial(); P.pistas[i].notas = []; guardar(); pintarCarril(i);
          avisar('Borraste la pista ' + PISTAS_BASE[i].nombre + '. Puedes recuperarla con Deshacer.');
          emitir({ accion: 'borrar', pista: P.pistas[i].id }); break;
        case 'sugerido': P.arreglo = ARREGLO_SUGERIDO.map(function (f) { return f.map(Boolean); }); guardar(); pintarArreglo(); emitir({ accion: 'arreglo' }); break;
        case 'todo': P.arreglo = SECCIONES.map(function () { return [true, true, true, true]; }); guardar(); pintarArreglo(); emitir({ accion: 'arreglo' }); break;
        case 'wav': exportarWav(); break;
        case 'midi': exportarMidi(); break;
        case 'guardar': guardarArchivo(); break;
        case 'nuevo':
          if (!confirmarNuevo()) break;
          parar(); guardarHistorial(); P = nuevoProyecto(); guardar(); pintarTodo(); avisar('Proyecto nuevo. Deshacer recupera las notas anteriores.'); break;
      }
    });
    raiz.addEventListener('input', function (e) {
      var t = e.target, fila = t.closest('.pista'), i = fila ? +fila.dataset.i : -1;
      if (t.dataset.a === 'vol') { P.pistas[i].volumen = +t.value; aplicarVolumenes(); pintarBotonesPista(); emitir({ accion: 'volumen', pista: P.pistas[i].id, valor: +t.value }); }
      if (t.dataset.a === 'brillo') { P.pistas[i].brillo = +t.value; emitir({ accion: 'brillo', pista: P.pistas[i].id }); }
      if (t.dataset.a === 'nombre') P.nombre = t.value || 'Mi canción';
      guardarPronto();
    });
    raiz.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.a === 'bpm') {
        var v = Math.max(60, Math.min(180, Math.round(+t.value) || 124));
        t.value = v; var b = beatOido();
        P.bpm = v;
        if (estado !== 'parado' && b != null) { tInicio = ctx.currentTime - latencia() - b * spb(); cursor = (ctx.currentTime + 0.01 - tInicio) / spb(); }
        pintarArreglo(); emitir({ accion: 'bpm', valor: v });
      }
      if (t.dataset.a === 'compases') {
        var nuevo = +t.value;
        var fuera = P.pistas.some(function (p) { return p.notas.some(function (n) { return n.i >= nuevo * 4; }); });
        if (fuera && !window.confirm('Al acortar el bucle se pierden las notas que quedan fuera. ¿Seguir? (Deshacer las recupera)')) { t.value = String(P.compases); return; }
        guardarHistorial();
        P.compases = nuevo;
        P.pistas.forEach(function (p) { p.notas = p.notas.filter(function (n) { return n.i < nuevo * 4; }); });
        if (estado !== 'parado') parar();
        pintarCarriles(); pintarArreglo(); emitir({ accion: 'compases', valor: nuevo });
      }
      if (t.dataset.a === 'metronomo') P.metronomo = t.checked;
      if (t.dataset.a === 'cuantizar') { P.cuantizar = t.checked; emitir({ accion: 'cuantizar', on: t.checked }); }
      if (t.dataset.a === 'sample') { cargarSample(+t.closest('.slot').dataset.pad, t.files[0]); t.value = ''; return; }
      if (t.dataset.a === 'abrir' && t.files[0]) { abrirArchivo(t.files[0]); t.value = ''; }
      guardar();
    });
    // arrastrar y soltar archivos de audio sobre un pad
    raiz.addEventListener('dragover', function (e) { var sl = e.target.closest('.slot'); if (sl) { e.preventDefault(); sl.classList.add('arrastre'); } });
    raiz.addEventListener('dragleave', function (e) { var sl = e.target.closest('.slot'); if (sl) sl.classList.remove('arrastre'); });
    raiz.addEventListener('drop', function (e) {
      var sl = e.target.closest('.slot'); if (!sl) return;
      e.preventDefault(); sl.classList.remove('arrastre');
      cargarSample(+sl.dataset.pad, e.dataTransfer.files[0]);
    });
    if (MPK.samples) MPK.samples.alCambiar(pintarSamples);
    window.addEventListener('resize', function () { clearTimeout(enlazar._t); enlazar._t = setTimeout(pintarCarriles, 100); });
  }

  function confirmarNuevo() { return !totalNotas() || window.confirm('¿Empezar una canción nueva? Lo grabado se puede recuperar con Deshacer mientras no cierres la página.'); }

  MPK.estudio = {
    crear: function (contenedor) {
      contenedor.innerHTML = plantilla();
      raiz = contenedor.firstChild;
      enlazar(); pintarTodo();
      requestAnimationFrame(animar);
    },
    refrescar: function () { pintarCarriles(); },
    midi: midi,
    on: function (fn) { oyentes.push(fn); },
    proyecto: function () { return P; },
    pistas: PISTAS_BASE,
    beatActual: beatOido,
    estado: function () { return { modo: estado, grabando: grabando, seleccion: PISTAS_BASE[seleccion].id }; },
    seleccionar: function (id) { var i = PISTAS_BASE.map(function (p) { return p.id; }).indexOf(id); if (i >= 0) seleccionar(i); },
    despertar: despertar,
    sonidoListo: function () { return !!ctx && ctx.state === 'running'; },
    // atajos de teclado del computador
    teclaComputador: function (e) {
      if (e.code === 'Space') { e.preventDefault(); despertar(); if (estado === 'parado') iniciar('loop', false); else parar(); return true; }
      if (e.key === 'r' || e.key === 'R') { alternarGrabar(); return true; }
      return false;
    },
    abrirSamples: function () { if (raiz) $q('[data-v="det-samples"]').open = true; },
    abrirArreglo: function () { if (raiz) $q('[data-v="det-arreglo"]').open = true; }
  };
})(window.MPK);
