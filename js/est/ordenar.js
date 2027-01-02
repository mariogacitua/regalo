/*
 * est/ordenar.js
 * Ordena los samples por tipo mirando su nombre ("31_Clap_10.wav" → Claps) y, si el nombre
 * no dice nada, la carpeta donde estaban ("Kicks/01.wav" → Kicks).
 * También lee carpetas completas: las del botón "Importar carpeta" y las que se arrastran.
 */
window.EST = window.EST || {};

(function (E) {
  'use strict';

  E.GRUPOS_SONIDO = [
    { id: 'kicks', nombre: 'Kicks', icono: '🥁' },
    { id: 'claps', nombre: 'Claps y snares', icono: '👏' },
    { id: 'hats', nombre: 'Hats', icono: '🎩' },
    { id: 'platos', nombre: 'Platos', icono: '💿' },
    { id: 'percusion', nombre: 'Percusión', icono: '🪘' },
    { id: 'loops', nombre: 'Loops de batería', icono: '🔁' },
    { id: 'bajos', nombre: 'Bajos', icono: '🔊' },
    { id: 'sintes', nombre: 'Sintes y melodías', icono: '🎹' },
    { id: 'voces', nombre: 'Voces', icono: '🗣' },
    { id: 'efectos', nombre: 'Efectos', icono: '✨' },
    { id: 'otros', nombre: 'Otros', icono: '📁' },
    { id: 'grabaciones', nombre: 'Mis grabaciones', icono: '🎤' }
  ];

  // Se prueban en este orden: gana la primera que aparezca. Palabras completas, en minúsculas.
  var REGLAS = [
    ['efectos', 'fx sfx fxlp impact impacts riser risers rise uplifter uplifters downlifter downlifters sweep sweeps whoosh swoosh transition transitions buildup phazeup explosion boom laser zap efecto efectos'],
    ['kicks', 'kick kicks kik kck kickdrum bassdrum bd bombo bombos'],
    ['claps', 'clap claps clp clpsnr snare snares snr sd rim rims rimshot rimshots snap snaps cp caja cajas palmas'],
    ['hats', 'hat hats hihat hihats hh ohh chh oh ch openhat closedhat'],
    ['platos', 'ride rides crash crashes cymbal cymbals cym plato platos splash'],
    ['voces', 'vocal vocals vox voice voices voz voces choir acapella spoken'],
    ['percusion', 'perc percs percussion percusion tom toms conga congas bongo bongos shaker shakers shk tamb tambourine cowbell clave claves tabla djembe woodblock triangle maraca cabasa'],
    ['bajos', 'bass basses bassline bs sub subs 808 reese bajo bajos'],
    ['sintes', 'synth synths syn lead leads ld pad pads chord chords stab stabs pluck plucks arp arps arpeggio organ piano rhodes keys melody melodic melodia acorde acordes strings string brass bell bells guitar sequence seq drone drones atmos atmosphere'],
    ['loops', 'drum drums beat beats top tops fill fills break breaks groove bateria'],
    ['efectos', 'noise reverse reversed rev foley texture textures ambience ambient vinyl glitch hit hits']
  ].map(function (r) {
    var s = {}; r[1].split(' ').forEach(function (w) { s[w] = 1; });
    return { id: r[0], palabras: s };
  });
  var BATERIA = { kicks: 1, claps: 1, hats: 1, platos: 1, percusion: 1 };
  var LOOP = { loop: 1, loops: 1, lp: 1 };

  // "FHP_HiHat05" → ['fhp', 'hi', 'hat', 'hihat']
  function palabras(t) {
    var l = String(t).normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().match(/808|[a-z]+/g) || [];
    return l.concat(l.slice(1).map(function (p, i) { return l[i] + p; }));
  }
  function porTexto(t) {
    var l = palabras(t);
    var regla = REGLAS.filter(function (r) { return l.some(function (p) { return r.palabras[p] === 1; }); })[0];
    var loop = l.some(function (p) { return LOOP[p] === 1; });
    if (loop && (!regla || BATERIA[regla.id])) return 'loops';
    return regla ? regla.id : null;
  }

  // ruta: "Pack/Drums/Kicks/01.wav" (o solo el nombre)
  E.clasificarSonido = function (ruta) {
    var partes = String(ruta).split('/'), nombre = partes.pop().replace(/\.[a-z0-9]{2,4}$/i, '');
    var g = porTexto(nombre);
    for (var i = partes.length - 1; i >= 0 && !g; i--) {
      // El nombre del pack ("Melodic Techno Template…") no dice qué es cada archivo; una carpeta "Kicks" sí
      if (i === 0 && partes[0].trim().split(/\s+/).length > 3) break;
      g = porTexto(partes[i]);
    }
    return g || 'otros';
  };
  E.grupoDeSonido = function (info) {
    return info.grupo || (info.origen === 'grabacion' ? 'grabaciones' : E.clasificarSonido(info.nombre));
  };
  // [{ id, nombre, icono, sonidos }] sin los grupos vacíos
  E.agruparSonidos = function (lista) {
    return E.GRUPOS_SONIDO.map(function (g) {
      return { id: g.id, nombre: g.nombre, icono: g.icono, sonidos: lista.filter(function (x) { return E.grupoDeSonido(x) === g.id; })
        .sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es', { numeric: true }); }) };
    }).filter(function (g) { return g.sonidos.length; });
  };

  // ---------- Carpetas ----------
  // Ableton deja un ".asd" por sample y Mac unos "._algo.wav" que no son audio
  E.esAudio = function (f) { return !/^\./.test(f.name) && /\.(wav|wave|mp3|ogg|oga|opus|m4a|aac|flac|aif|aiff|webm)$/i.test(f.name); };

  // Archivos soltados con el mouse, entrando en las carpetas. Hay que llamarla dentro del evento "drop".
  // Devuelve [{ archivo, ruta }]
  E.archivosSoltados = function (dt) {
    var entradas = Array.prototype.map.call(dt.items || [], function (it) {
      return it.kind === 'file' ? { e: it.webkitGetAsEntry && it.webkitGetAsEntry(), f: it.getAsFile() } : null;
    }).filter(Boolean);
    function hijos(lector, acum) {   // readEntries entrega de a 100
      return new Promise(function (ok, mal) { lector.readEntries(ok, mal); }).then(function (l) {
        return l.length ? hijos(lector, acum.concat(l)) : acum;
      });
    }
    function recorrer(e) {
      if (e.isFile) {
        return new Promise(function (ok, mal) { e.file(ok, mal); }).then(function (f) { return [{ archivo: f, ruta: e.fullPath.replace(/^\//, '') }]; });
      }
      return hijos(e.createReader(), []).then(function (l) { return Promise.all(l.map(recorrer)); }).then(function (r) { return [].concat.apply([], r); });
    }
    return Promise.all(entradas.map(function (x) {
      return x.e && x.e.isDirectory ? recorrer(x.e) : [{ archivo: x.f, ruta: x.f.name }];
    })).then(function (r) { return [].concat.apply([], r); });
  };
})(window.EST);
