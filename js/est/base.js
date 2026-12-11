/*
 * est/base.js
 * Utilidades comunes del Estudio: eventos, ids, notas, descargas.
 * Todo el estudio vive en window.EST (y reutiliza MPK.midi, MPK.mapeo y MPK.motor del curso).
 */
window.EST = window.EST || {};

(function (E) {
  'use strict';

  // ---------- Eventos ----------
  var oyentes = {};
  E.on = function (ev, fn) { (oyentes[ev] = oyentes[ev] || []).push(fn); };
  E.emit = function (ev, d) {
    (oyentes[ev] || []).slice().forEach(function (fn) {
      try { fn(d); } catch (e) { console.error('[estudio]', ev, e); }
    });
  };

  E.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
  E.clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  E.copia = function (o) { return JSON.parse(JSON.stringify(o)); };

  E.COLORES = ['#ff5a36', '#39c6ff', '#b78cff', '#4ade80', '#fbbf24', '#f472b6', '#2dd4bf', '#a3e635', '#fb923c', '#60a5fa'];

  // ---------- Notas ----------
  var NOMBRES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var NOMBRES_ES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
  // Convención del MPK: nota 48 = C3 (primera tecla con octava en 0)
  E.nombreNota = function (n) { return NOMBRES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1); };
  E.nombreNotaEs = function (n) { return NOMBRES_ES[((n % 12) + 12) % 12] + ' ' + (Math.floor(n / 12) - 1); };
  E.esNegra = function (n) { return [1, 3, 6, 8, 10].indexOf(((n % 12) + 12) % 12) >= 0; };

  // ---------- Tiempo ----------
  // Todo el estudio mide en "tiempos" (negras). 4 tiempos = 1 compás.
  E.posTexto = function (b) {
    if (b == null || isNaN(b)) return '1 . 1';
    if (b < 0) return 'Cuenta ' + (Math.floor(b) + 5);
    var c = Math.floor(b / 4) + 1, t = Math.floor(b % 4) + 1;
    return c + ' . ' + t;
  };
  E.segundosTexto = function (s) {
    s = Math.max(0, Math.round(s));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  };

  // ---------- DOM ----------
  E.$ = function (s, r) { return (r || document).querySelector(s); };
  E.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  E.esc = function (t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  // ---------- Archivos ----------
  E.descargar = function (blob, nombre) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  };
  E.nombreArchivo = function (nombre, ext) {
    var base = String(nombre || 'cancion').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-');
    return (base || 'cancion') + '.' + ext;
  };

  // Int16 <-> Float32 (los audios se guardan en 16 bits para ocupar la mitad)
  E.aInt16 = function (f32) {
    var o = new Int16Array(f32.length);
    for (var i = 0; i < f32.length; i++) { var x = Math.max(-1, Math.min(1, f32[i])); o[i] = x < 0 ? x * 0x8000 : x * 0x7FFF; }
    return o;
  };
  E.aFloat32 = function (i16) {
    var o = new Float32Array(i16.length);
    for (var i = 0; i < i16.length; i++) o[i] = i16[i] / (i16[i] < 0 ? 0x8000 : 0x7FFF);
    return o;
  };
  // Resumen de la forma de onda para dibujarla rápido (picos por bloque)
  E.picos = function (canales, n) {
    n = n || 800;
    var len = canales[0].length, paso = Math.max(1, Math.floor(len / n)), out = new Float32Array(Math.ceil(len / paso));
    for (var b = 0; b < out.length; b++) {
      var m = 0, ini = b * paso, fin = Math.min(len, ini + paso);
      for (var c = 0; c < canales.length; c++) {
        var d = canales[c];
        for (var i = ini; i < fin; i += 4) { var v = Math.abs(d[i]) / (d instanceof Int16Array ? 32768 : 1); if (v > m) m = v; }
      }
      out[b] = m;
    }
    return out;
  };

  // base64 para mover audios dentro del archivo de proyecto
  E.bytesABase64 = function (u8) {
    var s = '', paso = 0x8000;
    for (var i = 0; i < u8.length; i += paso) s += String.fromCharCode.apply(null, u8.subarray(i, i + paso));
    return btoa(s);
  };
  E.base64ABytes = function (b64) {
    var s = atob(b64), u8 = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    return u8;
  };
})(window.EST);
