/*
 * est/biblioteca.js
 * "Mis sonidos": tus samples importados y tus grabaciones de audio.
 * Se guardan en este navegador y los usan los pads, el sampler y las pistas de audio.
 */
window.EST = window.EST || {};

(function (E) {
  'use strict';

  var infos = null;           // cache de la lista
  var buffers = {};           // id -> AudioBuffer
  var cargando = {};

  function crearBuffer(canales, sr) {
    var f = canales.map(function (c) { return c instanceof Float32Array ? c : E.aFloat32(c); });
    var b = new AudioBuffer({ length: Math.max(1, f[0].length), numberOfChannels: f.length, sampleRate: sr });
    f.forEach(function (d, i) { b.copyToChannel(d, i); });
    return b;
  }

  var decodificador = null;
  function decodificar(ab) {
    if (!decodificador) decodificador = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 44100, 44100);
    return new Promise(function (ok, mal) {
      var p = decodificador.decodeAudioData(ab.slice(0), ok, mal);
      if (p && p.then) p.then(ok, mal);
    });
  }
  E.decodificar = decodificar;

  function contar(origen) {
    return (infos || []).filter(function (x) { return x.origen === origen; }).length;
  }

  E.biblioteca = {
    lista: function () {
      if (infos) return Promise.resolve(infos);
      return E.bd.todos('audiosInfo').then(function (l) {
        infos = l.sort(function (a, b) { return (b.creado || 0) - (a.creado || 0); });
        return infos;
      });
    },
    info: function (id) { return (infos || []).filter(function (x) { return x.id === id; })[0] || null; },
    nombre: function (id) { var i = E.biblioteca.info(id); return i ? i.nombre : 'audio'; },

    guardarCanales: function (canales, sr, nombre, origen, id) {
      id = id || E.uid();
      var i16 = canales.map(function (c) { return c instanceof Int16Array ? c : E.aInt16(c); });
      var info = { id: id, nombre: nombre || 'Sonido', origen: origen || 'archivo', creado: Date.now(),
        dur: i16[0].length / sr, picos: E.picos(i16, 600) };
      buffers[id] = crearBuffer(i16, sr);
      return E.biblioteca.lista().then(function () {
        return Promise.all([E.bd.put('audios', id, { sr: sr, canales: i16 }), E.bd.put('audiosInfo', id, info)]);
      }).then(function () {
        infos = infos.filter(function (x) { return x.id !== id; });
        infos.unshift(info);
        E.emit('biblioteca');
        return id;
      });
    },

    importar: function (archivo) {
      if (archivo.size > 80 * 1024 * 1024) return Promise.reject(new Error('"' + archivo.name + '" pesa más de 80 MB. Usa un archivo más corto.'));
      return archivo.arrayBuffer().then(decodificar).then(function (buf) {
        if (buf.duration > 15 * 60) throw new Error('"' + archivo.name + '" dura más de 15 minutos.');
        var canales = [];
        for (var c = 0; c < Math.min(2, buf.numberOfChannels); c++) canales.push(buf.getChannelData(c));
        var nombre = archivo.name.replace(/\.[^.]+$/, '');
        return E.biblioteca.guardarCanales(canales, buf.sampleRate, nombre, 'archivo');
      }, function (e) {
        if (e && /pesa|dura/.test(e.message)) throw e;
        throw new Error('No se pudo leer "' + archivo.name + '". Prueba con WAV o MP3.');
      });
    },

    // Desde bytes (por ejemplo, los samples del curso)
    importarBytes: function (ab, nombre) {
      return decodificar(ab).then(function (buf) {
        var canales = [];
        for (var c = 0; c < Math.min(2, buf.numberOfChannels); c++) canales.push(buf.getChannelData(c));
        return E.biblioteca.guardarCanales(canales, buf.sampleRate, (nombre || 'Sample').replace(/\.[^.]+$/, ''), 'archivo');
      });
    },

    renombrar: function (id, nombre) {
      var i = E.biblioteca.info(id); if (!i) return Promise.resolve();
      i.nombre = nombre;
      return E.bd.put('audiosInfo', id, i).then(function () { E.emit('biblioteca'); });
    },
    borrar: function (id) {
      delete buffers[id];
      infos = (infos || []).filter(function (x) { return x.id !== id; });
      return Promise.all([E.bd.del('audios', id), E.bd.del('audiosInfo', id)]).then(function () { E.emit('biblioteca'); });
    },
    siguienteNombreGrabacion: function () { return 'Grabación ' + (contar('grabacion') + 1); }
  };

  // ---------- Buffers para tocar ----------
  E.audio = E.audio || {};
  E.audio.buffer = function (id) { return buffers[id] || null; };
  E.audio.cargar = function (id) {
    if (buffers[id]) return Promise.resolve(buffers[id]);
    if (cargando[id]) return cargando[id];
    cargando[id] = E.bd.get('audios', id).then(function (r) {
      delete cargando[id];
      if (!r) return null;
      buffers[id] = crearBuffer(r.canales, r.sr);
      return buffers[id];
    }).catch(function () { delete cargando[id]; return null; });
    return cargando[id];
  };
  E.audio.idsUsados = function (P) {
    var ids = {};
    P.pistas.forEach(function (t) {
      t.clips.forEach(function (c) { if (c.audio) ids[c.audio] = 1; });
      if (t.instr && t.instr.tipo === 'bateria') t.instr.pads.forEach(function (pd) { if (pd.sample) ids[pd.sample] = 1; });
      if (t.instr && t.instr.tipo === 'sampler' && t.instr.sample) ids[t.instr.sample] = 1;
    });
    return Object.keys(ids);
  };
  E.audio.cargarProyecto = function (P) {
    return Promise.all(E.audio.idsUsados(P).map(E.audio.cargar)).then(function () { E.emit('buffers'); });
  };
})(window.EST);
