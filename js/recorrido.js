/*
 * recorrido.js
 * Pasos del "recorrido guiado". Cada paso resalta controles y, cuando
 * es posible, comprueba con MIDI real que lo hiciste.
 *
 * verificar(ev, r, mem): ev = evento MIDI, r = control resuelto,
 * mem = objeto libre para que el paso guarde datos entre eventos.
 * Si el paso no tiene verificar, se avanza con el botón "Siguiente".
 */
window.MPK = window.MPK || {};

(function (MPK) {
  'use strict';

  function contarRapido(mem, clave, ventanaMs, cuantos) {
    var ahora = performance.now();
    mem[clave] = (mem[clave] || []).filter(function (t) { return ahora - t < ventanaMs; });
    mem[clave].push(ahora);
    return mem[clave].length >= cuantos;
  }

  MPK.RECORRIDO = [
    {
      titulo: 'Bienvenido a tu MPK Mini mk3',
      resaltar: null,
      texto: 'Este recorrido te muestra cada parte del controlador. Si está conectado y diste permiso MIDI, ' +
             'cada paso se marca solo cuando lo haces de verdad. Puedes hacer clic en cualquier control de la maqueta para ver su ficha.',
    },
    {
      titulo: 'Los pads',
      resaltar: 'pads', ficha: 'pad0',
      texto: 'Golpea el pad 1 (abajo a la izquierda). Fíjate que suena más fuerte si golpeas más fuerte: es sensible a la velocidad.',
      verificar: function (ev, r) { return ev.tipo === 'noteon' && r && r.tipoControl === 'pad' && r.indice === 0; }
    },
    {
      titulo: 'Las perillas',
      resaltar: 'perillas', ficha: 'perilla0',
      texto: 'Gira la perilla K1 de un extremo al otro. Verás el valor de 0 a 127.',
      verificar: function (ev, r, mem) {
        if (!(r && r.id === 'perilla0')) return false;
        mem.min = Math.min(mem.min == null ? 127 : mem.min, r.valor);
        mem.max = Math.max(mem.max == null ? 0 : mem.max, r.valor);
        return mem.max - mem.min > 80;
      }
    },
    {
      titulo: 'El teclado',
      resaltar: 'teclado', ficha: 'tecla0',
      texto: 'Toca algunas teclas. Son 25: dos octavas y una nota. La primera tecla es un Do (C).',
      verificar: function (ev, r, mem) {
        return ev.tipo === 'noteon' && r && r.tipoControl === 'tecla' && contarRapido(mem, 't', 10000, 3);
      }
    },
    {
      titulo: 'Joystick: pitch',
      resaltar: 'joystick', ficha: 'joystick',
      texto: 'Mantén una tecla y mueve el joystick a la izquierda o a la derecha: la nota se desafina hacia abajo o arriba (Pitch Bend).',
      verificar: function (ev) { return ev.tipo === 'pitchbend' && Math.abs(ev.valor) > 3000; }
    },
    {
      titulo: 'Joystick: modulación',
      resaltar: 'joystick', ficha: 'joystick',
      texto: 'Ahora empuja el joystick hacia arriba: envía Modulación (CC 1).',
      verificar: function (ev, r) { return r && r.id === 'joystick' && r.eje === 'y' && r.valor > 60; }
    },
    {
      titulo: 'Subir de octava',
      resaltar: 'octMas', ficha: 'octMas',
      texto: 'Pulsa OCT + y luego toca la última tecla (el Do de la derecha). La app detectará que la nota subió una octava.',
      verificar: function (ev) { return ev.tipo === 'noteon' && ev.canal !== MPK.MAPEO_FABRICA.canalPads && ev.nota > MPK.MAPEO_FABRICA.notaBaseTeclas + 24; }
    },
    {
      titulo: 'Volver a la octava central',
      resaltar: ['octMenos', 'octMas'], ficha: 'octMenos',
      texto: 'Pulsa OCT − y OCT + al mismo tiempo para volver al centro, y toca la primera tecla (el Do de la izquierda).',
      verificar: function (ev) { return ev.tipo === 'noteon' && ev.canal !== MPK.MAPEO_FABRICA.canalPads && ev.nota === MPK.MAPEO_FABRICA.notaBaseTeclas; }
    },
    {
      titulo: 'Banco de pads B',
      resaltar: 'bank', ficha: 'bank',
      texto: 'Pulsa PAD BANK para pasar al banco B y golpea cualquier pad. Ahora tienes 8 sonidos más.',
      verificar: function (ev, r) { return ev.tipo === 'noteon' && r && r.tipoControl === 'pad' && r.banco === 'B'; }
    },
    {
      titulo: 'Full Level',
      resaltar: 'fullLevel', ficha: 'fullLevel',
      texto: 'Activa FULL LEVEL y golpea un pad suavemente: igual llegará con velocidad 127.',
      verificar: function (ev, r) { return ev.tipo === 'noteon' && r && r.tipoControl === 'pad' && ev.velocidad === 127; }
    },
    {
      titulo: 'Note Repeat',
      resaltar: 'noteRepeat', ficha: 'noteRepeat',
      texto: 'Apaga Full Level si quieres. Mantén NOTE REPEAT y deja apretado un pad: se repetirá al tempo.',
      verificar: function (ev, r, mem) {
        return ev.tipo === 'noteon' && r && r.tipoControl === 'pad' && contarRapido(mem, 'p' + r.indice, 1500, 4);
      }
    },
    {
      titulo: 'Tap Tempo',
      resaltar: 'tap', ficha: 'tap',
      texto: 'Golpea TAP TEMPO 4 veces a un ritmo constante y mira el BPM en la pantalla del MPK. (Este botón no envía MIDI, así que avanza con "Siguiente").'
    },
    {
      titulo: 'Arpegiador',
      resaltar: 'arp', ficha: 'arp',
      texto: 'Pulsa ARP para encenderlo y mantén un acorde (por ejemplo Do, Mi y Sol). Escucharás/verás las notas una por una.',
      verificar: function (ev, r, mem) {
        return ev.tipo === 'noteon' && r && r.tipoControl === 'tecla' && contarRapido(mem, 'a', 2000, 6);
      }
    },
    {
      titulo: 'Ajustes del arpegiador',
      resaltar: ['arp', 'teclado'], ficha: 'arp',
      texto: 'Mantén ARP y pulsa las teclas que tienen impreso 1/16, UP o LATCH. Con LATCH puedes soltar el acorde y el arpegio sigue. Pulsa ARP otra vez para apagarlo.'
    },
    {
      titulo: '¡Listo!',
      resaltar: null,
      texto: 'Ya conoces el controlador. Explora la maqueta libremente: cada clic abre la ficha del control. El siguiente paso del proyecto es convertir los pads en una batería de techno con secuenciador.'
    }
  ];
})(window.MPK);
