/*
 * sonido.js
 * Sonido de prueba MUY simple con Web Audio (sin librerías), solo para
 * que la guía no sea muda. El motor real del proyecto usará Tone.js;
 * cuando llegue, reemplaza este archivo manteniendo las mismas funciones:
 *   MPK.sonido.activar()  nota(n, vel)  soltarNota(n)  pad(i, vel)  perilla(i, valor)
 */
window.MPK = window.MPK || {};

(function (MPK) {
  'use strict';

  var ctx = null, salida = null, filtro = null;
  var voces = {};
  var cutoff = 2500;

  function asegurar() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    salida = ctx.createGain(); salida.gain.value = 0.5;
    filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = cutoff; filtro.Q.value = 4;
    filtro.connect(salida); salida.connect(ctx.destination);
    return ctx;
  }

  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function ruido(dur) {
    var buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var s = ctx.createBufferSource(); s.buffer = buf; return s;
  }

  function env(g, t, a, pico, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }

  var tambores = [
    function kick(t, v) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      env(g, t, 0.002, v, 0.45); o.connect(g); g.connect(salida); o.start(t); o.stop(t + 0.5);
    },
    function clap(t, v) {
      var s = ruido(0.3), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1;
      env(g, t, 0.003, v * 0.8, 0.22); s.connect(f); f.connect(g); g.connect(salida); s.start(t);
    },
    function hatCerrado(t, v) { hat(t, v, 0.05); },
    function hatAbierto(t, v) { hat(t, v, 0.3); },
    function rim(t, v) { tono(t, v * 0.6, 900, 0.05, 'square'); },
    function perc(t, v) { tono(t, v, 320, 0.18, 'sine'); },
    function ride(t, v) { hat(t, v * 0.6, 0.6, 5000); },
    function fx(t, v) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(1600, t + 0.4);
      env(g, t, 0.01, v * 0.3, 0.4); o.connect(g); g.connect(filtro); o.start(t); o.stop(t + 0.5);
    }
  ];

  function hat(t, v, dec, fc) {
    var s = ruido(dec + 0.05), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'highpass'; f.frequency.value = fc || 7000;
    env(g, t, 0.001, v * 0.5, dec); s.connect(f); f.connect(g); g.connect(salida); s.start(t);
  }
  function tono(t, v, f0, dec, tipo) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.value = f0;
    env(g, t, 0.001, v, dec); o.connect(g); g.connect(salida); o.start(t); o.stop(t + dec + 0.05);
  }

  MPK.sonido = {
    activo: false,
    activar: function (on) {
      MPK.sonido.activo = on;
      if (on && asegurar() && ctx.state === 'suspended') ctx.resume();
    },
    nota: function (n, vel) {
      if (!MPK.sonido.activo || !asegurar()) return;
      MPK.sonido.soltarNota(n);
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = hz(n);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25 * (vel / 127) + 0.02, t + 0.01);
      o.connect(g); g.connect(filtro); o.start(t);
      voces[n] = { o: o, g: g };
    },
    soltarNota: function (n) {
      var v = voces[n]; if (!v || !ctx) return;
      var t = ctx.currentTime;
      v.g.gain.cancelScheduledValues(t);
      v.g.gain.setValueAtTime(Math.max(v.g.gain.value, 0.0001), t);
      v.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      v.o.stop(t + 0.2);
      delete voces[n];
    },
    pad: function (i, vel) {
      if (!MPK.sonido.activo || !asegurar()) return;
      tambores[i % 8](ctx.currentTime, Math.max(0.05, vel / 127));
    },
    // Perilla 1 = cutoff y perilla 2 = resonancia del sonido de las teclas
    perilla: function (i, valor) {
      if (!ctx) return;
      if (i === 0) { cutoff = 80 * Math.pow(2, valor / 127 * 8); filtro.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.02); }
      if (i === 1) filtro.Q.setTargetAtTime(0.5 + valor / 127 * 18, ctx.currentTime, 0.02);
    },
    pitch: function (valor) {
      if (!ctx) return;
      var cents = valor / 8192 * 200;
      for (var n in voces) voces[n].o.detune.setTargetAtTime(cents, ctx.currentTime, 0.01);
    }
  };
})(window.MPK);
