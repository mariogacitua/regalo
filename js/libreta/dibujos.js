/*
 * libreta/dibujos.js
 * Dibujos simples, como hechos con lápiz, para copiar a mano. T.dibujo(['tipo', datos]) devuelve un elemento.
 * Los tipos y su formato están explicados al inicio de libreta/temas.js
 */
(function (T) {
  'use strict';
  var el = T.el, NS = 'http://www.w3.org/2000/svg';
  function S(w, h, alt) { var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 ' + w + ' ' + h); s.setAttribute('class', 'dib'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', alt); s.style.maxWidth = w * 1.35 + 'px'; return s; }
  function n(s, t, a, txt) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; s.appendChild(e); return e; }
  function raya(s, x1, y1, x2, y2, c) { return n(s, 'line', { x1: x1, y1: y1, x2: x2, y2: y2, 'class': c || 'l' }); }
  function texto(s, x, y, t, c) { return n(s, 'text', { x: x, y: y, 'class': c || 't' }, t); }
  function curva(s, f, x0, x1, c) { var d = ''; for (var x = x0; x <= x1; x += 1) d += (d ? 'L' : 'M') + x + ' ' + f(x).toFixed(1); return n(s, 'path', { d: d, 'class': c || 'l' }); }
  function linea(s, pts, c) { return n(s, 'polyline', { points: pts.join(' '), 'class': c || 'l' }); }
  function caja(s, x, y, w, h, c) { return n(s, 'rect', { x: x, y: y, width: w, height: h, rx: 2, 'class': c || 'l' }); }
  function punto(s, x, y, r) { return n(s, 'circle', { cx: x, cy: y, r: r || 5, 'class': 'r' }); }

  var D = {};
  D.grilla = function (filas) {
    var w = 16, x0 = 66, s = S(x0 + 16 * w + 6, 24 + filas.length * 24, 'Grilla de 16 cuadritos: ' + filas.map(function (f) { return f[0]; }).join(', '));
    for (var k = 0; k < 4; k++) texto(s, x0 + k * 4 * w + w / 2, 14, k + 1, 't c b');
    filas.forEach(function (f, j) {
      var y = 21 + j * 24; texto(s, x0 - 8, y + 13, f[0], 't d');
      for (var i = 0; i < 16; i++) { caja(s, x0 + i * w, y, w, 17); if (f[1][i] === 'x') caja(s, x0 + i * w + 3, y + 3, w - 6, 11, 'r'); }
      for (k = 0; k <= 4; k++) raya(s, x0 + k * 4 * w, y - 2, x0 + k * 4 * w, y + 19, 'l g');
    });
    return s;
  };
  D.piano = function (marcas, oct) {
    var BL = [0, 2, 4, 5, 7, 9, 11], NG = { 0: 1, 2: 3, 5: 6, 7: 8, 9: 10 }, w = oct > 1 ? 27 : 40, h = oct > 1 ? 88 : 100;
    var s = S(oct * 7 * w + 4, h + 4, 'Teclado con las teclas ' + Object.keys(marcas).map(function (k) { return marcas[k]; }).join(', ')), negras = [];
    for (var o = 0; o < oct; o++) BL.forEach(function (b, i) {
      var x = 2 + (o * 7 + i) * w, st = o * 12 + b, m = marcas[st]; caja(s, x, 2, w, h, m ? 'l m' : 'l');
      if (m) String(m).split(' ').forEach(function (p, j, a) { texto(s, x + w / 2, h - 8 - (a.length - 1 - j) * 15, p, 't c b' + (p.length > 3 ? ' chi' : '')); });
      if (NG[b] != null) negras.push([x + w, o * 12 + NG[b]]);
    });
    negras.forEach(function (q) { var m = marcas[q[1]]; caja(s, q[0] - w * 0.3, 2, w * 0.6, h * 0.56, 'n'); if (m) texto(s, q[0], h * 0.45, m, 't c inv'); });
    return s;
  };
  D.tabla = function (f) {
    var c = el('div', 'dib-tabla'), t = el('table'), b = el('tbody');
    f.forEach(function (r, i) { var tr = el('tr'); r.forEach(function (x) { tr.appendChild(el(i ? 'td' : 'th', '', x)); }); b.appendChild(tr); });
    t.appendChild(b); c.appendChild(t); return c;
  };
  D.escalera = function (filas) {
    var w = 44, s = S(8 * w + 8, filas.length * 74, 'Escalas con sus pasos');
    filas.forEach(function (f, j) {
      var y = j * 74; texto(s, 4, y + 14, f[0], 't b');
      f[1].forEach(function (x, i) { texto(s, 22 + i * w, y + 60, x, 't c'); });
      f[2].forEach(function (x, i) { var a = 24 + i * w; n(s, 'path', { d: 'M' + a + ' ' + (y + 45) + ' q' + (w / 2 - 2) + ' ' + (x === 'T' ? -20 : -9) + ' ' + (w - 4) + ' 0', 'class': x === 'T' ? 'l' : 'l rj' }); texto(s, a + w / 2 - 2, y + (x === 'T' ? 32 : 36), x, 't c b' + (x === 'T' ? '' : ' rj-t')); });
    });
    return s;
  };
  D.bloques = function (b) {
    var w = Math.min(84, Math.max(62, 400 / b.length)), s = S(b.length * w + 4, 116, b.map(function (x) { return x[0]; }).join(', '));
    b.forEach(function (x, i) { var h = 84 * x[1]; caja(s, 4 + i * w, 90 - h, w - 6, h, 'l m'); texto(s, 1 + i * w + w / 2, 108, x[0], 't c' + (x[0].length > 9 ? ' chi' : '')); });
    raya(s, 2, 90, b.length * w + 2, 90); return s;
  };
  D.ondas = function () {
    var s = S(400, 92, 'Cuatro ondas: seno, triangular, cuadrada y sierra'), P = 38, A = 20, y = 34;
    [['Seno', function (p) { return Math.sin(p * 6.2832); }], ['Triangular', function (p) { return p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4; }]].forEach(function (o, i) {
      var x0 = 8 + i * 100; curva(s, function (x) { return y - A * o[1](((x - x0) % P) / P); }, x0, x0 + 2 * P); texto(s, x0 + P, 82, o[0], 't c');
    });
    var x = 208, q = P / 2; linea(s, [0, 1, 2, 3].reduce(function (r, k) { var u = k % 2 ? y + A : y - A; return r.concat([(x + k * q) + ',' + u, (x + (k + 1) * q) + ',' + u]); }, [x + ',' + y])); texto(s, x + P, 82, 'Cuadrada', 't c');
    x = 308; linea(s, [x + ',' + (y + A), (x + P) + ',' + (y - A), (x + P) + ',' + (y + A), (x + 2 * P) + ',' + (y - A), (x + 2 * P) + ',' + (y + A)]); texto(s, x + P, 82, 'Sierra', 't c');
    return s;
  };

  var C = {
    acordemelodia: function (s) {
      [[0, 0, 0], [0, 4, 0]].forEach(function (o, j) { [0, 1, 2].forEach(function (k) { punto(s, 50 + j * 60, 34 + k * 18 - j * 6); }); });
      raya(s, 180, 14, 180, 84, 'l p'); [60, 42, 52, 30, 44].forEach(function (y, i) { punto(s, 210 + i * 32, y); });
      texto(s, 80, 104, 'Acordes', 't c b'); texto(s, 274, 104, 'Melodía', 't c b');
    },
    vibra: function (s) { curva(s, function (x) { return 30 - 18 * Math.sin((x - 90) / 250 * 6.283 * 2); }, 90, 340); curva(s, function (x) { return 84 - 18 * Math.sin((x - 90) / 250 * 6.283 * 8); }, 90, 340); texto(s, 80, 34, 'Grave', 't d b'); texto(s, 80, 88, 'Aguda', 't d b'); },
    casa: function (s) { linea(s, ['20,80', '90,40', '150,58', '220,18', '270,48', '340,80']); punto(s, 20, 80); punto(s, 340, 80); texto(s, 12, 102, 'Casa', 't b'); texto(s, 348, 102, 'Casa', 't d b'); texto(s, 220, 12, 'tensión', 't c'); raya(s, 20, 88, 340, 88, 'l p'); },
    swing: function (s) { [['Recto', 0, 40], ['Swing', 11, 94]].forEach(function (f) { texto(s, 62, f[2] - 8, f[0], 't d b'); for (var i = 0; i < 8; i++) { var x = 84 + i * 34 + (i % 2 ? f[1] : 0); raya(s, x, f[2] - 26, x, f[2], i % 2 && f[1] ? 'l g rj' : 'l g'); } raya(s, 76, f[2], 350, f[2]); }); },
    acentos: function (s) { [1, .3, .5, .3, .8, .3, .5, .9].forEach(function (h, i) { caja(s, 30 + i * 40, 86 - 70 * h, 22, 70 * h, h > .7 ? 'r' : 'l m'); }); raya(s, 20, 86, 350, 86); texto(s, 185, 106, 'barras altas = acentos', 't c'); },
    filtro: function (s) { n(s, 'path', { d: 'M30 46 H190 C206 46 208 14 218 14 C234 14 244 86 280 86', 'class': 'l g' }); raya(s, 30, 86, 340, 86); raya(s, 218, 14, 218, 86, 'l p'); texto(s, 218, 104, 'corte', 't c b'); texto(s, 30, 104, 'grave'); texto(s, 340, 104, 'agudo', 't d'); texto(s, 230, 16, 'resonancia'); texto(s, 100, 70, 'pasa', 't c'); },
    adsr: function (s) { linea(s, ['30,86', '90,16', '140,48', '250,48', '330,86'], 'l g'); raya(s, 24, 86, 340, 86); [90, 140, 250].forEach(function (x) { raya(s, x, 16, x, 86, 'l p'); }); [[60, 'Ataque'], [115, 'Caída'], [195, 'Sostenido'], [290, 'Cola']].forEach(function (t) { texto(s, t[0], 104, t[1], 't c'); }); },
    lfo: function (s) { curva(s, function (x) { return 48 - 30 * Math.sin((x - 54) / 286 * 6.283 * 2); }, 54, 340, 'l g'); raya(s, 54, 48, 340, 48, 'l p'); texto(s, 46, 22, 'más', 't d'); texto(s, 46, 84, 'menos', 't d'); texto(s, 197, 104, 'tiempo', 't c'); },
    eco: function (s) { for (var i = 0; i < 14; i++) raya(s, 26 + i * (i ? 7 : 0) + (i ? 4 : 0), 80 - 60 * Math.pow(.84, i), 26 + i * (i ? 7 : 0) + (i ? 4 : 0), 80, i ? 'l' : 'l g rj'); for (i = 0; i < 5; i++) raya(s, 190 + i * 34, 80 - 60 * Math.pow(.62, i), 190 + i * 34, 80, i ? 'l g' : 'l g rj'); raya(s, 16, 80, 140, 80); raya(s, 180, 80, 346, 80); texto(s, 76, 102, 'Reverb', 't c b'); texto(s, 262, 102, 'Eco', 't c b'); },
    pan: function (s) { n(s, 'path', { d: 'M20 92 Q180 -60 340 92', 'class': 'l p' }); texto(s, 180, 42, 'kick · bajo', 't c b'); texto(s, 180, 60, 'melodía', 't c'); texto(s, 84, 74, 'hat', 't c'); texto(s, 276, 74, 'eco', 't c'); texto(s, 180, 100, 'tú', 't c b'); texto(s, 20, 108, 'izquierda'); texto(s, 340, 108, 'derecha', 't d'); },
    duck: function (s) { var d = ''; for (var i = 0; i < 4; i++) { var x = 30 + i * 78; d += (i ? 'L' : 'M') + x + ' 20 L' + (x + 4) + ' 70 Q' + (x + 26) + ' 20 ' + (x + 78) + ' 20 '; punto(s, x + 4, 88, 5); } n(s, 'path', { d: d, 'class': 'l g' }); texto(s, 180, 110, 'cada punto es un kick', 't c'); },
    comp: function (s) { [1, .35, .75, .25].forEach(function (h, i) { caja(s, 30 + i * 30, 84 - 68 * h, 20, 68 * h, 'l m'); }); texto(s, 164, 56, '→', 't c b gde'); [.7, .5, .65, .45].forEach(function (h, i) { caja(s, 200 + i * 30, 84 - 68 * h, 20, 68 * h, 'l m'); }); raya(s, 24, 84, 150, 84); raya(s, 194, 84, 320, 84); texto(s, 86, 104, 'antes', 't c'); texto(s, 256, 104, 'comprimido', 't c'); },
    unisono: function (s) { [7.2, 7.6, 8, 8.4].forEach(function (f, i) { curva(s, function (x) { return 48 - 30 * Math.sin((x - 20) / 320 * 6.283 * f / 2); }, 20, 340, i % 2 ? 'l rj' : 'l'); }); texto(s, 20, 100, 'empiezan juntas…'); texto(s, 340, 100, '…y se separan', 't d'); },
    fm: function (s) { curva(s, function (x) { return 28 - 18 * Math.sin((x - 90) / 250 * 6.283 * 3); }, 90, 340); curva(s, function (x) { var p = (x - 90) / 250 * 6.283 * 3; return 84 - 18 * Math.sin(p + 2.2 * Math.sin(p * 3)); }, 90, 340); texto(s, 80, 32, 'Lisa', 't d b'); texto(s, 80, 88, 'Con FM', 't d b'); },
    auto: function (s) { for (var i = 0; i <= 4; i++) { raya(s, 62 + i * 68, 14, 62 + i * 68, 86, 'l p'); if (i < 4) texto(s, 96 + i * 68, 104, i + 1, 't c'); } n(s, 'path', { d: 'M62 82 Q232 78 332 20 L334 82 L344 82', 'class': 'l g' }); texto(s, 54, 26, 'abierto', 't d'); texto(s, 54, 86, 'cerrado', 't d'); }
  };
  var ALT = { acordemelodia: 'Puntos apilados para los acordes y separados para la melodía', vibra: 'Una onda lenta y una rápida', casa: 'Una línea que sale de casa, sube y vuelve', swing: 'Golpes parejos y golpes con swing', acentos: 'Barras altas y bajas', filtro: 'Curva de un filtro con corte y resonancia', adsr: 'Envolvente de cuatro partes', lfo: 'Una onda lenta que sube y baja', eco: 'Rebotes de reverb y de eco', pan: 'Sonidos ubicados a la izquierda, al centro y a la derecha', duck: 'El volumen cae con cada kick', comp: 'Barras desparejas y barras comprimidas', unisono: 'Varias ondas casi iguales', fm: 'Una onda lisa y otra arrugada', auto: 'Una línea que sube durante cuatro compases' };
  D.curva = function (k) { var s = S(360, 114, ALT[k] || k); C[k](s); return s; };
  T.dibujo = function (d) { return D[d[0]](d[1], d[2]); };
})(window.TEO);
