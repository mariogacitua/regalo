/*
 * curso.js
 * Une el curso: MIDI -> mapeo -> maqueta + estudio + revisión de tareas.
 * El progreso se guarda en el navegador.
 */
window.MPK = window.MPK || {};

(function (MPK) {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var CLAVE = 'mpk-studio.curso.v1';
  var L = MPK.LECCIONES;
  var prog = cargar();
  var actual = Math.min(prog.actual || 0, L.length - 1);
  var mem = [];                // memoria libre por tarea de la lección actual
  var bancoActual = 'A';

  function cargar() {
    try { return JSON.parse(localStorage.getItem(CLAVE)) || { hechas: {} }; } catch (e) { return { hechas: {} }; }
  }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(prog)); } catch (e) {} }
  function clave(l, t) { return l + ':' + t; }
  function hecha(l, t) { return !!prog.hechas[clave(l, t)]; }
  function leccionCompleta(l) { return L[l].tareas.every(function (_, t) { return hecha(l, t); }); }
  function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }

  // ---------------- Índice ----------------
  function pintarIndice() {
    var html = '', modulo = null;
    L.forEach(function (l, i) {
      if (l.modulo !== modulo) {
        if (modulo) html += '</ol></li>';
        modulo = l.modulo;
        html += '<li class="modulo"><span>' + esc(modulo) + '</span><ol>';
      }
      var c = leccionCompleta(i);
      html += '<li><button data-l="' + i + '" class="' + (i === actual ? 'actual ' : '') + (c ? 'completa' : '') + '">' +
        '<span class="marca">' + (c ? '✓' : i + 1) + '</span>' + esc(l.titulo) + (l.opcional ? ' <small>opcional</small>' : '') + '</button></li>';
    });
    html += '</ol></li>';
    $('#lista-lecciones').innerHTML = html;
    var total = 0, hechas = 0;
    L.forEach(function (l, i) { l.tareas.forEach(function (_, t) { total++; if (hecha(i, t)) hechas++; }); });
    $('#barra-total').style.width = (hechas / total * 100) + '%';
    $('#texto-total').textContent = hechas + ' de ' + total + ' misiones';
  }

  // ---------------- Lección ----------------
  function mostrar(i) {
    actual = Math.max(0, Math.min(L.length - 1, i));
    prog.actual = actual; guardar();
    var l = L[actual];
    $('#celebra').hidden = true;
    mem = l.tareas.map(function () { return {}; });
    $('#l-modulo').textContent = 'Módulo ' + l.modulo + ' · Lección ' + (actual + 1) + ' de ' + L.length;
    $('#l-titulo').textContent = l.titulo;
    $('#l-intro').innerHTML = l.intro;
    $('#l-consejo').textContent = l.consejo ? '💡 ' + l.consejo : '';
    $('#l-ant').disabled = actual === 0;
    $('#l-sig').textContent = actual === L.length - 1 ? 'Ir al estudio libre' : 'Siguiente →';
    pintarTareas();
    cambiarVista(l.vista);
    MPK.maqueta.resaltar(l.resaltar || null);
    if (l.alEntrar) l.alEntrar(MPK.estudio);
    pintarIndice();
    revisarProyecto();
    $('#leccion').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function pintarTareas() {
    var l = L[actual];
    $('#l-tareas').innerHTML = l.tareas.map(function (t, k) {
      var h = hecha(actual, k);
      return '<li class="' + (h ? 'hecha' : '') + '" data-t="' + k + '"><span class="check">' + (h ? '✓' : '') + '</span>' +
        '<span class="t-texto">' + esc(t.texto) + '</span>' +
        (h ? '' : '<button class="marcar" data-t="' + k + '">' + (t.manual ? 'Listo' : 'Marcar a mano') + '</button>') + '</li>';
    }).join('');
    var completa = leccionCompleta(actual);
    $('#l-sig').classList.toggle('primario', completa);
    var fin = $('#l-fin');
    if (completa && L[actual].final) {
      fin.hidden = false;
      fin.innerHTML = '<h2>🎉 ¡Terminaste el curso!</h2><p>Grabaste y exportaste tu primera canción. Desde aquí, el estudio es tuyo: ' +
        'cambia los sonidos con tus samples, prueba otros BPM, graba nuevas ideas encima con Grabar y arma canciones más largas.</p>' +
        '<p><a class="btn primario" href="estudio.html">Abrir el estudio completo →</a> Ahí puedes seguir con esta misma canción: ' +
        'pistas ilimitadas, grabar tu voz o guitarra, efectos, mezclador y más sonidos.</p>';
    } else fin.hidden = true;
  }

  function completar(k) {
    if (hecha(actual, k)) return;
    prog.hechas[clave(actual, k)] = true; guardar();
    pintarTareas(); pintarIndice();
    var li = $('#l-tareas li[data-t="' + k + '"]'); if (li) li.classList.add('recien');
    if (leccionCompleta(actual)) celebrar();
  }

  function celebrar() {
    var c = $('#celebra');
    var ultima = actual === L.length - 1;
    c.innerHTML = '<div class="celebra-caja"><div class="celebra-ico">' + (ultima ? '🏆' : '✓') + '</div><h2>' +
      (ultima ? '¡Canción terminada!' : '¡Lección completa!') + '</h2><p>' + esc(L[actual].titulo) + '</p>' +
      (ultima ? '' : '<button class="btn primario" id="c-sig">Siguiente lección →</button>') +
      '<button class="btn suave" id="c-cerrar">Seguir practicando aquí</button></div>';
    c.hidden = false;
    var sig = $('#c-sig'); if (sig) sig.onclick = function () { c.hidden = true; mostrar(actual + 1); };
    $('#c-cerrar').onclick = function () { c.hidden = true; };
  }

  // ---------------- Revisión de tareas ----------------
  function revisar(tipo, a, b) {
    var l = L[actual];
    l.tareas.forEach(function (t, k) {
      if (hecha(actual, k)) return;
      var ok = false;
      try {
        if (tipo === 'midi' && t.midi) ok = t.midi(a, b, mem[k]);
        if (tipo === 'estudio' && t.estudio) ok = t.estudio(a, mem[k]);
        if (tipo === 'proyecto' && t.proyecto) ok = t.proyecto(MPK.estudio.proyecto());
        if (tipo === 'cond' && t.cond) ok = t.cond();
      } catch (e) { console.error(e); }
      if (ok) completar(k);
    });
  }
  function revisarProyecto() { revisar('proyecto'); revisar('cond'); }

  // ---------------- Vistas ----------------
  function cambiarVista(v) {
    document.body.setAttribute('data-vista', v);
    document.querySelectorAll('.vista-tabs button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.vista === v); });
    // la maqueta y los carriles calculan su tamaño al verse
    setTimeout(function () { window.dispatchEvent(new Event('resize')); MPK.estudio.refrescar(); }, 30);
  }

  // ---------------- MIDI -> maqueta ----------------
  function alMidi(ev) {
    var r = MPK.mapeo.resolver(ev);
    if (r) animar(ev, r);
    MPK.estudio.midi(ev, r);
    if (!ev.simulado) revisar('midi', ev, r);
  }

  function animar(ev, r) {
    var M = MPK.maqueta;
    switch (r.tipoControl) {
      case 'tecla':
        if (ev.tipo === 'noteon') {
          M.pulsar(r.id, ev.velocidad);
          M.pantalla(MPK.nombreNota(ev.nota).split(' ')[0], 'VEL ' + ev.velocidad);
          $('#ultimo').textContent = 'Nota ' + MPK.nombreNota(ev.nota) + ' · fuerza ' + ev.velocidad;
        } else M.soltar(r.id);
        $('#octava').textContent = (r.octava > 0 ? '+' : '') + (r.octava || 0);
        break;
      case 'pad':
        if (r.banco !== '?' && r.banco !== bancoActual) { bancoActual = r.banco; M.banco(r.banco); }
        if (ev.tipo === 'noteon') {
          M.pulsar(r.id, ev.velocidad);
          M.encender('fullLevel', ev.velocidad === 127 && !ev.simulado);
          var nom = MPK.samples.nombre(r.indice) || MPK.motor.NOMBRES_BATERIA[r.indice];
          M.pantalla('PAD ' + (r.indice + 1) + ' ' + bancoActual, 'VEL ' + ev.velocidad);
          $('#ultimo').textContent = 'Pad ' + (r.indice + 1) + ' (' + nom + ') · banco ' + bancoActual + ' · fuerza ' + ev.velocidad;
        } else M.soltar(r.id);
        break;
      case 'perilla':
        M.perilla(r.indice, r.valor);
        M.pantalla('K' + (r.indice + 1), String(r.valor));
        $('#ultimo').textContent = 'Perilla K' + (r.indice + 1) + ' = ' + r.valor;
        break;
      case 'joystick':
        M.joystick(r.eje, r.valor);
        M.pantalla(r.eje === 'x' ? 'PITCH' : 'MOD', String(r.valor));
        $('#ultimo').textContent = (r.eje === 'x' ? 'Pitch bend ' : 'Modulación ') + r.valor;
        break;
      case 'sustain':
        if (r.valor >= 64) M.pulsar('sustain'); else M.soltar('sustain');
        break;
    }
  }

  // Clic en la maqueta: pads y teclas suenan con el mouse
  function alElegir(id, fase) {
    var m, F = MPK.MAPEO_FABRICA;
    MPK.estudio.despertar();
    if ((m = /^tecla(\d+)$/.exec(id))) {
      var n = MPK.mapeo.notaDeTecla(+m[1]);
      MPK.midi.simular(fase === 'down' ? { tipo: 'noteon', canal: F.canalTeclas, nota: n, velocidad: 100 } : { tipo: 'noteoff', canal: F.canalTeclas, nota: n, velocidad: 0 });
    } else if ((m = /^pad(\d)$/.exec(id))) {
      var lista = bancoActual === 'B' ? F.padsBancoB : F.padsBancoA;
      MPK.midi.simular(fase === 'down' ? { tipo: 'noteon', canal: F.canalPads, nota: lista[+m[1]], velocidad: 100 } : { tipo: 'noteoff', canal: F.canalPads, nota: lista[+m[1]], velocidad: 0 });
    } else if (fase === 'down' && !/^perilla|joystick/.test(id)) MPK.maqueta.destello(id);
  }

  // ---------------- Estado MIDI ----------------
  function pintarEstado(e) {
    var pill = $('#estado-midi'), sel = $('#entrada');
    if (!e.soportado) {
      pill.className = 'pill error'; pill.textContent = 'Navegador sin Web MIDI';
      $('#ayuda-midi').hidden = false; return;
    }
    if (!e.conectado) { pill.className = 'pill'; pill.textContent = 'MIDI sin permiso'; return; }
    if (!e.entradas.length) { pill.className = 'pill aviso'; pill.textContent = 'Conecta el MPK por USB'; }
    else {
      var mpk = e.activas.some(function (n) { return /mpk/i.test(n); });
      pill.className = 'pill ' + (mpk ? 'ok' : 'aviso');
      pill.textContent = mpk ? 'MPK conectado' : 'Escuchando: ' + e.activas.join(', ');
    }
    $('#btn-midi').hidden = true;
    sel.innerHTML = '<option value="auto">Automático (MPK)</option><option value="todas">Todas las entradas</option>' +
      e.entradas.map(function (i) { return '<option value="' + esc(i.id) + '">' + esc(i.nombre) + '</option>'; }).join('');
    sel.value = e.elegida || 'auto';
    sel.hidden = e.entradas.length === 0;
  }
  function conectarMidi() {
    MPK.midi.iniciar().catch(function (err) {
      if (err && err.message === 'sin-soporte') return;
      $('#estado-midi').className = 'pill error';
      $('#estado-midi').textContent = 'Permiso MIDI denegado';
    });
  }
  function pintarSonido() {
    var ok = MPK.estudio.sonidoListo(), b = $('#btn-sonido');
    b.textContent = ok ? 'Sonido activo' : 'Activar sonido';
    b.classList.toggle('primario', !ok);
    b.classList.toggle('ok', ok);
  }

  // ---------------- Inicio ----------------
  document.addEventListener('DOMContentLoaded', function () {
    MPK.maqueta.crear($('#maqueta'), alElegir);
    MPK.estudio.crear($('#estudio'));
    MPK.samples.restaurar();
    MPK.midi.on(alMidi);
    MPK.midi.onEstado(pintarEstado);
    pintarEstado(MPK.midi.estado());
    MPK.estudio.on(function (e) {
      revisar('estudio', e);
      if (e.accion === 'nota-grabada' || e.accion === 'deshacer' || e.accion === 'borrar') revisarProyecto();
    });

    $('#btn-midi').addEventListener('click', conectarMidi);
    $('#btn-sonido').addEventListener('click', function () { MPK.estudio.despertar(); setTimeout(function () { pintarSonido(); revisar('cond'); }, 150); });
    $('#entrada').addEventListener('change', function (e) { MPK.midi.elegirEntrada(e.target.value); });
    $('#lista-lecciones').addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (b) mostrar(+b.dataset.l); });
    $('#l-ant').addEventListener('click', function () { mostrar(actual - 1); });
    $('#l-sig').addEventListener('click', function () {
      if (actual === L.length - 1) { cambiarVista('estudio'); $('#estudio').scrollIntoView({ behavior: 'smooth' }); }
      else mostrar(actual + 1);
    });
    $('#l-tareas').addEventListener('click', function (e) { var b = e.target.closest('.marcar'); if (b) completar(+b.dataset.t); });
    document.querySelectorAll('.vista-tabs button').forEach(function (b) { b.addEventListener('click', function () { cambiarVista(b.dataset.vista); }); });
    $('#btn-reiniciar').addEventListener('click', function () {
      if (!window.confirm('¿Borrar tu progreso del curso? (Tu canción grabada no se borra)')) return;
      prog = { hechas: {} }; guardar(); mostrar(0);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') $('#celebra').hidden = true;
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.tagName === 'BUTTON' && e.code === 'Space') e.target.blur();
      MPK.estudio.teclaComputador(e);
      setTimeout(pintarSonido, 100);
    });
    document.addEventListener('pointerdown', function () { setTimeout(pintarSonido, 150); });
    setInterval(function () { revisar('cond'); pintarSonido(); }, 1000);

    mostrar(actual);
    if (navigator.requestMIDIAccess) conectarMidi();
  });
})(window.MPK);
