/*
 * est/efectos.js
 * Efectos que se ponen en una pista (o en la salida general), en cadena.
 * Cada efecto: crear(ctx, p, info) -> { entrada, salida, set(p) }
 *   info.bpm()  tempo actual (el eco se ajusta al tempo)
 */
window.EST = window.EST || {};

(function (E) {
  'use strict';

  function ir(ctx, seg, brillo) {
    var sr = ctx.sampleRate, len = Math.max(1, Math.floor(sr * seg)), b = ctx.createBuffer(2, len, sr);
    for (var c = 0; c < 2; c++) {
      var d = b.getChannelData(c), anterior = 0, k = 1 - (brillo == null ? 0.5 : brillo) * 0.9;
      for (var i = 0; i < len; i++) {
        var x = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
        anterior = anterior + (x - anterior) * (1 - k * 0.85);   // filtro suave: cola más oscura
        d[i] = anterior;
      }
    }
    return b;
  }
  E.respuestaReverb = ir;

  function mezclador(ctx) {
    var entrada = ctx.createGain(), salida = ctx.createGain(), seco = ctx.createGain(), mojado = ctx.createGain();
    entrada.connect(seco); seco.connect(salida); mojado.connect(salida);
    return { entrada: entrada, salida: salida, seco: seco, mojado: mojado,
      mezcla: function (m) { seco.gain.value = Math.cos(m * Math.PI / 2); mojado.gain.value = Math.sin(m * Math.PI / 2); } };
  }
  function curvaDist(drive) {
    var n = 1024, c = new Float32Array(n), k = 1 + drive * 40;
    for (var i = 0; i < n; i++) { var x = i / (n / 2) - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
    return c;
  }
  var TIEMPOS_ECO = [
    { v: 0.25, nombre: '1/16' }, { v: 0.5, nombre: '1/8' }, { v: 0.75, nombre: '1/8 con punto' },
    { v: 1, nombre: '1/4' }, { v: 1.5, nombre: '1/4 con punto' }, { v: 2, nombre: '1/2' }
  ];
  E.TIEMPOS_ECO = TIEMPOS_ECO;
  function frecExp(x, a, b) { return a * Math.pow(b / a, E.clamp(x, 0, 1)); }

  E.EFECTOS = {
    eq: {
      nombre: 'Ecualizador', icono: '🎚', desc: 'Sube o baja los graves, los medios y los agudos.',
      params: [
        { k: 'graves', nombre: 'Graves', min: -15, max: 15, paso: 0.5, def: 0, u: 'dB' },
        { k: 'medios', nombre: 'Medios', min: -15, max: 15, paso: 0.5, def: 0, u: 'dB' },
        { k: 'agudos', nombre: 'Agudos', min: -15, max: 15, paso: 0.5, def: 0, u: 'dB' }
      ],
      crear: function (ctx, p) {
        var lo = ctx.createBiquadFilter(), mi = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter();
        lo.type = 'lowshelf'; lo.frequency.value = 180;
        mi.type = 'peaking'; mi.frequency.value = 1000; mi.Q.value = 0.8;
        hi.type = 'highshelf'; hi.frequency.value = 5000;
        lo.connect(mi); mi.connect(hi);
        var fx = { entrada: lo, salida: hi, set: function (p) { lo.gain.value = p.graves; mi.gain.value = p.medios; hi.gain.value = p.agudos; } };
        fx.set(p); return fx;
      }
    },
    filtro: {
      nombre: 'Filtro', icono: '〰', desc: 'Quita agudos (paso bajo) o graves (paso alto). Clásico para subidas y bajadas.',
      params: [
        { k: 'modo', nombre: 'Tipo', opciones: [{ v: 'lowpass', nombre: 'Paso bajo (quita agudos)' }, { v: 'highpass', nombre: 'Paso alto (quita graves)' }, { v: 'bandpass', nombre: 'Banda (solo medios)' }], def: 'lowpass' },
        { k: 'corte', nombre: 'Frecuencia', min: 0, max: 1, paso: 0.005, def: 0.6 },
        { k: 'reso', nombre: 'Resonancia', min: 0.5, max: 18, paso: 0.1, def: 2 }
      ],
      crear: function (ctx, p) {
        var f = ctx.createBiquadFilter();
        var fx = { entrada: f, salida: f, set: function (p) { f.type = p.modo; f.frequency.setTargetAtTime(frecExp(p.corte, 40, 18000), ctx.currentTime, 0.01); f.Q.value = p.reso; } };
        f.type = p.modo; f.frequency.value = frecExp(p.corte, 40, 18000); f.Q.value = p.reso;
        return fx;
      }
    },
    dist: {
      nombre: 'Distorsión', icono: '🔥', desc: 'Ensucia y satura el sonido. Poco = calor, mucho = rabia.',
      params: [
        { k: 'drive', nombre: 'Saturación', min: 0, max: 1, paso: 0.01, def: 0.3 },
        { k: 'tono', nombre: 'Tono', min: 0, max: 1, paso: 0.01, def: 0.6 },
        { k: 'mezcla', nombre: 'Mezcla', min: 0, max: 1, paso: 0.01, def: 1 }
      ],
      crear: function (ctx, p) {
        var m = mezclador(ctx), ws = ctx.createWaveShaper(), f = ctx.createBiquadFilter(), comp = ctx.createGain();
        ws.oversample = '2x'; f.type = 'lowpass';
        m.entrada.connect(ws); ws.connect(f); f.connect(comp); comp.connect(m.mojado);
        var ult = -1;
        var fx = { entrada: m.entrada, salida: m.salida, set: function (p) {
          if (p.drive !== ult) { ws.curve = curvaDist(p.drive); ult = p.drive; }
          f.frequency.value = frecExp(p.tono, 800, 16000); comp.gain.value = 1 / (1 + p.drive * 1.5); m.mezcla(p.mezcla);
        } };
        fx.set(p); return fx;
      }
    },
    comp: {
      nombre: 'Compresor', icono: '🗜', desc: 'Empareja el volumen: lo fuerte baja y lo suave se nota más. Da pegada.',
      params: [
        { k: 'umbral', nombre: 'Umbral', min: -50, max: 0, paso: 1, def: -18, u: 'dB' },
        { k: 'ratio', nombre: 'Intensidad', min: 1, max: 20, paso: 0.5, def: 4, u: ':1' },
        { k: 'ganancia', nombre: 'Ganancia', min: 0, max: 18, paso: 0.5, def: 4, u: 'dB' }
      ],
      crear: function (ctx, p) {
        var c = ctx.createDynamicsCompressor(), g = ctx.createGain();
        c.attack.value = 0.008; c.release.value = 0.15; c.knee.value = 6;
        c.connect(g);
        var fx = { entrada: c, salida: g, set: function (p) { c.threshold.value = p.umbral; c.ratio.value = p.ratio; g.gain.value = Math.pow(10, p.ganancia / 20); } };
        fx.set(p); return fx;
      }
    },
    eco: {
      nombre: 'Eco', icono: '🔁', desc: 'Repite el sonido al ritmo de la canción.',
      params: [
        { k: 'tiempo', nombre: 'Tiempo', opciones: TIEMPOS_ECO.map(function (t) { return { v: t.v, nombre: t.nombre }; }), def: 0.75 },
        { k: 'repet', nombre: 'Repeticiones', min: 0, max: 0.9, paso: 0.01, def: 0.4 },
        { k: 'mezcla', nombre: 'Mezcla', min: 0, max: 1, paso: 0.01, def: 0.3 }
      ],
      crear: function (ctx, p, info) {
        var m = mezclador(ctx), d = ctx.createDelay(4), fb = ctx.createGain(), f = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = 5000; hp.type = 'highpass'; hp.frequency.value = 150;
        m.entrada.connect(d); d.connect(f); f.connect(hp); hp.connect(fb); fb.connect(d); hp.connect(m.mojado);
        var fx = { entrada: m.entrada, salida: m.salida, set: function (p) {
          d.delayTime.setTargetAtTime(Math.min(3.9, (+p.tiempo) * 60 / info.bpm()), ctx.currentTime, 0.02);
          fb.gain.value = p.repet; m.mezcla(p.mezcla);
        } };
        d.delayTime.value = Math.min(3.9, (+p.tiempo) * 60 / info.bpm());
        fx.set(p); fx.sigueTempo = true; return fx;
      }
    },
    reverb: {
      nombre: 'Reverb', icono: '🏛', desc: 'Pone el sonido dentro de una sala: de un cuarto pequeño a una catedral.',
      params: [
        { k: 'tamano', nombre: 'Tamaño', min: 0.3, max: 8, paso: 0.1, def: 2.2, u: 's' },
        { k: 'brillo', nombre: 'Brillo', min: 0, max: 1, paso: 0.01, def: 0.5 },
        { k: 'mezcla', nombre: 'Mezcla', min: 0, max: 1, paso: 0.01, def: 0.3 }
      ],
      crear: function (ctx, p) {
        var m = mezclador(ctx), cv = ctx.createConvolver();
        m.entrada.connect(cv); cv.connect(m.mojado);
        var clave = '', tmr = null;
        var fx = { entrada: m.entrada, salida: m.salida, set: function (p) {
          m.mezcla(p.mezcla);
          var c = p.tamano + '|' + p.brillo;
          if (c === clave) return;
          clave = c; clearTimeout(tmr);
          if (!cv.buffer) cv.buffer = ir(ctx, p.tamano, p.brillo);
          else tmr = setTimeout(function () { cv.buffer = ir(ctx, p.tamano, p.brillo); }, 150);
        } };
        fx.set(p); return fx;
      }
    },
    chorus: {
      nombre: 'Chorus', icono: '🌊', desc: 'Duplica el sonido y lo hace ondular. Más ancho y más vivo.',
      params: [
        { k: 'vel', nombre: 'Velocidad', min: 0.1, max: 6, paso: 0.1, def: 0.8, u: 'Hz' },
        { k: 'prof', nombre: 'Profundidad', min: 0, max: 1, paso: 0.01, def: 0.5 },
        { k: 'mezcla', nombre: 'Mezcla', min: 0, max: 1, paso: 0.01, def: 0.5 }
      ],
      crear: function (ctx, p) {
        var m = mezclador(ctx), dl = ctx.createDelay(0.1), dr = ctx.createDelay(0.1), lfo = ctx.createOscillator(),
          gl = ctx.createGain(), gr = ctx.createGain(), mer = ctx.createChannelMerger(2);
        dl.delayTime.value = 0.015; dr.delayTime.value = 0.019;
        lfo.connect(gl); lfo.connect(gr); gl.connect(dl.delayTime); gr.connect(dr.delayTime);
        m.entrada.connect(dl); m.entrada.connect(dr);
        dl.connect(mer, 0, 0); dr.connect(mer, 0, 1); mer.connect(m.mojado);
        lfo.start(0);
        var fx = { entrada: m.entrada, salida: m.salida, set: function (p) {
          lfo.frequency.value = p.vel; gl.gain.value = p.prof * 0.006; gr.gain.value = -p.prof * 0.006; m.mezcla(p.mezcla);
        } };
        fx.set(p); return fx;
      }
    },
    bits: {
      nombre: 'Lo-fi', icono: '📼', desc: 'Sonido de máquina vieja: menos resolución y un filtro gastado.',
      params: [
        { k: 'pasos', nombre: 'Rudeza', min: 0, max: 1, paso: 0.01, def: 0.5 },
        { k: 'tono', nombre: 'Tono', min: 0, max: 1, paso: 0.01, def: 0.5 },
        { k: 'mezcla', nombre: 'Mezcla', min: 0, max: 1, paso: 0.01, def: 1 }
      ],
      crear: function (ctx, p) {
        var m = mezclador(ctx), ws = ctx.createWaveShaper(), f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        m.entrada.connect(ws); ws.connect(f); f.connect(m.mojado);
        var ult = -1;
        var fx = { entrada: m.entrada, salida: m.salida, set: function (p) {
          if (p.pasos !== ult) {
            ult = p.pasos;
            var niveles = Math.round(64 - p.pasos * 60), n = 2048, c = new Float32Array(n);
            for (var i = 0; i < n; i++) { var x = i / (n / 2) - 1; c[i] = Math.round(x * niveles) / niveles; }
            ws.curve = c;
          }
          f.frequency.value = frecExp(p.tono, 1500, 14000); m.mezcla(p.mezcla);
        } };
        fx.set(p); return fx;
      }
    }
  };

  E.nuevoEfecto = function (tipo) {
    var d = E.EFECTOS[tipo], p = {};
    d.params.forEach(function (x) { p[x.k] = x.def; });
    return { id: E.uid(), tipo: tipo, on: true, p: p };
  };
})(window.EST);
