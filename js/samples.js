/*
 * samples.js
 * Tus propios sonidos en los pads. Cada pad (1-8) puede usar un archivo de audio
 * (WAV, MP3, AIFF, OGG, M4A… lo que el navegador sepa leer) en vez del sonido sintetizado.
 *
 * Se guardan en este navegador (IndexedDB), así siguen ahí al volver a abrir la app.
 * Funciona igual en Windows y en Mac con Chrome o Edge.
 *
 *   MPK.samples.cargar(pad, archivo)  -> Promise
 *   MPK.samples.quitar(pad)
 *   MPK.samples.buffer(pad)           -> AudioBuffer o null (lo usa motor.js)
 *   MPK.samples.nombre(pad)
 *   MPK.samples.alCambiar(fn)
 */
window.MPK = window.MPK || {};

(function (MPK) {
  'use strict';

  var BD = 'mpk-studio', ALMACEN = 'samples';
  var buffers = [], nombres = [], datosCrudos = [];
  var oyentes = [];
  var decodificador = null;

  function ctxDecodificar() {
    if (decodificador) return decodificador;
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    decodificador = new OAC(2, 44100, 44100);   // solo para decodificar archivos
    return decodificador;
  }

  function abrirBD() {
    return new Promise(function (ok, mal) {
      if (!window.indexedDB) return mal(new Error('sin IndexedDB'));
      var r = indexedDB.open(BD, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ALMACEN); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { mal(r.error); };
    });
  }
  function bd(modo, fn) {
    return abrirBD().then(function (db) {
      return new Promise(function (ok, mal) {
        var tx = db.transaction(ALMACEN, modo), st = tx.objectStore(ALMACEN);
        var res = fn(st);
        tx.oncomplete = function () { ok(res && res.result); db.close(); };
        tx.onerror = function () { mal(tx.error); db.close(); };
      });
    });
  }

  function decodificar(arrayBuffer) {
    var copia = arrayBuffer.slice(0);   // decodeAudioData "consume" el buffer
    return new Promise(function (ok, mal) {
      var p = ctxDecodificar().decodeAudioData(copia, ok, mal);
      if (p && p.then) p.then(ok, mal);
    });
  }

  function avisar() { oyentes.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } }); }

  MPK.samples = {
    cargar: function (pad, archivo) {
      if (archivo.size > 20 * 1024 * 1024) return Promise.reject(new Error('El archivo pesa más de 20 MB. Usa un sample más corto.'));
      return archivo.arrayBuffer().then(function (ab) {
        return decodificar(ab).then(function (buf) {
          if (buf.duration > 30) throw new Error('El sample dura más de 30 segundos. Recórtalo primero.');
          buffers[pad] = buf; nombres[pad] = archivo.name; datosCrudos[pad] = ab;
          avisar();
          return bd('readwrite', function (st) { return st.put({ nombre: archivo.name, datos: ab }, pad); })
            .catch(function (e) { console.warn('No se pudo guardar el sample en el navegador', e); });
        }, function () { throw new Error('El navegador no pudo leer "' + archivo.name + '". Prueba con WAV o MP3.'); });
      });
    },
    quitar: function (pad) {
      buffers[pad] = null; nombres[pad] = null; datosCrudos[pad] = null; avisar();
      return bd('readwrite', function (st) { return st.delete(pad); }).catch(function () {});
    },
    buffer: function (pad) { return buffers[pad] || null; },
    nombre: function (pad) { return nombres[pad] || null; },
    cantidad: function () { return buffers.filter(Boolean).length; },
    alCambiar: function (fn) { oyentes.push(fn); },
    // Carga los samples guardados al abrir la página
    restaurar: function () {
      return Promise.resolve().then(function () {
        var tareas = [];
        for (var i = 0; i < 8; i++) (function (pad) {
          tareas.push(bd('readonly', function (st) { return st.get(pad); }).then(function (r) {
            if (!r || !r.datos) return;
            return decodificar(r.datos).then(function (buf) {
              buffers[pad] = buf; nombres[pad] = r.nombre; datosCrudos[pad] = r.datos;
            });
          }).catch(function () {}));
        })(i);
        return Promise.all(tareas).then(avisar);
      }).catch(function () {});
    }
  };
})(window.MPK);
