/*
 * libreta/audio.js
 * Copia de teoria/audio.js con dos agregados para los temas avanzados: uni (unísono) y fm.
 * Es una copia aparte para que los cambios de aquí no toquen el otro curso.
 * Motor del curso: toca "escenas" en bucle y deja cambiar todo mientras suena.
 * Usa los instrumentos de motor.js y suma un sinte de laboratorio, un sample y una subida de ruido.
 *
 * Una escena:
 *   { bpm, swing (0..1), compases, p: { pista: patrón }, fx: { 'parametro.pista': valor } }
 *   - baterías (kick, clap, hat, hatA, rim, tom, ride): texto de 16 pasos por compás. x = golpe, o = golpe suave
 *   - clic: igual que las baterías (X = acento)
 *   - bajo, acordes, melodia, lab, sample: lista de [paso, nota o [notas], duración en pasos, fuerza 0..1]
 *   - riser: lista de [paso, 0, duración en pasos]
 *   - secciones (opcional): [{ nombre, compases, on: [pistas], auto: { parametro: [desde, hasta] } }]
 *
 * Parámetros: bpm, swing, duck (sidechain) y, por pista: vol, pan, lp, hp, rev, eco, dist, comp, mute.
 *             brillo.<pista>, y los del laboratorio: onda, corte, reso, a, d, s, r, lfo, lfoVel, sVel, sRev
 */
window.TEO = window.TEO || {};

(function (T) {
  'use strict';

  var BATERIA = { kick: 0, clap: 1, hat: 2, hatA: 3, rim: 4, tom: 5, ride: 6 };
  var PISTAS = ['kick', 'clap', 'hat', 'hatA', 'rim', 'tom', 'ride', 'clic', 'bajo', 'acordes', 'melodia', 'lab', 'sample', 'riser'];
  var DEF = {
    vol: 1, pan: 0, lp: 1, hp: 0, rev: 0, eco: 0, dist: 0, comp: 0, mute: 0, brillo: 0.45,
    bpm: 124, swing: 0, duck: 0,
    onda: 2, corte: 0.6, reso: 0.1, a: 0.01, d: 0.3, s: 0.6, r: 0.15, lfo: 0, lfoVel: 2,
    sVel: 1, sRev: 0, uni: 0, fm: 0
  };
  var ONDAS = ['sine', 'triangle', 'sawtooth', 'square'];
  var LFO_VEL = [0.5, 1, 2, 3, 4];     // vueltas por tiempo

  var ctx = null, master = null, analizador = null, irBuf = null, ruidoBuf = null;
  var ses = null;                      // sesión que suena ahora
  var reloj = null, cola = [], alPaso = null, alParar = null, alCorte = null;
  var sampleBuf = null, sampleRev = null;

  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function exp(x, a, b) { return a * Math.pow(b / a, Math.max(0, Math.min(1, x))); }
  function clonar(o) { return JSON.parse(JSON.stringify(o)); }

  function asegurar() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.55;
      var lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.08;
      analizador = ctx.createAnalyser(); analizador.fftSize = 2048;
      master.connect(lim); lim.connect(analizador); analizador.connect(ctx.destination);
      irBuf = respuesta(2.4); ruidoBuf = ruido(2);
      prepararSample();
    }
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  }

  function respuesta(seg) {
    var n = Math.floor(ctx.sampleRate * seg), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = b.getChannelData(c), ant = 0;
      for (var i = 0; i < n; i++) { ant += ((Math.random() * 2 - 1) * Math.pow(1 - i / n, 3) - ant) * 0.5; d[i] = ant; }
    }
    return b;
  }
  function ruido(seg) {
    var b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seg), ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function curva(x) {
    var n = 1024, c = new Float32Array(n), k = 1 + x * 30, compensa = 1 - x * 0.45;
    for (var i = 0; i < n; i++) { var v = i / (n - 1) * 2 - 1; c[i] = x < 0.01 ? v : Math.tanh(k * v) / Math.tanh(k) * compensa; }
    return c;
  }

  // Un sample hecho en casa: una frase corta de sinte con cola, para estirarla y darla vuelta.
  function prepararSample() {
    var seg = 60 / 124 * 4, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var off = new OAC(1, Math.floor(44100 * seg), 44100);
    [[0, 57], [2, 60], [3, 64], [6, 69], [8, 67], [10, 64], [12, 60]].forEach(function (x) {
      var t = x[0] * 60 / 124 / 4;
      MPK.motor.tocar(off, off.destination, 'melodia', x[1], 0.9, t, { brillo: 0.6 }).soltar(t + 0.12);
      MPK.motor.tocar(off, off.destination, 'acordes', x[1] - 12, 0.9, t, { brillo: 0.5 }).soltar(t + 0.1);
    });
    off.startRendering().then(function (b) {
      sampleBuf = b;
      sampleRev = ctx.createBuffer(1, b.length, b.sampleRate);
      var d = b.getChannelData(0), r = sampleRev.getChannelData(0);
      for (var i = 0; i < d.length; i++) r[i] = d[d.length - 1 - i];
    });
  }

  // ---------------- Sesión: todas las pistas con su cadena ----------------
  function crearSesion(escena) {
    var s = { escena: escena, fx: {}, buses: {}, voces: {}, paso: 0, abs: 0, t: 0, sonando: false };
    s.out = ctx.createGain(); s.out.connect(master);
    // lo que suena sin batería ni bajo es más suave: se sube para no andar moviendo el volumen entre pantallas
    s.nivel = Object.keys(escena && escena.p || {}).every(function (p) { return p === 'acordes' || p === 'melodia' || p === 'sample'; }) ? 1.9 : 1;
    s.out.gain.value = s.nivel;
    var rev = ctx.createConvolver(); rev.buffer = irBuf;
    s.rev = ctx.createGain(); s.rev.connect(rev); rev.connect(s.out);
    s.eco = ctx.createGain(); s.dl = ctx.createDelay(2);
    var fb = ctx.createGain(), fl = ctx.createBiquadFilter(); fb.gain.value = 0.45; fl.type = 'lowpass'; fl.frequency.value = 3500;
    s.eco.connect(s.dl); s.dl.connect(fl); fl.connect(fb); fb.connect(s.dl); fl.connect(s.out);
    PISTAS.forEach(function (p) {
      var b = {};
      b.in = ctx.createGain();
      b.hp = ctx.createBiquadFilter(); b.hp.type = 'highpass'; b.hp.Q.value = 0.5;
      b.lp = ctx.createBiquadFilter(); b.lp.type = 'lowpass'; b.lp.Q.value = 0.7;
      b.dist = ctx.createWaveShaper(); b.dist.oversample = '2x';
      b.comp = ctx.createDynamicsCompressor(); b.comp.attack.value = 0.003; b.comp.release.value = 0.12; b.comp.knee.value = 6;
      b.vol = ctx.createGain(); b.pan = ctx.createStereoPanner(); b.duck = ctx.createGain();
      b.srev = ctx.createGain(); b.seco = ctx.createGain();
      b.in.connect(b.hp); b.hp.connect(b.lp); b.lp.connect(b.dist); b.dist.connect(b.comp); b.comp.connect(b.vol);
      b.vol.connect(b.pan); b.pan.connect(b.duck); b.duck.connect(s.out);
      b.duck.connect(b.srev); b.duck.connect(b.seco); b.srev.connect(s.rev); b.seco.connect(s.eco);
      s.buses[p] = b;
    });
    // laboratorio: un filtro con LFO para toda la pista
    s.lab = ctx.createBiquadFilter(); s.lab.type = 'lowpass';
    s.lfo = ctx.createOscillator(); s.lfoG = ctx.createGain(); s.lfo.connect(s.lfoG); s.lfoG.connect(s.lab.detune); s.lfo.start();
    s.lab.connect(s.buses.lab.in);
    var fx = escena && escena.fx || {};
    Object.keys(fx).forEach(function (k) { s.fx[k] = fx[k]; });
    s.fx.bpm = s.fx.bpm || (escena && escena.bpm) || DEF.bpm;
    if (s.fx.swing == null) s.fx.swing = (escena && escena.swing) || 0;
    aplicarTodo(s, true);
    return s;
  }
  function val(s, k, p) {
    if (p && s.fx[k + '.' + p] != null) return s.fx[k + '.' + p];
    if (!p && s.fx[k] != null) return s.fx[k];
    return DEF[k];
  }
  function poner(par, v, ya, tau) {
    if (ya) par.value = v; else par.setTargetAtTime(v, ctx.currentTime, tau || 0.015);
  }
  function aplicarPista(s, p, ya) {
    var b = s.buses[p], c = val(s, 'comp', p), d = val(s, 'dist', p);
    poner(b.hp.frequency, exp(val(s, 'hp', p), 10, 4000), ya);
    poner(b.lp.frequency, exp(val(s, 'lp', p), 90, 20000), ya);
    if (b.d !== d) { b.d = d; b.dist.curve = curva(d); }
    b.comp.threshold.value = -46 * c; b.comp.ratio.value = 1 + 11 * c;
    poner(b.vol.gain, val(s, 'mute', p) ? 0 : val(s, 'vol', p), ya);
    poner(b.pan.pan, val(s, 'pan', p), ya);
    poner(b.srev.gain, val(s, 'rev', p) * 1.6, ya);
    poner(b.seco.gain, val(s, 'eco', p) * 0.8, ya);
  }
  function aplicarLab(s, ya) {
    poner(s.lab.frequency, exp(val(s, 'corte'), 90, 14000), ya);
    poner(s.lab.Q, 0.5 + val(s, 'reso') * 19, ya);
    poner(s.lfoG.gain, val(s, 'lfo') * 3000, ya);
    poner(s.lfo.frequency, val(s, 'bpm') / 60 * LFO_VEL[Math.round(val(s, 'lfoVel'))], ya);
  }
  function aplicarTodo(s, ya) {
    PISTAS.forEach(function (p) { aplicarPista(s, p, ya); });
    aplicarLab(s, ya);
    s.dl.delayTime.value = 0.75 * 60 / val(s, 'bpm');
  }

  // ---------------- Notas ----------------
  function vozLab(s, nota, v, t) {
    var g = ctx.createGain(), uni = val(s, 'uni'), fm = val(s, 'fm'), oscs = [];
    var a = val(s, 'a'), d = val(s, 'd'), sos = val(s, 's'), r = val(s, 'r');
    var onda = Math.round(val(s, 'onda')), pico = v * [0.62, 0.62, 0.3, 0.26][onda];
    // unísono: 5 copias apenas desafinadas entre sí
    (uni > 0.01 ? [-1, -0.45, 0, 0.5, 1] : [0]).forEach(function (x, i, L) {
      var o = ctx.createOscillator(), og = ctx.createGain();
      o.type = ONDAS[onda]; o.frequency.value = hz(nota); o.detune.value = x * uni * 35;
      og.gain.value = L.length > 1 ? 0.42 : 1; o.connect(og); og.connect(g); oscs.push(o);
      // FM: otro oscilador mueve muy rápido la altura de este
      if (fm > 0.01) {
        var m = ctx.createOscillator(), mg = ctx.createGain(); m.frequency.value = hz(nota) * 1.41;
        mg.gain.setValueAtTime(hz(nota) * fm * 5, t); mg.gain.exponentialRampToValueAtTime(hz(nota) * fm * 0.8 + 0.01, t + 0.5);
        m.connect(mg); mg.connect(o.frequency); oscs.push(m);
      }
    });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(pico, t + a);
    g.gain.linearRampToValueAtTime(pico * sos, t + a + d);
    g.connect(s.lab); oscs.forEach(function (o) { o.start(t); });
    return { soltar: function (ts) {
      var x = ts - t, n = x < a ? pico * x / a : x < a + d ? pico * (1 - (1 - sos) * (x - a) / d) : pico * sos;
      g.gain.cancelScheduledValues(ts); g.gain.setValueAtTime(n, ts);
      g.gain.linearRampToValueAtTime(0, ts + r); oscs.forEach(function (o) { o.stop(ts + r + 0.02); });
    } };
  }
  function vozSample(s, v, t) {
    if (!sampleBuf) return;
    if (s.smp) { try { s.smp.stop(t); } catch (e) { /* ya paró */ } }
    var b = ctx.createBufferSource(); b.buffer = val(s, 'sRev') >= 0.5 ? sampleRev : sampleBuf;
    b.playbackRate.value = val(s, 'sVel'); b.connect(s.buses.sample.in); b.start(t); s.smp = b;
  }
  function vozRiser(s, t, dur) {
    var b = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    b.buffer = ruidoBuf; b.loop = true; f.type = 'bandpass'; f.Q.value = 1.6;
    f.frequency.setValueAtTime(250, t); f.frequency.exponentialRampToValueAtTime(8000, t + dur);
    g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.5, t + dur * 0.97); g.gain.linearRampToValueAtTime(0, t + dur);
    b.connect(f); f.connect(g); g.connect(s.buses.riser.in); b.start(t); b.stop(t + dur + 0.02);
  }
  function tocar(s, p, nota, v, t) {
    if (p === 'lab') return vozLab(s, nota, v, t);
    return MPK.motor.tocar(ctx, s.buses[p].in, p, nota, v, t, { brillo: val(s, 'brillo', p) });
  }
  function golpe(s, p, v, t) {
    MPK.motor.tocar(ctx, s.buses[p].in, 'bateria', BATERIA[p], v, t);
    if (p === 'kick') agachar(s, t);
  }
  // Sidechain: cada kick baja a los demás un instante
  function agachar(s, t) {
    var x = val(s, 'duck'); if (!x) return;
    var largo = 60 / val(s, 'bpm') * 0.8;
    PISTAS.forEach(function (p) {
      if (BATERIA[p] != null || p === 'clic') return;
      var g = s.buses[p].duck.gain;
      g.cancelScheduledValues(t); g.setValueAtTime(1 - x * 0.96, t); g.linearRampToValueAtTime(1, t + largo);
    });
  }

  // ---------------- Secuenciador ----------------
  function pasosDe(s) { return (s.escena.compases || 1) * 16; }
  function seccionEn(s, compas) {
    var L = s.escena.secciones, c = 0;
    for (var i = 0; i < L.length; i++) { if (compas < c + L[i].compases) return { i: i, x: compas - c, sec: L[i] }; c += L[i].compases; }
    return null;
  }
  function programar(s, t, dur) {
    var e = s.escena, P = e.p, n = s.paso, on = null, sec = null;
    if (e.secciones) {
      sec = seccionEn(s, Math.floor(n / 16));
      on = sec.sec.on;
      if (sec.sec.auto) Object.keys(sec.sec.auto).forEach(function (k) {
        var r = sec.sec.auto[k], x = (sec.x + (n % 16) / 16) / sec.sec.compases; T.audio.param(k, r[0] + (r[1] - r[0]) * x, s);
      });
    }
    Object.keys(P).forEach(function (p) {
      if (on && on.indexOf(p) < 0) return;
      var pat = P[p];
      if (typeof pat === 'string' || (pat.length && typeof pat[0] === 'string')) {
        var c = pat[n % pat.length];
        if (c === 'x' || c === 'o' || c === 'X') {
          if (p === 'clic') MPK.motor.clic(ctx, s.buses.clic.in, t, c === 'X');
          else golpe(s, p, c === 'o' ? 0.4 : 0.95, t);
        }
        return;
      }
      var largo = pasosDe(s), m = n % largo;
      pat.forEach(function (ev) {
        if (ev[0] !== m) return;
        var fin = t + ev[2] * dur - 0.01, v = ev[3] == null ? 0.85 : ev[3];
        if (p === 'riser') return vozRiser(s, t, ev[2] * dur);
        if (p === 'sample') return vozSample(s, v, t);
        [].concat(ev[1]).forEach(function (nota) { tocar(s, p, nota, v, t).soltar(fin); });
      });
    });
    cola.push({ t: t, paso: n, seccion: sec ? sec.i : null, s: s });
  }
  function avanzar() {
    var s = ses; if (!s || !s.sonando) return;
    if (s.t < ctx.currentTime - 0.3) s.t = ctx.currentTime + 0.03;   // volvió de un congelamiento
    while (s.t < ctx.currentTime + 0.13) {
      var d = 60 / val(s, 'bpm') / 4, atraso = s.paso % 2 ? val(s, 'swing') * d / 3 : 0;
      programar(s, s.t + atraso, d);
      s.t += d; s.paso++;
      var total = s.escena.secciones ? s.escena.secciones.reduce(function (a, x) { return a + x.compases; }, 0) * 16 : pasosDe(s) * 4;
      if (s.paso >= total) {
        s.paso = 0;
        if (s.escena.secciones && !s.escena.repite) { s.sonando = false; s.fin = s.t; break; }
      }
    }
  }
  function mirar() {
    requestAnimationFrame(mirar);
    if (!ctx) return;
    while (cola.length && cola[0].t <= ctx.currentTime) { var e = cola.shift(); if (e.s === ses && alPaso) alPaso(e.paso, e.seccion); }
    if (ses && ses.fin && ctx.currentTime >= ses.fin) { var f = alParar; ses.fin = null; T.audio.parar(); if (f) f(true); }
  }
  requestAnimationFrame(mirar);

  function cerrar(s) {
    if (!s) return;
    s.sonando = false;
    var t = ctx.currentTime;
    s.out.gain.setValueAtTime(s.nivel, t); s.out.gain.linearRampToValueAtTime(0, t + 0.06);
    setTimeout(function () { s.out.disconnect(); s.lfo.stop(); s.eco.disconnect(); s.dl.disconnect(); s.rev.disconnect(); }, 150);
  }

  function cortar() { var f = alCorte; alCorte = null; if (f) f(); }

  T.audio = {
    BATERIA: BATERIA, LFO_VEL: LFO_VEL,
    // corte() avisa que este sonido dejó de sonar (parado o reemplazado por otro).
    // paso(n, seccion) se llama justo cuando suena cada paso; fin() al terminar una canción con secciones
    tocar: function (escena, op) {
      op = op || {};
      asegurar(); cortar(); cerrar(ses); cola = [];
      ses = crearSesion(op.viva ? escena : clonar(escena));
      alPaso = op.paso || null; alParar = op.fin || null; alCorte = op.corte || null;
      ses.paso = (op.desde || 0) * 16;
      ses.sonando = true; ses.t = ctx.currentTime + 0.08;
      if (!reloj) reloj = setInterval(avanzar, 25);
      avanzar();
    },
    parar: function () {
      if (ctx) cerrar(ses);
      ses = null; cola = []; alPaso = null; alParar = null; cortar();
    },
    sonando: function () { return !!(ses && ses.sonando); },
    param: function (k, v, s) {
      s = s || ses; if (!s) return;
      s.fx[k] = v;
      var p = k.split('.')[1];
      if (p) aplicarPista(s, p); else if (k === 'bpm') { s.dl.delayTime.value = 0.75 * 60 / v; aplicarLab(s); } else aplicarLab(s);
    },
    // Notas y golpes en vivo (mouse, teclado o MPK)
    nota: function (p, nota, v, fx) {
      asegurar();
      if (!ses) { ses = crearSesion({ fx: fx || {}, p: {} }); }
      var s = ses, clave = p + nota;
      if (s.voces[clave]) s.voces[clave].soltar(ctx.currentTime);
      s.voces[clave] = tocar(s, p, nota, v == null ? 0.85 : v, ctx.currentTime + 0.005);
    },
    soltar: function (p, nota) {
      if (!ses || !ses.voces[p + nota]) return;
      ses.voces[p + nota].soltar(ctx.currentTime + 0.01); delete ses.voces[p + nota];
    },
    golpe: function (p, v) {
      asegurar(); if (!ses) ses = crearSesion({ p: {} });
      golpe(ses, p, v == null ? 0.9 : v, ctx.currentTime + 0.005);
    },
    analizador: function () { return analizador; },
    ctx: function () { return ctx; }
  };
})(window.TEO);
