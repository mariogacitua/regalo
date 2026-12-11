/*
 * est/ui-linea.js
 * La línea de tiempo: pistas (filas), clips (bloques), regla de compases, ciclo y cabezal.
 * Arrastra clips para moverlos, su borde derecho para alargarlos, Alt + arrastrar para copiar.
 */
window.EST = window.EST || {};

(function (E) {
  'use strict';

  var CAB = 214;                   // ancho de la cabecera de pista (px), igual que --cab en el CSS
  var raiz, interior, reglaCv, cabezal, sombraCiclo, filas;
  var zb = 22;                     // px por tiempo
  var totalBeats = 64;
  var arrastre = null;

  function P() { return E.proyecto.actual(); }
  function A() { return E.app; }
  function largo(c) { return E.proyecto.largo(c); }
  function ajuste() { return A().ajuste(); }
  function snap(b, libre) { var a = ajuste(); return (!a || libre) ? b : Math.round(b / a) * a; }
  function xDe(b) { return b * zb; }
  function beatDeEvento(e) { var r = interior.getBoundingClientRect(); return (e.clientX - r.left - CAB) / zb; }

  // ---------------- Dibujo ----------------
  function render() {
    if (!raiz || !P()) return;
    var p = P();
    totalBeats = Math.max(96, Math.ceil((E.proyecto.fin() + 32) / 16) * 16, p.ciclo.fin + 16);
    var ancho = CAB + totalBeats * zb;
    interior.style.width = ancho + 'px';
    interior.style.setProperty('--compas', (zb * 4) + 'px');
    var sel = A().pistaSel(), selId = sel && sel.id, clipSel = A().clipSelId();
    var tPads = A().pistaPads(), tTeclas = A().pistaTeclas();
    filas.innerHTML = p.pistas.map(function (t) {
      var icono = t.tipo === 'audio' ? '🎤' : t.instr && t.instr.tipo === 'bateria' ? '🥁' : '🎹';
      var usa = [];
      if (tPads && tPads.id === t.id) usa.push('<span class="usa pads" title="Los pads del MPK tocan esta pista">pads</span>');
      if (tTeclas && tTeclas.id === t.id) usa.push('<span class="usa teclas" title="Las teclas del MPK tocan esta pista">teclas</span>');
      if (t.tipo === 'audio' && t.id === selId) usa.push('<span class="usa mic" title="El micrófono se graba aquí">micrófono</span>');
      return '<div class="fila' + (t.id === selId ? ' sel' : '') + '" data-id="' + t.id + '" style="--color:' + t.color + '">' +
        '<div class="cab">' +
          '<div class="cab-arriba"><span class="icono">' + icono + '</span>' +
            '<span class="nombre" title="Doble clic para cambiar el nombre">' + E.esc(t.nombre) + '</span>' +
            '<button class="menu-pista" data-a="menu-pista" title="Más opciones">⋯</button></div>' +
          '<div class="cab-medio"><button class="instr" data-a="ver-instr" title="Ver y cambiar el sonido">' + E.esc(E.nombreInstr(t)) + '</button>' +
            (t.id === selId ? '<span class="rec-aqui" title="Al pulsar Grabar, se graba en esta pista">● graba aquí</span>' : '') + '</div>' +
          '<div class="cab-abajo">' +
            '<button class="ms' + (t.mute ? ' on' : '') + '" data-a="mute" title="Silenciar (M)">M</button>' +
            '<button class="ms solo' + (t.solo ? ' on' : '') + '" data-a="solo" title="Escuchar solo esta pista (S)">S</button>' +
            '<input type="range" min="0" max="1" step="0.01" value="' + t.volumen + '" data-a="vol" title="Volumen">' +
            usa.join('') +
          '</div>' +
        '</div>' +
        '<div class="carril">' + t.clips.map(function (c) { return clipHtml(t, c, clipSel); }).join('') +
          (t.clips.length ? '' : '<span class="carril-vacio">' + textoVacio(t) + '</span>') +
        '</div>' +
      '</div>';
    }).join('') +
    '<div class="fila agregar"><div class="cab"><button class="btn primario ancho" data-a="nueva-pista">＋ Añadir pista</button></div>' +
      '<div class="carril"><span class="carril-vacio">Arrastra aquí un sonido de "Mis sonidos" o un archivo de audio para crear una pista de audio</span></div></div>';
    filas.querySelectorAll('.clip canvas').forEach(dibujarClip);
    dibujarRegla();
    posicionarCiclo();
    moverCabezal(E.audio.posicion());
  }

  function textoVacio(t) {
    if (t.tipo === 'audio') return 'Selecciona esta pista y pulsa ● para grabar con el micrófono, o arrastra un sonido aquí';
    if (t.instr && t.instr.tipo === 'bateria') return 'Selecciona esta pista, pulsa ● y toca los pads · doble clic para dibujar un clip';
    return 'Selecciona esta pista, pulsa ● y toca las teclas · doble clic para dibujar un clip';
  }

  function clipHtml(t, c, selId) {
    var L = largo(c);
    var nombre = c.nombre || (c.audio ? E.biblioteca.nombre(c.audio) : (c.notas.length ? c.notas.length + (c.notas.length === 1 ? ' nota' : ' notas') : 'Clip vacío'));
    return '<div class="clip' + (c.audio ? ' audio' : '') + (c.id === selId ? ' sel' : '') + '" data-clip="' + c.id + '" ' +
      'style="left:' + xDe(c.inicio) + 'px;width:' + Math.max(6, xDe(L)) + 'px">' +
      '<span class="clip-nombre">' + E.esc(nombre) + '</span><canvas></canvas>' +
      (c.audio ? '<span class="asa izq" data-asa="izq"></span>' : '') + '<span class="asa der" data-asa="der"></span></div>';
  }

  function dibujarClip(cv) {
    var el = cv.closest('.clip'), id = el.dataset.clip, f = E.proyecto.buscarClip(id);
    if (!f) return;
    var w = el.clientWidth, h = el.clientHeight - 16, dpr = window.devicePixelRatio || 1;
    if (w < 2 || h < 2) return;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    var g = cv.getContext('2d'); g.scale(dpr, dpr);
    var c = f.clip, t = f.pista;
    g.fillStyle = t.color;
    if (c.audio) {
      var info = E.biblioteca.info(c.audio);
      if (!info || !info.picos) return;
      var pk = info.picos, porSeg = pk.length / info.dur, L = largo(c);
      g.globalAlpha = 0.85;
      for (var x = 0; x < w; x++) {
        var seg = (c.offset || 0) + (x / w) * c.dur;
        var v = pk[Math.min(pk.length - 1, Math.floor(seg * porSeg))] || 0;
        var a = Math.max(1, v * (h - 2) * (c.ganancia || 1));
        g.fillRect(x, (h - a) / 2, 1, a);
      }
      return;
    }
    var L2 = c.largo, notas = c.notas.filter(function (n) { return n.i < L2; });
    // separadores de compás
    g.globalAlpha = 0.18;
    for (var b = 4; b < L2; b += 4) g.fillRect(Math.round(b / L2 * w), 0, 1, h);
    if (!notas.length) return;
    var bat = t.instr && t.instr.tipo === 'bateria', min, max;
    if (bat) { min = 0; max = 15; var mx = Math.max.apply(null, notas.map(function (n) { return n.n; })); if (mx < 8) max = 7; }
    else {
      min = Math.min.apply(null, notas.map(function (n) { return n.n; })) - 1;
      max = Math.max.apply(null, notas.map(function (n) { return n.n; })) + 1;
      if (max - min < 12) { var cen = (max + min) / 2; min = Math.floor(cen - 6); max = min + 12; }
    }
    var alto = h / (max - min + 1);
    notas.forEach(function (n) {
      g.globalAlpha = 0.5 + 0.5 * n.v / 127;
      var x = n.i / L2 * w, an = Math.max(2, Math.min(n.d, L2 - n.i) / L2 * w - 1);
      g.fillRect(x, h - (n.n - min + 1) * alto, an, Math.max(2, alto - 1));
    });
  }

  function dibujarRegla() {
    var w = totalBeats * zb, h = 30, dpr = window.devicePixelRatio || 1, p = P();
    reglaCv.width = w * dpr; reglaCv.height = h * dpr; reglaCv.style.width = w + 'px'; reglaCv.style.height = h + 'px';
    var g = reglaCv.getContext('2d'); g.scale(dpr, dpr);
    var css = getComputedStyle(document.documentElement);
    if (p.ciclo.on || arrastre && arrastre.modo === 'ciclo') {
      g.fillStyle = p.ciclo.on ? 'rgba(251,191,36,.35)' : 'rgba(251,191,36,.15)';
      g.fillRect(xDe(p.ciclo.ini), 0, xDe(p.ciclo.fin - p.ciclo.ini), 12);
    } else {
      g.fillStyle = 'rgba(251,191,36,.12)';
      g.fillRect(xDe(p.ciclo.ini), 0, xDe(p.ciclo.fin - p.ciclo.ini), 12);
    }
    var paso = zb * 4 < 40 ? 4 : zb * 4 < 70 ? 2 : 1;
    g.font = '600 11px system-ui, sans-serif'; g.textBaseline = 'middle';
    for (var b = 0; b <= totalBeats; b++) {
      var x = Math.round(xDe(b)) + 0.5;
      if (b % 4 === 0) {
        g.fillStyle = css.getPropertyValue('--texto-2') || '#9aa2b1';
        g.fillRect(x, 12, 1, h - 12);
        if ((b / 4) % paso === 0) { g.fillStyle = css.getPropertyValue('--texto') || '#e8eaee'; g.fillText(String(b / 4 + 1), x + 4, 21); }
      } else if (zb >= 12) {
        g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, 24, 1, h - 24);
      }
    }
  }

  function posicionarCiclo() {
    var p = P();
    sombraCiclo.hidden = !p.ciclo.on;
    sombraCiclo.style.left = (CAB + xDe(p.ciclo.ini)) + 'px';
    sombraCiclo.style.width = xDe(p.ciclo.fin - p.ciclo.ini) + 'px';
  }

  function moverCabezal(b) {
    if (!cabezal || b == null) return;
    cabezal.style.transform = 'translateX(' + (CAB + xDe(Math.max(0, b))) + 'px)';
    cabezal.classList.toggle('cuenta', b < 0);
  }

  // Sigue al cabezal mientras suena
  function seguir(b) {
    if (E.audio.transporte.estado === 'parado' || arrastre) return;
    var x = CAB + xDe(b), izq = raiz.scrollLeft + CAB, der = raiz.scrollLeft + raiz.clientWidth;
    if (x > der - 40 || x < izq) raiz.scrollLeft = Math.max(0, x - CAB - 60);
  }

  // ---------------- Interacción ----------------
  function filaDe(el) { var f = el && el.closest && el.closest('.fila'); return f && f.dataset.id ? E.proyecto.pista(f.dataset.id) : null; }

  function alPresionar(e) {
    if (e.button !== 0) return;
    var clipEl = e.target.closest('.clip');
    var t = filaDe(e.target);
    if (e.target.closest('.cab')) return;          // la cabecera se maneja con clic
    if (clipEl) {
      var f = E.proyecto.buscarClip(clipEl.dataset.clip); if (!f) return;
      var asa = e.target.dataset.asa;
      A().seleccionarPista(f.pista.id, true);
      A().seleccionarClip(f.clip.id);
      clipEl = filas.querySelector('.clip[data-clip="' + f.clip.id + '"]') || clipEl;   // pudo redibujarse
      arrastre = { modo: asa === 'der' ? 'largo' : asa === 'izq' ? 'recorte' : 'mover', x0: e.clientX, y0: e.clientY, clip: f.clip, pista: f.pista,
        orig: { inicio: f.clip.inicio, largo: f.clip.largo, offset: f.clip.offset, dur: f.clip.dur }, movido: false, copiar: e.altKey, el: clipEl };
      clipEl.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (t) { A().seleccionarPista(t.id); A().seleccionarClip(null); }
  }

  function alMover(e) {
    if (!arrastre) return;
    var dx = e.clientX - arrastre.x0;
    if (!arrastre.movido && Math.abs(dx) < 4 && Math.abs(e.clientY - arrastre.y0) < 4) return;
    if (!arrastre.movido) {
      arrastre.movido = true;
      E.proyecto.puntoDeHistorial();
      if (arrastre.copiar) {         // Alt + arrastrar: deja una copia en el lugar original
        var copia = E.copia(arrastre.clip); copia.id = E.uid();
        arrastre.pista.clips.push(copia);
      }
    }
    var c = arrastre.clip, o = arrastre.orig, d = dx / zb, libre = e.shiftKey;
    if (arrastre.modo === 'mover') {
      c.inicio = Math.max(0, snap(o.inicio + d, libre));
      // ¿cambió de fila?
      var bajo = document.elementFromPoint(e.clientX, e.clientY), t = filaDe(bajo);
      if (t && t !== arrastre.pista && t.tipo === arrastre.pista.tipo) {
        arrastre.pista.clips = arrastre.pista.clips.filter(function (x) { return x !== c; });
        t.clips.push(c); arrastre.pista = t;
        t && filas.querySelector('.fila[data-id="' + t.id + '"] .carril').appendChild(arrastre.el);
      }
      arrastre.el.style.left = xDe(c.inicio) + 'px';
    } else if (arrastre.modo === 'largo') {
      var min = Math.max(ajuste() || 0.25, 0.25);
      if (c.audio) {
        var maxDur = (E.biblioteca.info(c.audio) || { dur: o.dur }).dur - (c.offset || 0);
        var nuevoFin = snap(o.inicio + o.dur * P().bpm / 60 + d, libre);
        c.dur = E.clamp((nuevoFin - o.inicio) * 60 / P().bpm, 0.05, maxDur);
      } else c.largo = Math.max(min, snap(o.largo + d, libre));
      arrastre.el.style.width = Math.max(6, xDe(largo(c))) + 'px';
    } else if (arrastre.modo === 'recorte' && c.audio) {
      var spb = 60 / P().bpm;
      var ini = Math.max(0, snap(o.inicio + d, libre));
      var delta = (ini - o.inicio) * spb;
      delta = E.clamp(delta, -(o.offset || 0), o.dur - 0.05);
      c.inicio = o.inicio + delta / spb; c.offset = (o.offset || 0) + delta; c.dur = o.dur - delta;
      arrastre.el.style.left = xDe(c.inicio) + 'px';
      arrastre.el.style.width = Math.max(6, xDe(largo(c))) + 'px';
    }
  }

  function alSoltar() {
    if (!arrastre) return;
    var a = arrastre; arrastre = null;
    if (a.movido) E.proyecto.tocar('clips');
  }

  function alDobleClic(e) {
    if (e.target.closest('.cab')) {
      var n = e.target.closest('.nombre');
      if (n) renombrarPista(filaDe(n));
      return;
    }
    var clipEl = e.target.closest('.clip');
    if (clipEl) { A().abrirPanel(E.proyecto.buscarClip(clipEl.dataset.clip).clip.audio ? 'efectos' : 'notas'); return; }
    var t = filaDe(e.target);
    if (!t || t.tipo !== 'midi') return;
    var b = Math.max(0, Math.floor(beatDeEvento(e) / 4) * 4);
    E.proyecto.editar(function () {
      var c = E.clipMidi(b, 4); t.clips.push(c);
      A().seleccionarClip(c.id, true);
    }, 'clips');
    A().abrirPanel('notas');
  }

  function alClic(e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var t = filaDe(b);
    switch (b.dataset.a) {
      case 'nueva-pista': A().dialogoNuevaPista(); break;
      case 'ver-instr': A().seleccionarPista(t.id); A().abrirPanel('instrumento'); break;
      case 'mute': t.mute = !t.mute; E.proyecto.tocar('mezcla'); render(); break;
      case 'solo': t.solo = !t.solo; E.proyecto.tocar('mezcla'); render(); break;
      case 'menu-pista': menuPista(t, b); break;
    }
  }

  function alCabClic(e) {
    if (e.target.closest('[data-a]') || e.target.closest('input')) return;
    var t = filaDe(e.target); if (t) A().seleccionarPista(t.id);
  }

  function renombrarPista(t) {
    if (!t) return;
    A().pedirTexto('Nombre de la pista', t.nombre).then(function (v) {
      if (!v) return; E.proyecto.editar(function () { t.nombre = v.slice(0, 40); }, 'pistas');
    });
  }

  function menuPista(t, ancla) {
    var i = E.proyecto.indice(t.id), n = P().pistas.length;
    A().menu(ancla, [
      { texto: 'Cambiar nombre', fn: function () { renombrarPista(t); } },
      { texto: 'Cambiar color', fn: function () {
        var k = (E.COLORES.indexOf(t.color) + 1) % E.COLORES.length;
        E.proyecto.editar(function () { t.color = E.COLORES[k]; }, 'pistas');
      } },
      { texto: 'Duplicar pista', fn: function () {
        E.proyecto.editar(function (p) {
          var c = E.copia(t); c.id = E.uid(); c.nombre = t.nombre + ' 2';
          c.clips.forEach(function (x) { x.id = E.uid(); }); c.efectos.forEach(function (x) { x.id = E.uid(); });
          p.pistas.splice(i + 1, 0, c);
        }, 'pistas');
      } },
      { texto: 'Subir', off: i === 0, fn: function () { E.proyecto.editar(function (p) { p.pistas.splice(i - 1, 0, p.pistas.splice(i, 1)[0]); }, 'pistas'); } },
      { texto: 'Bajar', off: i === n - 1, fn: function () { E.proyecto.editar(function (p) { p.pistas.splice(i + 1, 0, p.pistas.splice(i, 1)[0]); }, 'pistas'); } },
      { texto: 'Borrar pista', peligro: true, fn: function () {
        A().confirmar('¿Borrar la pista "' + t.nombre + '" con todo lo grabado? Puedes recuperarla con Deshacer.', 'Borrar pista').then(function (ok) {
          if (ok) E.proyecto.editar(function (p) { p.pistas.splice(E.proyecto.indice(t.id), 1); }, 'pistas');
        });
      } }
    ]);
  }

  // Menú del clip (clic derecho)
  function alMenuContextual(e) {
    var clipEl = e.target.closest('.clip');
    if (!clipEl) return;
    e.preventDefault();
    var f = E.proyecto.buscarClip(clipEl.dataset.clip); if (!f) return;
    A().seleccionarPista(f.pista.id, true); A().seleccionarClip(f.clip.id);
    E.linea.menuClip(f, { x: e.clientX, y: e.clientY });
  }

  function duplicarClip(f, veces) {
    E.proyecto.editar(function () {
      var c = f.clip, L = largo(c), ultimo = null;
      for (var k = 1; k <= (veces || 1); k++) {
        var n = E.copia(c); n.id = E.uid(); n.inicio = c.inicio + L * k;
        f.pista.clips.push(n); ultimo = n;
      }
      if (ultimo) A().seleccionarClip(ultimo.id, true);
    }, 'clips');
  }
  function cortarClip(f) {
    var b = E.audio.posicion(), c = f.clip, L = largo(c);
    if (b <= c.inicio + 0.01 || b >= c.inicio + L - 0.01) { A().aviso('Pon el cabezal (la línea blanca) sobre el clip para cortarlo ahí. Haz clic en la regla de compases para moverlo.', 'info'); return; }
    E.proyecto.editar(function () {
      var corte = b - c.inicio, n = E.copia(c); n.id = E.uid(); n.inicio = b;
      if (c.audio) {
        var s = corte * 60 / P().bpm;
        n.offset = (c.offset || 0) + s; n.dur = c.dur - s; c.dur = s;
      } else {
        n.largo = c.largo - corte; c.largo = corte;
        n.notas = c.notas.filter(function (x) { return x.i >= corte; }).map(function (x) { return { n: x.n, v: x.v, i: x.i - corte, d: x.d }; });
        c.notas = c.notas.filter(function (x) { return x.i < corte; });
      }
      f.pista.clips.push(n);
    }, 'clips');
  }
  function borrarClip(f) {
    E.proyecto.editar(function () { f.pista.clips = f.pista.clips.filter(function (x) { return x.id !== f.clip.id; }); }, 'clips');
    A().seleccionarClip(null);
  }

  // ---------------- Regla: mover cabezal / marcar ciclo ----------------
  var reglaArr = null;
  function reglaAbajo(e) {
    if (e.button !== 0) return;
    var b = beatDeEvento(e), p = P(), cerca = 8 / zb, modo = 'nuevo';
    if (Math.abs(b - p.ciclo.ini) < cerca) modo = 'ini';
    else if (Math.abs(b - p.ciclo.fin) < cerca) modo = 'fin';
    reglaArr = { x0: e.clientX, b0: b, modo: modo, movido: false };
    reglaCv.setPointerCapture(e.pointerId);
  }
  function reglaMueve(e) {
    var b = beatDeEvento(e), p = P(), cerca = 8 / zb;
    if (!reglaArr) {
      reglaCv.style.cursor = (Math.abs(b - p.ciclo.ini) < cerca || Math.abs(b - p.ciclo.fin) < cerca) ? 'ew-resize' : 'pointer';
      return;
    }
    if (!reglaArr.movido && Math.abs(e.clientX - reglaArr.x0) < 5) return;
    reglaArr.movido = true;
    var bs = Math.max(0, Math.round(b / 4) * 4);
    if (reglaArr.modo === 'nuevo') {
      var a = Math.max(0, Math.floor(Math.min(reglaArr.b0, b) / 4) * 4), z = Math.max(a + 4, Math.ceil(Math.max(reglaArr.b0, b) / 4) * 4);
      p.ciclo.ini = a; p.ciclo.fin = z;
    } else if (reglaArr.modo === 'ini') p.ciclo.ini = Math.min(bs, p.ciclo.fin - 4);
    else p.ciclo.fin = Math.max(bs, p.ciclo.ini + 4);
    p.ciclo.on = true;
    dibujarRegla(); posicionarCiclo(); A().pintarTransporte();
  }
  function reglaArriba(e) {
    if (!reglaArr) return;
    var r = reglaArr; reglaArr = null;
    if (r.movido) { E.proyecto.tocar('ciclo'); E.emit('ciclo'); return; }
    E.audio.transporte.irA(Math.max(0, Math.floor(beatDeEvento(e))));
  }

  // ---------------- Soltar sonidos y archivos ----------------
  function alArrastrarSobre(e) {
    var tipos = e.dataTransfer && e.dataTransfer.types;
    if (!tipos || !(Array.prototype.indexOf.call(tipos, 'text/mpk-sonido') >= 0 || Array.prototype.indexOf.call(tipos, 'Files') >= 0)) return;
    if (!e.target.closest('.carril')) return;
    e.preventDefault();
    E.$$('.carril.soltar', filas).forEach(function (x) { x.classList.remove('soltar'); });
    e.target.closest('.carril').classList.add('soltar');
  }
  function alSoltarArchivo(e) {
    var carril = e.target.closest('.carril'); if (!carril) return;
    e.preventDefault();
    carril.classList.remove('soltar');
    var b = Math.max(0, snap(beatDeEvento(e))), t = filaDe(carril);
    var id = e.dataTransfer.getData('text/mpk-sonido');
    var archivos = e.dataTransfer.files;
    var obtener = id ? Promise.resolve([id]) : Promise.all(Array.prototype.map.call(archivos, function (f) {
      A().aviso('Importando "' + f.name + '"…', 'info');
      return E.biblioteca.importar(f).catch(function (err) { A().aviso(err.message, 'error'); return null; });
    }));
    obtener.then(function (ids) {
      ids = ids.filter(Boolean); if (!ids.length) return;
      var destino = t && t.tipo === 'audio' ? t : null;
      E.proyecto.editar(function (p) {
        if (!destino) {
          destino = E.proyecto.nuevaPista({ tipo: 'audio', nombre: E.biblioteca.nombre(ids[0]).slice(0, 30), instr: null });
          p.pistas.push(destino);
        }
        var pos = b;
        ids.forEach(function (aid) {
          var info = E.biblioteca.info(aid); if (!info) return;
          destino.clips.push({ id: E.uid(), inicio: pos, audio: aid, offset: 0, dur: info.dur, ganancia: 1 });
          pos += info.dur * p.bpm / 60;
        });
      }, 'clips');
      E.audio.cargarProyecto(P());
      A().seleccionarPista(destino.id);
    });
  }

  // ---------------- API ----------------
  E.linea = {
    crear: function (contenedor) {
      raiz = contenedor;
      raiz.innerHTML = '<div class="linea-int">' +
        '<div class="regla-fila"><div class="esquina"><span>Compás</span></div><canvas class="regla" title="Clic: mover el cabezal · Arrastrar: marcar el ciclo (la zona que se repite)"></canvas></div>' +
        '<div class="filas"></div>' +
        '<div class="sombra-ciclo" hidden></div>' +
        '<div class="cabezal-linea"></div>' +
      '</div>';
      interior = E.$('.linea-int', raiz); reglaCv = E.$('.regla', raiz); filas = E.$('.filas', raiz);
      cabezal = E.$('.cabezal-linea', raiz); sombraCiclo = E.$('.sombra-ciclo', raiz);
      filas.addEventListener('pointerdown', alPresionar);
      filas.addEventListener('pointermove', alMover);
      filas.addEventListener('pointerup', alSoltar);
      filas.addEventListener('pointercancel', alSoltar);
      filas.addEventListener('dblclick', alDobleClic);
      filas.addEventListener('click', alClic);
      filas.addEventListener('click', alCabClic);
      filas.addEventListener('contextmenu', alMenuContextual);
      filas.addEventListener('input', function (e) {
        if (e.target.dataset.a !== 'vol') return;
        var t = filaDe(e.target); t.volumen = +e.target.value; E.proyecto.tocar('mezcla');
      });
      filas.addEventListener('dragover', alArrastrarSobre);
      filas.addEventListener('dragleave', function (e) { var c = e.target.closest('.carril'); if (c) c.classList.remove('soltar'); });
      filas.addEventListener('drop', alSoltarArchivo);
      reglaCv.addEventListener('pointerdown', reglaAbajo);
      reglaCv.addEventListener('pointermove', reglaMueve);
      reglaCv.addEventListener('pointerup', reglaArriba);
      raiz.addEventListener('wheel', function (e) {
        if (!(e.ctrlKey || e.metaKey)) return;
        e.preventDefault(); E.linea.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e);
      }, { passive: false });
      window.addEventListener('resize', function () { clearTimeout(raiz._t); raiz._t = setTimeout(render, 120); });
    },
    render: render,
    moverCabezal: function (b) { moverCabezal(b); if (b != null) seguir(b); },
    redibujarClip: function (id) {
      var el = filas && filas.querySelector('.clip[data-clip="' + id + '"]');
      if (!el) { render(); return; }
      var f = E.proyecto.buscarClip(id); if (!f) { render(); return; }
      el.style.width = Math.max(6, xDe(largo(f.clip))) + 'px';
      var nombre = f.clip.nombre || (f.clip.audio ? E.biblioteca.nombre(f.clip.audio) : (f.clip.notas.length ? f.clip.notas.length + (f.clip.notas.length === 1 ? ' nota' : ' notas') : 'Clip vacío'));
      E.$('.clip-nombre', el).textContent = nombre;
      dibujarClip(E.$('canvas', el));
    },
    zoom: function (factor, e) {
      var antes = zb, ancla = e ? beatDeEvento(e) : (raiz.scrollLeft + raiz.clientWidth / 2 - CAB) / zb;
      zb = E.clamp(zb * factor, 5, 120);
      render();
      raiz.scrollLeft = Math.max(0, ancla * zb - (e ? e.clientX - raiz.getBoundingClientRect().left - CAB : raiz.clientWidth / 2 - CAB));
      return zb !== antes;
    },
    menuClip: function (f, pos) {
      A().menu(pos, [
        { texto: 'Editar notas', off: !!f.clip.audio, fn: function () { A().abrirPanel('notas'); } },
        { texto: 'Duplicar (Ctrl/Cmd + D)', fn: function () { duplicarClip(f, 1); } },
        { texto: 'Repetir 4 veces', fn: function () { duplicarClip(f, 4); } },
        { texto: 'Cortar donde está el cabezal', fn: function () { cortarClip(f); } },
        { texto: 'Repetir esta zona (ciclo)', fn: function () {
          var p = P(); p.ciclo = { on: true, ini: f.clip.inicio, fin: f.clip.inicio + Math.max(0.25, largo(f.clip)) };
          E.proyecto.tocar('ciclo'); E.emit('ciclo'); render(); A().pintarTransporte();
        } },
        { texto: 'Cambiar nombre', fn: function () {
          A().pedirTexto('Nombre del clip', f.clip.nombre || '').then(function (v) { if (v != null) E.proyecto.editar(function () { f.clip.nombre = v.slice(0, 40); }, 'clips'); });
        } },
        { texto: 'Borrar (Supr)', peligro: true, fn: function () { borrarClip(f); } }
      ]);
    },
    duplicarSel: function () { var id = A().clipSelId(), f = id && E.proyecto.buscarClip(id); if (f) duplicarClip(f, 1); },
    borrarSel: function () { var id = A().clipSelId(), f = id && E.proyecto.buscarClip(id); if (f) borrarClip(f); },
    cortarSel: function () { var id = A().clipSelId(), f = id && E.proyecto.buscarClip(id); if (f) cortarClip(f); },
    verPista: function (id) {
      var f = filas && filas.querySelector('.fila[data-id="' + id + '"]');
      if (f) f.scrollIntoView({ block: 'nearest' });
    },
    verClip: function (id) {
      var f = E.proyecto.buscarClip(id); if (!f || !raiz) return;
      var x = xDe(f.clip.inicio);
      if (x < raiz.scrollLeft || x > raiz.scrollLeft + raiz.clientWidth - CAB - 40) raiz.scrollLeft = Math.max(0, x - 40);
    }
  };
})(window.EST);
