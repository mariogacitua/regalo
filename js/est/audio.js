/*
 * est/audio.js
 * Motor de audio del estudio:
 *   - Mezcla: un canal por pista (efectos -> filtro DJ -> paneo -> volumen) + envíos a Reverb y Eco + salida general.
 *   - Transporte: reproducir desde cualquier compás, ciclo (bucle), metrónomo y cuenta regresiva.
 *   - Grabación: notas MIDI (teclas y pads) y audio (micrófono / interfaz).
 *   - Exportar: la misma mezcla se arma en un OfflineAudioContext para crear el WAV.
 */
window.EST = window.EST || {};

(function (E) {
  'use strict';

  var A = E.audio = E.audio || {};
  var LOOKAHEAD = 0.12;
  var ctx = null, mezcla = null, metro = null;

  function P() { return E.proyecto.actual(); }
  function ganancia(t, haySolo) { var suena = haySolo ? t.solo : !t.mute; return suena ? t.volumen * t.volumen * 1.25 : 0; }

  // =====================================================================
  // Mezcla (sirve para el contexto en vivo y para exportar)
  // =====================================================================
  function cadena(ctx, entrada, salida, lista, efectos, info) {
    // lista: instancias actuales; efectos: definición del proyecto
    try { entrada.disconnect(); } catch (e) {}
    lista.forEach(function (x) { try { x.inst.salida.disconnect(); } catch (e) {} });
    var nuevas = efectos.map(function (fx) {
      var ya = lista.filter(function (x) { return x.id === fx.id; })[0];
      var inst = ya ? ya.inst : E.EFECTOS[fx.tipo].crear(ctx, fx.p, info);
      return { id: fx.id, inst: inst };
    });
    var ultimo = entrada;
    nuevas.forEach(function (x, i) {
      if (!efectos[i].on) return;
      ultimo.connect(x.inst.entrada); ultimo = x.inst.salida;
    });
    ultimo.connect(salida);
    return nuevas;
  }
  function firma(efectos) { return efectos.map(function (f) { return f.id + (f.on ? '1' : '0'); }).join(','); }

  function construirMezcla(c, destino) {
    var offline = !(c instanceof (window.AudioContext || window.webkitAudioContext));
    var m = { ctx: c, canales: {}, info: { bpm: function () { return P().bpm; } } };
    // Salida general: suma -> efectos -> volumen -> compresor -> limitador
    m.suma = c.createGain();
    m.fxSalida = c.createGain();
    m.fader = c.createGain();
    var comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.15;
    var lim = c.createDynamicsCompressor();
    lim.threshold.value = -2; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.05;
    // recorte suave final: nunca pasa de 0 dB (evita la distorsión digital en el WAV)
    var suave = c.createWaveShaper(), curva = new Float32Array(2048);
    for (var i = 0; i < curva.length; i++) {
      var x = (i / (curva.length - 1)) * 4 - 2, ax = Math.abs(x);
      curva[i] = Math.sign(x) * (ax < 0.8 ? ax : 0.8 + 0.2 * Math.tanh((ax - 0.8) / 0.2));
    }
    suave.curve = curva;
    m.fxSalida.connect(m.fader); m.fader.connect(comp); comp.connect(lim); lim.connect(suave); suave.connect(destino);
    m.salida = suave;
    m.fxMaster = []; m.firmaMaster = null;
    // Envíos: Reverb y Eco compartidos
    m.revIn = c.createGain();
    m.rev = c.createConvolver();
    m.revIn.connect(m.rev); m.rev.connect(m.suma);
    m.ecoIn = c.createGain();
    m.eco = c.createDelay(4);
    var ecoFb = c.createGain(), ecoLp = c.createBiquadFilter(), ecoHp = c.createBiquadFilter();
    ecoLp.type = 'lowpass'; ecoLp.frequency.value = 4500; ecoHp.type = 'highpass'; ecoHp.frequency.value = 200;
    m.ecoIn.connect(m.eco); m.eco.connect(ecoLp); ecoLp.connect(ecoHp); ecoHp.connect(ecoFb); ecoFb.connect(m.eco);
    var ecoOut = c.createGain(); ecoOut.gain.value = 0.8; ecoHp.connect(ecoOut); ecoOut.connect(m.suma);
    m.ecoFb = ecoFb;
    m.claveRev = '';

    m.sincronizar = function (p, opciones) {
      opciones = opciones || {};
      var haySolo = p.pistas.some(function (t) { return t.solo; });
      var vivos = {};
      p.pistas.forEach(function (t) {
        vivos[t.id] = 1;
        var ch = m.canales[t.id] || (m.canales[t.id] = crearCanal(c, m));
        if (ch.firma !== firma(t.efectos)) { ch.fx = cadena(c, ch.entrada, ch.lp, ch.fx, t.efectos, m.info); ch.firma = firma(t.efectos); }
        t.efectos.forEach(function (fx, i) { if (ch.fx[i]) ch.fx[i].inst.set(fx.p); });
        var g = ganancia(t, haySolo);
        if (opciones.soloPista && opciones.soloPista !== t.id) g = 0;
        fijar(ch.fader.gain, g);
        fijar(ch.pan.pan, t.pan || 0);
        var f = t.filtro || 0;
        fijar(ch.lp.frequency, f < 0 ? 20000 * Math.pow(180 / 20000, -f) : 20000);
        fijar(ch.hp.frequency, f > 0 ? 20 * Math.pow(5000 / 20, f) : 10);
        fijar(ch.envRev.gain, t.envRev || 0);
        fijar(ch.envEco.gain, t.envEco || 0);
      });
      Object.keys(m.canales).forEach(function (id) {
        if (vivos[id]) return;
        try { m.canales[id].fader.disconnect(); m.canales[id].entrada.disconnect(); } catch (e) {}
        delete m.canales[id];
      });
      var ms = p.master;
      if (m.firmaMaster !== firma(ms.efectos)) { m.fxMaster = cadena(c, m.suma, m.fxSalida, m.fxMaster, ms.efectos, m.info); m.firmaMaster = firma(ms.efectos); }
      ms.efectos.forEach(function (fx, i) { if (m.fxMaster[i]) m.fxMaster[i].inst.set(fx.p); });
      fijar(m.fader.gain, ms.volumen * ms.volumen * 1.25);
      var cr = ms.reverb.tamano + '|' + ms.reverb.brillo;
      if (cr !== m.claveRev) {
        m.claveRev = cr;
        clearTimeout(m.tRev);
        if (!m.rev.buffer || !opciones.vivo) m.rev.buffer = E.respuestaReverb(c, ms.reverb.tamano, ms.reverb.brillo);
        else m.tRev = setTimeout(function () { m.rev.buffer = E.respuestaReverb(c, ms.reverb.tamano, ms.reverb.brillo); }, 150);
      }
      fijar(m.eco.delayTime, Math.min(3.9, ms.eco.tiempo * 60 / p.bpm));
      fijar(ecoFb.gain, ms.eco.repet);
      // efectos que siguen el tempo
      p.pistas.forEach(function (t) { var ch = m.canales[t.id]; t.efectos.forEach(function (fx, i) { if (ch.fx[i] && ch.fx[i].inst.sigueTempo) ch.fx[i].inst.set(fx.p); }); });
    };
    function fijar(param, v) {
      if (offline) param.value = v;
      else param.setTargetAtTime(v, c.currentTime, 0.015);
    }
    return m;
  }

  function crearCanal(c, m) {
    var ch = { entrada: c.createGain(), lp: c.createBiquadFilter(), hp: c.createBiquadFilter(), pan: c.createStereoPanner(),
      fader: c.createGain(), envRev: c.createGain(), envEco: c.createGain(), fx: [], firma: null };
    ch.lp.type = 'lowpass'; ch.lp.frequency.value = 20000; ch.lp.Q.value = 0.9;
    ch.hp.type = 'highpass'; ch.hp.frequency.value = 10; ch.hp.Q.value = 0.9;
    ch.envRev.gain.value = 0; ch.envEco.gain.value = 0;
    ch.entrada.connect(ch.lp); ch.lp.connect(ch.hp); ch.hp.connect(ch.pan); ch.pan.connect(ch.fader);
    ch.fader.connect(m.suma); ch.fader.connect(ch.envRev); ch.fader.connect(ch.envEco);
    ch.envRev.connect(m.revIn); ch.envEco.connect(m.ecoIn);
    return ch;
  }

  // =====================================================================
  // Contexto en vivo
  // =====================================================================
  function iniciar() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
    mezcla = construirMezcla(ctx, ctx.destination);
    metro = ctx.createGain(); metro.gain.value = 0.55; metro.connect(ctx.destination);
    mezcla.medidor = ctx.createAnalyser(); mezcla.medidor.fftSize = 1024; mezcla.salida.connect(mezcla.medidor);
    if (P()) mezcla.sincronizar(P(), { vivo: true });
    ctx.onstatechange = function () { E.emit('sonido'); };
    E.emit('sonido');
    return ctx;
  }
  A.iniciar = iniciar;
  A.despertar = function () { if (iniciar() && ctx.state !== 'running') ctx.resume().then(function () { E.emit('sonido'); }); };
  A.listo = function () { return !!ctx && ctx.state === 'running'; };
  A.ctx = function () { return ctx; };
  A.latencia = function () { return ctx ? (ctx.baseLatency || 0) + (ctx.outputLatency || 0) : 0; };
  A.sincronizar = function () { if (mezcla && P()) mezcla.sincronizar(P(), { vivo: true }); };
  A.canal = function (id) { return mezcla && mezcla.canales[id]; };
  A.medidorMaster = function () { return mezcla && mezcla.medidor; };
  A.medidorPista = function (id) {
    var ch = A.canal(id); if (!ch) return null;
    if (!ch.medidor) { ch.medidor = ctx.createAnalyser(); ch.medidor.fftSize = 512; ch.fader.connect(ch.medidor); }
    return ch.medidor;
  };

  E.on('cambio', function () { A.sincronizar(); });
  E.on('proyecto', function () { A.sincronizar(); });

  // Tocar en vivo (teclas, pads, clic en el editor)
  A.tocarVivo = function (pista, nota, vel) {
    A.despertar();
    if (!ctx) return null;
    A.sincronizar();
    var ch = A.canal(pista.id);
    if (!ch) return null;
    return E.tocarNota(ctx, ch.entrada, pista, nota, vel, ctx.currentTime);
  };

  // =====================================================================
  // Programar notas y audio de un tramo de la canción
  // =====================================================================
  // o: { ctx, salida(pista) -> nodo, ba, bb, t(b) -> segundos, corte (tiempo límite), arranque (bool), pase, fuentes[] }
  function programar(o) {
    var p = P(), spb = 60 / p.bpm;
    p.pistas.forEach(function (t) {
      var out = o.salida(t); if (!out) return;
      t.clips.forEach(function (c) {
        if (c.audio) {
          var L = c.dur / spb, ini = c.inicio, fin = ini + L, desde = null;
          if (ini >= o.ba && ini < o.bb) desde = ini;
          else if (o.arranque && ini < o.ba && fin > o.ba + 0.01) desde = o.ba;
          if (desde == null) return;
          var buf = A.buffer(c.audio); if (!buf) return;
          var hasta = Math.min(fin, o.corte);
          if (hasta <= desde) return;
          var s = o.ctx.createBufferSource(), g = o.ctx.createGain();
          s.buffer = buf;
          var t0 = o.t(desde), t1 = o.t(hasta), gan = c.ganancia == null ? 1 : c.ganancia;
          var desplaz = (c.offset || 0) + (desde - ini) * spb;
          g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gan, t0 + 0.004);
          g.gain.setValueAtTime(gan, Math.max(t0 + 0.005, t1 - 0.006)); g.gain.linearRampToValueAtTime(0, t1);
          s.connect(g); g.connect(out);
          s.start(t0, Math.max(0, desplaz), Math.max(0.01, t1 - t0));
          if (o.fuentes) o.fuentes.push(s);
          return;
        }
        for (var k = 0; k < c.notas.length; k++) {
          var n = c.notas[k];
          if (n.i < 0 || n.i >= c.largo) continue;
          var ab = c.inicio + n.i;
          if (ab < o.ba || ab >= o.bb) continue;
          if (o.pase != null && n._saltar === o.pase) continue;
          var tt = o.t(ab);
          var fn = Math.min(ab + n.d, c.inicio + c.largo, o.corte);
          E.tocarNota(o.ctx, out, t, n.n, n.v / 127, tt).soltar(o.t(Math.max(fn, ab + 0.05)));
        }
      });
    });
  }

  // =====================================================================
  // Transporte
  // =====================================================================
  var T = A.transporte = {
    estado: 'parado',       // 'parado' | 'sonando'
    desde: 0,               // dónde empezó a sonar (Parar vuelve aquí)
    cabezal: 0,             // posición cuando está parado
    grab: null              // grabación en curso
  };
  var segs = [], progT = 0, reloj = null, buses = {}, fuentes = [], contadorPases = 0;

  function spb() { return 60 / P().bpm; }
  function finSegmento(b0) {
    var p = P();
    if (p.ciclo.on && !(T.grab && T.grab.tipo === 'audio') && b0 < p.ciclo.fin && p.ciclo.fin > p.ciclo.ini) return p.ciclo.fin;
    return Infinity;
  }
  function nuevoSeg(d) {
    d.spb = d.spb || spb();
    d.pase = d.pase != null ? d.pase : ++contadorPases;
    if (d.fin == null) d.fin = d.tipo === 'conteo' ? d.b0 + 4 : finSegmento(d.b0);
    segs.push(d);
    if (segs.length > 6) segs.shift();
    return d;
  }
  function segEn(t) {
    for (var i = segs.length - 1; i >= 0; i--) if (segs[i].t0 <= t) return segs[i];
    return segs[0];
  }
  function tiempoAbeat(t) { var s = segEn(t); return s ? s.b0 + (t - s.t0) / s.spb : null; }
  A.beatEn = tiempoAbeat;

  function busDe(t) {
    var ch = A.canal(t.id); if (!ch) return null;
    if (!buses[t.id]) { buses[t.id] = ctx.createGain(); buses[t.id].connect(ch.entrada); }
    return buses[t.id];
  }
  function cortarBuses() {
    Object.keys(buses).forEach(function (id) {
      var b = buses[id];
      b.gain.setTargetAtTime(0, ctx.currentTime, 0.012);
      setTimeout(function () { try { b.disconnect(); } catch (e) {} }, 250);
    });
    buses = {};
    fuentes.forEach(function (s) { try { s.stop(ctx.currentTime + 0.05); } catch (e) {} });
    fuentes = [];
  }

  function programarSeg(s, ba, bb) {
    if (bb <= ba) return;
    var tDe = function (b) { return s.t0 + (b - s.b0) * s.spb; };
    var p = P();
    // metrónomo
    if (p.metronomo || s.tipo === 'conteo') {
      for (var k = Math.ceil(ba - 1e-9); k < bb; k++) {
        var fuerte = s.tipo === 'conteo' ? (k - s.b0) % 4 === 0 : ((k % 4) + 4) % 4 === 0;
        MPK.motor.clic(ctx, metro, tDe(k), fuerte);
      }
    }
    if (s.tipo === 'conteo') return;
    programar({ ctx: ctx, salida: busDe, ba: ba, bb: bb, t: tDe, corte: s.fin, arranque: s.nuevo, pase: s.pase, fuentes: fuentes });
    s.nuevo = false;
  }

  function tick() {
    if (T.estado === 'parado') return;
    var objetivo = ctx.currentTime + LOOKAHEAD, vueltas = 0;
    while (progT < objetivo - 1e-6 && vueltas++ < 64) {
      var s = segs[segs.length - 1];
      var ba = s.b0 + (progT - s.t0) / s.spb, bb = s.b0 + (objetivo - s.t0) / s.spb;
      if (bb >= s.fin) {
        programarSeg(s, ba, s.fin);
        var tFin = s.t0 + (s.fin - s.b0) * s.spb;
        if (s.tipo === 'conteo') nuevoSeg({ tipo: 'normal', t0: tFin, b0: s.fin, nuevo: true });
        else nuevoSeg({ tipo: 'normal', t0: tFin, b0: P().ciclo.ini, nuevo: true });
        progT = tFin;
        E.emit('vuelta');
      } else {
        programarSeg(s, ba, bb);
        progT = objetivo;
      }
    }
    // fin automático: pasada la última nota (si no estás grabando ni en ciclo)
    var b = A.posicion();
    var fin = E.proyecto.fin();
    if (!T.grab && !P().ciclo.on && fin > 0 && b != null && b > Math.ceil(fin / 4) * 4 + 4) T.parar();
  }

  // Cambió el tempo o el ciclo mientras suena: seguir desde lo ya programado
  function reanclar(conservarPase) {
    if (T.estado === 'parado' || !segs.length) return;
    var s = segs[segs.length - 1];
    if (s.tipo === 'conteo') return;
    var b = s.b0 + (progT - s.t0) / s.spb;
    if (s.fin !== Infinity && b >= s.fin) b = P().ciclo.ini;
    nuevoSeg({ tipo: 'normal', t0: progT, b0: b, pase: conservarPase ? s.pase : undefined });
  }
  A.reanclar = function () { reanclar(true); };

  T.reproducir = function (desde, opciones) {
    opciones = opciones || {};
    A.despertar();
    if (!ctx) return;
    A.sincronizar();
    if (T.estado !== 'parado') detener(true);
    var p = P();
    if (desde == null) desde = T.cabezal;
    if (p.ciclo.on && !opciones.sinCiclo && (desde < p.ciclo.ini || desde >= p.ciclo.fin)) desde = p.ciclo.ini;
    T.desde = desde;
    segs = [];
    var t0 = ctx.currentTime + 0.06;
    if (opciones.conteo) nuevoSeg({ tipo: 'conteo', t0: t0, b0: desde - 4 });
    else nuevoSeg({ tipo: 'normal', t0: t0, b0: desde, nuevo: true });
    progT = t0;
    T.estado = 'sonando';
    clearInterval(reloj); reloj = setInterval(tick, 25);
    tick();
    E.emit('transporte');
  };

  function detener(silencioso) {
    clearInterval(reloj); reloj = null;
    if (T.grab) terminarGrabacion();
    if (ctx) cortarBuses();
    T.estado = 'parado';
    segs = [];
    if (!silencioso) E.emit('transporte');
  }
  T.parar = function () {
    var estaba = T.estado !== 'parado';
    detener(false);
    if (estaba) T.cabezal = T.desde;
    else T.cabezal = P().ciclo.on ? P().ciclo.ini : 0;   // segundo clic en Parar: al principio
    E.emit('cabezal');
  };
  T.alternar = function () { if (T.estado === 'parado') T.reproducir(); else T.parar(); };
  T.irA = function (b) {
    T.cabezal = Math.max(0, b);
    if (T.estado !== 'parado') T.reproducir(T.cabezal, { sinCiclo: true });
    E.emit('cabezal');
  };
  A.posicion = function () {
    if (T.estado === 'parado' || !ctx || !segs.length) return T.cabezal;
    return tiempoAbeat(ctx.currentTime - A.latencia());
  };
  E.on('tempo', function () { reanclar(true); A.sincronizar(); });
  E.on('ciclo', function () { reanclar(true); });

  // =====================================================================
  // Grabación
  // =====================================================================
  // pista: la pista seleccionada. MIDI = notas; audio = micrófono.
  T.grabar = function (pista) {
    if (!pista) return;
    A.despertar();
    if (T.grab) { terminarGrabacion(); E.emit('transporte'); return; }
    if (pista.tipo === 'audio') {
      return A.mic.preparar().then(function () { empezarGrabacion(pista); })
        .catch(function (e) { E.emit('aviso', { texto: mensajeMic(e), tipo: 'error' }); });
    }
    empezarGrabacion(pista);
  };

  function empezarGrabacion(pista) {
    E.proyecto.puntoDeHistorial();
    var sonando = T.estado !== 'parado';
    T.grab = { pistaId: pista.id, tipo: pista.tipo, pendientes: {}, clipNuevo: null, notas: 0 };
    if (!sonando) T.reproducir(null, { conteo: P().precuenta, sinCiclo: pista.tipo === 'audio' });
    var s0 = segs[segs.length - 1];
    if (pista.tipo === 'audio') {
      var inicioCancion = s0.tipo === 'conteo' ? s0.t0 + 4 * s0.spb : ctx.currentTime;
      T.grab.tInicio = inicioCancion;
      A.mic.capturar(true);
      reanclar(true);          // sin ciclo mientras grabas audio
    }
    E.emit('transporte');
    E.emit('grabacion', { accion: 'inicio', pista: pista.id });
  }

  function terminarGrabacion() {
    var g = T.grab; if (!g) return;
    T.grab = null;
    var pista = E.proyecto.pista(g.pistaId);
    if (g.tipo === 'audio') {
      var datos = A.mic.capturar(false);
      if (pista && datos) guardarToma(pista, g, datos);
    } else {
      // notas que quedaron apretadas
      var b = tiempoAbeat(ctx.currentTime - A.latencia());
      Object.keys(g.pendientes).forEach(function (n) { var pd = g.pendientes[n]; agregarNota(g, +n, pd.vel, pd.b, (b || pd.b + 0.25) - pd.b); });
      if (g.notas) E.proyecto.tocar('notas');
    }
    E.emit('grabacion', { accion: 'fin', pista: g.pistaId, notas: g.notas });
    if (T.estado !== 'parado' && segs.length) reanclar(true);   // vuelve el ciclo si estaba
  }
  T.grabando = function () { return !!T.grab; };

  function cuantizar(x) { var q = P().cuantizar; return q ? Math.round(x / q) * q : Math.round(x * 96) / 96; }

  function agregarNota(g, nota, vel, b, dur) {
    var p = P(), pista = E.proyecto.pista(g.pistaId); if (!pista) return;
    if (b < 0) return;
    if (dur <= 0) { dur = p.ciclo.on ? p.ciclo.fin - b : 0.25; }   // nota que cruzó la vuelta del ciclo
    var q = cuantizar(b);
    if (p.ciclo.on && q >= p.ciclo.fin && b < p.ciclo.fin) q -= (p.ciclo.fin - p.ciclo.ini);
    var d = p.cuantizar && dur > p.cuantizar * 0.75 ? Math.max(p.cuantizar, Math.round(dur / p.cuantizar) * p.cuantizar) : Math.max(0.06, dur);
    // clip donde cae la nota
    var clip = pista.clips.filter(function (c) { return !c.audio && q >= c.inicio && q < c.inicio + c.largo; })[0];
    if (!clip && g.clipNuevo && q >= g.clipNuevo.inicio) clip = g.clipNuevo;
    if (!clip) {
      if (p.ciclo.on && q >= p.ciclo.ini && q < p.ciclo.fin) clip = E.clipMidi(p.ciclo.ini, p.ciclo.fin - p.ciclo.ini);
      else clip = E.clipMidi(Math.floor(q / 4) * 4, 4);
      pista.clips.push(clip); g.clipNuevo = clip;
    }
    var rel = q - clip.inicio;
    if (rel + Math.min(d, 0.25) > clip.largo) clip.largo = Math.ceil((rel + Math.min(d, 0.25)) / 4) * 4;
    clip.notas = clip.notas.filter(function (o) { return !(o.n === nota && Math.abs(o.i - rel) < 0.01); });
    var s = segEn(ctx.currentTime);
    var obj = { n: nota, v: vel, i: rel, d: d };
    if (s) obj._saltar = s.pase;          // ya la escuchaste en vivo en esta vuelta
    clip.notas.push(obj);
    g.notas++;
    E.emit('nota-grabada', { pista: pista.id, clip: clip.id });
  }

  // Lo llama la app con cada nota en vivo
  T.notaEntra = function (pista, nota, vel, esPad) {
    var g = T.grab;
    if (!g || g.tipo !== 'midi' || g.pistaId !== pista.id) return;
    var t = ctx.currentTime - A.latencia(), s = segEn(t), b = tiempoAbeat(t);
    if (b == null || !s) return;
    if (s.tipo === 'conteo') {                 // tocaste durante la cuenta
      if (b < s.fin - 0.35) return;
      b = s.fin;                               // justo antes del "1": cuenta como el 1
    } else if (b < s.b0 && b > s.b0 - 0.35) b = s.b0;
    if (esPad) agregarNota(g, nota, vel, b, 0.25);
    else g.pendientes[nota] = { b: b, vel: vel };
  };
  T.notaSale = function (pista, nota) {
    var g = T.grab;
    if (!g || g.tipo !== 'midi' || g.pistaId !== pista.id) return;
    var pd = g.pendientes[nota]; if (!pd) return;
    delete g.pendientes[nota];
    var b = tiempoAbeat(ctx.currentTime - A.latencia());
    agregarNota(g, nota, pd.vel, pd.b, b - pd.b);
  };

  function guardarToma(pista, g, datos) {
    var sr = datos.sr, comp = A.mic.compensacion();
    // muestra que corresponde al inicio de la canción
    var tPrimero = datos.t0, desdeT = Math.max(tPrimero, g.tInicio + comp);
    var ini = Math.max(0, Math.round((desdeT - tPrimero) * sr));
    var muestras = datos.muestras.subarray(ini);
    if (muestras.length < sr * 0.2) { E.emit('aviso', { texto: 'La toma de audio fue demasiado corta.', tipo: 'info' }); return; }
    var inicio = Math.max(0, tiempoAbeatLineal(desdeT - comp));
    var nombre = E.biblioteca.siguienteNombreGrabacion();
    E.biblioteca.guardarCanales([muestras], sr, nombre, 'grabacion').then(function (id) {
      var clip = { id: E.uid(), inicio: inicio, audio: id, offset: 0, dur: muestras.length / sr, ganancia: 1, nombre: nombre };
      var t = E.proyecto.pista(pista.id); if (!t) return;
      t.clips.push(clip);
      E.proyecto.tocar('clips');
      E.emit('aviso', { texto: 'Grabado: ' + nombre + ' (' + E.segundosTexto(clip.dur) + '). Quedó también en "Mis sonidos".', tipo: 'ok' });
    }).catch(function (e) { console.error(e); E.emit('aviso', { texto: 'No se pudo guardar la grabación de audio.', tipo: 'error' }); });
  }
  // Durante la grabación de audio no hay ciclo, así que el tiempo avanza en línea recta
  function tiempoAbeatLineal(t) { return tiempoAbeat(t); }

  // =====================================================================
  // Micrófono / entrada de audio
  // =====================================================================
  var CODIGO_CAPTURA =
    "class Captura extends AudioWorkletProcessor{constructor(){super();this.on=false;this.port.onmessage=e=>{this.on=e.data}}" +
    "process(ins){const i=ins[0];if(this.on&&i&&i.length){const n=i[0].length,d=new Float32Array(n);" +
    "for(let c=0;c<i.length;c++){const x=i[c];for(let k=0;k<n;k++)d[k]+=x[k]/i.length}" +
    "this.port.postMessage({t:currentTime,d:d},[d.buffer])}return true}}registerProcessor('mpk-captura',Captura);";

  var mic = { stream: null, fuente: null, nodo: null, medidor: null, monitor: null, trozos: [], capturando: false, dispositivo: null, destinoMonitor: null };
  A.mic = {
    activo: function () { return !!mic.stream; },
    preparar: function (deviceId) {
      A.despertar();
      if (mic.stream && (deviceId == null || deviceId === mic.dispositivo)) return Promise.resolve();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('sin-mic'));
      A.mic.cerrar();
      var restr = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
      if (deviceId) restr.deviceId = { exact: deviceId };
      return navigator.mediaDevices.getUserMedia({ audio: restr }).then(function (st) {
        mic.stream = st; mic.dispositivo = deviceId || null;
        mic.fuente = ctx.createMediaStreamSource(st);
        mic.medidor = ctx.createAnalyser(); mic.medidor.fftSize = 1024;
        mic.fuente.connect(mic.medidor);
        mic.monitor = ctx.createGain(); mic.monitor.gain.value = 0;
        mic.fuente.connect(mic.monitor);
        return crearCaptura().then(function () { A.mic.rutear(); E.emit('mic'); });
      });
    },
    cerrar: function () {
      if (mic.stream) mic.stream.getTracks().forEach(function (t) { t.stop(); });
      try { if (mic.fuente) mic.fuente.disconnect(); } catch (e) {}
      mic.stream = mic.fuente = null;
      E.emit('mic');
    },
    medidor: function () { return mic.medidor; },
    // Escuchar el micrófono a través de la pista de audio seleccionada (con sus efectos)
    rutear: function () {
      if (!mic.monitor) return;
      try { mic.monitor.disconnect(); } catch (e) {}
      var sel = E.app && E.app.pistaSel && E.app.pistaSel();
      if (sel && sel.tipo === 'audio') {
        var ch = A.canal(sel.id);
        if (ch) mic.monitor.connect(ch.entrada);
        mic.monitor.gain.setTargetAtTime(sel.monitor ? 1 : 0, ctx.currentTime, 0.02);
      } else mic.monitor.gain.value = 0;
    },
    capturar: function (on) {
      if (on) { mic.trozos = []; mic.capturando = true; enviar(true); return null; }
      mic.capturando = false; enviar(false);
      if (!mic.trozos.length) return null;
      var total = mic.trozos.reduce(function (a, x) { return a + x.d.length; }, 0), out = new Float32Array(total), o = 0;
      mic.trozos.forEach(function (x) { out.set(x.d, o); o += x.d.length; });
      var r = { t0: mic.trozos[0].t, sr: ctx.sampleRate, muestras: out };
      mic.trozos = [];
      return r;
    },
    compensacion: function () {
      var ajuste = 0;
      try { ajuste = +(localStorage.getItem('mpk-estudio.latencia') || 0); } catch (e) {}
      return A.latencia() + 0.008 + ajuste / 1000;
    },
    dispositivos: function () {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return Promise.resolve([]);
      return navigator.mediaDevices.enumerateDevices().then(function (l) { return l.filter(function (d) { return d.kind === 'audioinput'; }); });
    },
    elegido: function () { return mic.dispositivo; }
  };
  function enviar(on) {
    if (mic.nodo && mic.nodo.port) mic.nodo.port.postMessage(on);
  }
  function crearCaptura() {
    if (mic.nodo) { try { mic.fuente.connect(mic.nodo); } catch (e) {} return Promise.resolve(); }
    var silencio = ctx.createGain(); silencio.gain.value = 0; silencio.connect(ctx.destination);
    if (ctx.audioWorklet && window.AudioWorkletNode) {
      var url = URL.createObjectURL(new Blob([CODIGO_CAPTURA], { type: 'application/javascript' }));
      return ctx.audioWorklet.addModule(url).then(function () {
        mic.nodo = new AudioWorkletNode(ctx, 'mpk-captura', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
        mic.nodo.port.onmessage = function (e) { if (mic.capturando) mic.trozos.push(e.data); };
        mic.fuente.connect(mic.nodo); mic.nodo.connect(silencio);
      }).catch(function () { return capturaVieja(silencio); });
    }
    return capturaVieja(silencio);
  }
  function capturaVieja(silencio) {
    var sp = ctx.createScriptProcessor(2048, 2, 1);
    sp.onaudioprocess = function (e) {
      if (!mic.capturando) return;
      var ib = e.inputBuffer, n = ib.length, d = new Float32Array(n);
      for (var c = 0; c < ib.numberOfChannels; c++) { var x = ib.getChannelData(c); for (var k = 0; k < n; k++) d[k] += x[k] / ib.numberOfChannels; }
      mic.trozos.push({ t: e.playbackTime - n / ctx.sampleRate, d: d });
    };
    mic.nodo = sp;
    mic.fuente.connect(sp); sp.connect(silencio);
    return Promise.resolve();
  }
  function mensajeMic(e) {
    if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) return 'El navegador no dio permiso para el micrófono. Haz clic en el candado junto a la dirección y permite el micrófono.';
    if (e && e.name === 'NotFoundError') return 'No encontré ningún micrófono ni interfaz de audio conectada.';
    if (e && e.message === 'sin-mic') return 'Este navegador no permite grabar audio. Usa Chrome o Edge.';
    return 'No se pudo abrir el micrófono' + (e && e.message ? ': ' + e.message : '.');
  }
  A.mensajeMic = mensajeMic;

  // =====================================================================
  // Exportar (render sin tiempo real)
  // =====================================================================
  // opciones: { desde, hasta (tiempos), soloPista, cola (s) }
  A.renderizar = function (opciones) {
    opciones = opciones || {};
    var p = P();
    return A.cargarProyecto(p).then(function () {
      var sr = 44100, s = 60 / p.bpm;
      var desde = opciones.desde || 0, hasta = opciones.hasta != null ? opciones.hasta : Math.max(4, Math.ceil(E.proyecto.fin() / 4) * 4);
      var cola = opciones.cola != null ? opciones.cola : 3;
      var dur = (hasta - desde) * s + cola + 0.05;
      var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      var off = new OAC(2, Math.ceil(sr * dur), sr);
      var m = construirMezcla(off, off.destination);
      m.sincronizar(p, { soloPista: opciones.soloPista });
      programar({ ctx: off, salida: function (t) { return m.canales[t.id] && m.canales[t.id].entrada; },
        ba: desde, bb: hasta, t: function (b) { return 0.05 + (b - desde) * s; }, corte: hasta, arranque: true });
      return off.startRendering();
    });
  };

  A.wav = function (buf) {
    var ch = buf.numberOfChannels, len = buf.length, datos = len * ch * 2;
    var ab = new ArrayBuffer(44 + datos), dv = new DataView(ab), o = 0;
    function str(s) { for (var i = 0; i < s.length; i++) dv.setUint8(o++, s.charCodeAt(i)); }
    function u32(x) { dv.setUint32(o, x, true); o += 4; }
    function u16(x) { dv.setUint16(o, x, true); o += 2; }
    str('RIFF'); u32(36 + datos); str('WAVE'); str('fmt '); u32(16); u16(1); u16(ch);
    u32(buf.sampleRate); u32(buf.sampleRate * ch * 2); u16(ch * 2); u16(16); str('data'); u32(datos);
    var canales = []; for (var c = 0; c < ch; c++) canales.push(buf.getChannelData(c));
    for (var i = 0; i < len; i++) for (c = 0; c < ch; c++) {
      var x = Math.max(-1, Math.min(1, canales[c][i]));
      dv.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7FFF, true); o += 2;
    }
    return new Blob([ab], { type: 'audio/wav' });
  };

  // MIDI tipo 1: una pista por cada pista MIDI; baterías en el canal 10 con notas General MIDI
  A.midi = function () {
    var p = P(), PPQ = 480;
    function vlq(n) { var b = [n & 0x7F]; while ((n >>= 7)) b.unshift((n & 0x7F) | 0x80); return b; }
    function texto(tipo, s) { var bytes = Array.from(new TextEncoder().encode(s)); return [0x00, 0xFF, tipo].concat(vlq(bytes.length), bytes); }
    function chunk(bytes) { var n = bytes.length; return [0x4D, 0x54, 0x72, 0x6B, (n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].concat(bytes); }
    var us = Math.round(60000000 / p.bpm);
    var pistas = [chunk([].concat(texto(0x03, p.nombre), [0x00, 0xFF, 0x51, 0x03, (us >> 16) & 255, (us >> 8) & 255, us & 255],
      [0x00, 0xFF, 0x58, 0x04, 4, 2, 24, 8], [0x00, 0xFF, 0x2F, 0x00]))];
    var canalMelod = 0;
    p.pistas.forEach(function (t) {
      if (t.tipo !== 'midi' || !t.instr) return;
      var bat = t.instr.tipo === 'bateria', canal;
      if (bat) canal = 9; else { canal = canalMelod++ % 15; if (canal >= 9) canal++; }
      var evs = [];
      t.clips.forEach(function (c) {
        if (c.audio) return;
        c.notas.forEach(function (n) {
          if (n.i >= c.largo) return;
          var nota = n.n;
          if (bat) { var pad = t.instr.pads[n.n]; nota = pad && !pad.sample ? (E.VOCES[pad.voz] || E.VOCES.kick).gm : 36 + n.n; }
          var ini = Math.round((c.inicio + n.i) * PPQ), fin = Math.round((c.inicio + Math.min(n.i + n.d, c.largo)) * PPQ);
          evs.push({ t: ini, o: 1, b: [0x90 | canal, nota & 127, Math.max(1, Math.min(127, n.v))] });
          evs.push({ t: Math.max(ini + 1, fin), o: 0, b: [0x80 | canal, nota & 127, 0] });
        });
      });
      evs.sort(function (a, b) { return a.t - b.t || a.o - b.o; });
      var bytes = texto(0x03, t.nombre);
      if (!bat && t.instr.tipo === 'sinte') bytes = bytes.concat([0x00, 0xC0 | canal, E.preset(t.instr.preset).gm || 0]);
      var ult = 0;
      evs.forEach(function (e) { bytes = bytes.concat(vlq(e.t - ult), e.b); ult = e.t; });
      pistas.push(chunk(bytes.concat([0x00, 0xFF, 0x2F, 0x00])));
    });
    var cab = [0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, pistas.length, (PPQ >> 8) & 255, PPQ & 255];
    var todo = cab; pistas.forEach(function (c) { todo = todo.concat(c); });
    return new Blob([new Uint8Array(todo)], { type: 'audio/midi' });
  };
})(window.EST);
