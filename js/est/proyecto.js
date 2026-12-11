/*
 * est/proyecto.js
 * El proyecto (tu canción): pistas, clips, notas, mezcla. Guardado automático,
 * deshacer/rehacer, plantillas para empezar y "traer la canción del curso".
 *
 * Modelo (todas las posiciones en tiempos; 4 tiempos = 1 compás):
 *   pista = { id, nombre, tipo:'midi'|'audio', color, instr, volumen, pan, mute, solo,
 *             filtro (-1..1), envRev, envEco, efectos:[], clips:[] }
 *   clip MIDI  = { id, inicio, largo, notas:[{ n, v, i, d }] }       (i relativo al clip)
 *   clip audio = { id, inicio, audio, offset (s), dur (s), ganancia }
 */
window.EST = window.EST || {};

(function (E) {
  'use strict';

  var CLAVE_ULTIMO = 'mpk-estudio.ultimo';
  var P = null;
  var pasado = [], futuro = [];
  var tGuardar = null;

  function base(nombre) {
    var ahora = Date.now();
    return {
      formato: 'mpk-estudio', version: 1, id: E.uid(), nombre: nombre || 'Canción nueva',
      bpm: 124, metronomo: true, precuenta: true, cuantizar: 0.25,
      ciclo: { on: false, ini: 0, fin: 16 },
      master: { volumen: 0.85, efectos: [], reverb: { tamano: 2.6, brillo: 0.5 }, eco: { tiempo: 0.75, repet: 0.4 } },
      pistas: [], creado: ahora, modificado: ahora
    };
  }

  function nuevaPista(p, datos) {
    var usados = p ? p.pistas.map(function (x) { return x.color; }) : [];
    var color = E.COLORES.filter(function (c) { return usados.indexOf(c) < 0; })[0] || E.COLORES[(p ? p.pistas.length : 0) % E.COLORES.length];
    var t = {
      id: E.uid(), nombre: 'Pista', tipo: 'midi', color: color, instr: null,
      volumen: 0.8, pan: 0, mute: false, solo: false, filtro: 0, envRev: 0, envEco: 0, efectos: [], clips: []
    };
    for (var k in datos) t[k] = datos[k];
    return t;
  }
  E.crearPista = nuevaPista;

  function clipMidi(inicio, largo, notas) { return { id: E.uid(), inicio: inicio, largo: largo, notas: notas || [] }; }
  E.clipMidi = clipMidi;

  // ---------- Plantillas ----------
  function beat(tipo) {
    var n = [];
    for (var c = 0; c < 4; c++) {
      var b = c * 4;
      if (tipo === 'hiphop') {
        n.push({ n: 0, v: 115, i: b, d: 0.25 }, { n: 0, v: 90, i: b + 1.5, d: 0.25 }, { n: 0, v: 100, i: b + 2.75, d: 0.25 });
        n.push({ n: 1, v: 110, i: b + 1, d: 0.25 }, { n: 1, v: 110, i: b + 3, d: 0.25 });
        for (var h = 0; h < 8; h++) n.push({ n: 2, v: h % 2 ? 70 : 95, i: b + h / 2, d: 0.25 });
      } else {
        for (var k = 0; k < 4; k++) {
          n.push({ n: 0, v: 118, i: b + k, d: 0.25 });
          n.push({ n: tipo === 'house' ? 3 : 2, v: tipo === 'house' ? 80 : 88, i: b + k + 0.5, d: 0.25 });
          if (tipo === 'house') n.push({ n: 4, v: 60, i: b + k + 0.25, d: 0.25 }, { n: 4, v: 55, i: b + k + 0.75, d: 0.25 });
        }
        n.push({ n: 1, v: 105, i: b + 1, d: 0.25 }, { n: 1, v: 105, i: b + 3, d: 0.25 });
      }
    }
    return n;
  }

  E.PLANTILLAS = [
    { id: 'techno', nombre: 'Techno', desc: '124 BPM, con un beat de cuatro en el piso listo para tocar encima.', icono: '🔊' },
    { id: 'house', nombre: 'House', desc: '122 BPM, beat con shaker, piano eléctrico y pad.', icono: '🌴' },
    { id: 'hiphop', nombre: 'Hip hop', desc: '90 BPM, kick 808 y caja. Relajado.', icono: '🎧' },
    { id: 'vacio', nombre: 'En blanco', desc: 'Una batería y un teclado vacíos. Tú decides todo.', icono: '✨' }
  ];

  function desdePlantilla(id) {
    var p = base(), add = function (d) { var t = nuevaPista(p, d); p.pistas.push(t); return t; };
    if (id === 'vacio') {
      p.nombre = 'Idea nueva';
      add({ nombre: 'Batería', instr: E.nuevoKit('techno') });
      add({ nombre: 'Teclado', instr: E.nuevoSinte('ep') });
      return p;
    }
    var cfg = {
      techno: { bpm: 124, kit: 'techno', bajo: 'bajo-curso', acordes: 'stab', melodia: 'lead', nombre: 'Mi techno' },
      house: { bpm: 122, kit: 'house', bajo: 'bajo-pluck', acordes: 'ep', melodia: 'pad', nombre: 'Mi house' },
      hiphop: { bpm: 90, kit: '808', bajo: 'sub', acordes: 'ep', melodia: 'pluck', nombre: 'Mi beat' }
    }[id] || {};
    p.nombre = cfg.nombre; p.bpm = cfg.bpm;
    var bat = add({ nombre: 'Batería', instr: E.nuevoKit(cfg.kit) });
    var c = clipMidi(0, 16, beat(id)); c.nombre = 'Beat';
    bat.clips.push(c);
    add({ nombre: 'Bajo', instr: E.nuevoSinte(cfg.bajo) });
    add({ nombre: 'Acordes', instr: E.nuevoSinte(cfg.acordes), envRev: 0.25 });
    add({ nombre: id === 'house' ? 'Atmósfera' : 'Melodía', instr: E.nuevoSinte(cfg.melodia), envEco: 0.2, envRev: 0.2 });
    p.ciclo = { on: true, ini: 0, fin: 16 };
    return p;
  }

  // ---------- Traer la canción del curso ----------
  function cancionCurso() {
    try {
      var d = JSON.parse(localStorage.getItem('mpk-studio.proyecto.v1'));
      if (!d || !d.pistas || d.pistas.length !== 4) return null;
      var notas = d.pistas.reduce(function (a, x) { return a + (x.notas ? x.notas.length : 0); }, 0);
      return notas ? d : null;
    } catch (e) { return null; }
  }
  E.hayCancionCurso = function () { return !!cancionCurso(); };

  function desdeCurso(dato) {
    var d = dato || cancionCurso();
    if (!d) return null;
    var p = base(d.nombre || 'Mi primera canción');
    p.bpm = d.bpm || 124;
    var L = (d.compases || 4) * 4;
    var defs = [
      { nombre: 'Batería', instr: E.nuevoKit('techno') },
      { nombre: 'Bajo', instr: E.nuevoSinte('bajo-curso') },
      { nombre: 'Acordes', instr: E.nuevoSinte('acordes-curso') },
      { nombre: 'Melodía', instr: E.nuevoSinte('melodia-curso') }
    ];
    d.pistas.forEach(function (cp, i) {
      var t = nuevaPista(p, defs[i]);
      t.volumen = cp.volumen != null ? cp.volumen : 0.8;
      t.mute = !!cp.mute; t.solo = !!cp.solo;
      if (t.instr.tipo === 'sinte' && cp.brillo != null) t.instr.p.corte = cp.brillo;
      var arreglo = d.arreglo || [[true, true, true, true]];
      arreglo.forEach(function (fila, j) {
        if (!fila[i] || !cp.notas || !cp.notas.length) return;
        var c = clipMidi(j * L, L, cp.notas.map(function (n) { return { n: n.n, v: n.v, i: n.i, d: n.d }; }));
        t.clips.push(c);
      });
      p.pistas.push(t);
    });
    return p;
  }

  // Samples que cargaste en los pads del curso (otra base de datos del navegador)
  function samplesCurso() {
    return new Promise(function (ok) {
      if (!window.indexedDB) return ok([]);
      var r;
      try { r = indexedDB.open('mpk-studio'); } catch (e) { return ok([]); }
      r.onupgradeneeded = function () { try { r.transaction.abort(); } catch (e) {} };
      r.onerror = function () { ok([]); };
      r.onsuccess = function () {
        var db = r.result;
        if (!db.objectStoreNames.contains('samples')) { db.close(); return ok([]); }
        var res = [], tx = db.transaction('samples', 'readonly'), st = tx.objectStore('samples');
        var cur = st.openCursor();
        cur.onsuccess = function () {
          var c = cur.result;
          if (c) { if (c.value && c.value.datos) res.push({ pad: +c.key, nombre: c.value.nombre, datos: c.value.datos }); c.continue(); }
        };
        tx.oncomplete = function () { db.close(); ok(res); };
        tx.onerror = function () { db.close(); ok(res); };
      };
    });
  }
  E.samplesCurso = samplesCurso;

  // ---------- Estado actual ----------
  function emitirCambio(tipo) { if (P) { P.modificado = Date.now(); if (P._temporal) { delete P._temporal; recordar(); } } guardarPronto(); E.emit('cambio', { tipo: tipo || 'general' }); }

  function guardarPronto() { clearTimeout(tGuardar); tGuardar = setTimeout(guardarYa, 700); }
  function limpio(p) { return JSON.parse(JSON.stringify(p, function (k, v) { return k.charAt(0) === '_' ? undefined : v; })); }
  function guardarYa() {
    clearTimeout(tGuardar);
    if (!P || P._temporal) return Promise.resolve();
    recordar();
    return E.bd.put('proyectos', P.id, limpio(P)).then(function () { E.emit('guardado'); })
      .catch(function (e) { console.warn('No se pudo guardar', e); E.emit('aviso', { texto: 'No se pudo guardar en el navegador. Usa "Guardar archivo" para no perder tu trabajo.', tipo: 'error' }); });
  }

  function normalizar(d) {
    var b = base();
    for (var k in b) if (d[k] == null) d[k] = b[k];
    for (k in b.master) if (d.master[k] == null) d.master[k] = b.master[k];
    d.pistas.forEach(function (t) {
      var bt = nuevaPista(null, {});
      for (var j in bt) if (t[j] == null && j !== 'id' && j !== 'color') t[j] = bt[j];
      if (!t.id) t.id = E.uid();
      if (!t.color) t.color = E.COLORES[0];
      t.clips.forEach(function (c) { if (!c.id) c.id = E.uid(); });
    });
    return d;
  }

  function recordar() { if (P && !P._temporal) { try { localStorage.setItem(CLAVE_ULTIMO, P.id); } catch (e) {} } }

  function usar(p, conservarHistorial) {
    P = normalizar(p);
    if (!conservarHistorial) { pasado = []; futuro = []; }
    recordar();
    E.emit('proyecto', P);
    E.emit('cambio', { tipo: 'proyecto' });
  }

  E.proyecto = {
    actual: function () { return P; },
    usar: usar,
    plantilla: function (id) {
      var p = id === 'curso' ? desdeCurso() : desdePlantilla(id);
      if (!p) return null;
      usar(p); guardarYa();
      return p;
    },
    // Para mostrar algo detrás de la bienvenida sin crear un proyecto guardado
    plantillaSinGuardar: function (id) { var p = desdePlantilla(id || 'techno'); p._temporal = true; usar(p); return p; },
    abrirUltimo: function () {
      var id = null;
      try { id = localStorage.getItem(CLAVE_ULTIMO); } catch (e) {}
      if (!id) return Promise.resolve(null);
      return E.bd.get('proyectos', id).then(function (p) { if (p) usar(p); return p || null; }).catch(function () { return null; });
    },
    abrir: function (id) {
      return guardarYa().then(function () { return E.bd.get('proyectos', id); }).then(function (p) { if (p) usar(p); return p; });
    },
    lista: function () {
      return E.bd.todos('proyectos').then(function (l) {
        return l.sort(function (a, b) { return (b.modificado || 0) - (a.modificado || 0); });
      });
    },
    borrar: function (id) { return E.bd.del('proyectos', id); },
    duplicar: function () {
      var c = E.copia(limpio(P)); c.id = E.uid(); c.nombre = P.nombre + ' (copia)'; c.creado = c.modificado = Date.now();
      return guardarYa().then(function () { usar(c); return guardarYa(); });
    },
    guardarYa: guardarYa,
    limpio: function () { return limpio(P); },

    // Cambios que se pueden deshacer
    editar: function (fn, tipo) {
      pasado.push(JSON.stringify(limpio(P)));
      if (pasado.length > 80) pasado.shift();
      futuro = [];
      fn(P);
      emitirCambio(tipo);
    },
    // Cambios sin historial (perillas, volumen, parámetros)
    tocar: function (tipo) { emitirCambio(tipo); },
    puntoDeHistorial: function () {
      pasado.push(JSON.stringify(limpio(P))); if (pasado.length > 80) pasado.shift(); futuro = [];
    },
    deshacer: function () {
      if (!pasado.length) return false;
      futuro.push(JSON.stringify(limpio(P)));
      usar(JSON.parse(pasado.pop()), true); guardarPronto();
      return true;
    },
    rehacer: function () {
      if (!futuro.length) return false;
      pasado.push(JSON.stringify(limpio(P)));
      usar(JSON.parse(futuro.pop()), true); guardarPronto();
      return true;
    },
    puedeDeshacer: function () { return pasado.length > 0; },
    puedeRehacer: function () { return futuro.length > 0; },

    pista: function (id) { return P && P.pistas.filter(function (t) { return t.id === id; })[0]; },
    indice: function (id) { return P ? P.pistas.map(function (t) { return t.id; }).indexOf(id) : -1; },
    buscarClip: function (id) {
      for (var i = 0; P && i < P.pistas.length; i++) {
        var c = P.pistas[i].clips.filter(function (x) { return x.id === id; })[0];
        if (c) return { pista: P.pistas[i], clip: c };
      }
      return null;
    },
    // Largo del clip en tiempos (los de audio dependen del BPM)
    largo: function (c) { return c.audio ? c.dur * P.bpm / 60 : c.largo; },
    // Dónde termina la música (en tiempos)
    fin: function () {
      var f = 0;
      P.pistas.forEach(function (t) { t.clips.forEach(function (c) { f = Math.max(f, c.inicio + E.proyecto.largo(c)); }); });
      return f;
    },
    nuevaPista: function (datos) { return nuevaPista(P, datos); },
    // Texto que se escribe en el archivo para mover el proyecto a otro computador
    aArchivo: function () {
      var p = limpio(P), ids = {};
      p.pistas.forEach(function (t) {
        t.clips.forEach(function (c) { if (c.audio) ids[c.audio] = 1; });
        if (t.instr && t.instr.tipo === 'bateria') t.instr.pads.forEach(function (pd) { if (pd.sample) ids[pd.sample] = 1; });
        if (t.instr && t.instr.tipo === 'sampler' && t.instr.sample) ids[t.instr.sample] = 1;
      });
      return Promise.all(Object.keys(ids).map(function (id) {
        return Promise.all([E.bd.get('audios', id), E.bd.get('audiosInfo', id)]).then(function (r) {
          if (!r[0]) return null;
          return { id: id, nombre: r[1] ? r[1].nombre : 'audio', origen: r[1] ? r[1].origen : 'archivo', sr: r[0].sr,
            canales: r[0].canales.map(function (c) { return E.bytesABase64(new Uint8Array(c.buffer, c.byteOffset, c.byteLength)); }) };
        });
      })).then(function (audios) {
        return JSON.stringify({ formato: 'mpk-estudio-archivo', version: 1, proyecto: p, audios: audios.filter(Boolean) });
      });
    },
    desdeArchivo: function (texto) {
      var d = JSON.parse(texto), p;
      if (d.formato === 'mpk-estudio-archivo') p = d.proyecto;
      else if (d.formato === 'mpk-estudio') p = d;
      else if (d.pistas && d.pistas.length === 4 && d.arreglo) p = desdeCurso(d);   // proyecto .mpk.json del curso
      if (!p || !p.pistas) throw new Error('formato');
      var audios = d.audios || [];
      return Promise.all(audios.map(function (a) {
        var canales = a.canales.map(function (b64) { var u8 = E.base64ABytes(b64); return new Int16Array(u8.buffer, 0, u8.length >> 1); });
        return E.biblioteca.guardarCanales(canales, a.sr, a.nombre, a.origen, a.id);
      })).then(function () {
        p.id = E.uid(); p.modificado = Date.now();
        usar(p); return guardarYa();
      });
    }
  };
})(window.EST);
