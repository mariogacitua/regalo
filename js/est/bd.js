/*
 * est/bd.js
 * Almacenamiento en el navegador (IndexedDB), separado del curso.
 *   proyectos   id -> proyecto (JSON, sin audio)
 *   audios      id -> { sr, canales: [Int16Array...] }   (lo pesado)
 *   audiosInfo  id -> { id, nombre, dur, origen, creado, picos }  (para listar rápido)
 * Si el navegador no deja usar IndexedDB, todo sigue funcionando en memoria.
 */
window.EST = window.EST || {};

(function (E) {
  'use strict';

  var NOMBRE = 'mpk-estudio', ALMACENES = ['proyectos', 'audios', 'audiosInfo'];
  var dbp = null, memoria = { proyectos: {}, audios: {}, audiosInfo: {} }, enMemoria = false;

  function abrir() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, mal) {
      if (!window.indexedDB) return mal(new Error('sin-idb'));
      var r = indexedDB.open(NOMBRE, 1);
      r.onupgradeneeded = function () {
        ALMACENES.forEach(function (s) { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); });
      };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { mal(r.error); };
      r.onblocked = function () { mal(new Error('bloqueada')); };
      setTimeout(function () { mal(new Error('tiempo agotado')); }, 6000);   // por si el navegador nunca responde
    }).catch(function (e) {
      console.warn('IndexedDB no disponible; se guarda solo mientras la página esté abierta.', e);
      enMemoria = true;
      return null;
    });
    return dbp;
  }

  function tx(almacen, modo, fn) {
    return abrir().then(function (db) {
      if (!db) return fn(null);
      return new Promise(function (ok, mal) {
        var t = db.transaction(almacen, modo), st = t.objectStore(almacen), req = fn(st);
        t.oncomplete = function () { ok(req && 'result' in req ? req.result : undefined); };
        t.onerror = function () { mal(t.error); };
        t.onabort = function () { mal(t.error || new Error('abortada')); };
      });
    });
  }

  E.bd = {
    get: function (s, k) { return tx(s, 'readonly', function (st) { return st ? st.get(k) : { result: memoria[s][k] }; }); },
    put: function (s, k, v) { return tx(s, 'readwrite', function (st) { if (!st) { memoria[s][k] = v; return null; } return st.put(v, k); }); },
    del: function (s, k) { return tx(s, 'readwrite', function (st) { if (!st) { delete memoria[s][k]; return null; } return st.delete(k); }); },
    todos: function (s) {
      return tx(s, 'readonly', function (st) {
        if (!st) return { result: Object.keys(memoria[s]).map(function (k) { return memoria[s][k]; }) };
        return st.getAll();
      }).then(function (r) { return r || []; });
    },
    enMemoria: function () { return enMemoria; },
    // Pide al navegador que no borre los datos si falta espacio (Chrome/Edge)
    persistir: function () {
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    }
  };
})(window.EST);
