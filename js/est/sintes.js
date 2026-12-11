/*
 * est/sintes.js
 * Instrumentos del estudio. Todos funcionan igual en vivo y al exportar.
 *
 *   EST.tocarNota(ctx, salida, pista, nota, vel01, t)  -> voz { soltar(t), bend(cents) }
 *
 * Tipos de instrumento (pista.instr.tipo):
 *   'bateria'  16 pads (banco A y B). Cada pad usa una voz sintetizada o un sample tuyo.
 *   'sinte'    sintetizador sustractivo (presets de bajo, acordes, melodía, atmósferas…)
 *   'sampler'  un sample tuyo tocado en todas las teclas (cambia la afinación)
 */
window.EST = window.EST || {};

(function (E) {
  'use strict';

  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  var ruidos = new WeakMap();
  function ruidoBuf(ctx) {
    var b = ruidos.get(ctx);
    if (!b) {
      b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.5), ctx.sampleRate);
      var d = b.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      ruidos.set(ctx, b);
    }
    return b;
  }
  function ruido(ctx, loop) { var s = ctx.createBufferSource(); s.buffer = ruidoBuf(ctx); s.loop = !!loop; return s; }
  function golpe(g, t, pico, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
  }
  var NADA = { soltar: function () {}, bend: function () {} };

  // =====================================================================
  // Batería: voces sintetizadas
  // =====================================================================
  function delCurso(i) { return function (ctx, out, t, v) { MPK.motor.tocar(ctx, out, 'bateria', i, v, t, {}); }; }

  function kick808(ctx, out, t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain(), ws = ctx.createWaveShaper();
    var c = new Float32Array(256); for (var i = 0; i < 256; i++) { var x = i / 128 - 1; c[i] = Math.tanh(x * 1.8); }
    ws.curve = c;
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.07); o.frequency.exponentialRampToValueAtTime(38, t + 1.2);
    golpe(g, t, v * 0.95, 1.3);
    o.connect(ws); ws.connect(g); g.connect(out); o.start(t); o.stop(t + 1.35);
  }
  function kickDuro(ctx, out, t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain(), ws = ctx.createWaveShaper();
    var c = new Float32Array(256); for (var i = 0; i < 256; i++) { var x = i / 128 - 1; c[i] = Math.tanh(x * 5); }
    ws.curve = c;
    o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.05); o.frequency.exponentialRampToValueAtTime(42, t + 0.3);
    golpe(g, t, v * 0.55, 0.34);
    o.connect(ws); ws.connect(g); g.connect(out); o.start(t); o.stop(t + 0.4);
  }
  function caja(ctx, out, t, v) {
    var o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(170, t + 0.08);
    golpe(og, t, v * 0.55, 0.12); o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.15);
    var s = ruido(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'highpass'; f.frequency.value = 1500;
    golpe(g, t, v * 0.6, 0.2); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 0.25);
  }
  function chasquido(ctx, out, t, v) {
    var s = ruido(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 3;
    golpe(g, t, v * 0.9, 0.09); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 0.12);
  }
  function metal(ctx, out, t, v, dec, fc, nivel) {
    // 6 cuadradas desafinadas (como las cajas de ritmo clásicas)
    var g = ctx.createGain(), f = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = 0.8;
    hp.type = 'highpass'; hp.frequency.value = fc * 0.7;
    [2, 3, 4.16, 5.43, 6.79, 8.21].forEach(function (r) {
      var o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 40 * r * 2.3;
      o.connect(f); o.start(t); o.stop(t + dec + 0.05);
    });
    golpe(g, t, v * nivel, dec); f.connect(hp); hp.connect(g); g.connect(out);
  }
  function hatCorto(ctx, out, t, v) { metal(ctx, out, t, v, 0.035, 9000, 0.35); }
  function platillo(ctx, out, t, v) {
    metal(ctx, out, t, v, 1.6, 7000, 0.18);
    var s = ruido(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'highpass'; f.frequency.value = 5000;
    golpe(g, t, v * 0.28, 1.5); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 1.55);
  }
  function shaker(ctx, out, t, v) {
    var s = ruido(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'highpass'; f.frequency.value = 6000;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 0.12);
  }
  function cencerro(ctx, out, t, v) {
    var g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 800; f.Q.value = 1.5;
    [540, 800].forEach(function (fr) { var o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + 0.5); });
    golpe(g, t, v * 0.35, 0.4); f.connect(g); g.connect(out);
  }
  function conga(ctx, out, t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(280, t + 0.05);
    golpe(g, t, v * 0.7, 0.22); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.25);
  }
  function tomGrave(ctx, out, t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.3);
    golpe(g, t, v * 0.85, 0.45); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5);
  }
  function perc(ctx, out, t, v) {
    var o = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    o.frequency.value = 520; m.frequency.value = 520 * 2.7; mg.gain.setValueAtTime(900, t); mg.gain.exponentialRampToValueAtTime(10, t + 0.15);
    m.connect(mg); mg.connect(o.frequency);
    golpe(g, t, v * 0.4, 0.18); o.connect(g); g.connect(out);
    o.start(t); m.start(t); o.stop(t + 0.2); m.stop(t + 0.2);
  }
  function laser(ctx, out, t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(2400, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.18);
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3000;
    golpe(g, t, v * 0.3, 0.2); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 0.22);
  }

  // gm = nota General MIDI usada al exportar MIDI
  E.VOCES = {
    kick:      { nombre: 'Kick', gm: 36, fn: delCurso(0) },
    clap:      { nombre: 'Clap', gm: 39, fn: delCurso(1) },
    hatC:      { nombre: 'Hat cerrado', gm: 42, fn: delCurso(2) },
    hatA:      { nombre: 'Hat abierto', gm: 46, fn: delCurso(3) },
    rim:       { nombre: 'Rim', gm: 37, fn: delCurso(4) },
    tom:       { nombre: 'Tom', gm: 45, fn: delCurso(5) },
    ride:      { nombre: 'Ride', gm: 51, fn: delCurso(6) },
    fx:        { nombre: 'FX (subida)', gm: 49, fn: delCurso(7) },
    kick808:   { nombre: 'Kick 808', gm: 35, fn: kick808 },
    kickDuro:  { nombre: 'Kick duro', gm: 36, fn: kickDuro },
    caja:      { nombre: 'Caja', gm: 38, fn: caja },
    chasquido: { nombre: 'Chasquido', gm: 40, fn: chasquido },
    hatCorto:  { nombre: 'Hat metálico', gm: 42, fn: hatCorto },
    shaker:    { nombre: 'Shaker', gm: 70, fn: shaker },
    platillo:  { nombre: 'Platillo', gm: 49, fn: platillo },
    cencerro:  { nombre: 'Cencerro', gm: 56, fn: cencerro },
    conga:     { nombre: 'Conga', gm: 63, fn: conga },
    tomGrave:  { nombre: 'Tom grave', gm: 41, fn: tomGrave },
    perc:      { nombre: 'Perc metálica', gm: 75, fn: perc },
    laser:     { nombre: 'Láser', gm: 54, fn: laser }
  };

  E.KITS = [
    { id: 'techno', nombre: 'Kit techno', desc: 'El kit del curso: kick, clap y hats para cuatro en el piso.',
      voces: ['kick', 'clap', 'hatC', 'hatA', 'rim', 'tom', 'ride', 'fx', 'kickDuro', 'caja', 'shaker', 'platillo', 'cencerro', 'tomGrave', 'perc', 'laser'] },
    { id: '808', nombre: 'Kit 808', desc: 'Kick largo y grave, ideal para hip hop, trap y electro.',
      voces: ['kick808', 'caja', 'hatCorto', 'hatA', 'clap', 'chasquido', 'cencerro', 'conga', 'kick', 'rim', 'shaker', 'platillo', 'tom', 'tomGrave', 'perc', 'laser'] },
    { id: 'house', nombre: 'Kit house', desc: 'Kick redondo, clap, shaker y percusiones latinas.',
      voces: ['kick', 'clap', 'hatC', 'hatA', 'shaker', 'conga', 'perc', 'ride', 'kick808', 'caja', 'chasquido', 'platillo', 'cencerro', 'tomGrave', 'rim', 'fx'] }
  ];
  E.nuevoKit = function (id) {
    var k = E.KITS.filter(function (x) { return x.id === id; })[0] || E.KITS[0];
    return { tipo: 'bateria', kit: k.id, pads: k.voces.map(function (v) { return { voz: v }; }) };
  };
  E.nombrePad = function (pad) {
    if (!pad) return '—';
    if (pad.sample) return pad.nombre || 'Sample';
    return (E.VOCES[pad.voz] || E.VOCES.kick).nombre;
  };

  // =====================================================================
  // Sintetizador
  // =====================================================================
  // p.ondas: [{ tipo, nivel, octava, detune }]  (hasta 3 osciladores)
  function vozSinte(ctx, out, p, nota, v, t) {
    var g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = p.q;
    var corte = p.corteMin * Math.pow(p.corteMax / p.corteMin, E.clamp(p.corte, 0, 1));
    var pico = p.volumen * (0.35 + 0.65 * v);
    var fuentes = [], bases = [];
    var n = p.ondas.length, frec = hz(nota);
    p.ondas.forEach(function (o, k) {
      var osc = ctx.createOscillator();
      osc.type = o.tipo;
      osc.frequency.value = hz(nota + (o.octava || 0) * 12);
      var abre = n > 1 ? (k % 2 ? 1 : -1) * (p.ancho || 0) : 0;
      var base = (o.detune || 0) + abre;
      osc.detune.value = base;
      var og = ctx.createGain(); og.gain.value = o.nivel;
      osc.connect(og); og.connect(f); osc.start(t);
      fuentes.push(osc); bases.push(base);
    });
    if (p.sub > 0) {
      var so = ctx.createOscillator(), sg = ctx.createGain();
      so.type = 'sine'; so.frequency.value = frec / 2; sg.gain.value = p.sub * 0.7;
      so.connect(sg); sg.connect(f); so.start(t); fuentes.push(so); bases.push(0);
    }
    var paradas = [];
    if (p.ruido > 0) {
      var rs = ruido(ctx, true), rg = ctx.createGain(); rg.gain.value = p.ruido * 0.4;
      rs.connect(rg); rg.connect(f); rs.start(t); paradas.push(rs);
    }
    if (p.fm > 0) {
      var m = ctx.createOscillator(), mg = ctx.createGain();
      m.frequency.value = frec * (p.fmRatio || 2);
      var idx = p.fm * frec * 3;
      mg.gain.setValueAtTime(idx, t); mg.gain.exponentialRampToValueAtTime(Math.max(1, idx * 0.15), t + 0.05 + p.decaimiento);
      m.connect(mg);
      fuentes.forEach(function (o) { mg.connect(o.frequency); });
      m.start(t); paradas.push(m);
    }
    var gf = Math.max(1, p.golpeFiltro || 1);
    f.frequency.setValueAtTime(Math.min(20000, corte * gf), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, corte), t + Math.max(0.01, p.caidaFiltro));
    var at = Math.max(0.002, p.ataque), de = Math.max(0.01, p.decaimiento), so2 = Math.max(0.0005, p.sostener);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico * so2), t + at + de);
    f.connect(g); g.connect(out);
    var soltada = false;
    return {
      soltar: function (ts) {
        if (soltada) return; soltada = true;
        ts = Math.max(ts, t + 0.01);
        var dt = ts - t, nivel;
        if (dt < at) nivel = pico * (dt / at);
        else if (dt < at + de) nivel = pico * Math.pow(so2, (dt - at) / de);
        else nivel = pico * so2;
        g.gain.cancelScheduledValues(ts);
        g.gain.setValueAtTime(Math.max(0.0002, nivel), ts);
        var rel = Math.max(0.02, p.relajar);
        g.gain.exponentialRampToValueAtTime(0.0001, ts + rel);
        fuentes.concat(paradas).forEach(function (o) { try { o.stop(ts + rel + 0.05); } catch (e) {} });
      },
      bend: function (cents) { fuentes.forEach(function (o, k) { o.detune.value = bases[k] + cents; }); }
    };
  }

  function P(o) {   // valores por defecto de un preset
    var d = { ondas: [{ tipo: 'sawtooth', nivel: 0.6 }], ancho: 0, sub: 0, ruido: 0, fm: 0, fmRatio: 2,
      corte: 0.5, corteMin: 200, corteMax: 8000, q: 1, golpeFiltro: 1.5, caidaFiltro: 0.3,
      ataque: 0.005, decaimiento: 0.3, sostener: 0.6, relajar: 0.15, volumen: 0.3 };
    for (var k in o) d[k] = o[k];
    return d;
  }

  // gm = programa General MIDI (base 0) que se escribe al exportar MIDI
  E.PRESETS = [
    // --- Bajos ---
    { id: 'bajo-curso', cat: 'Bajos', nombre: 'Bajo techno', gm: 38, desc: 'El bajo del curso: gordo, con un golpe de filtro.',
      p: P({ ondas: [{ tipo: 'sawtooth', nivel: 0.6 }, { tipo: 'square', nivel: 0.5, octava: -1 }], q: 6, corteMin: 120, corteMax: 3500, golpeFiltro: 3, caidaFiltro: 0.18, ataque: 0.004, decaimiento: 0.25, sostener: 0.6, relajar: 0.08, volumen: 0.45 }) },
    { id: 'sub', cat: 'Bajos', nombre: 'Sub grave', gm: 38, desc: 'Grave limpio y profundo. Se siente más de lo que se oye.',
      p: P({ ondas: [{ tipo: 'sine', nivel: 0.9 }, { tipo: 'triangle', nivel: 0.2 }], q: 0.8, corteMin: 80, corteMax: 1500, golpeFiltro: 1.2, caidaFiltro: 0.1, decaimiento: 0.3, sostener: 0.85, relajar: 0.1, volumen: 0.55 }) },
    { id: 'acid', cat: 'Bajos', nombre: 'Acid', gm: 87, desc: 'El clásico chillido ácido. Gira el brillo y la resonancia mientras suena.',
      p: P({ ondas: [{ tipo: 'sawtooth', nivel: 0.8 }], q: 14, corte: 0.35, corteMin: 150, corteMax: 5000, golpeFiltro: 5, caidaFiltro: 0.2, ataque: 0.003, decaimiento: 0.2, sostener: 0.5, relajar: 0.06, volumen: 0.33 }) },
    { id: 'bajo-pluck', cat: 'Bajos', nombre: 'Bajo corto', gm: 38, desc: 'Notas cortas y rebotonas, para líneas rápidas.',
      p: P({ ondas: [{ tipo: 'square', nivel: 0.5 }, { tipo: 'sawtooth', nivel: 0.4 }], q: 4, corteMin: 100, corteMax: 4000, golpeFiltro: 4, caidaFiltro: 0.12, decaimiento: 0.18, sostener: 0.15, relajar: 0.1, volumen: 0.45 }) },
    // --- Acordes y teclados ---
    { id: 'acordes-curso', cat: 'Acordes y teclados', nombre: 'Acordes del curso', gm: 89, desc: 'Sierras abiertas y suaves para acompañar.',
      p: P({ ondas: [{ tipo: 'sawtooth', nivel: 0.35, detune: -9 }, { tipo: 'sawtooth', nivel: 0.35, detune: 9 }, { tipo: 'triangle', nivel: 0.3, octava: -1 }], q: 1.5, corteMin: 300, corteMax: 7000, golpeFiltro: 1.6, caidaFiltro: 0.6, ataque: 0.03, decaimiento: 0.8, sostener: 0.55, relajar: 0.45, volumen: 0.18 }) },
    { id: 'stab', cat: 'Acordes y teclados', nombre: 'Stab techno', gm: 81, desc: 'Acordes cortos y con golpe, típicos del techno de Detroit.',
      p: P({ ondas: [{ tipo: 'sawtooth', nivel: 0.4, detune: -7 }, { tipo: 'sawtooth', nivel: 0.4, detune: 7 }, { tipo: 'square', nivel: 0.2 }], q: 5, corteMin: 250, corteMax: 6000, golpeFiltro: 4, caidaFiltro: 0.1, decaimiento: 0.2, sostener: 0.1, relajar: 0.15, volumen: 0.2 }) },
    { id: 'ep', cat: 'Acordes y teclados', nombre: 'Piano eléctrico', gm: 4, desc: 'Teclado suave y redondo, con un brillo de campana al golpe.',
      p: P({ ondas: [{ tipo: 'sine', nivel: 0.8 }, { tipo: 'triangle', nivel: 0.2 }], fm: 0.35, fmRatio: 1, q: 0.7, corte: 0.7, corteMin: 800, corteMax: 9000, golpeFiltro: 1.2, ataque: 0.003, decaimiento: 1.2, sostener: 0.3, relajar: 0.4, volumen: 0.3 }) },
    { id: 'organo', cat: 'Acordes y teclados', nombre: 'Órgano', gm: 16, desc: 'Sonido parejo mientras mantienes la tecla.',
      p: P({ ondas: [{ tipo: 'sine', nivel: 0.5 }, { tipo: 'sine', nivel: 0.3, octava: 1 }, { tipo: 'triangle', nivel: 0.3, octava: -1 }], q: 0.7, corte: 0.8, corteMin: 1000, corteMax: 12000, golpeFiltro: 1, ataque: 0.01, decaimiento: 0.1, sostener: 1, relajar: 0.08, volumen: 0.2 }) },
    // --- Melodías ---
    { id: 'melodia-curso', cat: 'Melodías', nombre: 'Melodía del curso', gm: 80, desc: 'Cuadrada brillante que se escucha por encima de todo.',
      p: P({ ondas: [{ tipo: 'square', nivel: 0.4 }, { tipo: 'sawtooth', nivel: 0.3, detune: 6 }], q: 4, corteMin: 500, corteMax: 9000, golpeFiltro: 2.5, caidaFiltro: 0.25, decaimiento: 0.3, sostener: 0.45, relajar: 0.18, volumen: 0.22 }) },
    { id: 'lead', cat: 'Melodías', nombre: 'Lead brillante', gm: 81, desc: 'Melodía larga y gorda, para el momento principal.',
      p: P({ ondas: [{ tipo: 'sawtooth', nivel: 0.5 }, { tipo: 'square', nivel: 0.35, detune: 7 }], ancho: 4, q: 3, corteMin: 600, corteMax: 10000, golpeFiltro: 1.6, ataque: 0.005, decaimiento: 0.3, sostener: 0.7, relajar: 0.2, volumen: 0.2 }) },
    { id: 'pluck', cat: 'Melodías', nombre: 'Pluck', gm: 45, desc: 'Notas que se apagan solas, como una cuerda pellizcada.',
      p: P({ ondas: [{ tipo: 'triangle', nivel: 0.6 }, { tipo: 'sawtooth', nivel: 0.3 }], q: 2, corteMin: 300, corteMax: 8000, golpeFiltro: 4, caidaFiltro: 0.15, decaimiento: 0.25, sostener: 0.05, relajar: 0.25, volumen: 0.3 }) },
    { id: 'campana', cat: 'Melodías', nombre: 'Campana', gm: 14, desc: 'Brillo metálico que queda sonando.',
      p: P({ ondas: [{ tipo: 'sine', nivel: 0.9 }], fm: 0.8, fmRatio: 3.5, q: 0.7, corte: 0.9, corteMin: 1000, corteMax: 14000, golpeFiltro: 1, decaimiento: 1.6, sostener: 0.01, relajar: 1, volumen: 0.25 }) },
    // --- Atmósferas ---
    { id: 'pad', cat: 'Atmósferas', nombre: 'Pad cálido', gm: 89, desc: 'Entra lento y llena el fondo. Ideal para acordes largos.',
      p: P({ ondas: [{ tipo: 'sawtooth', nivel: 0.35 }, { tipo: 'sawtooth', nivel: 0.35 }, { tipo: 'triangle', nivel: 0.3, octava: -1 }], ancho: 10, q: 1, corte: 0.45, corteMin: 200, corteMax: 5000, golpeFiltro: 1.2, caidaFiltro: 1, ataque: 0.6, decaimiento: 1.5, sostener: 0.8, relajar: 1.2, volumen: 0.16 }) },
    { id: 'cuerdas', cat: 'Atmósferas', nombre: 'Cuerdas', gm: 48, desc: 'Un colchón de cuerdas sintéticas.',
      p: P({ ondas: [{ tipo: 'sawtooth', nivel: 0.3 }, { tipo: 'sawtooth', nivel: 0.3 }, { tipo: 'sawtooth', nivel: 0.3, octava: 1 }], ancho: 14, q: 0.8, corteMin: 300, corteMax: 6000, golpeFiltro: 1, ataque: 0.35, decaimiento: 0.8, sostener: 0.85, relajar: 0.8, volumen: 0.14 }) },
    { id: 'viento', cat: 'Atmósferas', nombre: 'Viento', gm: 122, desc: 'Ruido suave con tono, para intros y transiciones.',
      p: P({ ondas: [{ tipo: 'triangle', nivel: 0.2 }], ruido: 0.8, q: 6, corte: 0.4, corteMin: 300, corteMax: 6000, golpeFiltro: 1, ataque: 0.8, decaimiento: 1, sostener: 0.8, relajar: 1.5, volumen: 0.25 }) }
  ];
  E.preset = function (id) { return E.PRESETS.filter(function (x) { return x.id === id; })[0] || E.PRESETS[0]; };
  E.nuevoSinte = function (id) { var pr = E.preset(id); return { tipo: 'sinte', preset: pr.id, p: E.copia(pr.p) }; };

  // Parámetros del sinte que se muestran en el panel (con palabras simples)
  E.PARAMS_SINTE = [
    { k: 'corte', grupo: 'Filtro', nombre: 'Brillo', desc: 'Más a la derecha, más agudos y más brillante.', min: 0, max: 1, paso: 0.01 },
    { k: 'q', grupo: 'Filtro', nombre: 'Resonancia', desc: 'Hace "chillar" el filtro. Muy alto suena ácido.', min: 0.5, max: 20, paso: 0.1 },
    { k: 'golpeFiltro', grupo: 'Filtro', nombre: 'Golpe del filtro', desc: 'Cuánto se abre el filtro justo al tocar.', min: 1, max: 8, paso: 0.1 },
    { k: 'caidaFiltro', grupo: 'Filtro', nombre: 'Cierre del filtro', desc: 'Cuánto tarda en cerrarse después del golpe.', min: 0.02, max: 2, paso: 0.01, u: 's' },
    { k: 'ataque', grupo: 'Volumen en el tiempo', nombre: 'Ataque', desc: 'Lo que tarda en entrar. Alto = entra suave.', min: 0.002, max: 2, paso: 0.001, u: 's' },
    { k: 'decaimiento', grupo: 'Volumen en el tiempo', nombre: 'Caída', desc: 'Lo que tarda en bajar después del golpe.', min: 0.02, max: 3, paso: 0.01, u: 's' },
    { k: 'sostener', grupo: 'Volumen en el tiempo', nombre: 'Sostenido', desc: 'Volumen mientras mantienes la tecla.', min: 0, max: 1, paso: 0.01 },
    { k: 'relajar', grupo: 'Volumen en el tiempo', nombre: 'Cola', desc: 'Lo que sigue sonando al soltar la tecla.', min: 0.02, max: 3, paso: 0.01, u: 's' },
    { k: 'ancho', grupo: 'Carácter', nombre: 'Grosor', desc: 'Desafina un poco los osciladores para que suene más ancho.', min: 0, max: 30, paso: 0.5 },
    { k: 'sub', grupo: 'Carácter', nombre: 'Sub grave', desc: 'Añade una octava grave por debajo.', min: 0, max: 1, paso: 0.01 },
    { k: 'ruido', grupo: 'Carácter', nombre: 'Ruido', desc: 'Añade soplido o aire.', min: 0, max: 1, paso: 0.01 },
    { k: 'fm', grupo: 'Carácter', nombre: 'Metálico (FM)', desc: 'Añade brillo de campana al golpe.', min: 0, max: 1, paso: 0.01 },
    { k: 'volumen', grupo: 'Carácter', nombre: 'Nivel', desc: 'Volumen del instrumento antes del mezclador.', min: 0.02, max: 0.8, paso: 0.01 }
  ];
  E.ONDAS = [
    { id: 'sawtooth', nombre: 'Sierra (brillante)' }, { id: 'square', nombre: 'Cuadrada (hueca)' },
    { id: 'triangle', nombre: 'Triángulo (suave)' }, { id: 'sine', nombre: 'Seno (pura)' }
  ];

  // =====================================================================
  // Samples
  // =====================================================================
  function tocarBuffer(ctx, out, buf, v, t, rate, sostenido) {
    var s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buf; s.playbackRate.value = rate || 1;
    var pico = 0.15 + 0.85 * Math.max(0.05, v);
    g.gain.setValueAtTime(pico, t);
    s.connect(g); g.connect(out); s.start(t);
    var soltada = false;
    return {
      soltar: function (ts) {
        if (!sostenido || soltada) return; soltada = true;
        ts = Math.max(ts, t + 0.01);
        g.gain.setValueAtTime(pico, ts); g.gain.exponentialRampToValueAtTime(0.0001, ts + 0.12);
        try { s.stop(ts + 0.15); } catch (e) {}
      },
      bend: function (c) { s.detune.value = c; }
    };
  }

  // =====================================================================
  // Punto de entrada
  // =====================================================================
  E.tocarNota = function (ctx, out, pista, nota, v, t) {
    var ins = pista.instr;
    v = Math.max(0.05, Math.min(1, v));
    if (!ins) return NADA;
    if (ins.tipo === 'bateria') {
      var pad = ins.pads[((nota % 16) + 16) % 16];
      if (!pad) return NADA;
      if (pad.sample) {
        var buf = E.audio && E.audio.buffer(pad.sample);
        if (buf) return tocarBuffer(ctx, out, buf, v * (pad.ganancia == null ? 1 : pad.ganancia), t, Math.pow(2, (pad.tono || 0) / 12), false);
        return NADA;
      }
      (E.VOCES[pad.voz] || E.VOCES.kick).fn(ctx, out, t, v);
      return NADA;
    }
    if (ins.tipo === 'sinte') return vozSinte(ctx, out, ins.p, nota, v, t);
    if (ins.tipo === 'sampler') {
      var b = ins.sample && E.audio && E.audio.buffer(ins.sample);
      if (!b) return NADA;
      return tocarBuffer(ctx, out, b, v, t, Math.pow(2, (nota - (ins.raiz || 60)) / 12), true);
    }
    return NADA;
  };

  // Descripción corta del instrumento de una pista
  E.nombreInstr = function (pista) {
    var ins = pista.instr;
    if (pista.tipo === 'audio') return 'Audio';
    if (!ins) return '—';
    if (ins.tipo === 'bateria') { var k = E.KITS.filter(function (x) { return x.id === ins.kit; })[0]; return k ? k.nombre : 'Batería'; }
    if (ins.tipo === 'sinte') return E.preset(ins.preset).nombre;
    if (ins.tipo === 'sampler') return 'Sampler' + (ins.nombre ? ': ' + ins.nombre : '');
    return '—';
  };
})(window.EST);
