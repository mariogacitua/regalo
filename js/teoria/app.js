/*
 * teoria/app.js
 * Navegación del curso: mapa de lecciones, los 4 pasos, repaso, diccionario y progreso.
 * El progreso se guarda solo, en el paso exacto donde quedaste (localStorage "mpk-studio.teoria.v1").
 */
(function (T) {
  'use strict';

  var A = T.audio, el = T.el, CLAVE = 'mpk-studio.teoria.v1';
  var PASOS = ['Escucha', 'Toca', 'Adivina', 'Te llevas'];
  var main = document.getElementById('teoria'), barraMidi = document.getElementById('estado-midi');
  var L = [];                                  // todas las lecciones en orden
  T.MODULOS.forEach(function (m, mi) { m.l.forEach(function (l, li) { l.m = m; l.mi = mi; l.li = li; l.i = L.length; L.push(l); }); });

  var prog = leer(), pieza = null, vista = null, alEspacio = null, alSeguir = null, opciones = [];

  function leer() {
    var p; try { p = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { /* vacío */ }
    p = p && typeof p === 'object' ? p : {}; p.hechas = p.hechas || {}; return p;
  }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(prog)); } catch (e) { /* sin almacenamiento */ } }
  function hecha(l) { return !!prog.hechas[l.id]; }
  function porId(id) { return L.filter(function (l) { return l.id === id; })[0]; }
  function siguiente() {
    var l = prog.en && porId(prog.en);
    return l && !hecha(l) ? l : L.filter(function (x) { return !hecha(x); })[0] || null;
  }
  function boton(texto, clase, fn) { var b = el('button', 'btn ' + (clase || ''), texto, { type: 'button' }); b.addEventListener('click', fn); return b; }

  function limpiar(color) {
    A.parar();
    if (pieza && pieza.destruir) pieza.destruir();
    if (vista) vista.destruir();
    pieza = vista = alEspacio = alSeguir = abierta = null; opciones = [];
    main.textContent = ''; main.style.setProperty('--mod', color || '#ff7a59');
    window.scrollTo(0, 0);
  }
  function enfocar(h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }

  // ---------------- Mapa ----------------
  function mapa() {
    var sig = siguiente(), n = L.filter(hecha).length;
    limpiar(sig ? sig.m.c : '#7ddc7a'); main.className = 'mapa';
    var h = el('section', 'seguir-caja');
    if (sig) {
      var paso = prog.en === sig.id ? prog.paso || 0 : 0, empezo = n > 0 || paso > 0;
      h.appendChild(el('p', 'suave', empezo ? 'Sigue donde quedaste' : 'Empieza aquí'));
      h.appendChild(el('h1', '', sig.t));
      h.appendChild(el('p', 'suave', paso ? 'Vas en el paso ' + (paso + 1) + ' de 4: ' + PASOS[paso] : '4 pasos cortos: escuchar, tocar, adivinar y listo.'));
      var b = boton(empezo ? 'Seguir' : 'Empezar', 'primario grande', function () { abrir(sig, paso); }); h.appendChild(b);
      alSeguir = function () { b.click(); };
    } else {
      h.appendChild(el('h1', '', 'Terminaste las ' + L.length + ' lecciones'));
      h.appendChild(el('p', 'suave', 'Ahora toca usarlas. Abre el Estudio, elige unos BPM y parte por el kick.'));
      var a = el('a', 'btn primario grande', 'Abrir el Estudio', { href: 'estudio.html' }); h.appendChild(a);
    }
    main.appendChild(h);

    var av = el('div', 'avance'), ba = el('div', 'avance-barra', null, { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': L.length, 'aria-valuenow': n, 'aria-label': 'Lecciones hechas' }), r = el('i');
    r.style.width = n / L.length * 100 + '%'; ba.appendChild(r); av.appendChild(ba); av.appendChild(el('span', '', n + ' de ' + L.length + ' lecciones'));
    main.appendChild(av);
    if (n) {
      var ex = el('div', 'extras');
      ex.appendChild(boton('Repaso de 3 preguntas', '', repaso)); ex.appendChild(boton('Mi diccionario', '', diccionario)); main.appendChild(ex);
    }

    T.MODULOS.forEach(function (m, mi) {
      var d = el('details', 'modulo'); d.style.setProperty('--mod', m.c); d.open = sig ? sig.mi === mi : false;
      var s = el('summary'), q = m.l.filter(hecha).length, tx = el('span', 'm-texto');
      tx.appendChild(el('b', '', (mi + 1) + '. ' + m.n)); tx.appendChild(el('small', '', m.d));
      s.appendChild(tx); s.appendChild(el('span', 'm-cuenta' + (q === m.l.length ? ' completa' : ''), q === m.l.length ? '✓ Completo' : q + ' de ' + m.l.length)); d.appendChild(s);
      var ol = el('ol');
      m.l.forEach(function (l) {
        var li = el('li'), b = el('button', (hecha(l) ? 'hecha' : '') + (sig === l ? ' actual' : ''), null, { type: 'button' });
        b.appendChild(el('span', 'marca', hecha(l) ? '✓' : '', { 'aria-hidden': 'true' })); b.appendChild(el('span', '', l.t));
        if (hecha(l)) b.setAttribute('aria-label', l.t + ', hecha');
        b.addEventListener('click', function () { abrir(l, prog.en === l.id && !hecha(l) ? prog.paso || 0 : 0); });
        li.appendChild(b); ol.appendChild(li);
      });
      d.appendChild(ol); main.appendChild(d);
    });
    var pie = el('p', 'pie', 'Puedes entrar a cualquier lección en el orden que quieras. Todo se guarda solo en este navegador.');
    main.appendChild(pie);
  }

  // ---------------- Lección ----------------
  function abrir(l, paso) {
    paso = Math.min(3, paso || 0); prog.en = l.id; prog.paso = paso; guardar();
    limpiar(l.m.c); main.className = 'leccion-t';
    var cab = el('div', 'l-cab');
    cab.appendChild(boton('← Salir', 'suave', mapa));
    var nav = el('ol', 'pasos-nav', null, { 'aria-label': 'Pasos de la lección' });
    PASOS.forEach(function (p, i) {
      var li = el('li', i < paso ? 'ya' : i === paso ? 'ahora' : ''), b = el('button', '', p, { type: 'button' });
      if (i === paso) b.setAttribute('aria-current', 'step');
      b.addEventListener('click', function () { abrir(l, i); }); li.appendChild(b); nav.appendChild(li);
    });
    cab.appendChild(nav); main.appendChild(cab);
    main.appendChild(el('p', 'suave l-nombre', l.t));
    var caja = el('section', 'paso'); main.appendChild(caja);
    var pie = el('div', 'l-pie'), logro = el('p', 'logro', '', { role: 'status' }), sig = boton('Saltar', 'suave grande', avanza);
    function avanza() { abrir(l, paso + 1); }
    function listo(texto) {
      logro.textContent = '✓ ' + texto; logro.classList.add('si');
      sig.textContent = 'Siguiente'; sig.className = 'btn primario grande'; alSeguir = avanza;
    }
    if (paso < 3) { pie.appendChild(logro); pie.appendChild(sig); }
    [escucha, toca, adivina, lleva][paso](l, caja, listo);
    if (paso < 3) main.appendChild(pie);
    enfocar(caja.querySelector('h1'));
  }

  // Escribe un texto donde las palabras de T.VOCES se pueden tocar: explican y suenan solas.
  var LETRA = 'a-záéíóúüñ', TODAS = {}, RE;
  T.VOCES.forEach(function (v) { v.p.forEach(function (x) { TODAS[x] = v; }); });
  RE = new RegExp('(^|[^' + LETRA + '])(' + Object.keys(TODAS).join('|') + ')(?![' + LETRA + '])', 'gi');
  function vocesEn(t) { var r = [], m; RE.lastIndex = 0; while ((m = RE.exec(t))) { var v = TODAS[m[2].toLowerCase()]; if (r.indexOf(v) < 0) r.push(v); } return r; }
  function vivo(p, t) {
    var vistas = [], i = 0, m; p.textContent = ''; RE.lastIndex = 0; ficha(null);
    while ((m = RE.exec(t))) {
      var v = TODAS[m[2].toLowerCase()], ini = m.index + m[1].length;
      if (vistas.indexOf(v) >= 0) continue;
      vistas.push(v); p.appendChild(document.createTextNode(t.slice(i, ini))); i = ini + m[2].length;
      p.appendChild(botonVoz(v, m[2], p));
    }
    p.appendChild(document.createTextNode(t.slice(i)));
  }
  function botonVoz(v, texto, tras) {
    var b = el('button', 'voz', texto, { type: 'button', title: 'Qué es y cómo suena' });
    b.addEventListener('click', function () { ficha(v, tras); }); return b;
  }
  var abierta = null;
  function ficha(v, tras) {
    var antes = abierta; if (abierta) { if (abierta.suena) A.parar(); abierta.e.remove(); abierta = null; }
    if (!v || antes && antes.v === v) return;
    var e = el('div', 'ficha-voz', null, { role: 'status' }), b = el('button', 'btn', null, { type: 'button' }), f = { v: v, e: e, suena: false };
    function pinta() { b.textContent = f.suena ? '■ Parar' : '▶ Oír solo'; }
    function dale() { if (f.suena) { A.parar(); return; } A.tocar(v.s, { corte: function () { f.suena = false; pinta(); } }); f.suena = true; pinta(); }
    b.addEventListener('click', dale);
    var t = el('span'); t.appendChild(el('b', '', v.n + ': ')); t.appendChild(document.createTextNode(v.d));
    e.appendChild(t); e.appendChild(b); tras.after(e); abierta = f; dale();
  }

  function titulo(caja, t, p) { caja.appendChild(el('h1', '', t)); if (p) { var e = el('p', 'texto'); vivo(e, p); caja.appendChild(e); } }

  // Fila de botones donde suena uno a la vez. alOir(i) se llama al empezar cada uno.
  function sonidos(caja, ops, alOir, D) {
    D = D || {};
    var gr = null, luces = null;
    var fila = el('div', 'opciones-s'), bs = [], sonando = -1;
    function parar() { A.parar(); sonando = -1; bs.forEach(function (b) { b.classList.remove('on'); b.firstChild.textContent = '▶'; }); if (gr) gr.paso(-1); if (luces) luces.paso(-1); }
    function tocar(i) {
      var era = sonando === i; parar(); if (era) return;
      sonando = i; bs[i].classList.add('on', 'oida'); bs[i].firstChild.textContent = '■';
      A.tocar(ops[i].s, { corte: parar, paso: function (n) { if (gr) gr.paso(n); if (luces) luces.paso(n); } });
      if (gr) gr.poner(ops[i].s.p); alOir(i);
    }
    ops.forEach(function (o, i) {
      var b = el('button', 'sonido', null, { type: 'button' }); b.appendChild(el('span', 's-ic', '▶', { 'aria-hidden': 'true' })); b.appendChild(el('span', '', o.e));
      b.addEventListener('click', function () { tocar(i); }); bs.push(b); fila.appendChild(b);
    });
    caja.appendChild(fila);
    if (D.grilla) { gr = T.grilla(caja, D.grilla); gr.poner(ops[0].s.p); }
    if (D.numeros) {
      var N = el('div', 'numeros', null, { 'aria-hidden': 'true' }); for (var k = 1; k < 5; k++) N.appendChild(el('span', '', k)); caja.appendChild(N);
      luces = { paso: function (n) { for (var j = 0; j < 4; j++) N.children[j].className = n >= 0 && Math.floor(n % 16 / 4) === j ? 'on' : ''; } };
    }
    return { tocar: tocar, actual: function () { return sonando; } };
  }

  function escucha(l, caja, listo) {
    var D = l.escucha, oidas = {}, nota;
    titulo(caja, l.t, D.p);
    var s = sonidos(caja, D.ops, function (i) {
      vivo(nota, D.ops[i].n); oidas[i] = 1;
      if (Object.keys(oidas).length === D.ops.length) listo('Los escuchaste todos.');
    }, D);
    nota = el('p', 'nota-s', 'Toca cada botón y compara.', { 'aria-live': 'polite' }); caja.appendChild(nota);
    vista = T.crearVista(caja, D.vista);
    alEspacio = function () { var a = s.actual(); s.tocar(a >= 0 ? a : 0); };
    opciones = D.ops.map(function (_, i) { return function () { s.tocar(i); }; });
  }

  function toca(l, caja, listo) {
    titulo(caja, 'Ahora tú', l.toca.p);
    var c = el('div', 'pieza'); caja.appendChild(c);
    pieza = T.piezas.crear(l.toca.tipo, c, l.toca, { listo: function () { listo(l.toca.bien); } });
    alEspacio = pieza.principal; opciones = pieza.opciones || [];
  }

  function pregunta(caja, D, alAcertar) {
    titulo(caja, D.q);
    var s, resuelta = false;
    if (D.suenan) s = sonidos(caja, D.suenan, function () {});
    else s = sonidos(caja, [{ e: 'Escuchar', s: D.s }], function () {});
    alEspacio = function () { var a = s.actual(); s.tocar(a >= 0 ? a : 0); };
    var fila = el('div', 'respuestas'), por = el('p', 'nota-s', 'Escucha las veces que quieras. No hay puntaje.', { 'aria-live': 'polite' });
    var bs = D.ops.map(function (o, i) {
      var b = el('button', 'respuesta', /^[AB]$/.test(o) ? 'Es ' + o : o, { type: 'button' });
      if (D.dibujos) { var g = T.grilla(b, [['k', '']]); g.poner({ k: D.dibujos[i] }); }
      b.addEventListener('click', function () {
        if (resuelta) return;
        if (i === D.ok) { resuelta = true; b.classList.add('bien'); vivo(por, D.por); alAcertar(); }
        else { b.classList.add('casi'); b.disabled = true; por.textContent = 'Casi. Escucha de nuevo y prueba otra.'; }
      });
      fila.appendChild(b); return b;
    });
    caja.appendChild(fila); caja.appendChild(por);
    var voces = vocesEn(D.q + ' ' + D.ops.join(' '));
    if (voces.length) {
      var ay = el('p', 'recordar', '¿No te acuerdas cómo suena? ');
      voces.forEach(function (v) { ay.appendChild(botonVoz(v, v.n, ay)); ay.appendChild(document.createTextNode(' ')); });
      caja.appendChild(ay);
    }
    opciones = bs.map(function (b) { return function () { b.click(); }; });
  }
  function adivina(l, caja, listo) { pregunta(caja, l.adivina, function () { listo('Eso es.'); }); }

  function lleva(l, caja) {
    var nueva = !hecha(l); prog.hechas[l.id] = 1; prog.en = null; prog.paso = 0;
    var sig = siguiente(), prox = L[l.i + 1]; if (prox && !hecha(prox)) sig = prox;
    if (sig) prog.en = sig.id;
    guardar();
    titulo(caja, l.lleva.frase);
    var dl = el('dl', 'palabras'); l.lleva.palabras.forEach(function (p) { dl.appendChild(el('dt', '', p[0])); dl.appendChild(el('dd', '', p[1])); }); caja.appendChild(dl);
    var e = el('p', 'en-estudio'); e.appendChild(el('b', '', 'En tu Estudio: ')); e.appendChild(document.createTextNode(l.lleva.estudio)); caja.appendChild(e);
    var finMod = l.m.l.every(hecha), pie = el('div', 'l-pie fin');
    if (nueva) {
      var n = l.m.l.filter(hecha).length;
      pie.appendChild(el('p', 'logro si', finMod ? '✓ Módulo completo: ' + l.m.n + '. Buen momento para una pausa.' : '✓ Lección lista. Llevas ' + n + ' de ' + l.m.l.length + ' en ' + l.m.n + '.'));
    }
    var bot = el('div', 'fila-b');
    if (sig) { alSeguir = function () { abrir(sig, 0); }; bot.appendChild(boton('Siguiente: ' + sig.t, 'primario grande', alSeguir)); }
    bot.appendChild(boton(sig ? 'Parar por hoy' : 'Volver al mapa', 'grande', mapa)); pie.appendChild(bot); caja.appendChild(pie);
  }

  // ---------------- Repaso y diccionario ----------------
  function repaso() {
    var mazo = L.filter(hecha).sort(function () { return Math.random() - 0.5; }).slice(0, 3), i = 0;
    function una() {
      var l = mazo[i]; limpiar(l ? l.m.c : '#7ddc7a'); main.className = 'leccion-t';
      var cab = el('div', 'l-cab'); cab.appendChild(boton('← Salir', 'suave', mapa)); cab.appendChild(el('span', 'suave', l ? 'Repaso: ' + (i + 1) + ' de ' + mazo.length : 'Repaso')); main.appendChild(cab);
      var caja = el('section', 'paso'); main.appendChild(caja);
      var pie = el('div', 'l-pie'), logro = el('p', 'logro', '', { role: 'status' });
      if (!l) {
        titulo(caja, 'Repaso listo', 'Recordar de a poco sirve más que estudiar todo junto.');
        alSeguir = mapa; pie.appendChild(boton('Volver al mapa', 'primario grande', mapa)); caja.appendChild(pie);
      } else {
        var sig = boton('Saltar', 'suave grande', otra);
        pregunta(caja, l.adivina, function () { logro.textContent = '✓ ' + l.lleva.frase; logro.classList.add('si'); sig.textContent = 'Siguiente'; sig.className = 'btn primario grande'; alSeguir = otra; });
        pie.appendChild(logro); pie.appendChild(sig); main.appendChild(pie);
      }
      enfocar(caja.querySelector('h1'));
    }
    function otra() { i++; una(); }
    una();
  }

  function diccionario() {
    limpiar('#5cc8ff'); main.className = 'leccion-t';
    var cab = el('div', 'l-cab'); cab.appendChild(boton('← Salir', 'suave', mapa)); main.appendChild(cab);
    var caja = el('section', 'paso'); main.appendChild(caja);
    titulo(caja, 'Mi diccionario', 'Las palabras de las lecciones que ya hiciste. Toca una para volver a escucharla en su lección.');
    var todas = []; L.filter(hecha).forEach(function (l) { l.lleva.palabras.forEach(function (p) { todas.push([p[0], p[1], l]); }); });
    todas.sort(function (a, b) { return a[0].localeCompare(b[0], 'es'); });
    var dl = el('dl', 'palabras dicc');
    todas.forEach(function (p) { var dt = el('dt'), b = el('button', '', p[0], { type: 'button' }); b.addEventListener('click', function () { abrir(p[2], 0); }); dt.appendChild(b); dl.appendChild(dt); dl.appendChild(el('dd', '', p[1])); });
    caja.appendChild(dl); enfocar(caja.querySelector('h1'));
  }

  // ---------------- Teclado del computador ----------------
  var LETRAS = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12 };
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var rango = e.target.tagName === 'INPUT';
    if (e.code === 'Space' && alEspacio) { e.preventDefault(); if (!e.repeat) alEspacio(); }
    else if (e.key === 'Enter' && alSeguir && !/^(BUTTON|A|SUMMARY)$/.test(e.target.tagName)) { e.preventDefault(); alSeguir(); }
    else if (/^[1-4]$/.test(e.key) && opciones[+e.key - 1] && !rango) opciones[+e.key - 1]();
    else if (LETRAS[e.code] != null && pieza && pieza.tecla && !e.repeat) pieza.tecla(LETRAS[e.code], true);
  });
  // Con foco en un botón, la barra espaciadora también haría clic al soltarla
  document.addEventListener('keyup', function (e) {
    if (e.code === 'Space' && alEspacio) e.preventDefault();
    if (LETRAS[e.code] != null && pieza && pieza.tecla) pieza.tecla(LETRAS[e.code], false);
  });

  // ---------------- MPK ----------------
  MPK.midi.on(function (ev) { var r = MPK.mapeo.resolver(ev); if (pieza && pieza.midi) pieza.midi(ev, r); });
  MPK.midi.onEstado(function (e) {
    var mpk = e.activas.some(function (n) { return /mpk/i.test(n); }), b = document.getElementById('btn-midi');
    b.hidden = !e.soportado || e.conectado; barraMidi.hidden = !mpk;
  });
  function conectar() { MPK.midi.iniciar().catch(function () { /* el curso funciona igual sin MPK */ }); }
  var bm = document.getElementById('btn-midi'); bm.hidden = !navigator.requestMIDIAccess; bm.addEventListener('click', conectar);
  // Si ya dio permiso en el curso o el estudio, se conecta sin preguntar
  if (navigator.permissions && navigator.requestMIDIAccess) navigator.permissions.query({ name: 'midi' }).then(function (p) { if (p.state === 'granted') conectar(); }).catch(function () {});

  document.addEventListener('visibilitychange', function () { if (document.hidden && A.sonando() && alEspacio) alEspacio(); });

  mapa();
  T.app = { L: L, abrir: abrir, mapa: mapa };
})(window.TEO);
