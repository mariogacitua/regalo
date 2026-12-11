/*
 * midi.js
 * Capa delgada sobre la Web MIDI API del navegador.
 * - Pide acceso MIDI, escucha todas las entradas (o solo la elegida).
 * - Traduce los bytes crudos a eventos fáciles de usar:
 *     { tipo: 'noteon'|'noteoff'|'cc'|'pitchbend'|'program'|'aftertouch',
 *       canal (1-16), nota, velocidad, cc, valor, entrada }
 * - Los reparte a quien se suscriba con MPK.midi.on(fn).
 *
 * Más adelante el motor de audio (Tone.js) se suscribirá aquí mismo.
 */
window.MPK = window.MPK || {};

(function (MPK) {
  'use strict';

  var oyentes = [];
  var oyentesEstado = [];
  var acceso = null;
  var entradaElegida = 'auto';   // 'auto' = la que parezca un MPK, o todas

  function emitir(ev) {
    for (var i = 0; i < oyentes.length; i++) {
      try { oyentes[i](ev); } catch (e) { console.error(e); }
    }
  }

  function emitirEstado() {
    var info = estado();
    for (var i = 0; i < oyentesEstado.length; i++) {
      try { oyentesEstado[i](info); } catch (e) { console.error(e); }
    }
  }

  function parsear(data, nombreEntrada) {
    var st = data[0];
    if (st >= 0xF0) return null;          // reloj, sysex, etc. (ignorados por ahora)
    var tipo = st & 0xF0;
    var canal = (st & 0x0F) + 1;
    var d1 = data[1], d2 = data[2];
    var ev = { canal: canal, entrada: nombreEntrada, crudo: Array.prototype.slice.call(data) };
    switch (tipo) {
      case 0x90:
        if (d2 === 0) { ev.tipo = 'noteoff'; ev.nota = d1; ev.velocidad = 0; }
        else { ev.tipo = 'noteon'; ev.nota = d1; ev.velocidad = d2; }
        break;
      case 0x80: ev.tipo = 'noteoff'; ev.nota = d1; ev.velocidad = d2; break;
      case 0xB0: ev.tipo = 'cc'; ev.cc = d1; ev.valor = d2; break;
      case 0xE0: ev.tipo = 'pitchbend'; ev.valor = ((d2 << 7) | d1) - 8192; break; // -8192..8191
      case 0xC0: ev.tipo = 'program'; ev.valor = d1; break;
      case 0xA0: ev.tipo = 'aftertouch'; ev.nota = d1; ev.valor = d2; break;
      case 0xD0: ev.tipo = 'aftertouch'; ev.valor = d1; break;
      default: return null;
    }
    return ev;
  }

  function pareceMPK(nombre) {
    return /mpk/i.test(nombre || '');
  }

  function entradasActivas() {
    if (!acceso) return [];
    var todas = [];
    acceso.inputs.forEach(function (inp) { todas.push(inp); });
    if (entradaElegida === 'todas') return todas;
    if (entradaElegida !== 'auto') {
      return todas.filter(function (i) { return i.id === entradaElegida; });
    }
    var mpk = todas.filter(function (i) { return pareceMPK(i.name); });
    return mpk.length ? mpk : todas;
  }

  function reconectar() {
    if (!acceso) return;
    acceso.inputs.forEach(function (inp) { inp.onmidimessage = null; });
    entradasActivas().forEach(function (inp) {
      inp.onmidimessage = function (msg) {
        var ev = parsear(msg.data, inp.name);
        if (ev) emitir(ev);
      };
    });
    emitirEstado();
  }

  function estado() {
    var lista = [];
    if (acceso) acceso.inputs.forEach(function (i) { lista.push({ id: i.id, nombre: i.name }); });
    return {
      soportado: !!navigator.requestMIDIAccess,
      conectado: !!acceso,
      entradas: lista,
      activas: entradasActivas().map(function (i) { return i.name; }),
      elegida: entradaElegida
    };
  }

  MPK.midi = {
    iniciar: function () {
      if (!navigator.requestMIDIAccess) {
        emitirEstado();
        return Promise.reject(new Error('sin-soporte'));
      }
      return navigator.requestMIDIAccess({ sysex: false }).then(function (a) {
        acceso = a;
        acceso.onstatechange = reconectar;
        reconectar();
        return estado();
      });
    },
    elegirEntrada: function (id) { entradaElegida = id; reconectar(); },
    on: function (fn) { oyentes.push(fn); },
    onEstado: function (fn) { oyentesEstado.push(fn); },
    estado: estado,
    // Permite simular eventos desde la maqueta (clic con el mouse)
    simular: function (ev) { ev.simulado = true; emitir(ev); }
  };
})(window.MPK);
