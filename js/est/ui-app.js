/*
 * est/ui-app.js
 * Une todo el estudio: barra superior, transporte, MPK (MIDI), atajos, diálogos
 * (bienvenida, proyectos, exportar, ayuda) y avisos.
 */
window.EST = window.EST || {};

(function (E) {
  'use strict';

  var $ = E.$, $$ = E.$$;
  var T = E.audio.transporte;
  function P() { return E.proyecto.actual(); }

  var estado = {
    sel: null, clip: null, panel: 'notas',
    ultBateria: null, ultTeclas: null,
    ajuste: 4, velEditor: 100, escuchar: true
  };
  try { var guardado = JSON.parse(localStorage.getItem('mpk-estudio.ui') || '{}'); if (guardado.ajuste != null) estado.ajuste = guardado.ajuste; if (guardado.panel) estado.panel = guardado.panel; } catch (e) {}
  function guardarUi() { try { localStorage.setItem('mpk-estudio.ui', JSON.stringify({ ajuste: estado.ajuste, panel: estado.panel })); } catch (e) {} }

  var sucio = { linea: false, panel: false, editor: false, transporte: false };
  var presionado = false;

  // =====================================================================
  // Selección
  // =====================================================================
  function pista(id) { return id ? E.proyecto.pista(id) : null; }
  function esBat(t) { return t && t.tipo === 'midi' && t.instr && t.instr.tipo === 'bateria'; }
  function esMel(t) { return t && t.tipo === 'midi' && t.instr && t.instr.tipo !== 'bateria'; }

  var app = E.app = {
    pistaSel: function () { var t = pista(estado.sel); if (!t && P() && P().pistas.length) { t = P().pistas[0]; estado.sel = t.id; } return t || null; },
    // Los pads tocan la batería seleccionada, o la última batería que elegiste
    pistaPads: function () {
      var s = app.pistaSel(); if (esBat(s)) return s;
      var u = pista(estado.ultBateria); if (esBat(u)) return u;
      return P() ? P().pistas.filter(esBat)[0] || null : null;
    },
    // Las teclas tocan el instrumento seleccionado, o el último instrumento de teclas
    pistaTeclas: function () {
      var s = app.pistaSel(); if (esMel(s)) return s;
      var u = pista(estado.ultTeclas); if (esMel(u)) return u;
      return P() ? P().pistas.filter(esMel)[0] || null : null;
    },
    seleccionarPista: function (id) {
      if (estado.sel === id) return;
      estado.sel = id;
      var t = pista(id);
      if (esBat(t)) estado.ultBateria = id;
      if (esMel(t)) estado.ultTeclas = id;
      var c = estado.clip && E.proyecto.buscarClip(estado.clip);
      if (c && c.pista.id !== id) estado.clip = null;
      sucio.linea = sucio.panel = sucio.editor = true;
      E.audio.mic.rutear();
      E.perillas.pintar();
      flush();
    },
    clipSelId: function () { return estado.clip; },
    seleccionarClip: function (id, ver) {
      estado.clip = id;
      $$('.clip.sel').forEach(function (x) { x.classList.remove('sel'); });
      if (id) { var el = $('.clip[data-clip="' + id + '"]'); if (el) el.classList.add('sel'); }
      if (ver && id) setTimeout(function () { E.linea.verClip(id); }, 0);
      sucio.editor = true;
      if (estado.panel === 'notas') E.editor.render();
    },
    panel: function () { return estado.panel; },
    abrirPanel: function (nombre) {
      estado.panel = nombre; guardarUi();
      $$('.panel-tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.panel === nombre); });
      $$('.panel-cont').forEach(function (d) { d.hidden = d.dataset.panel !== nombre; });
      $('#panel-inferior').classList.remove('cerrado');
      renderPanel();
    },
    ajuste: function () { return estado.ajuste; },
    velocidadEditor: function (v) { if (v != null) estado.velEditor = v; return estado.velEditor; },
    escucharEditor: function () { return estado.escuchar; },
    pintarTransporte: pintarTransporte,
    aviso: aviso, menu: menu, confirmar: confirmar, pedirTexto: pedirTexto, elegir: elegir,
    dialogoNuevaPista: dialogoNuevaPista
  };

  function renderPanel() {
    if (!P()) return;
    if (estado.panel === 'notas') E.editor.render();
    if (estado.panel === 'instrumento') E.paneles.renderInstr();
    if (estado.panel === 'efectos') E.paneles.renderFx();
    if (estado.panel === 'mezclador') E.paneles.renderMez();
  }

  function flush() {
    if (sucio.linea) { sucio.linea = false; E.linea.render(); }
    if (sucio.panel) { sucio.panel = false; sucio.editor = false; renderPanel(); }
    if (sucio.editor) { sucio.editor = false; if (estado.panel === 'notas') E.editor.render(); }
    if (sucio.transporte) { sucio.transporte = false; pintarTransporte(); }
  }

  E.on('cambio', function (d) {
    var tipo = d && d.tipo;
    if (tipo === 'mezcla' || tipo === 'instr' || tipo === 'efectos') { sucio.panel = true; if (tipo !== 'instr') sucio.linea = true; }
    else if (tipo === 'tempo' || tipo === 'ciclo') { sucio.transporte = true; sucio.linea = true; }
    else { sucio.linea = true; sucio.panel = true; sucio.editor = true; sucio.transporte = true; }
    if (tipo === 'instr' && E.app.panel() === 'instrumento') sucio.panel = false;   // no redibujar el panel mientras lo usas
    if ((tipo === 'mezcla' || tipo === 'efectos') && (E.app.panel() === 'efectos' || E.app.panel() === 'mezclador') && origenPanel) sucio.panel = false;
    E.perillas.pintar();
  });
  var origenPanel = false;
  E.on('proyecto', function (p) {
    if (!pista(estado.sel)) estado.sel = p.pistas[0] ? p.pistas[0].id : null;
    estado.clip = null;
    $('#nombre-proyecto').value = p.nombre;
    document.title = p.nombre + ' · MPK Studio';
    E.audio.cargarProyecto(p).then(function () { sucio.linea = true; });
    E.biblioteca.lista().then(function () { sucio.linea = true; });
  });
  E.on('nota-grabada', function () { sucio.linea = true; sucio.editor = true; });
  E.on('buffers', function () { sucio.linea = true; });
  E.on('biblioteca', function () { sucio.linea = true; });
  E.on('transporte', function () { pintarTransporte(); });
  E.on('cabezal', function () { E.linea.moverCabezal(E.audio.posicion()); pintarPos(); });
  E.on('sonido', pintarSonido);
  E.on('aviso', function (a) { aviso(a.texto, a.tipo); });
  E.on('guardado', function () { var g = $('#guardado'); g.textContent = 'Guardado'; g.classList.add('ok'); clearTimeout(g._t); g._t = setTimeout(function () { g.classList.remove('ok'); }, 1500); });
  E.on('grabacion', function (g) {
    if (g.accion === 'fin' && g.notas) aviso('Grabaste ' + g.notas + ' nota' + (g.notas > 1 ? 's' : '') + '. Si no te gustó, pulsa Deshacer (Ctrl/Cmd + Z).', 'ok');
  });

  // =====================================================================
  // Barra superior y transporte
  // =====================================================================
  function pintarTransporte() {
    var p = P(); if (!p) return;
    var sonando = T.estado !== 'parado', grab = T.grabando();
    $('#t-play').classList.toggle('on', sonando);
    $('#t-play').innerHTML = sonando ? '❚❚' : '▶';
    $('#t-play').title = sonando ? 'Parar (barra espaciadora)' : 'Reproducir (barra espaciadora)';
    $('#t-grabar').classList.toggle('on', grab);
    document.body.classList.toggle('grabando', grab);
    $('#t-ciclo').classList.toggle('on', p.ciclo.on);
    $('#t-metro').classList.toggle('on', p.metronomo);
    $('#t-precuenta').classList.toggle('on', p.precuenta);
    if (document.activeElement !== $('#t-bpm')) $('#t-bpm').value = p.bpm;
    $('#t-cuantizar').value = String(p.cuantizar);
    $('#t-ajuste').value = String(estado.ajuste);
    $('#btn-deshacer').disabled = !E.proyecto.puedeDeshacer();
    $('#btn-rehacer').disabled = !E.proyecto.puedeRehacer();
    pintarPos();
    consejo();
  }
  function pintarPos() {
    var b = E.audio.posicion(), p = P(); if (!p) return;
    $('#t-pos').textContent = E.posTexto(b);
    $('#t-seg').textContent = b != null && b >= 0 ? E.segundosTexto(b * 60 / p.bpm) : '';
  }
  function pintarSonido() {
    var ok = E.audio.listo(), b = $('#btn-sonido');
    b.hidden = ok;
  }

  function enlazarBarra() {
    $('#t-play').addEventListener('click', function () { T.alternar(); });
    $('#t-parar').addEventListener('click', function () { T.parar(); pintarTransporte(); });
    $('#t-inicio').addEventListener('click', function () { T.irA(P().ciclo.on ? P().ciclo.ini : 0); });
    $('#t-grabar').addEventListener('click', grabar);
    $('#t-ciclo').addEventListener('click', function () { P().ciclo.on = !P().ciclo.on; E.proyecto.tocar('ciclo'); E.emit('ciclo'); pintarTransporte(); E.linea.render(); });
    $('#t-metro').addEventListener('click', function () { P().metronomo = !P().metronomo; E.proyecto.tocar('ajustes'); pintarTransporte(); });
    $('#t-precuenta').addEventListener('click', function () { P().precuenta = !P().precuenta; E.proyecto.tocar('ajustes'); pintarTransporte(); });
    $('#t-bpm').addEventListener('change', function (e) {
      var v = E.clamp(Math.round(+e.target.value) || 120, 40, 220);
      e.target.value = v; P().bpm = v; E.emit('tempo'); E.proyecto.tocar('tempo');
    });
    $('#t-cuantizar').addEventListener('change', function (e) { P().cuantizar = +e.target.value; E.proyecto.tocar('ajustes'); });
    $('#t-ajuste').addEventListener('change', function (e) { estado.ajuste = +e.target.value; guardarUi(); });
    $('#nombre-proyecto').addEventListener('input', function (e) { P().nombre = e.target.value.slice(0, 60) || 'Sin nombre'; document.title = P().nombre + ' · MPK Studio'; E.proyecto.tocar('nombre'); });
    $('#btn-deshacer').addEventListener('click', deshacer);
    $('#btn-rehacer').addEventListener('click', rehacer);
    $('#btn-zoom-mas').addEventListener('click', function () { E.linea.zoom(1.3); });
    $('#btn-zoom-menos').addEventListener('click', function () { E.linea.zoom(1 / 1.3); });
    $('#btn-sonido').addEventListener('click', function () { E.audio.despertar(); });
    $('#btn-midi').addEventListener('click', conectarMidi);
    $('#btn-proyectos').addEventListener('click', dialogoProyectos);
    $('#btn-exportar').addEventListener('click', dialogoExportar);
    $('#btn-ayuda').addEventListener('click', function () { dialogoAyuda(); });
    $('#btn-nueva-pista').addEventListener('click', dialogoNuevaPista);
    $$('.panel-tabs button[data-panel]').forEach(function (b) { b.addEventListener('click', function () { app.abrirPanel(b.dataset.panel); }); });
    $('#btn-panel').addEventListener('click', function () { $('#panel-inferior').classList.toggle('cerrado'); setTimeout(function () { E.linea.render(); renderPanel(); }, 30); });
    $('#chk-escuchar').addEventListener('change', function (e) { estado.escuchar = e.target.checked; });
    // divisor para cambiar la altura del panel de abajo
    var div = $('#divisor'), panel = $('#panel-inferior');
    try { var h = +localStorage.getItem('mpk-estudio.alto-panel'); if (h > 120) panel.style.height = h + 'px'; } catch (e) {}
    div.addEventListener('pointerdown', function (e) {
      div.setPointerCapture(e.pointerId);
      var y0 = e.clientY, h0 = panel.offsetHeight;
      function mv(ev) { panel.style.height = E.clamp(h0 - (ev.clientY - y0), 140, window.innerHeight - 220) + 'px'; }
      function up() {
        div.removeEventListener('pointermove', mv); div.removeEventListener('pointerup', up);
        try { localStorage.setItem('mpk-estudio.alto-panel', panel.offsetHeight); } catch (er) {}
        E.linea.render(); renderPanel();
      }
      div.addEventListener('pointermove', mv); div.addEventListener('pointerup', up);
    });
  }

  function grabar() {
    var t = app.pistaSel();
    if (!t) { aviso('Primero añade una pista.', 'info'); return; }
    if (!T.grabando() && t.tipo === 'midi' && !MPK.midi.estado().conectado) aviso('Ojo: tu MPK no está conectado. Pulsa "Conectar MPK" arriba para que se graben las notas.', 'info');
    T.grabar(t);
  }
  function deshacer() { if (E.proyecto.deshacer()) aviso('Deshecho.', 'info'); }
  function rehacer() { if (E.proyecto.rehacer()) aviso('Rehecho.', 'info'); }

  // =====================================================================
  // MPK (Web MIDI)
  // =====================================================================
  var vivas = {}, sostener = false, sostenidas = {}, bendCents = 0;

  function conectarMidi() {
    MPK.midi.iniciar().then(pintarMidi).catch(function (e) {
      if (e && e.message === 'sin-soporte') { $('#ayuda-midi').hidden = false; aviso('Este navegador no puede leer el MPK. Usa Google Chrome o Microsoft Edge.', 'error'); }
      else aviso('El navegador no dio permiso para usar dispositivos MIDI. Haz clic en el candado junto a la dirección y permite "Dispositivos MIDI".', 'error');
      pintarMidi(MPK.midi.estado());
    });
  }
  function pintarMidi(st) {
    st = st || MPK.midi.estado();
    var pill = $('#estado-midi'), b = $('#btn-midi');
    pill.className = 'pill';
    if (!st.soportado) { pill.textContent = 'Sin Web MIDI'; pill.classList.add('error'); b.hidden = true; return; }
    pill.hidden = !st.conectado;
    if (!st.conectado) { pill.textContent = 'MPK sin conectar'; b.hidden = false; return; }
    b.hidden = true;
    if (!st.entradas.length) { pill.textContent = 'Conecta el MPK por USB'; pill.classList.add('aviso'); return; }
    var mpk = st.activas.filter(function (n) { return /mpk/i.test(n); })[0];
    pill.textContent = mpk ? 'MPK conectado' : (st.activas[0] || 'MIDI') + ' conectado';
    pill.classList.add('ok');
    consejo();
  }

  function ultimo(texto) { var u = $('#ultimo-mpk'); u.textContent = texto; u.classList.add('vivo'); clearTimeout(u._t); u._t = setTimeout(function () { u.classList.remove('vivo'); }, 400); }

  function alMidi(ev) {
    var r = MPK.mapeo.resolver(ev);
    if (!r) return;
    if (r.tipoControl === 'pad') {
      if (ev.tipo !== 'noteon') return;
      var tp = app.pistaPads();
      var idx = r.indice + (r.banco === 'B' ? 8 : 0);
      if (!tp) { ultimo('Pad ' + (r.indice + 1) + ': añade una pista de batería para que los pads suenen'); return; }
      E.audio.tocarVivo(tp, idx, ev.velocidad / 127);
      T.notaEntra(tp, idx, ev.velocidad, true);
      ultimo('Pad ' + (r.indice + 1) + (r.banco === 'B' ? ' (B)' : '') + ' → ' + E.nombrePad(tp.instr.pads[idx]) + ' · ' + tp.nombre);
      flashPad(idx);
      return;
    }
    if (r.tipoControl === 'tecla') {
      var tt = app.pistaTeclas();
      if (!tt) { if (ev.tipo === 'noteon') ultimo('Tecla ' + E.nombreNota(ev.nota) + ': añade una pista de bajo, acordes o melodía'); return; }
      if (ev.tipo === 'noteon') {
        if (vivas[ev.nota]) vivas[ev.nota].soltar(E.audio.ctx().currentTime);
        delete sostenidas[ev.nota];
        var v = E.audio.tocarVivo(tt, ev.nota, ev.velocidad / 127);
        if (v && bendCents) v.bend(bendCents);
        vivas[ev.nota] = v;
        T.notaEntra(tt, ev.nota, ev.velocidad, false);
        ultimo('Tecla ' + E.nombreNota(ev.nota) + ' (' + E.nombreNotaEs(ev.nota) + ') → ' + tt.nombre);
      } else {
        T.notaSale(tt, ev.nota);
        if (sostener) { sostenidas[ev.nota] = true; return; }
        if (vivas[ev.nota]) { vivas[ev.nota].soltar(E.audio.ctx().currentTime); delete vivas[ev.nota]; }
      }
      return;
    }
    if (r.tipoControl === 'perilla') {
      var res = E.perillas.mover(r.indice, r.valor / 127);
      ultimo('K' + (r.indice + 1) + (res ? ' → ' + res.nombre + (res.pista ? ' · ' + res.pista : '') + ' ' + Math.round(r.valor / 1.27) + '%' : ': elige una pista con sinte para esta perilla'));
      return;
    }
    if (r.tipoControl === 'joystick' && r.eje === 'x') {
      bendCents = r.valor / 8192 * 200;
      Object.keys(vivas).forEach(function (n) { if (vivas[n]) vivas[n].bend(bendCents); });
      return;
    }
    if (r.tipoControl === 'sustain') {
      sostener = r.valor >= 64;
      if (!sostener) {
        var ahora = E.audio.ctx() && E.audio.ctx().currentTime;
        Object.keys(sostenidas).forEach(function (n) { if (vivas[n]) { vivas[n].soltar(ahora); delete vivas[n]; } });
        sostenidas = {};
      }
    }
  }
  function flashPad(i) {
    var el = $('#panel-instrumento .pad[data-pad="' + i + '"]');
    if (el) { el.classList.add('golpe'); setTimeout(function () { el.classList.remove('golpe'); }, 120); }
  }

  // =====================================================================
  // Consejos (abajo a la derecha)
  // =====================================================================
  var TIPS = [
    'Arrastra en la regla de compases para marcar una zona que se repite (ciclo).',
    'Alt + arrastrar un clip deja una copia. Clic derecho en un clip para ver más opciones.',
    'Las perillas K1–K8 controlan lo que dice la barra de abajo. Haz clic en su nombre para cambiarlas.',
    'Doble clic en una pista vacía crea un clip para dibujar notas con el mouse.',
    'Ctrl/Cmd + rueda del mouse sobre la línea de tiempo cambia el zoom.',
    'Exporta tu canción en WAV para escucharla en el teléfono o subirla a internet.',
    'En "Mis sonidos" puedes importar tus propios samples y arrastrarlos a los pads.'
  ];
  var tipN = 0;
  function consejo() {
    var el = $('#consejo'); if (!el || !P()) return;
    var t = app.pistaSel(), st = MPK.midi.estado(), txt;
    if (T.grabando()) txt = '● Grabando en «' + (t ? t.nombre : '') + '». Pulsa ● otra vez para dejar de grabar (la música sigue) o ■ para parar.';
    else if (!st.conectado) txt = 'Conecta el MPK por USB y pulsa "Conectar MPK" arriba.';
    else if (!E.audio.listo()) txt = 'Haz clic en "Activar sonido" (arriba) para escuchar.';
    else if (t && T.estado === 'parado' && !t.clips.length) txt = 'Pulsa ● (o la tecla R): sonará una cuenta de 4 y se grabará lo que toques en «' + t.nombre + '».';
    else if (P().ciclo.on && T.estado !== 'parado') txt = 'La zona amarilla se repite. En cada vuelta puedes grabar más notas encima.';
    else txt = '💡 ' + TIPS[tipN % TIPS.length];
    el.textContent = txt;
  }
  setInterval(function () { tipN++; consejo(); }, 15000);

  // =====================================================================
  // Avisos, menús y diálogos
  // =====================================================================
  function aviso(texto, tipo) {
    var cont = $('#avisos'), el = document.createElement('div');
    el.className = 'aviso-t ' + (tipo || 'info'); el.textContent = texto;
    el.addEventListener('click', function () { el.remove(); });
    cont.appendChild(el);
    while (cont.children.length > 3) cont.firstChild.remove();
    setTimeout(function () { el.classList.add('fuera'); setTimeout(function () { el.remove(); }, 400); }, tipo === 'error' ? 9000 : 5000);
  }

  var menuEl = null;
  function cerrarMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }
  function menu(ancla, items) {
    cerrarMenu();
    menuEl = document.createElement('div'); menuEl.className = 'menu-flotante';
    menuEl.innerHTML = items.map(function (it, i) { return '<button data-i="' + i + '"' + (it.off ? ' disabled' : '') + ' class="' + (it.peligro ? 'peligro' : '') + '">' + E.esc(it.texto) + '</button>'; }).join('');
    document.body.appendChild(menuEl);
    var x, y;
    if (ancla.getBoundingClientRect) { var r = ancla.getBoundingClientRect(); x = r.left; y = r.bottom + 4; } else { x = ancla.x; y = ancla.y; }
    var w = menuEl.offsetWidth, h = menuEl.offsetHeight;
    menuEl.style.left = Math.min(x, window.innerWidth - w - 8) + 'px';
    menuEl.style.top = (y + h > window.innerHeight - 8 ? Math.max(8, y - h - 30) : y) + 'px';
    menuEl.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var it = items[+b.dataset.i]; cerrarMenu(); it.fn();
    });
    setTimeout(function () { document.addEventListener('pointerdown', fueraMenu, true); }, 0);
  }
  function fueraMenu(e) { if (menuEl && !menuEl.contains(e.target)) { cerrarMenu(); document.removeEventListener('pointerdown', fueraMenu, true); } }

  var dlg;
  function dialogo(html, clase) {
    dlg.className = 'dialogo ' + (clase || '');
    dlg.innerHTML = '<button class="dlg-cerrar" data-d="cerrar" title="Cerrar">✕</button>' + html;
    if (!dlg.open) dlg.showModal();
    return dlg;
  }
  function cerrarDialogo() { if (dlg.open) dlg.close(); }
  E.app.cerrarDialogo = cerrarDialogo;
  function confirmar(texto, si) {
    return new Promise(function (ok) {
      dialogo('<p class="dlg-texto">' + E.esc(texto) + '</p><div class="dlg-botones"><button class="btn" data-r="no">Cancelar</button><button class="btn primario" data-r="si">' + E.esc(si || 'Aceptar') + '</button></div>', 'chico');
      respuesta(function (r) { ok(r === 'si'); });
    });
  }
  function pedirTexto(titulo, valor) {
    return new Promise(function (ok) {
      dialogo('<h3>' + E.esc(titulo) + '</h3><input class="dlg-input" type="text" maxlength="60" value="' + E.esc(valor || '') + '"><div class="dlg-botones"><button class="btn" data-r="no">Cancelar</button><button class="btn primario" data-r="si">Aceptar</button></div>', 'chico');
      var inp = $('.dlg-input', dlg); inp.focus(); inp.select();
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('[data-r="si"]', dlg).click(); } });
      respuesta(function (r) { ok(r === 'si' ? inp.value.trim() : null); }, true);
    });
  }
  function elegir(titulo, opciones) {
    return new Promise(function (ok) {
      dialogo('<h3>' + E.esc(titulo) + '</h3><div class="dlg-lista">' + opciones.map(function (o, i) { return '<button class="btn" data-r="o' + i + '">' + E.esc(o.texto) + '</button>'; }).join('') + '</div>', 'chico');
      respuesta(function (r) { ok(r && r.charAt(0) === 'o' ? opciones[+r.slice(1)].valor : null); });
    });
  }
  function respuesta(fn, leerAntes) {
    var hecho = false;
    function cb(e) {
      var b = e.target.closest('[data-r]'); if (!b) return;
      hecho = true; dlg.removeEventListener('click', cb); dlg.removeEventListener('close', alCerrar);
      var r = b.dataset.r;
      if (leerAntes) fn(r);
      cerrarDialogo();
      if (!leerAntes) fn(r);
    }
    function alCerrar() { dlg.removeEventListener('click', cb); dlg.removeEventListener('close', alCerrar); if (!hecho) fn(null); }
    dlg.addEventListener('click', cb); dlg.addEventListener('close', alCerrar);
  }

  // ---------- Bienvenida ----------
  function tarjetasInicio() {
    var curso = E.hayCancionCurso();
    return '<div class="inicio-tarjetas">' +
      (curso ? '<button class="tarjeta destacada" data-plantilla="curso"><span class="t-icono">🎓</span><b>Seguir con mi canción del curso</b><small>Trae tus 4 pistas y el arreglo, listos para crecer.</small></button>' : '') +
      E.PLANTILLAS.map(function (pl) { return '<button class="tarjeta" data-plantilla="' + pl.id + '"><span class="t-icono">' + pl.icono + '</span><b>' + pl.nombre + '</b><small>' + pl.desc + '</small></button>'; }).join('') +
      '<label class="tarjeta"><span class="t-icono">📂</span><b>Abrir un archivo</b><small>Un proyecto guardado (.mpkestudio) o el .mpk.json del curso.</small><input type="file" accept=".mpkestudio,.json,application/json" data-abrir hidden></label>' +
    '</div>';
  }
  function dialogoBienvenida() {
    dialogo(
      '<div class="bienvenida">' +
        '<div class="b-logo">🎹</div>' +
        '<h2>¡Bienvenida a tu estudio!</h2>' +
        '<p>Aquí creas canciones completas con tu MPK Mini: graba ritmos con los pads, bajos y melodías con las teclas, ' +
        'tu voz o tu guitarra con un micrófono. Luego mezcla, ponle efectos y exporta tu canción.</p>' +
        '<h4>¿Cómo quieres empezar?</h4>' + tarjetasInicio() +
        '<p class="b-pie">¿Primera vez? Toca <b>? Ayuda</b> arriba a la derecha cuando quieras. Todo se guarda solo en este computador.</p>' +
      '</div>', 'grande');
    enlazarInicio();
  }
  function enlazarInicio() {
    $$('[data-plantilla]', dlg).forEach(function (b) {
      b.addEventListener('click', function () {
        E.audio.despertar();
        var p = E.proyecto.plantilla(b.dataset.plantilla);
        cerrarDialogo();
        if (p) {
          estado.sel = null; app.seleccionarPista(p.pistas[0] && p.pistas[0].id);
          if (b.dataset.plantilla === 'curso') {
            aviso('Tu canción del curso está aquí. Cada bloque es una parte del arreglo.', 'ok');
            E.samplesCurso().then(function (l) {
              if (!l.length) return;
              return Promise.all(l.map(function (s) { return E.biblioteca.importarBytes(s.datos, s.nombre).then(function (id) { return { pad: s.pad, id: id }; }); }))
                .then(function (res) {
                  var bat = P().pistas.filter(esBat)[0]; if (!bat) return;
                  res.forEach(function (r) { bat.instr.pads[r.pad] = { sample: r.id, nombre: E.biblioteca.nombre(r.id), tono: 0 }; });
                  E.proyecto.tocar('instr'); sucio.linea = true;
                  aviso('También traje tus ' + res.length + ' sample(s) de los pads del curso.', 'ok');
                });
            });
          } else aviso('Listo. Pulsa ▶ para escuchar el beat y toca encima con el MPK.', 'ok');
        }
      });
    });
    var f = $('[data-abrir]', dlg);
    if (f) f.addEventListener('change', function () { if (f.files[0]) { abrirArchivo(f.files[0]); cerrarDialogo(); } });
  }

  // ---------- Proyectos ----------
  function dialogoProyectos() {
    E.proyecto.guardarYa().then(E.proyecto.lista).then(function (l) {
      var actual = P();
      dialogo('<h2>Tus proyectos</h2>' +
        '<p class="nota-ayuda">Se guardan solos en este navegador. Para llevarlos a otro computador o tener un respaldo, usa "Guardar archivo".</p>' +
        '<div class="dlg-botones izq"><button class="btn primario" data-p="guardar">💾 Guardar archivo de este proyecto</button>' +
        '<label class="btn">📂 Abrir archivo…<input type="file" accept=".mpkestudio,.json,application/json" data-p="abrir" hidden></label>' +
        '<button class="btn suave" data-p="duplicar">Duplicar este proyecto</button></div>' +
        '<ul class="lista-proyectos">' + l.map(function (p) {
          return '<li class="' + (p.id === actual.id ? 'actual' : '') + '"><div><b>' + E.esc(p.nombre) + '</b><small>' + p.pistas.length + ' pistas · ' + p.bpm + ' BPM · ' + new Date(p.modificado).toLocaleString('es') + '</small></div>' +
            (p.id === actual.id ? '<span class="pill ok">abierto</span>' : '<button class="btn" data-abrir-id="' + p.id + '">Abrir</button><button class="btn suave peligro" data-borrar-id="' + p.id + '" title="Borrar">🗑</button>') + '</li>';
        }).join('') + '</ul>' +
        '<h4>Empezar uno nuevo</h4>' + tarjetasInicio(), 'grande');
      enlazarInicio();
      dlg.addEventListener('click', function cb(e) {
        var b = e.target.closest('[data-p],[data-abrir-id],[data-borrar-id]'); if (!b) return;
        if (b.dataset.p === 'guardar') { guardarArchivo(); }
        if (b.dataset.p === 'duplicar') { E.proyecto.duplicar().then(function () { cerrarDialogo(); aviso('Ahora estás en la copia: "' + P().nombre + '".', 'ok'); }); }
        if (b.dataset.abrirId) { T.parar(); E.proyecto.abrir(b.dataset.abrirId).then(function () { cerrarDialogo(); estado.sel = null; app.seleccionarPista(P().pistas[0] && P().pistas[0].id); }); }
        if (b.dataset.borrarId) {
          var id = b.dataset.borrarId, nom = b.closest('li').querySelector('b').textContent;
          dlg.removeEventListener('click', cb);
          confirmar('¿Borrar el proyecto "' + nom + '"? Esto no se puede deshacer.', 'Borrar').then(function (ok) {
            if (ok) E.proyecto.borrar(id).then(dialogoProyectos); else dialogoProyectos();
          });
        }
      });
      var f = $('[data-p="abrir"]', dlg);
      f.addEventListener('change', function () { if (f.files[0]) { abrirArchivo(f.files[0]); cerrarDialogo(); } });
    });
  }
  function guardarArchivo() {
    aviso('Preparando el archivo…', 'info');
    E.proyecto.aArchivo().then(function (txt) {
      E.descargar(new Blob([txt], { type: 'application/json' }), E.nombreArchivo(P().nombre, 'mpkestudio'));
      aviso('Listo: el archivo quedó en tu carpeta de Descargas. Ábrelo desde "Proyectos" en cualquier computador.', 'ok');
    }).catch(function (e) { console.error(e); aviso('No se pudo crear el archivo.', 'error'); });
  }
  function abrirArchivo(file) {
    var fr = new FileReader();
    fr.onload = function () {
      T.parar();
      E.proyecto.guardarYa().then(function () { return E.proyecto.desdeArchivo(fr.result); }).then(function () {
        estado.sel = null; app.seleccionarPista(P().pistas[0] && P().pistas[0].id);
        aviso('Proyecto "' + P().nombre + '" abierto.', 'ok');
      }).catch(function (e) { console.error(e); aviso('Ese archivo no es un proyecto de MPK Studio.', 'error'); });
    };
    fr.readAsText(file);
  }

  // ---------- Nueva pista ----------
  function dialogoNuevaPista() {
    var grupos = {};
    E.PRESETS.forEach(function (pr) { (grupos[pr.cat] = grupos[pr.cat] || []).push(pr); });
    function op(id, icono, nombre, desc) { return '<button class="opcion" data-np="' + id + '"><b>' + icono + ' ' + E.esc(nombre) + '</b><small>' + E.esc(desc) + '</small></button>'; }
    dialogo('<h2>Añadir una pista</h2><p class="nota-ayuda">Elige con qué la vas a tocar. Siempre puedes cambiar el sonido después en "Instrumento".</p>' +
      '<div class="np-grupos">' +
        '<section><h4>🥁 Batería <small>pads</small></h4>' + E.KITS.map(function (k) { return op('kit:' + k.id, '', k.nombre, k.desc); }).join('') + '</section>' +
        Object.keys(grupos).map(function (g) { return '<section><h4>🎹 ' + g + ' <small>teclas</small></h4>' + grupos[g].map(function (pr) { return op('sinte:' + pr.id, '', pr.nombre, pr.desc); }).join('') + '</section>'; }).join('') +
        '<section><h4>🎤 Audio</h4>' + op('audio', '', 'Pista de audio', 'Graba voz, guitarra o lo que sea con un micrófono o interfaz.') +
        op('sampler', '', 'Sampler', 'Toca uno de tus sonidos en todas las teclas.') + '</section>' +
      '</div>', 'grande');
    $$('[data-np]', dlg).forEach(function (b) {
      b.addEventListener('click', function () { cerrarDialogo(); E.agregarPista(b.dataset.np); });
    });
  }

  // ---------- Exportar ----------
  function dialogoExportar() {
    var p = P(), fin = E.proyecto.fin();
    if (!fin) { aviso('Todavía no hay nada grabado para exportar.', 'info'); return; }
    var finC = Math.ceil(fin / 4) * 4, seg = finC * 60 / p.bpm;
    dialogo('<h2>Exportar tu canción</h2>' +
      '<div class="exp-opciones">' +
        '<button class="opcion grande" data-x="wav"><b>🎧 Canción completa (WAV)</b><small>El audio final, para escuchar en cualquier parte o subir a internet. Dura ' + E.segundosTexto(seg) + '.</small></button>' +
        (p.ciclo.on ? '<button class="opcion" data-x="ciclo"><b>🔁 Solo la zona del ciclo (WAV)</b><small>Compases ' + (p.ciclo.ini / 4 + 1) + ' a ' + (p.ciclo.fin / 4) + '.</small></button>' : '') +
        '<button class="opcion" data-x="stems"><b>🎚 Cada pista por separado (WAV)</b><small>Un archivo por pista, para mezclar en otro programa.</small></button>' +
        '<button class="opcion" data-x="midi"><b>🎼 Notas (MIDI)</b><small>Las notas de tus pistas de pads y teclas, para abrirlas en cualquier otro programa de música.</small></button>' +
        '<button class="opcion" data-x="proyecto"><b>💾 Proyecto completo (.mpkestudio)</b><small>Todo, incluidas tus grabaciones, para seguir en otro computador o como respaldo.</small></button>' +
      '</div><p class="exp-estado" data-x="estado"></p>');
    dlg.addEventListener('click', function cb(e) {
      var b = e.target.closest('[data-x]'); if (!b || b.dataset.x === 'estado') return;
      var est = $('[data-x="estado"]', dlg);
      var x = b.dataset.x;
      if (x === 'midi') { E.descargar(E.audio.midi(), E.nombreArchivo(p.nombre, 'mid')); est.textContent = '✓ Listo: ' + E.nombreArchivo(p.nombre, 'mid') + ' quedó en Descargas.'; return; }
      if (x === 'proyecto') { cerrarDialogo(); guardarArchivo(); return; }
      $$('[data-x]', dlg).forEach(function (o) { o.disabled = true; });
      if (x === 'stems') {
        var pistas = p.pistas.filter(function (t) { return t.clips.length; }), k = 0;
        (function siguiente() {
          if (k >= pistas.length) { est.textContent = '✓ Listo: ' + pistas.length + ' archivos en Descargas.'; $$('[data-x]', dlg).forEach(function (o) { o.disabled = false; }); return; }
          var t = pistas[k++];
          est.textContent = 'Creando ' + k + ' de ' + pistas.length + ': ' + t.nombre + '…';
          E.audio.renderizar({ soloPista: t.id, hasta: finC }).then(function (buf) {
            E.descargar(E.audio.wav(buf), E.nombreArchivo(p.nombre + ' - ' + (k) + ' ' + t.nombre, 'wav'));
            setTimeout(siguiente, 400);
          }).catch(function (er) { console.error(er); est.textContent = 'No se pudo crear: ' + er.message; });
        })();
        return;
      }
      est.textContent = 'Creando el WAV… (puede tardar unos segundos)';
      var op = x === 'ciclo' ? { desde: p.ciclo.ini, hasta: p.ciclo.fin, cola: 0.01 } : { hasta: finC };
      E.audio.renderizar(op).then(function (buf) {
        var nombre = E.nombreArchivo(p.nombre + (x === 'ciclo' ? ' (ciclo)' : ''), 'wav');
        E.descargar(E.audio.wav(buf), nombre);
        est.textContent = '✓ Listo: ' + nombre + ' quedó en tu carpeta de Descargas.';
      }).catch(function (er) { console.error(er); est.textContent = 'No se pudo crear el WAV: ' + er.message; })
        .then(function () { $$('[data-x]', dlg).forEach(function (o) { o.disabled = false; }); });
    });
  }

  // ---------- Ayuda ----------
  var AYUDA = [
    ['Primeros pasos', '<ol><li>Conecta el MPK por USB y pulsa <b>Conectar MPK</b> (arriba). Usa Chrome o Edge.</li>' +
      '<li>Elige una pista haciendo clic en su nombre (a la izquierda de la línea de tiempo). La pista elegida tiene borde de color y dice <b>● aquí se graba</b>.</li>' +
      '<li>Los <b>pads</b> tocan la batería y las <b>teclas</b> tocan el bajo, los acordes o la melodía. Las etiquetas <span class="usa pads">pads</span> y <span class="usa teclas">teclas</span> te dicen qué pista suena.</li>' +
      '<li>Pulsa <b>●</b> (o la tecla <b>R</b>): sonarán 4 clics de cuenta y después se graba lo que toques.</li>' +
      '<li>Pulsa <b>●</b> otra vez para dejar de grabar, o <b>■</b> para parar todo.</li></ol>'],
    ['Ciclo: grabar por capas', '<p>El <b>ciclo</b> (⟳) repite una zona una y otra vez. Es la forma más fácil de armar un ritmo: en cada vuelta agregas algo más (el kick, después el clap, después los hats…).</p>' +
      '<p>Para marcar la zona, <b>arrastra sobre la regla de compases</b> (los números de arriba). Arrastra sus bordes para cambiarla. Haz clic en la regla para mover el cabezal (la línea blanca).</p>'],
    ['Clips y arreglo', '<p>Cada bloque de color es un <b>clip</b>. Puedes:</p><ul><li>Arrastrarlo para moverlo (también a otra pista).</li><li>Arrastrar su borde derecho para alargarlo.</li>' +
      '<li><b>Alt + arrastrar</b> para copiarlo. <b>Ctrl/Cmd + D</b> lo duplica al lado.</li><li><b>Clic derecho</b>: duplicar, repetir, cortar, renombrar, borrar.</li>' +
      '<li><b>Doble clic</b> en un espacio vacío de una pista: crea un clip para dibujar notas.</li></ul><p>Así armas la canción: intro, la parte fuerte, un descanso… copiando y moviendo clips.</p>'],
    ['Editar notas', '<p>Haz clic en un clip y abre la pestaña <b>Notas</b> (abajo). Ahí:</p><ul><li>Clic en un espacio vacío crea una nota (arrastra para alargarla).</li>' +
      '<li>Arrastra una nota para moverla; su borde derecho cambia el largo.</li><li>Doble clic o clic derecho borra una nota.</li>' +
      '<li><b>Alinear a la rejilla</b> corrige notas que quedaron un poco fuera de tiempo.</li></ul>'],
    ['Sonidos y samples', '<p>En la pestaña <b>Instrumento</b> cambias el sonido de la pista elegida y lo moldeas con perillas: brillo, resonancia, ataque, cola…</p>' +
      '<p>En <b>Mis sonidos</b> (a la izquierda) importas tus propios samples: archivos WAV o MP3 sueltos, o una <b>carpeta completa</b>. Quedan ordenados solos por tipo (kicks, claps, hats, bajos…) según su nombre; si uno quedó en el grupo equivocado, usa ⋯ → <b>Mover a otro grupo</b>. Tus archivos originales no se tocan.</p>' +
      '<p>Arrástralos a un pad de la batería, a la línea de tiempo, o crea un <b>Sampler</b> para tocarlos con las teclas.</p>'],
    ['Grabar voz o guitarra', '<ol><li>Crea una <b>pista de audio</b> (＋ Añadir pista → Pista de audio).</li><li>En <b>Instrumento</b>, pulsa <b>Activar micrófono</b> y acepta el permiso.</li>' +
      '<li>Mira que el medidor se mueva al hablar o tocar.</li><li>Con la pista elegida, pulsa <b>●</b>. Usa audífonos para que el micrófono no grabe la música.</li></ol>'],
    ['Mezclar y efectos', '<p>En <b>Mezclador</b> ves todas las pistas: volumen, paneo (izquierda/derecha), <b>M</b> silencia, <b>S</b> deja sola.</p>' +
      '<p><b>Rev</b> y <b>Eco</b> mandan la pista a una reverb y un eco compartidos. El <b>Filtro DJ</b> quita agudos a la izquierda y graves a la derecha.</p>' +
      '<p>En <b>Efectos</b> agregas ecualizador, distorsión, compresor, chorus y más a cada pista o a la salida general.</p>'],
    ['Perillas K1–K8', '<p>La barra de abajo muestra qué hace cada perilla. Por defecto: K1 brillo, K2 resonancia, K3 eco, K4 reverb, K5 volumen, K6 paneo, K7 filtro DJ (de la pista elegida) y K8 volumen general.</p>' +
      '<p>Haz clic en el nombre de una perilla para asignarle otra cosa. Se recuerda en este computador.</p>'],
    ['Guardar y exportar', '<p>Todo se guarda solo en este navegador. En <b>Proyectos</b> ves tus canciones y puedes empezar otras.</p>' +
      '<p><b>Exportar</b> crea el WAV de tu canción, las pistas por separado, el MIDI, o un archivo <b>.mpkestudio</b> para llevarlo a otro computador.</p>' +
      '<p class="nota-ayuda">Si borras los datos del navegador se borran los proyectos: de vez en cuando guarda un archivo de respaldo.</p>'],
    ['Atajos de teclado', '<table class="atajos"><tr><td>Barra espaciadora</td><td>Reproducir / parar</td></tr><tr><td>R</td><td>Grabar</td></tr>' +
      '<tr><td>L</td><td>Ciclo encendido / apagado</td></tr><tr><td>K</td><td>Metrónomo</td></tr><tr><td>Inicio (Home)</td><td>Volver al principio</td></tr>' +
      '<tr><td>Ctrl/Cmd + Z</td><td>Deshacer</td></tr><tr><td>Ctrl/Cmd + Shift + Z</td><td>Rehacer</td></tr><tr><td>Ctrl/Cmd + D</td><td>Duplicar clip</td></tr>' +
      '<tr><td>Supr / Borrar</td><td>Borrar clip o notas elegidas</td></tr><tr><td>Ctrl/Cmd + rueda</td><td>Zoom</td></tr><tr><td>1 · 2 · 3 · 4</td><td>Notas · Instrumento · Efectos · Mezclador</td></tr></table>']
  ];
  function dialogoAyuda(i) {
    i = i || 0;
    dialogo('<h2>Ayuda</h2><div class="ayuda-dlg"><nav>' + AYUDA.map(function (a, k) { return '<button data-ay="' + k + '" class="' + (k === i ? 'on' : '') + '">' + a[0] + '</button>'; }).join('') +
      '<a class="btn suave" href="curso.html">Ir al curso</a><a class="btn suave" href="index.html">Guía del MPK</a></nav>' +
      '<article><h3>' + AYUDA[i][0] + '</h3>' + AYUDA[i][1] + '</article></div>', 'grande');
    $$('[data-ay]', dlg).forEach(function (b) { b.addEventListener('click', function () { dialogoAyuda(+b.dataset.ay); }); });
  }

  // =====================================================================
  // Teclado del computador
  // =====================================================================
  function alTeclado(e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' && e.target.type !== 'range' && e.target.type !== 'checkbox' || tag === 'textarea' || tag === 'select' || dlg.open) return;
    var mod = e.ctrlKey || e.metaKey;
    if (e.code === 'Space') { e.preventDefault(); T.alternar(); return; }
    if (mod && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); if (e.shiftKey) rehacer(); else deshacer(); return; }
    if (mod && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); rehacer(); return; }
    if (mod && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); E.linea.duplicarSel(); return; }
    if (mod && (e.key === 'a' || e.key === 'A') && estado.panel === 'notas') { e.preventDefault(); E.editor.seleccionarTodo(); return; }
    if (mod || e.altKey) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (estado.panel === 'notas' && E.editor.visible() && E.editor.borrarSeleccion()) { e.preventDefault(); return; }
      if (estado.clip) { e.preventDefault(); E.linea.borrarSel(); }
      return;
    }
    var k = e.key.toLowerCase();
    if (k === 'r') { grabar(); return; }
    if (k === 'l') { $('#t-ciclo').click(); return; }
    if (k === 'k') { $('#t-metro').click(); return; }
    if (e.key === 'Home') { $('#t-inicio').click(); return; }
    if (k === '1') app.abrirPanel('notas');
    if (k === '2') app.abrirPanel('instrumento');
    if (k === '3') app.abrirPanel('efectos');
    if (k === '4') app.abrirPanel('mezclador');
  }

  // =====================================================================
  // Animación
  // =====================================================================
  var cuadro = 0;
  function animar() {
    var b = E.audio.posicion();
    if (T.estado !== 'parado') {
      E.linea.moverCabezal(b);
      pintarPos();
      if (estado.panel === 'notas' && cuadro % 2 === 0) E.editor.dibujar();
    }
    if (!presionado) flush();
    if (cuadro % 2 === 0) E.medidores();
    cuadro++;
    requestAnimationFrame(animar);
  }

  // =====================================================================
  // Arranque
  // =====================================================================
  function iniciar() {
    dlg = $('#dlg');
    dlg.addEventListener('click', function (e) { if (e.target.closest('[data-d="cerrar"]')) cerrarDialogo(); });
    E.linea.crear($('#linea'));
    E.editor.crear($('#panel-notas'));
    E.paneles.crear();
    enlazarBarra();
    app.abrirPanel(estado.panel);
    document.addEventListener('keydown', alTeclado);
    document.addEventListener('pointerdown', function (e) {
      presionado = true;
      origenPanel = !!(e.target.closest && e.target.closest('#panel-inferior'));
      if (!E.audio.listo() && !e.target.closest('#dlg')) E.audio.despertar();
    }, true);
    document.addEventListener('pointerup', function () { presionado = false; setTimeout(function () { origenPanel = false; }, 50); }, true);
    window.addEventListener('beforeunload', function () { E.proyecto.guardarYa(); });

    MPK.midi.on(alMidi);
    MPK.midi.onEstado(pintarMidi);
    pintarMidi(MPK.midi.estado());
    if (!navigator.requestMIDIAccess) $('#ayuda-midi').hidden = false;
    else if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'midi' }).then(function (r) { if (r.state === 'granted') conectarMidi(); }).catch(function () {});
    }
    E.bd.persistir();
    E.biblioteca.lista();
    E.proyecto.abrirUltimo().then(function (p) {
      if (!p) { E.proyecto.plantillaSinGuardar('techno'); dialogoBienvenida(); }
      else aviso('Bienvenida de vuelta. Abrí "' + p.nombre + '".', 'info');
      app.seleccionarPista(app.pistaSel() && app.pistaSel().id);
      pintarTransporte(); pintarSonido();
      requestAnimationFrame(animar);
    });
  }
  E.app.bienvenida = dialogoBienvenida;
  E.app.ayuda = dialogoAyuda;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})(window.EST);
