/*
 * teoria/piezas.js
 * Los ejercicios del curso: pasos, perillas, teclado, capas y linea.
 *   var pieza = T.piezas.crear(tipo, contenedor, datos, { listo })
 *   pieza = { principal() barra espaciadora, midi(ev, r), tecla(semitono, abajo), paso(n, seccion), destruir() }
 * "listo" se llama una sola vez, cuando se logra la meta.
 */
window.TEO = window.TEO || {};

(function (T) {
  'use strict';

  var A = T.audio;
  var NOMBRES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  var NEGRAS = [1, 3, 6, 8, 10];
  function pc(n) { return ((n % 12) + 12) % 12; }

  function el(tag, clase, texto, attrs) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function unaVez(fn) { var ya = false; return function () { if (!ya) { ya = true; fn(); } }; }

  // Botón de reproducir con 4 luces que marcan el pulso
  function botonPlay(cont, alTocar, texto) {
    var fila = el('div', 'play-fila'), b = el('button', 'play', null, { type: 'button' }), ic = el('span', 'play-ic', '▶', { 'aria-hidden': 'true' }), tx = el('span', '', texto || 'Escuchar');
    b.appendChild(ic); b.appendChild(tx);
    var luces = el('span', 'luces', null, { 'aria-hidden': 'true' });
    for (var i = 0; i < 4; i++) luces.appendChild(el('i', '', i + 1));
    fila.appendChild(b); fila.appendChild(luces); cont.appendChild(fila);
    b.addEventListener('click', alTocar);
    return {
      fila: fila,
      estado: function (on) { ic.textContent = on ? '■' : '▶'; tx.textContent = on ? 'Parar' : (texto || 'Escuchar'); b.classList.toggle('on', on); if (!on) this.paso(-1); },
      paso: function (n) { var t = n < 0 ? -1 : Math.floor((n % 16) / 4); for (var i = 0; i < 4; i++) luces.children[i].className = i === t ? 'on' : ''; }
    };
  }

  // ---------------- Dibujos que siguen al sonido ----------------
  function crearVista(cont, tipo, leer) {
    if (!tipo) return { destruir: function () {} };
    var c = el('canvas', 'vista', null, { 'aria-hidden': 'true' }); cont.appendChild(c); cont.appendChild(el('p', 'leyenda-v', LEYENDA[tipo]));
    var g = c.getContext('2d'), vivo = true, hist = [], color = getComputedStyle(cont).getPropertyValue('--mod').trim() || '#5cc8ff';
    function cuadro() {
      if (!vivo) return;
      requestAnimationFrame(cuadro);
      var r = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
      if (!W) return;
      if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); }
      g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H);
      g.lineWidth = 2.5; g.lineJoin = 'round'; g.strokeStyle = color; g.fillStyle = color;
      var an = A.analizador(), d, i;
      if (tipo === 'onda') {
        g.beginPath();
        if (!an) { g.moveTo(0, H / 2); g.lineTo(W, H / 2); } else {
          d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d);
          var ini = 0, max = 0.05, n = 1000;
          for (i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]));
          for (i = 1; i < d.length - n; i++) if (d[i - 1] <= 0 && d[i] > 0) { ini = i; break; }
          for (i = 0; i < n; i++) { var y = H / 2 - d[ini + i] / max * H * 0.42 * Math.min(1, max / 0.08); if (i) g.lineTo(i / n * W, y); else g.moveTo(0, y); }
        }
        g.stroke();
      } else if (tipo === 'filtro') {
        var corte = leer('corte'), res = leer('reso'), x0 = Math.log(90 * Math.pow(14000 / 90, corte) / 40) / Math.log(500);
        if (an) {
          d = new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(d); g.globalAlpha = 0.28;
          for (i = 0; i < 64; i++) { var f = 40 * Math.pow(500, i / 64), v = d[Math.min(d.length - 1, Math.round(f / an.context.sampleRate * an.fftSize))] / 255; g.fillRect(i / 64 * W + 1, H - v * H * 0.9, W / 64 - 2, v * H * 0.9); }
          g.globalAlpha = 1;
        }
        g.beginPath();
        for (i = 0; i <= 160; i++) {
          var w = Math.pow(500, i / 160 - x0), q = 1 + res * 4, m = 1 / Math.sqrt(Math.pow(1 - w * w, 2) + Math.pow(w / q, 2));
          var yy = H * 0.5 - Math.log(m) / Math.LN10 * H * 0.42;
          if (i) g.lineTo(i / 160 * W, yy); else g.moveTo(0, yy);
        }
        g.stroke();
      } else if (tipo === 'adsr') {
        var a = leer('a'), dd = leer('d'), s = leer('s'), rr = leer('r'), k = W / 2.4, p = 8, base = H - p, alto = H - 2 * p;
        var xa = p + a * k, xd = xa + dd * k, xs = xd + 0.35 * k, xr = xs + rr * k;
        g.beginPath(); g.moveTo(p, base); g.lineTo(xa, p); g.lineTo(xd, p + alto * (1 - s)); g.lineTo(xs, p + alto * (1 - s)); g.lineTo(Math.min(W, xr), base);
        g.globalAlpha = 0.18; g.fill(); g.globalAlpha = 1; g.stroke();
      } else if (tipo === 'nivel') {
        var nivel = 0;
        if (an && A.sonando()) { d = new Float32Array(1024); an.getFloatTimeDomainData(d); for (i = 0; i < 1024; i++) nivel += d[i] * d[i]; nivel = Math.sqrt(nivel / 1024); }
        hist.push(nivel); if (hist.length > 180) hist.shift();
        for (i = 0; i < hist.length; i++) { var h = Math.min(1, hist[i] * 2.6) * H * 0.95; g.fillRect(W - (hist.length - i) * W / 180, H - h, W / 180 - 1, h); }
      }
    }
    requestAnimationFrame(cuadro);
    return { destruir: function () { vivo = false; } };
  }
  // Números 1 2 3 4 arriba de la grilla
  function numeros() { var n = el('div', 'r-numeros', null, { 'aria-hidden': 'true' }); for (var i = 0; i < 16; i++) n.appendChild(el('span', '', i % 4 ? '' : i / 4 + 1)); return n; }
  // Grilla que solo se mira: muestra el patrón de una escena y por dónde va
  T.grilla = function (cont, filas) {
    var caja = el('div', 'rejilla mira'), celdas = []; cont.appendChild(caja);
    filas.forEach(function (f, k) {
      var fila = el('div', 'r-fila'), p = el('div', 'r-pasos', null, { 'aria-hidden': 'true' }); celdas[k] = [];
      if (f[1]) fila.appendChild(el('span', 'r-nombre', f[1])); if (!k) fila.appendChild(numeros());
      for (var i = 0; i < 16; i++) { var c = el('span', 'celda' + (i % 4 ? '' : ' fuerte')); celdas[k].push(c); p.appendChild(c); }
      fila.appendChild(p); caja.appendChild(fila);
    });
    return {
      poner: function (P) { filas.forEach(function (f, k) { celdas[k].forEach(function (c, i) { c.classList.toggle('on', /[xo]/.test((P[f[0]] || '')[i] || '')); }); }); },
      paso: function (n) { celdas.forEach(function (F) { F.forEach(function (c, i) { c.classList.toggle('ahora', n >= 0 && i === n % 16); }); }); }
    };
  };
  var LEYENDA = {
    onda: 'El dibujo es la vibración del sonido, vista muy de cerca.',
    filtro: 'Izquierda: grave. Derecha: agudo. Donde la línea cae, el sonido se quita.',
    adsr: 'La vida de una nota, de izquierda a derecha. Más alto es más volumen.',
    nivel: 'Cada barra es el volumen en un instante. Más alta, más fuerte.'
  };

  T.crearVista = crearVista;
  T.botonPlay = botonPlay;
  T.el = el;

  var P = {};

  // ---------------- Secuenciador de 16 pasos ----------------
  P.pasos = function (cont, D, op) {
    var E = JSON.parse(JSON.stringify(D.s)), listo = unaVez(op.listo), filas = {}, fijas = D.fijas || [];
    var play = botonPlay(cont, principal);
    var caja = el('div', 'rejilla'); cont.appendChild(caja);
    D.filas.forEach(function (f) {
      var k = f[0], celdas = [], melodica = k === 'bajo';
      if (!melodica) { var pat = String(E.p[k] || ''); E.p[k] = []; for (var j = 0; j < 16; j++) E.p[k].push(pat[j] || '.'); }
      var fila = el('div', 'r-fila'), pasos = el('div', 'r-pasos', null, { role: 'group', 'aria-label': f[1] });
      fila.appendChild(el('span', 'r-nombre', f[1])); if (f === D.filas[0]) fila.appendChild(numeros());
      for (var i = 0; i < 16; i++) (function (i) {
        var b = el('button', 'celda' + (i % 4 === 0 ? ' fuerte' : ''), null, { type: 'button', 'aria-label': f[1] + ', casilla ' + (i + 1) });
        if (fijas.indexOf(k) >= 0) b.disabled = true;
        if (D.meta && D.meta[k] && D.meta[k][i] === 'x') b.classList.add('meta');
        b.addEventListener('click', function () {
          var on = !puesta(k, i);
          if (melodica) { E.p[k] = E.p[k].filter(function (x) { return x[0] !== i; }); if (on) E.p[k].push([i, D.nota, 0.9]); }
          else E.p[k][i] = on ? 'x' : '.';
          if (on && !A.sonando()) { if (melodica) { A.nota(k, D.nota); setTimeout(function () { A.soltar(k, D.nota); }, 160); } else A.golpe(k); }
          pintar(); revisar();
        });
        celdas.push(b); pasos.appendChild(b);
      })(i);
      fila.appendChild(pasos); caja.appendChild(fila); filas[k] = celdas;
    });
    cont.appendChild(el('p', 'leyenda-v', 'Se lee de izquierda a derecha y vuelve a empezar. El borde blanco es lo que suena ahora.'));
    function puesta(k, i) { return k === 'bajo' ? E.p[k].some(function (x) { return x[0] === i; }) : E.p[k][i] === 'x'; }
    function pintar() { Object.keys(filas).forEach(function (k) { filas[k].forEach(function (b, i) { var on = puesta(k, i); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }); }
    function revisar() {
      var ok = true;
      if (D.meta) Object.keys(D.meta).forEach(function (k) { for (var i = 0; i < 16; i++) if (puesta(k, i) !== (D.meta[k][i] === 'x')) ok = false; });
      if (D.libre) Object.keys(D.libre).forEach(function (k) {
        var L = D.libre[k], n = 0, fuera = 0, mal = 0;
        for (var i = 0; i < 16; i++) if (puesta(k, i)) { n++; if (i % 4) fuera++; if (L.evita && L.evita.indexOf(i) >= 0) mal++; }
        if (n < L.min || fuera < (L.fuera || 0) || mal) ok = false;
      });
      if (ok) { if (!A.sonando()) principal(); listo(); }
    }
    function paso(n) { play.paso(n); Object.keys(filas).forEach(function (k) { filas[k].forEach(function (b, i) { b.classList.toggle('ahora', i === n % 16); }); }); }
    function principal() {
      if (A.sonando()) { A.parar(); play.estado(false); Object.keys(filas).forEach(function (k) { filas[k].forEach(function (b) { b.classList.remove('ahora'); }); }); return; }
      A.tocar(E, { viva: true, paso: paso, corte: function () { play.estado(false); } }); play.estado(true);
    }
    pintar();
    return { principal: principal };
  };

  // ---------------- Perillas ----------------
  P.perillas = function (cont, D, op) {
    var E = JSON.parse(JSON.stringify(D.s)), listo = unaVez(op.listo); E.fx = E.fx || {};
    D.controles.forEach(function (c) { E.fx[c.k] = c.def; });
    var play = botonPlay(cont, principal);
    var DEF = { corte: 0.6, reso: 0.1, a: 0.01, d: 0.3, s: 0.6, r: 0.15 };
    var vista = crearVista(cont, D.vista, function (k) { return E.fx[k] != null ? E.fx[k] : DEF[k]; });
    var caja = el('div', 'controles'),  minimo = D.minimo || D.controles.length, vistos = [];
    var entradas = D.controles.map(function (c, i) {
      var l = el('label', 'control'), cab = el('span', 'c-cab'), val = el('output', 'c-val');
      cab.appendChild(el('span', '', c.e)); cab.appendChild(val);
      var r = el('input', '', null, { type: 'range', min: c.min, max: c.max, step: c.paso, 'aria-label': c.e }); r.value = c.def;
      var lo = c.def, hi = c.def;
      function poner() {
        var v = +r.value; E.fx[c.k] = v; val.textContent = c.f(v); A.param(c.k, v);
        r.style.setProperty('--x', (v - c.min) / (c.max - c.min) * 100 + '%');
        r.setAttribute('aria-valuetext', c.f(v));
        lo = Math.min(lo, v); hi = Math.max(hi, v);
        var pide = c.paso >= 1 && c.max - c.min <= 4 ? 0.99 : D.minimo ? 0.12 : 0.6;
        if ((hi - lo) / (c.max - c.min) >= pide && vistos.indexOf(i) < 0) { vistos.push(i); l.classList.add('hecho'); if (vistos.length >= minimo) listo(); }
      }
      r.addEventListener('input', function () { if (!A.sonando()) principal(); poner(); });
      l.appendChild(cab); l.appendChild(r); caja.appendChild(l);
      poner();
      return { r: r, poner: poner, c: c };
    });
    cont.appendChild(caja); cont.appendChild(el('p', 'leyenda-v', 'Arrastra el círculo blanco hacia los lados. El ✓ aparece cuando ya lo exploraste.'));
    function principal() {
      if (A.sonando()) { A.parar(); play.estado(false); return; }
      A.tocar(E, { viva: true, paso: play.paso, corte: function () { play.estado(false); } }); play.estado(true);
    }
    return {
      principal: principal,
      midi: function (ev, r) {
        if (!r || r.tipoControl !== 'perilla' || !entradas[r.indice]) return;
        var x = entradas[r.indice], c = x.c; x.r.value = c.min + r.valor / 127 * (c.max - c.min);
        if (!A.sonando()) principal(); x.poner();
      },
      destruir: vista.destruir
    };
  };

  // ---------------- Teclado de dos octavas ----------------
  P.teclado = function (cont, D, op) {
    var listo = unaVez(op.listo), M = D.meta, play = null, base = 48, abajo = {}, hist = [], frasesOk = [], contador = 0, tocadas = {};
    var oct = D.octava || 0;
    var fijar = !!M.acorde;                     // en acordes, el mouse deja las teclas apretadas
    if (D.s) play = botonPlay(cont, principal, D.boton || 'Poner el ritmo');
    var piano = el('div', 'piano'), teclas = {}, blancas = 0;
    for (var n = base; n <= base + 24; n++) (function (n) {
      var negra = NEGRAS.indexOf(pc(n)) >= 0, b = el('button', 'nota-t ' + (negra ? 'negra' : 'blanca'), null, { type: 'button', 'aria-label': NOMBRES[pc(n)] });
      if (negra) b.style.left = (blancas / 15 * 100) + '%'; else blancas++;
      if (D.marca.indexOf(pc(n)) >= 0) { b.classList.add('marca'); b.appendChild(el('span', '', NOMBRES[pc(n)])); }
      if (D.casa === pc(n)) b.classList.add('casa');
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (fijar && abajo[n]) return soltar(n);
        apretar(n); if (!fijar) b.setPointerCapture(e.pointerId);
      });
      ['pointerup', 'pointercancel'].forEach(function (x) { b.addEventListener(x, function () { if (!fijar) soltar(n); }); });
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); e.stopPropagation(); if (fijar && abajo[n]) soltar(n); else { apretar(n); if (!fijar) setTimeout(function () { soltar(n); }, 250); } } });
      teclas[n] = b; piano.appendChild(b);
    })(n);
    cont.appendChild(piano);
    var estado = el('p', 'piano-estado', ayuda()); cont.appendChild(estado);
    if (fijar) { var lim = el('button', 'btn suave', 'Soltar todas', { type: 'button' }); lim.addEventListener('click', function () { Object.keys(abajo).forEach(function (x) { soltar(+x); }); }); cont.appendChild(lim); }

    function ayuda() { return 'Usa el mouse, tu MPK o las letras A a K de tu teclado.'; }
    function visible(n) { while (n < base) n += 12; while (n > base + 24) n -= 12; return n; }
    function pinta(n, on) { teclas[visible(n)].classList.toggle('on', on); }
    function apretar(n, v) {
      if (abajo[n]) return;
      abajo[n] = true; pinta(n, true); A.nota(D.inst, n + oct, v);
      hist.push(n); revisar(n);
    }
    function soltar(n) { if (!abajo[n]) return; delete abajo[n]; pinta(n, false); A.soltar(D.inst, n + oct); }
    function cola(k) { return hist.slice(-k).map(pc); }
    function revisar(n) {
      var t = '';
      if (M.notas) { if (M.notas.indexOf(n) >= 0) tocadas[n] = 1; var x = Object.keys(tocadas).length; t = x + ' de ' + M.notas.length; if (x >= M.notas.length) listo(); }
      if (M.cuenta) { if (M.de.indexOf(pc(n)) >= 0) contador++; t = Math.min(contador, M.cuenta) + ' de ' + M.cuenta + ' notas'; if (contador >= M.cuenta) listo(); }
      if (M.frases) {
        M.frases.forEach(function (f, i) { if (frasesOk.indexOf(i) < 0 && cola(f.length).join() === f.join()) frasesOk.push(i); });
        t = M.frases.length > 1 ? frasesOk.length + ' de ' + M.frases.length : ''; if (frasesOk.length >= M.frases.length) listo();
      }
      if (M.acorde) {
        var h = Object.keys(abajo).map(function (x) { return pc(+x); }), ok = M.acorde.every(function (x) { return h.indexOf(x) >= 0; }), extra = h.some(function (x) { return M.acorde.indexOf(x) < 0; });
        t = h.map(function (x) { return NOMBRES[x]; }).join(' + ') + (ok && extra ? ' (sobra una)' : ''); if (ok && !extra) listo();
      }
      if (M.termina != null) { if (hist.length >= M.min && pc(n) === M.termina) listo(); else t = hist.length < M.min ? hist.length + ' de ' + M.min + ' notas' : 'Ahora termina en ' + NOMBRES[M.termina]; }
      if (M.repite) { var k = M.repite, c = cola(k * 2), dist = c.slice(0, k).filter(function (x, i, a) { return a.indexOf(x) === i; }).length; if (c.length === k * 2 && dist > 1 && c.slice(0, k).join() === c.slice(k).join()) listo(); }
      estado.textContent = NOMBRES[pc(n)] + (t ? ' · ' + t : '');
    }
    function principal() {
      if (!D.s) return;
      if (A.sonando()) { A.parar(); play.estado(false); return; }
      A.tocar(D.s, { paso: play.paso, corte: function () { play.estado(false); } }); play.estado(true);
    }
    return {
      principal: principal,
      midi: function (ev, r) { if (!r || r.tipoControl !== 'tecla') return; if (ev.tipo === 'noteon') apretar(ev.nota, ev.velocidad / 127); else if (ev.tipo === 'noteoff') soltar(ev.nota); },
      tecla: function (semi, on) { if (on) apretar(base + 12 + semi); else soltar(base + 12 + semi); },
      destruir: function () { Object.keys(abajo).forEach(function (x) { soltar(+x); }); }
    };
  };

  // ---------------- Pads para conocer un sonido golpeándolo ----------------
  P.golpes = function (cont, D, op) {
    var listo = unaVez(op.listo), n = {}, bs = [], play = D.s ? botonPlay(cont, ritmo, D.boton) : null, caja = el('div', 'golpes');
    function ritmo() { if (A.sonando()) { A.parar(); return; } A.tocar(D.s, { paso: play.paso, corte: function () { play.estado(false); } }); play.estado(true); }
    D.pads.forEach(function (x) {
      var b = el('button', 'golpe', null, { type: 'button' }), c = el('span', 'g-cuenta', '0 de ' + D.veces);
      b.appendChild(el('b', '', x[1])); b.appendChild(el('span', 'g-dice', '"' + x[2] + '"')); b.appendChild(c);
      n[x[0]] = 0;
      b.dar = function (v) {
        A.golpe(x[0], v); n[x[0]]++; c.textContent = Math.min(n[x[0]], D.veces) + ' de ' + D.veces;
        b.classList.toggle('hecho', n[x[0]] >= D.veces);
        b.classList.add('on'); setTimeout(function () { b.classList.remove('on'); }, 110);
        if (D.pads.every(function (y) { return n[y[0]] >= D.veces; })) listo();
      };
      b.addEventListener('pointerdown', function () { b.dar(); });
      b.addEventListener('click', function (e) { if (e.detail === 0) b.dar(); });   // Enter o lector de pantalla
      bs.push(b); caja.appendChild(b);
    });
    cont.appendChild(caja);
    cont.appendChild(el('p', 'piano-estado', 'Usa el mouse, los pads de tu MPK o ' + (D.pads.length > 1 ? 'los números 1 a ' + D.pads.length : 'la barra espaciadora') + '.'));
    return {
      principal: function () { bs[0].dar(); },
      opciones: bs.map(function (b) { return function () { b.dar(); }; }),
      midi: function (ev, r) { if (ev.tipo === 'noteon' && r && r.tipoControl === 'pad' && bs[r.indice]) bs[r.indice].dar(ev.velocidad / 127); }
    };
  };

  // ---------------- Capas que se prenden y apagan ----------------
  P.capas = function (cont, D, op) {
    var E = JSON.parse(JSON.stringify(D.s)), listo = unaVez(op.listo), on = {}, llego = false;
    E.fx = E.fx || {};
    D.pistas.forEach(function (x, i) { on[x[0]] = i === 0; E.fx['mute.' + x[0]] = i === 0 ? 0 : 1; });
    var play = botonPlay(cont, principal), caja = el('div', 'capas'), bs = {};
    D.pistas.forEach(function (x) {
      var b = el('button', 'capa', x[1], { type: 'button' });
      b.addEventListener('click', function () { alternar(x[0]); });
      bs[x[0]] = b; caja.appendChild(b);
    });
    cont.appendChild(caja); cont.appendChild(el('p', 'leyenda-v', 'Con color: suena. Sin color: está apagado.'));
    function alternar(k) {
      on[k] = !on[k]; E.fx['mute.' + k] = on[k] ? 0 : 1; A.param('mute.' + k, on[k] ? 0 : 1);
      if (!A.sonando()) principal();
      pintar();
      var n = Object.keys(on).filter(function (x) { return on[x]; }).length;
      if (n >= D.meta.min) llego = true;
      if (llego && !on[D.meta.apaga]) listo();
    }
    function pintar() { Object.keys(bs).forEach(function (k) { bs[k].classList.toggle('on', on[k]); bs[k].setAttribute('aria-pressed', on[k]); }); }
    function principal() { if (A.sonando()) { A.parar(); play.estado(false); return; } A.tocar(E, { viva: true, paso: play.paso, corte: function () { play.estado(false); } }); play.estado(true); }
    pintar();
    return { principal: principal, midi: function (ev, r) { if (ev.tipo === 'noteon' && r && r.tipoControl === 'pad' && D.pistas[r.indice]) alternar(D.pistas[r.indice][0]); } };
  };

  // ---------------- Línea de tiempo por partes ----------------
  P.linea = function (cont, D, op) {
    var listo = unaVez(op.listo), S = D.s.secciones, play = botonPlay(cont, principal), caja = el('div', 'linea'), vistas = [], bs = [];
    var inicio = []; S.reduce(function (a, s, i) { inicio[i] = a; return a + s.compases; }, 0);
    S.forEach(function (s, i) {
      var b = el('button', 'parte', null, { type: 'button' }), barra = el('span', 'p-barra', null, { 'aria-hidden': 'true' });
      barra.style.height = (s.e ? s.e * 100 : (i + 1) / S.length * 100) + '%';
      var hueco = el('span', 'p-hueco'); hueco.appendChild(barra); b.appendChild(hueco); b.appendChild(el('span', 'p-nombre', s.nombre));
      b.addEventListener('click', function () { desde(inicio[i]); });
      bs.push(b); caja.appendChild(b);
    });
    cont.appendChild(caja); cont.appendChild(el('p', 'leyenda-v', 'Cada bloque es una parte de la canción. Más alto es más energía. Toca uno para saltar ahí.'));
    function marca(sec) { bs.forEach(function (b, i) { b.classList.toggle('on', i === sec); b.classList.toggle('vista-ya', vistas.indexOf(i) >= 0); }); }
    function desde(c) {
      A.tocar(D.s, { desde: c, paso: function (n, sec) {
        play.paso(n); if (vistas.indexOf(sec) < 0) { vistas.push(sec); if (vistas.length >= D.meta) listo(); } marca(sec);
      }, corte: function () { play.estado(false); marca(-1); } });
      play.estado(true);
    }
    function principal() { if (A.sonando()) { A.parar(); play.estado(false); marca(-1); } else desde(0); }
    return { principal: principal };
  };

  T.piezas = { crear: function (tipo, cont, D, op) { return P[tipo](cont, D, op); } };
})(window.TEO);
