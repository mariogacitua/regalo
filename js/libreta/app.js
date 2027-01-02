/*
 * libreta/app.js
 * Curso para aprender escribiendo en una libreta de papel: mapa, 4 pasos por tema, repasos y "Mi libreta".
 * El progreso se guarda solo, en el paso exacto donde quedaste (localStorage "mpk-studio.libreta.v1").
 * Las funciones de sonidos, palabras y preguntas son copia de teoria/app.js, para no tocar ese curso.
 */
(function (T) {
  'use strict';

  var A = T.audio, el = T.el, CLAVE = 'mpk-studio.libreta.v1';
  var PASOS = ['Escucha', 'Anota', 'Practica', 'Recuerda'];
  var main = document.getElementById('teoria'), barraMidi = document.getElementById('estado-midi');
  var L = T.TEMAS, U = [];
  T.NIVELES.forEach(function (n) { n.u.forEach(function (u) { u.num = U.length + 1; U.push(u); }); });

  var prog = leer(), pieza = null, vista = null, alEspacio = null, alSeguir = null, opciones = [];

  function leer() {
    var p; try { p = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { /* vacío */ }
    p = p && typeof p === 'object' ? p : {}; p.hechas = p.hechas || {}; p.pend = p.pend || {}; p.rep = p.rep || {}; return p;
  }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(prog)); } catch (e) { /* sin almacenamiento */ } }
  function hecha(l) { return !!prog.hechas[l.id]; }
  function completa(u) { return u.l.every(hecha); }
  function porId(id) { return L.filter(function (l) { return l.id === id; })[0]; }
  function siguiente() {
    var l = prog.en && porId(prog.en);
    return l && !hecha(l) ? l : L.filter(function (x) { return !hecha(x); })[0] || null;
  }
  function juntar(a) { return a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; }
  function boton(texto, clase, fn) { var b = el('button', 'btn ' + (clase || ''), texto, { type: 'button' }); b.addEventListener('click', fn); return b; }

  function limpiar(color) {
    A.parar();
    if (pieza && pieza.destruir) pieza.destruir();
    if (vista) vista.destruir();
    pieza = vista = alEspacio = alSeguir = abierta = null; opciones = [];
    main.textContent = ''; main.style.setProperty('--mod', color || '#ff7a59');
    window.scrollTo(0, 0);
  }
  function enfocar(h) { if (!h) return; h.tabIndex = -1; h.focus({ preventScroll: true }); }
  // Pantalla con "Salir" arriba y una caja de contenido
  function pantalla(color, rotulo) {
    limpiar(color); main.className = 'leccion-t';
    var cab = el('div', 'l-cab'); cab.appendChild(boton('← Salir', 'suave', mapa)); if (rotulo) cab.appendChild(el('span', 'suave', rotulo)); main.appendChild(cab);
    var caja = el('section', 'paso'); main.appendChild(caja); return caja;
  }

  // ---------------- Mapa ----------------
  function mapa() {
    var sig = siguiente(), n = L.filter(hecha).length, nuevo = !prog.lista && !n;
    limpiar(sig ? sig.u.c : '#7ddc7a'); main.className = 'mapa';
    var h = el('section', 'seguir-caja');
    if (nuevo) {
      h.appendChild(el('p', 'suave', 'Para empezar')); h.appendChild(el('h1', '', 'Busca una libreta y un lápiz'));
      h.appendChild(el('p', 'suave', 'En este curso cada tema es una página que escribes tú. Al terminar tendrás tu propio libro de música electrónica.'));
      alSeguir = preparar; h.appendChild(boton('Preparar mi libreta', 'primario grande', preparar));
    } else if (sig) {
      var paso = prog.en === sig.id ? prog.paso || 0 : 0;
      h.appendChild(el('p', 'suave', n || paso ? 'Sigue donde quedaste' : 'Empieza aquí'));
      h.appendChild(el('h1', '', sig.t));
      h.appendChild(el('p', 'suave', 'Página ' + sig.pag + ' de tu libreta. ' + (paso ? 'Vas en el paso ' + (paso + 1) + ' de 4: ' + PASOS[paso] + '.' : 'Escuchas, anotas, practicas y recuerdas.')));
      var b = boton(n || paso ? 'Seguir' : 'Empezar', 'primario grande', function () { abrir(sig, paso); }); h.appendChild(b); alSeguir = function () { b.click(); };
    } else {
      h.appendChild(el('h1', '', 'Tu libreta está completa'));
      h.appendChild(el('p', 'suave', 'Son ' + L.length + ' páginas escritas por ti. Déjala al lado del Estudio cuando hagas música.'));
      h.appendChild(el('a', 'btn primario grande', 'Abrir el Estudio', { href: 'estudio.html' }));
    }
    main.appendChild(h);

    var av = el('div', 'avance'), ba = el('div', 'avance-barra', null, { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': L.length, 'aria-valuenow': n, 'aria-label': 'Páginas escritas' }), r = el('i');
    r.style.width = n / L.length * 100 + '%'; ba.appendChild(r); av.appendChild(ba); av.appendChild(el('span', '', n + ' de ' + L.length + ' páginas')); main.appendChild(av);
    var ex = el('div', 'extras');
    if (n) { ex.appendChild(boton('Repaso de 3 preguntas', '', repaso)); ex.appendChild(boton('Mi libreta', '', libreta)); }
    if (!nuevo) ex.appendChild(boton('Preparar la libreta', '', preparar));
    main.appendChild(ex);

    T.NIVELES.forEach(function (niv, ni) {
      var t = el('h2', 'nivel'); t.appendChild(el('span', '', niv.n)); t.appendChild(el('small', '', niv.d)); main.appendChild(t);
      niv.u.forEach(function (u) {
        var d = el('details', 'modulo'); d.style.setProperty('--mod', u.c); d.open = sig ? sig.u === u && !nuevo : false;
        var s = el('summary'), q = u.l.filter(hecha).length, tx = el('span', 'm-texto');
        tx.appendChild(el('b', '', u.num + '. ' + u.n)); tx.appendChild(el('small', '', 'Páginas ' + u.l[0].pag + ' a ' + u.l[u.l.length - 1].pag));
        s.appendChild(tx); s.appendChild(el('span', 'm-cuenta' + (completa(u) ? ' completa' : ''), completa(u) ? '✓ Completa' : q + ' de ' + u.l.length)); d.appendChild(s);
        var ol = el('ol');
        u.l.forEach(function (l) {
          var li = el('li'), b = el('button', (hecha(l) ? 'hecha' : '') + (sig === l && !nuevo ? ' actual' : ''), null, { type: 'button' });
          b.appendChild(el('span', 'marca', hecha(l) ? '✓' : '', { 'aria-hidden': 'true' })); b.appendChild(el('span', '', l.t)); b.appendChild(el('span', 'pag-n', 'pág. ' + l.pag));
          if (hecha(l)) b.setAttribute('aria-label', l.t + ', página ' + l.pag + ', escrita');
          b.addEventListener('click', function () { abrir(l, prog.en === l.id && !hecha(l) ? prog.paso || 0 : 0); });
          li.appendChild(b); ol.appendChild(li);
        });
        if (q) { var lr = el('li'), br = el('button', 'rep-u' + (prog.rep[u.id] ? ' hecha' : ''), null, { type: 'button' }); br.appendChild(el('span', 'marca', prog.rep[u.id] ? '✓' : '', { 'aria-hidden': 'true' })); br.appendChild(el('span', '', 'Repaso de la unidad')); br.addEventListener('click', function () { repasoUnidad(u); }); lr.appendChild(br); ol.appendChild(lr); }
        d.appendChild(ol); main.appendChild(d);
      });
    });
    var pie = el('p', 'pie', 'Puedes entrar a cualquier tema cuando quieras. Tu avance se guarda solo en este navegador.');
    var previo = null; try { previo = JSON.parse(localStorage.getItem('mpk-studio.teoria.v1')); } catch (e) { /* nada */ }
    if (previo && previo.hechas && Object.keys(previo.hechas).length) { pie.appendChild(document.createTextNode(' ')); pie.appendChild(el('a', '', 'Lo que avanzaste en el primer curso sigue aquí.', { href: 'teoria.html' })); }
    main.appendChild(pie);
  }

  function preparar() {
    var caja = pantalla('#ffc94d'), primera = !prog.lista;
    titulo(caja, 'Prepara tu libreta');
    var ol = el('ol', 'prepara');
    [['Deja las 2 primeras hojas en blanco.', 'Ahí irá el índice: el nombre de cada tema y su página.'],
      ['Numera las páginas.', 'El tema 1 va en la página 1, el 2 en la 2. El curso te dirá "mira la página 8" cuando la necesites.'],
      ['Elige tres colores, si quieres.', 'Uno para títulos, otro para dibujos y otro para tus propias ideas. Con un solo lápiz también funciona.'],
      ['Escribe con tus palabras.', 'No tienes que copiar todo igual. Si una frase tuya te explica mejor, esa es la buena.']].forEach(function (x) { var li = el('li'); li.appendChild(el('b', '', x[0])); li.appendChild(el('span', '', x[1])); ol.appendChild(li); });
    caja.appendChild(ol);
    var pie = el('div', 'l-pie fin'), sig = siguiente();
    alSeguir = function () { prog.lista = 1; guardar(); if (primera && sig) abrir(sig, 0); else mapa(); };
    pie.appendChild(boton(primera ? 'Lista, empecemos' : 'Volver al mapa', 'primario grande', alSeguir)); caja.appendChild(pie);
    enfocar(caja.querySelector('h1'));
  }

  // ---------------- Tema ----------------
  function abrir(l, paso) {
    paso = Math.min(3, paso || 0); prog.en = l.id; prog.paso = paso; prog.lista = 1; guardar();
    limpiar(l.u.c); main.className = 'leccion-t';
    var cab = el('div', 'l-cab');
    cab.appendChild(boton('← Salir', 'suave', mapa));
    var nav = el('ol', 'pasos-nav', null, { 'aria-label': 'Pasos del tema' });
    PASOS.forEach(function (p, i) {
      var li = el('li', i < paso ? 'ya' : i === paso ? 'ahora' : ''), b = el('button', '', p, { type: 'button' });
      if (i === paso) b.setAttribute('aria-current', 'step');
      b.addEventListener('click', function () { abrir(l, i); }); li.appendChild(b); nav.appendChild(li);
    });
    cab.appendChild(nav); main.appendChild(cab);
    main.appendChild(el('p', 'suave l-nombre', 'Página ' + l.pag + ' · ' + l.t));
    var caja = el('section', 'paso'); main.appendChild(caja);
    if (paso === 1) anota(l, caja, function () { abrir(l, 2); });
    else if (paso === 3) recuerda(l, caja);
    else {
      var pie = el('div', 'l-pie'), logro = el('p', 'logro', '', { role: 'status' }), sig = boton('Saltar', 'suave grande', avanza);
      pie.appendChild(logro); pie.appendChild(sig);
      (paso ? toca : escucha)(l, caja, function (texto) {
        logro.textContent = '✓ ' + texto; logro.classList.add('si');
        sig.textContent = paso ? 'Siguiente' : 'Ahora, a la libreta'; sig.className = 'btn primario grande'; alSeguir = avanza;
      });
      main.appendChild(pie);
    }
    function avanza() { abrir(l, paso + 1); }
    enfocar(caja.querySelector('h1'));
  }

  // La hoja que se copia a mano
  function hoja(l) {
    var a = l.anota, H = T.HISTORIA[l.id], h = el('article', 'hoja', null, { 'aria-label': 'Página ' + l.pag + ' de tu libreta' });
    var c = el('header'); c.appendChild(el('h2', '', l.t)); c.appendChild(el('span', 'h-pag', 'pág. ' + l.pag)); h.appendChild(c);
    h.appendChild(el('p', 'h-idea', a.i));
    var ul = el('ul'); a.p.forEach(function (x) { ul.appendChild(el('li', /^\d\. /.test(x) ? 'num' : '', x)); }); h.appendChild(ul);
    var f = el('figure'); f.appendChild(T.dibujo(a.d)); f.appendChild(el('figcaption', '', a.l)); h.appendChild(f);
    var m = el('p', 'h-tuyo'); m.appendChild(el('b', '', 'De tu parte: ')); m.appendChild(document.createTextNode(a.m)); h.appendChild(m);
    if (!H) return h;
    var g = el('div', 'hoja-grupo'), n = el('aside', 'papelito'); n.appendChild(el('small', '', 'Anécdota')); n.appendChild(el('h3', '', H[0])); n.appendChild(el('p', '', H[1]));
    var s = el('p', 'fuente', 'Fuente: '); s.appendChild(el('a', '', H[2], { href: H[3], target: '_blank', rel: 'noopener' })); n.appendChild(s);
    g.appendChild(h); g.appendChild(n); return g;
  }
  function anota(l, caja, sigue) {
    titulo(caja, 'Pásalo a tu libreta');
    caja.appendChild(el('p', 'texto', 'Escribe a mano la idea, los puntos y el dibujo.' + (T.HISTORIA[l.id] ? ' De la anécdota basta con una línea, si te gusta.' : '') + ' Tómate tu tiempo.'));
    var bs = el('details', 'oir'); bs.appendChild(el('summary', '', 'Volver a oír los sonidos'));
    var s = sonidos(bs, l.escucha.ops, function () {}); caja.appendChild(bs);
    alEspacio = function () { bs.open = true; var a = s.actual(); s.tocar(a >= 0 ? a : 0); };
    caja.appendChild(hoja(l));
    var pie = el('div', 'l-pie'); pie.appendChild(el('p', 'logro', '¿Ya está en tu página ' + l.pag + '?')); pie.appendChild(boton('Lo anoté', 'primario grande', sigue)); alSeguir = sigue; caja.appendChild(pie);
  }

  // Pregunta con la página tapada. fin(true) si lo recordó.
  function recordar(caja, l, fin) {
    titulo(caja, l.rec[0]);
    caja.appendChild(el('p', 'texto', 'Tapa tu página ' + l.pag + ' y responde en voz alta o por escrito.'));
    var r = el('div', 'respuesta-r', null, { 'aria-live': 'polite' }), f = el('div', 'fila-b'), ya = false;
    function ver() {
      if (ya) return; ya = true; f.textContent = '';
      r.appendChild(el('p', '', l.rec[1]));
      var si = boton('Lo recordé', 'primario grande', function () { fin(true); }), no = boton('Todavía no', 'grande', function () { fin(false); });
      f.appendChild(si); f.appendChild(no); alSeguir = null; opciones = [function () { si.click(); }, function () { no.click(); }]; si.focus({ preventScroll: true });
    }
    f.appendChild(boton('Ver respuesta', 'primario grande', ver)); alSeguir = ver;
    caja.appendChild(r); caja.appendChild(f);
  }
  function marcar(l, si) { if (si) delete prog.pend[l.id]; else prog.pend[l.id] = 1; guardar(); }

  function recuerda(l, caja) {
    recordar(caja, l, function (si) {
      prog.hechas[l.id] = 1; marcar(l, si); prog.en = null; prog.paso = 0;
      var sig = siguiente(), prox = L[l.pag]; if (prox && !hecha(prox)) sig = prox;
      if (sig) prog.en = sig.id;
      guardar(); caja.textContent = ''; opciones = [];
      titulo(caja, si ? 'Página ' + l.pag + ' lista' : 'Página ' + l.pag + ' escrita');
      caja.appendChild(el('p', 'texto', si ? l.anota.i : 'Reléela un momento. Te la preguntaré de nuevo en el repaso.'));
      caja.appendChild(el('p', 'suave', 'No olvides sumarla a tu índice: ' + l.t + ', página ' + l.pag + '.'));
      var e = el('p', 'en-estudio'); e.appendChild(el('b', '', 'En tu Estudio: ')); e.appendChild(document.createTextNode(l.estudio)); caja.appendChild(e);
      var pie = el('div', 'l-pie fin'), bot = el('div', 'fila-b'), fin = completa(l.u);
      pie.appendChild(el('p', 'logro si', fin ? '✓ Unidad completa: ' + l.u.n + '.' : '✓ Llevas ' + l.u.l.filter(hecha).length + ' de ' + l.u.l.length + ' en ' + l.u.n + '.'));
      if (fin && !prog.rep[l.u.id]) { alSeguir = function () { repasoUnidad(l.u); }; bot.appendChild(boton('Repasar la unidad', 'primario grande', alSeguir)); if (sig) bot.appendChild(boton('Siguiente: ' + sig.t, 'grande', function () { abrir(sig, 0); })); }
      else if (sig) { alSeguir = function () { abrir(sig, 0); }; bot.appendChild(boton('Siguiente: ' + sig.t, 'primario grande', alSeguir)); }
      bot.appendChild(boton(sig ? 'Parar por hoy' : 'Volver al mapa', 'grande', mapa)); pie.appendChild(bot); caja.appendChild(pie);
      enfocar(caja.querySelector('h1'));
    });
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
    if (l.usa) caja.appendChild(el('p', 'usa', 'Ten a mano ' + (l.usa.length > 1 ? 'las páginas ' : 'la página ') + juntar(l.usa.map(function (id) { return porId(id).pag; })) + ' de tu libreta: ' + juntar(l.usa.map(function (id) { return porId(id).t; })) + '.'));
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
    titulo(caja, 'Ahora tócalo', l.toca.p);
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
  // ---------------- Repasos ----------------
  // Cada carta es { l: tema, r: true } para recordar con la página tapada, o sin r para reconocer de oído.
  function cartas(nombre, color, mazo, alFin) {
    var i = 0;
    function una() {
      var k = mazo[i], caja = pantalla(k ? k.l.u.c : color, k ? nombre + ': ' + (i + 1) + ' de ' + mazo.length : nombre);
      if (!k) {
        alFin(); titulo(caja, 'Repaso listo'); var p = mazo.filter(function (x) { return prog.pend[x.l.id]; }).map(function (x) { return x.l.pag; }).filter(function (x, j, a) { return a.indexOf(x) === j; });
        caja.appendChild(el('p', 'texto', p.length ? 'Dale otra mirada a ' + (p.length > 1 ? 'las páginas ' : 'la página ') + juntar(p) + ' cuando puedas.' : 'Todo esto ya está en tu cabeza y en tu libreta.'));
        var pf = el('div', 'l-pie fin'); alSeguir = mapa; pf.appendChild(boton('Volver al mapa', 'primario grande', mapa)); caja.appendChild(pf);
      } else if (k.r) recordar(caja, k.l, function (si) { marcar(k.l, si); otra(); });
      else {
        var pie = el('div', 'l-pie'), logro = el('p', 'logro', '', { role: 'status' }), sig = boton('Saltar', 'suave grande', otra);
        pregunta(caja, k.l.adivina, function () { logro.textContent = '✓ ' + k.l.anota.i; logro.classList.add('si'); sig.textContent = 'Siguiente'; sig.className = 'btn primario grande'; alSeguir = otra; });
        pie.appendChild(logro); pie.appendChild(sig); main.appendChild(pie);
      }
      enfocar(caja.querySelector('h1'));
    }
    function otra() { i++; una(); }
    una();
  }
  function repasoUnidad(u) {
    var ls = u.l.filter(hecha), mazo = [];
    ls.forEach(function (l) { mazo.push({ l: l }); if (prog.pend[l.id]) mazo.push({ l: l, r: true }); });
    cartas('Repaso de ' + u.n, u.c, mazo, function () { if (completa(u)) { prog.rep[u.id] = 1; guardar(); } });
  }
  function repaso() {
    var h = L.filter(hecha).map(function (l) { return { l: l, o: (prog.pend[l.id] ? 0 : 1) + Math.random() * 0.9 }; }).sort(function (a, b) { return a.o - b.o; }).slice(0, 3);
    cartas('Repaso', '#7ddc7a', h.map(function (x, i) { return { l: x.l, r: !!prog.pend[x.l.id] || i % 2 === 0 }; }), function () {});
  }

  function libreta() {
    var caja = pantalla('#ffc94d'); titulo(caja, 'Mi libreta');
    caja.appendChild(el('p', 'texto', 'Las páginas que ya escribiste. Sirve si te saltaste algo o si perdiste una hoja.'));
    L.filter(hecha).forEach(function (l) {
      var d = el('details', 'modulo'); d.style.setProperty('--mod', l.u.c); var s = el('summary'), t = el('span', 'm-texto'); t.appendChild(el('b', '', l.pag + '. ' + l.t)); s.appendChild(t); d.appendChild(s);
      d.addEventListener('toggle', function () { if (d.open && d.children.length < 2) { d.appendChild(hoja(l)); var f = el('div', 'fila-b'); f.appendChild(boton('Volver a escuchar', '', function () { abrir(l, 0); })); d.appendChild(f); } });
      caja.appendChild(d);
    });
    enfocar(caja.querySelector('h1'));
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
  T.app = { L: L, U: U, abrir: abrir, mapa: mapa, libreta: libreta, repasoUnidad: repasoUnidad };
})(window.TEO);
