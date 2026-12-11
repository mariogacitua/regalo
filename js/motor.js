/*
 * motor.js
 * Instrumentos sintetizados con Web Audio, sin librerías.
 * Funcionan igual en vivo (AudioContext) y al exportar (OfflineAudioContext),
 * así el WAV suena exactamente como lo que escuchas.
 *
 *   var v = MPK.motor.tocar(ctx, destino, instrumento, nota, vel01, t, opciones)
 *   v.soltar(t)      // fin de la nota (las baterías lo ignoran)
 *
 * instrumento: 'bateria' | 'bajo' | 'acordes' | 'melodia'
 * opciones: { brillo: 0..1 }  (lo controla la perilla K1 de cada pista)
 */
window.MPK = window.MPK || {};

(function (MPK) {
  'use strict';

  var ruidos = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  function ruido(ctx) {
    var buf = ruidos && ruidos.get(ctx);
    if (!buf) {
      buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      if (ruidos) ruidos.set(ctx, buf);
    }
    var s = ctx.createBufferSource(); s.buffer = buf; return s;
  }

  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  // Envolvente percusiva: ataque corto y caída exponencial.
  function golpe(g, t, pico, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
  }

  var NADA = { soltar: function () {} };

  // ---------------- Batería (8 pads) ----------------
  var BATERIA = [
    function kick(ctx, out, t, v) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(170, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.4);
      golpe(g, t, v * 1.1, 0.5);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.55);
      // "click" del ataque
      var c = ruido(ctx), cf = ctx.createBiquadFilter(), cg = ctx.createGain();
      cf.type = 'highpass'; cf.frequency.value = 2000;
      golpe(cg, t, v * 0.25, 0.012);
      c.connect(cf); cf.connect(cg); cg.connect(out); c.start(t); c.stop(t + 0.03);
    },
    function clap(ctx, out, t, v) {
      var f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1.2;
      g.gain.setValueAtTime(0.0001, t);
      // tres "manos" seguidas y una cola
      [0, 0.011, 0.022].forEach(function (d) {
        g.gain.setValueAtTime(v * 0.9, t + d);
        g.gain.exponentialRampToValueAtTime(v * 0.15, t + d + 0.009);
      });
      g.gain.setValueAtTime(v * 0.7, t + 0.033);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      var s = ruido(ctx); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 0.3);
    },
    function hatCerrado(ctx, out, t, v) { hat(ctx, out, t, v * 0.55, 0.045, 8000); },
    function hatAbierto(ctx, out, t, v) { hat(ctx, out, t, v * 0.5, 0.32, 7000); },
    function rim(ctx, out, t, v) {
      var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = 'square'; o.frequency.value = 820; f.type = 'bandpass'; f.frequency.value = 1700;
      golpe(g, t, v * 0.5, 0.05); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 0.08);
    },
    function tom(ctx, out, t, v) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.2);
      golpe(g, t, v * 0.8, 0.3); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.35);
    },
    function ride(ctx, out, t, v) { hat(ctx, out, t, v * 0.32, 0.7, 5200, 3); },
    function fx(ctx, out, t, v) {
      // ruido que sube: un "riser" corto
      var s = ruido(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.Q.value = 6;
      f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(6000, t + 0.9);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v * 0.5, t + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
      s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 1.05);
    }
  ];
  var NOMBRES_BATERIA = ['Kick', 'Clap', 'Hat cerrado', 'Hat abierto', 'Rim', 'Tom', 'Ride', 'FX'];

  function hat(ctx, out, t, v, dec, fc, q) {
    var s = ruido(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = q ? 'bandpass' : 'highpass'; f.frequency.value = fc; if (q) f.Q.value = q;
    golpe(g, t, v, dec); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dec + 0.05);
  }

  // ---------------- Instrumentos de teclado ----------------
  // Cada uno crea osciladores -> filtro -> ganancia y devuelve { soltar(t) }.
  function voz(ctx, out, cfg, nota, v, t, brillo) {
    var g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = cfg.q;
    var corte = cfg.corteMin * Math.pow(cfg.corteMax / cfg.corteMin, brillo);
    var pico = cfg.volumen * (0.35 + 0.65 * v);
    var oscs = cfg.oscs.map(function (o) {
      var osc = ctx.createOscillator();
      osc.type = o.tipo;
      osc.frequency.value = hz(nota + (o.octava || 0) * 12);
      osc.detune.value = o.detune || 0;
      var og = ctx.createGain(); og.gain.value = o.nivel;
      osc.connect(og); og.connect(f);
      osc.start(t);
      return osc;
    });
    // filtro con envolvente (se abre al golpe y baja)
    f.frequency.setValueAtTime(corte * cfg.golpeFiltro, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(60, corte), t + cfg.caidaFiltro);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + cfg.ataque);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico * cfg.sostener), t + cfg.ataque + cfg.decaimiento);
    f.connect(g); g.connect(out);
    var soltada = false;
    return {
      soltar: function (ts) {
        if (soltada) return; soltada = true;
        ts = Math.max(ts, t + 0.01);
        g.gain.cancelScheduledValues(ts);
        // valor aproximado en ts para no producir saltos
        var transcurrido = ts - t, nivel;
        if (transcurrido < cfg.ataque) nivel = pico * (transcurrido / cfg.ataque);
        else if (transcurrido < cfg.ataque + cfg.decaimiento) nivel = pico * Math.pow(cfg.sostener, (transcurrido - cfg.ataque) / cfg.decaimiento);
        else nivel = pico * cfg.sostener;
        g.gain.setValueAtTime(Math.max(0.0002, nivel), ts);
        g.gain.exponentialRampToValueAtTime(0.0001, ts + cfg.relajar);
        oscs.forEach(function (o) { o.stop(ts + cfg.relajar + 0.05); });
      },
      osciladores: oscs
    };
  }

  var CONFIG = {
    bajo: {
      oscs: [{ tipo: 'sawtooth', nivel: 0.6 }, { tipo: 'square', nivel: 0.5, octava: -1 }],
      q: 6, corteMin: 120, corteMax: 3500, golpeFiltro: 3, caidaFiltro: 0.18,
      ataque: 0.004, decaimiento: 0.25, sostener: 0.6, relajar: 0.08, volumen: 0.45
    },
    acordes: {
      oscs: [{ tipo: 'sawtooth', nivel: 0.35, detune: -9 }, { tipo: 'sawtooth', nivel: 0.35, detune: 9 }, { tipo: 'triangle', nivel: 0.3, octava: -1 }],
      q: 1.5, corteMin: 300, corteMax: 7000, golpeFiltro: 1.6, caidaFiltro: 0.6,
      ataque: 0.03, decaimiento: 0.8, sostener: 0.55, relajar: 0.45, volumen: 0.18
    },
    melodia: {
      oscs: [{ tipo: 'square', nivel: 0.4 }, { tipo: 'sawtooth', nivel: 0.3, detune: 6 }],
      q: 4, corteMin: 500, corteMax: 9000, golpeFiltro: 2.5, caidaFiltro: 0.25,
      ataque: 0.005, decaimiento: 0.3, sostener: 0.45, relajar: 0.18, volumen: 0.22
    }
  };

  // Clic del metrónomo
  function clic(ctx, out, t, fuerte) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = fuerte ? 1600 : 1000;
    golpe(g, t, fuerte ? 0.5 : 0.3, 0.05);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.07);
  }

  MPK.motor = {
    NOMBRES_BATERIA: NOMBRES_BATERIA,
    tocar: function (ctx, out, instrumento, nota, v, t, opciones) {
      var brillo = opciones && opciones.brillo != null ? opciones.brillo : 0.5;
      if (instrumento === 'bateria') {
        var pad = ((nota % 8) + 8) % 8;
        var buf = MPK.samples && MPK.samples.buffer(pad);
        if (buf) {                                   // sample propio cargado en este pad
          var s = ctx.createBufferSource(), g = ctx.createGain();
          s.buffer = buf;
          g.gain.value = 0.15 + 0.85 * Math.max(0.05, v);
          s.connect(g); g.connect(out); s.start(t);
          return NADA;
        }
        var fn = BATERIA[pad];
        fn(ctx, out, t, Math.max(0.05, v));
        return NADA;
      }
      var cfg = CONFIG[instrumento];
      if (!cfg) return NADA;
      return voz(ctx, out, cfg, nota, v, t, brillo);
    },
    clic: clic,

    // Cadena de salida: compresor suave + limitador para que no sature.
    master: function (ctx) {
      var entrada = ctx.createGain(); entrada.gain.value = 0.8;
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.15;
      var lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -2; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.05;
      entrada.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
      return entrada;
    }
  };
})(window.MPK);
