/*
 * mapeo.js
 * Traduce un evento MIDI ("nota 36 en canal 10") a un control físico
 * del MPK ("pad 1, banco A").
 *
 * Orden de prioridad:
 *   1. Lo aprendido con "Aprender MIDI" (guardado en este navegador).
 *   2. El mapeo de fábrica (MPK.MAPEO_FABRICA en controles.js).
 */
window.MPK = window.MPK || {};

(function (MPK) {
  'use strict';

  var CLAVE = 'mpk-studio.aprendido.v1';
  var F = MPK.MAPEO_FABRICA;
  var aprendido = {};
  var octava = 0;            // desplazamiento de octava deducido de las notas que llegan

  try { aprendido = JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (e) { aprendido = {}; }

  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(aprendido)); } catch (e) { /* sin almacenamiento */ }
  }

  // Clave única de un mensaje para el aprendizaje (sin el valor).
  function firma(ev) {
    if (ev.tipo === 'noteon' || ev.tipo === 'noteoff') return 'nota:' + ev.canal + ':' + ev.nota;
    if (ev.tipo === 'cc') return 'cc:' + ev.canal + ':' + ev.cc;
    if (ev.tipo === 'pitchbend') return 'pb:' + ev.canal;
    return null;
  }

  // Tecla 0..24 a partir de una nota, siguiendo los cambios de octava.
  function indiceTecla(nota) {
    var base = F.notaBaseTeclas + octava * 12;
    if (nota < base || nota > base + 24) {
      // Octavas posibles en las que esta nota cae dentro de las 25 teclas;
      // elegimos la más cercana a la octava que teníamos.
      var min = Math.ceil((nota - F.notaBaseTeclas - 24) / 12);
      var max = Math.floor((nota - F.notaBaseTeclas) / 12);
      octava = Math.max(min, Math.min(max, octava));
      octava = Math.max(-4, Math.min(4, octava));
      base = F.notaBaseTeclas + octava * 12;
    }
    return nota - base;
  }

  /*
   * Devuelve { id, tipoControl, indice?, banco?, valor?, eje? } o null.
   * tipoControl: 'tecla' | 'pad' | 'perilla' | 'joystick' | 'sustain' | 'programa'
   */
  MPK.mapeo = {
    resolver: function (ev) {
      var f = firma(ev);
      if (f && aprendido[f]) {
        var id = aprendido[f];
        var r = MPK.mapeo.desdeId(id);
        if (r) {
          r.valor = ev.tipo === 'cc' ? ev.valor : ev.velocidad;
          if (r.tipoControl === 'tecla') r.nota = ev.nota;
          return r;
        }
      }

      if (ev.tipo === 'noteon' || ev.tipo === 'noteoff') {
        if (ev.canal === F.canalPads) {
          var a = F.padsBancoA.indexOf(ev.nota);
          if (a >= 0) return { id: 'pad' + a, tipoControl: 'pad', indice: a, banco: 'A', valor: ev.velocidad };
          var b = F.padsBancoB.indexOf(ev.nota);
          if (b >= 0) return { id: 'pad' + b, tipoControl: 'pad', indice: b, banco: 'B', valor: ev.velocidad };
        }
        var t = indiceTecla(ev.nota);
        if (t >= 0 && t <= 24) {
          return { id: 'tecla' + t, tipoControl: 'tecla', indice: t, nota: ev.nota, valor: ev.velocidad, octava: octava };
        }
        return null;
      }

      if (ev.tipo === 'cc') {
        var k = F.perillasCC.indexOf(ev.cc);
        if (k >= 0) return { id: 'perilla' + k, tipoControl: 'perilla', indice: k, valor: ev.valor };
        if (ev.cc === F.joystickY_CC) return { id: 'joystick', tipoControl: 'joystick', eje: 'y', valor: ev.valor };
        if (ev.cc === F.sustainCC) return { id: 'sustain', tipoControl: 'sustain', valor: ev.valor };
        return null;
      }

      if (ev.tipo === 'pitchbend') return { id: 'joystick', tipoControl: 'joystick', eje: 'x', valor: ev.valor };
      if (ev.tipo === 'program') return { id: 'progChange', tipoControl: 'programa', valor: ev.valor };
      return null;
    },

    // Datos básicos de un control a partir de su id (para lo aprendido).
    desdeId: function (id) {
      var m;
      if ((m = /^pad(\d)$/.exec(id))) return { id: id, tipoControl: 'pad', indice: +m[1], banco: '?' };
      if ((m = /^perilla(\d)$/.exec(id))) return { id: id, tipoControl: 'perilla', indice: +m[1] };
      if ((m = /^tecla(\d+)$/.exec(id))) return { id: id, tipoControl: 'tecla', indice: +m[1] };
      if (id === 'joystick') return { id: id, tipoControl: 'joystick', eje: 'y' };
      if (id === 'sustain') return { id: id, tipoControl: 'sustain' };
      return null;
    },

    // ¿Este control se puede aprender? (los botones que no envían MIDI, no)
    aprendible: function (id) { return !!MPK.mapeo.desdeId(id); },

    aprender: function (ev, id) {
      var f = firma(ev);
      if (!f) return false;
      aprendido[f] = id;
      guardar();
      return f;
    },

    olvidarTodo: function () { aprendido = {}; guardar(); },
    cantidadAprendida: function () { return Object.keys(aprendido).length; },
    octava: function () { return octava; },
    // Para que un clic con el mouse produzca la nota "correcta" en la octava actual
    notaDeTecla: function (i) { return F.notaBaseTeclas + octava * 12 + i; }
  };
})(window.MPK);
