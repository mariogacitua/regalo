/*
 * est/ui-editor.js
 * Editor de notas (piano roll) del clip seleccionado.
 *   Clic en un espacio vacío: crea una nota (arrastra para alargarla).
 *   Arrastra una nota para moverla; su borde derecho para cambiar el largo.
 *   Doble clic o clic derecho sobre una nota: la borra.
 */
window.EST = window.EST || {};

(function (E) {
  'use strict';

  var TECLAS = 64;                // ancho de la columna del teclado
  var raiz, scroll, espacio, cv, barra, vacio;
  var pxb = 40, filaAlto = 14;
  var notaMax = 108, notaMin = 21;
  var selNotas = [];              // notas seleccionadas (objetos del clip)
  var arr = null;
  var ultimoLargo = 0.25;
  var clipVisto = null;

  function A() { return E.app; }
  function actual() { var id = A().clipSelId(); var f = id && E.proyecto.buscarClip(id); return f && !f.clip.audio ? f : null; }
  function esBateria(f) { return f && f.pista.instr && f.pista.instr.tipo === 'bateria'; }
  function rejilla() { return +(barra && E.$('[data-e="rejilla"]', barra).value) || 0.25; }

  function rango(f) {
    if (esBateria(f)) { notaMin = 0; notaMax = 15; filaAlto = 24; }
    else { notaMin = 24; notaMax = 96; filaAlto = 14; }
  }
  function yDe(n) { return (notaMax - n) * filaAlto; }
  function nDeY(y) { return notaMax - Math.floor(y / filaAlto); }

  function ajustarTamano(f) {
    var w = scroll.clientWidth - TECLAS;
    pxb = Math.max(E.clamp(w / Math.max(1, f.clip.largo), 12, 140), pxb && clipVisto === f.clip.id ? pxb : 0);
    if (clipVisto !== f.clip.id) pxb = E.clamp(w / Math.max(1, f.clip.largo), 12, 140);
    espacio.style.width = (TECLAS + f.clip.largo * pxb + 40) + 'px';
    espacio.style.height = ((notaMax - notaMin + 1) * filaAlto) + 'px';
  }

  function centrar(f) {
    var ns = f.clip.notas;
    var medio = ns.length ? (Math.max.apply(null, ns.map(function (n) { return n.n; })) + Math.min.apply(null, ns.map(function (n) { return n.n; }))) / 2 : (esBateria(f) ? 4 : 60);
    scroll.scrollTop = Math.max(0, yDe(medio) - scroll.clientHeight / 2);
    scroll.scrollLeft = 0;
  }

  function render() {
    if (!raiz) return;
    var f = actual();
    var hay = !!f;
    vacio.hidden = hay; scroll.hidden = !hay; barra.hidden = !hay;
    if (!hay) {
      var t = A().pistaSel();
      vacio.innerHTML = !t ? 'Elige una pista.' :
        t.tipo === 'audio' ? 'Esta es una pista de audio: aquí no hay notas. Graba con ● o arrastra un sonido desde "Mis sonidos".' :
        '<p>Elige un clip (haz clic en un bloque de la línea de tiempo) para ver y editar sus notas.</p>' +
        '<p>¿Prefieres dibujar? <button class="btn primario" data-e="nuevo-clip">Crear un clip vacío de 1 compás</button></p>';
      clipVisto = null;
      return;
    }
    rango(f);
    var nuevo = clipVisto !== f.clip.id;
    ajustarTamano(f);
    if (nuevo) { selNotas = []; clipVisto = f.clip.id; centrar(f); }
    E.$('[data-e="nombre"]', barra).textContent = (f.clip.nombre || 'Clip') + ' · ' + f.pista.nombre;
    E.$('[data-e="largo"]', barra).textContent = textoLargo(f.clip.largo);
    pintarVel();
    dibujar();
  }
  function textoLargo(L) { var c = L / 4; return (c === Math.round(c) ? c : c.toFixed(2)) + (c === 1 ? ' compás' : ' compases'); }

  function dibujar() {
    var f = actual(); if (!f || scroll.hidden) return;
    var w = scroll.clientWidth, h = scroll.clientHeight, dpr = window.devicePixelRatio || 1;
    if (!w || !h) return;
    if (cv.width !== w * dpr || cv.height !== h * dpr) { cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var sx = scroll.scrollLeft, sy = scroll.scrollTop, bat = esBateria(f), c = f.clip;
    cv.style.transform = 'translate(' + sx + 'px,' + sy + 'px)';
    g.fillStyle = '#16181d'; g.fillRect(0, 0, w, h);
    // filas
    for (var n = notaMax; n >= notaMin; n--) {
      var y = yDe(n) - sy;
      if (y > h || y + filaAlto < 0) continue;
      if (!bat && E.esNegra(n)) { g.fillStyle = '#1b1e24'; g.fillRect(TECLAS, y, w, filaAlto); }
      if (bat ? n === 7 : n % 12 === 0) { g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(TECLAS, y + filaAlto - 1, w, 1); }
      else { g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(TECLAS, y + filaAlto - 1, w, 1); }
    }
    // líneas verticales
    var rj = rejilla();
    for (var b = 0; b <= c.largo + 1e-9; b += rj) {
      var x = TECLAS + b * pxb - sx;
      if (x < TECLAS - 1 || x > w) continue;
      var fuerte = Math.abs(b % 4) < 1e-6, medio = Math.abs(b % 1) < 1e-6;
      g.fillStyle = fuerte ? 'rgba(255,255,255,.30)' : medio ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.05)';
      g.fillRect(Math.round(x), 0, 1, h);
      if (fuerte) { g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '600 10px system-ui'; g.fillText(String(b / 4 + 1), Math.round(x) + 3, 10); }
    }
    // fuera del clip
    var xf = TECLAS + c.largo * pxb - sx;
    if (xf < w) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(Math.max(TECLAS, xf), 0, w, h); }
    // notas
    c.notas.forEach(function (nt) {
      var x = TECLAS + nt.i * pxb - sx, y = yDe(nt.n) - sy, an = Math.max(4, nt.d * pxb - 1);
      if (x > w || x + an < TECLAS || y > h || y + filaAlto < 0) return;
      var s = selNotas.indexOf(nt) >= 0;
      g.globalAlpha = nt.i >= c.largo ? 0.25 : 0.45 + 0.55 * nt.v / 127;
      g.fillStyle = s ? '#ffffff' : f.pista.color;
      g.fillRect(Math.max(TECLAS, x), y + 1, an - Math.max(0, TECLAS - x), filaAlto - 2);
      g.globalAlpha = 1;
      if (s) { g.strokeStyle = f.pista.color; g.lineWidth = 2; g.strokeRect(x + 1, y + 2, an - 2, filaAlto - 4); }
      if (bat && an > 20 && filaAlto >= 20) { g.fillStyle = s ? '#111' : 'rgba(0,0,0,.6)'; g.font = '10px system-ui'; }
    });
    // cabezal
    var pos = E.audio.posicion();
    if (pos != null && E.audio.transporte.estado !== 'parado') {
      var rel = pos - c.inicio;
      if (rel >= 0 && rel <= c.largo) { var xc = TECLAS + rel * pxb - sx; g.fillStyle = '#fff'; g.fillRect(Math.round(xc), 0, 2, h); }
    }
    // teclado
    for (n = notaMax; n >= notaMin; n--) {
      y = yDe(n) - sy;
      if (y > h || y + filaAlto < 0) continue;
      if (bat) {
        g.fillStyle = n % 2 ? '#22262e' : '#262a33'; g.fillRect(0, y, TECLAS, filaAlto);
        g.fillStyle = '#cfd5df'; g.font = '11px system-ui'; g.textBaseline = 'middle';
        var pad = f.pista.instr.pads[n];
        g.fillText((n < 8 ? 'A' : 'B') + (n % 8 + 1) + ' ' + E.nombrePad(pad).slice(0, 8), 4, y + filaAlto / 2);
      } else {
        var negra = E.esNegra(n);
        g.fillStyle = negra ? '#1a1a1a' : '#eceff3'; g.fillRect(0, y, TECLAS, filaAlto);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y + filaAlto - 1, TECLAS, 1);
        if (n % 12 === 0) { g.fillStyle = '#333'; g.font = '600 10px system-ui'; g.textBaseline = 'middle'; g.fillText(E.nombreNota(n), TECLAS - 26, y + filaAlto / 2); }
      }
    }
    g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(TECLAS - 1, 0, 1, h);
  }

  // ---------------- Ratón ----------------
  function punto(e) {
    var r = scroll.getBoundingClientRect();
    var x = e.clientX - r.left + scroll.scrollLeft - TECLAS, y = e.clientY - r.top + scroll.scrollTop;
    return { b: x / pxb, n: nDeY(y), x: x, enTeclas: e.clientX - r.left < TECLAS };
  }
  function notaEn(f, pt) {
    for (var k = f.clip.notas.length - 1; k >= 0; k--) {
      var nt = f.clip.notas[k];
      if (nt.n === pt.n && pt.b >= nt.i && pt.b <= nt.i + nt.d) return nt;
    }
    return null;
  }
  function sonar(f, n, v) {
    if (!E.app.escucharEditor()) return;
    var voz = E.audio.tocarVivo(f.pista, n, (v || 100) / 127);
    if (voz) setTimeout(function () { voz.soltar(E.audio.ctx().currentTime); }, 220);
  }

  function abajo(e) {
    var f = actual(); if (!f) return;
    var pt = punto(e);
    if (pt.enTeclas) { if (pt.n >= notaMin && pt.n <= notaMax) sonar(f, pt.n, 100); return; }
    if (e.button === 2) return;
    var nt = notaEn(f, pt), rj = rejilla();
    E.proyecto.puntoDeHistorial();
    if (nt) {
      var borde = (nt.i + nt.d) * pxb - pt.x < 7 && nt.d * pxb > 10;
      if (e.shiftKey) { if (selNotas.indexOf(nt) < 0) selNotas.push(nt); }
      else if (selNotas.indexOf(nt) < 0) selNotas = [nt];
      arr = { modo: borde ? 'largo' : 'mover', b0: pt.b, n0: pt.n, nota: nt, origen: selNotas.map(function (x) { return { o: x, i: x.i, n: x.n, d: x.d }; }), movido: false };
      if (!borde) sonar(f, nt.n, nt.v);
    } else {
      if (pt.b < 0 || pt.b >= f.clip.largo || pt.n < notaMin || pt.n > notaMax) return;
      var nueva = { n: pt.n, v: E.app.velocidadEditor(), i: Math.floor(pt.b / rj) * rj, d: esBateria(f) ? 0.25 : Math.max(rj, ultimoLargo) };
      f.clip.notas.push(nueva); selNotas = [nueva];
      arr = { modo: 'largo', b0: nueva.i, n0: pt.n, nota: nueva, origen: [{ o: nueva, i: nueva.i, n: nueva.n, d: nueva.d }], movido: true, nueva: true };
      sonar(f, nueva.n, nueva.v);
    }
    cv.setPointerCapture(e.pointerId);
    pintarVel(); dibujar();
  }
  function mueve(e) {
    var f = actual(); if (!f) return;
    var pt = punto(e);
    if (!arr) {
      var nt = notaEn(f, pt);
      cv.style.cursor = pt.enTeclas ? 'pointer' : nt && (nt.i + nt.d) * pxb - pt.x < 7 ? 'ew-resize' : nt ? 'grab' : 'crosshair';
      return;
    }
    var rj = e.shiftKey ? 1 / 96 : rejilla();
    arr.movido = true;
    if (arr.modo === 'mover') {
      var db = Math.round((pt.b - arr.b0) / rj) * rj, dn = esBateria(f) ? pt.n - arr.n0 : pt.n - arr.n0;
      var cambioTono = false;
      arr.origen.forEach(function (o) {
        var ni = E.clamp(o.i + db, 0, f.clip.largo - 0.01), nn = E.clamp(o.n + dn, notaMin, notaMax);
        if (o.o === arr.nota && nn !== o.o.n) cambioTono = true;
        o.o.i = ni; o.o.n = nn;
      });
      if (cambioTono) sonar(f, arr.nota.n, arr.nota.v);
    } else {
      arr.origen.forEach(function (o) {
        var fin = Math.max(o.i + rj, Math.round(pt.b / rj) * rj);
        if (o.o === arr.nota) o.o.d = Math.max(rj, fin - o.o.i);
        else o.o.d = Math.max(rj, o.d + (arr.nota.d - arr.origen[0].d));
      });
    }
    dibujar();
  }
  function arriba() {
    if (!arr) return;
    var a = arr; arr = null;
    if (a.modo === 'largo' && !esBateria(actual())) ultimoLargo = a.nota.d;
    if (a.movido) cambio();
  }
  function borrarEn(e) {
    var f = actual(); if (!f) return;
    var pt = punto(e), nt = notaEn(f, pt);
    if (!nt) return;
    e.preventDefault();
    E.proyecto.editar(function () { f.clip.notas = f.clip.notas.filter(function (x) { return x !== nt; }); }, 'notas');
    selNotas = selNotas.filter(function (x) { return x !== nt; });
    dibujar(); E.linea.redibujarClip(f.clip.id);
  }
  function cambio() {
    var f = actual(); if (!f) return;
    E.proyecto.tocar('notas');
    E.linea.redibujarClip(f.clip.id);
  }

  // ---------------- Herramientas ----------------
  function objetivo(f) { return selNotas.length ? selNotas : f.clip.notas; }
  function herramienta(a) {
    var f = actual(); if (!f) return;
    var rj = rejilla();
    switch (a) {
      case 'cuantizar':
        E.proyecto.editar(function () { objetivo(f).forEach(function (n) { n.i = Math.round(n.i / rj) * rj; n.d = Math.max(rj, Math.round(n.d / rj) * rj); }); }, 'notas');
        A().aviso('Notas alineadas a la rejilla de ' + E.$('[data-e="rejilla"] option:checked', barra).textContent + '.', 'ok');
        break;
      case 't-12': case 't-1': case 't1': case 't12':
        if (esBateria(f)) { A().aviso('En la batería cada fila es un pad: transponer no aplica.', 'info'); return; }
        var d = { 't-12': -12, 't-1': -1, 't1': 1, 't12': 12 }[a];
        E.proyecto.editar(function () { objetivo(f).forEach(function (n) { n.n = E.clamp(n.n + d, 0, 127); }); }, 'notas');
        break;
      case 'doblar':
        E.proyecto.editar(function () {
          var L = f.clip.largo;
          f.clip.notas = f.clip.notas.concat(f.clip.notas.filter(function (n) { return n.i < L; }).map(function (n) { return { n: n.n, v: n.v, i: n.i + L, d: n.d }; }));
          f.clip.largo = L * 2;
        }, 'notas');
        A().aviso('El clip ahora dura el doble, con las notas repetidas.', 'ok');
        break;
      case 'mas': E.proyecto.editar(function () { f.clip.largo += 4; }, 'notas'); break;
      case 'menos': if (f.clip.largo > 4) E.proyecto.editar(function () { f.clip.largo -= 4; }, 'notas'); break;
      case 'borrar':
        if (!f.clip.notas.length) return;
        E.proyecto.editar(function () {
          if (selNotas.length) f.clip.notas = f.clip.notas.filter(function (n) { return selNotas.indexOf(n) < 0; });
          else f.clip.notas = [];
        }, 'notas');
        selNotas = [];
        break;
      case 'todo': selNotas = f.clip.notas.slice(); break;
    }
    render(); E.linea.redibujarClip(f.clip.id);
  }

  function pintarVel() {
    var r = E.$('[data-e="vel"]', barra), lab = E.$('[data-e="vel-txt"]', barra);
    if (selNotas.length) { r.value = selNotas[0].v; lab.textContent = 'Fuerza de la nota: ' + selNotas[0].v; }
    else { r.value = E.app.velocidadEditor(); lab.textContent = 'Fuerza de notas nuevas: ' + r.value; }
  }

  E.editor = {
    crear: function (contenedor) {
      raiz = contenedor;
      raiz.innerHTML =
        '<div class="pr-barra">' +
          '<b data-e="nombre" class="pr-nombre"></b>' +
          '<label class="campo" title="Tamaño de los cuadros: dónde caen las notas al dibujarlas o alinearlas">Rejilla <select data-e="rejilla">' +
            '<option value="1">1/4 (negra)</option><option value="0.5">1/8</option><option value="0.25" selected>1/16</option><option value="0.125">1/32</option></select></label>' +
          '<button class="btn" data-e="cuantizar" title="Alinea las notas a la rejilla (si hay notas seleccionadas, solo esas)">Alinear a la rejilla</button>' +
          '<span class="grupo" title="Sube o baja las notas"><button class="btn mini" data-e="t-12">−8va</button><button class="btn mini" data-e="t-1">−1</button><button class="btn mini" data-e="t1">+1</button><button class="btn mini" data-e="t12">+8va</button></span>' +
          '<span class="grupo" title="Largo del clip"><button class="btn mini" data-e="menos">−</button><span data-e="largo" class="pr-largo"></span><button class="btn mini" data-e="mas">+</button></span>' +
          '<button class="btn" data-e="doblar" title="Duplica las notas y alarga el clip al doble">Duplicar contenido</button>' +
          '<label class="campo pr-vel"><span data-e="vel-txt"></span><input type="range" min="1" max="127" data-e="vel"></label>' +
          '<button class="btn suave" data-e="borrar" title="Borra las notas seleccionadas o, si no hay, todas">Borrar notas</button>' +
        '</div>' +
        '<div class="pr-vacio" data-e="vacio"></div>' +
        '<div class="pr-scroll"><div class="pr-espacio"><canvas></canvas></div></div>';
      barra = E.$('.pr-barra', raiz); vacio = E.$('[data-e="vacio"]', raiz);
      scroll = E.$('.pr-scroll', raiz); espacio = E.$('.pr-espacio', raiz); cv = E.$('canvas', raiz);
      scroll.addEventListener('scroll', dibujar);
      cv.addEventListener('pointerdown', abajo);
      cv.addEventListener('pointermove', mueve);
      cv.addEventListener('pointerup', arriba);
      cv.addEventListener('pointercancel', arriba);
      cv.addEventListener('dblclick', borrarEn);
      cv.addEventListener('contextmenu', borrarEn);
      scroll.addEventListener('wheel', function (e) {
        if (!(e.ctrlKey || e.metaKey)) return;
        e.preventDefault();
        var f = actual(); if (!f) return;
        pxb = E.clamp(pxb * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 8, 300); clipVisto = f.clip.id;
        espacio.style.width = (TECLAS + f.clip.largo * pxb + 40) + 'px'; dibujar();
      }, { passive: false });
      raiz.addEventListener('click', function (e) {
        var b = e.target.closest('[data-e]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
        if (b.dataset.e === 'nuevo-clip') {
          var t = A().pistaSel(); if (!t || t.tipo !== 'midi') return;
          var ini = Math.max(0, Math.floor(E.audio.posicion() / 4) * 4);
          E.proyecto.editar(function () { var c = E.clipMidi(ini, 4); t.clips.push(c); A().seleccionarClip(c.id, true); }, 'clips');
          return;
        }
        herramienta(b.dataset.e);
      });
      E.$('[data-e="rejilla"]', barra).addEventListener('change', dibujar);
      E.$('[data-e="vel"]', barra).addEventListener('input', function (e) {
        var v = +e.target.value;
        if (selNotas.length) { selNotas.forEach(function (n) { n.v = v; }); dibujar(); clearTimeout(this._t); this._t = setTimeout(cambio, 300); }
        else E.app.velocidadEditor(v);
        pintarVel();
      });
      window.addEventListener('resize', function () { var f = actual(); if (f && !scroll.hidden) { ajustarTamano(f); dibujar(); } });
    },
    render: render,
    dibujar: dibujar,
    borrarSeleccion: function () { if (selNotas.length) { herramienta('borrar'); return true; } return false; },
    seleccionarTodo: function () { herramienta('todo'); },
    visible: function () { return raiz && raiz.offsetParent !== null; }
  };
})(window.EST);
