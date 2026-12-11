/*
 * app.js
 * Une todo: MIDI -> mapeo -> maqueta / ficha / recorrido / monitor / sonido.
 */
window.MPK = window.MPK || {};

(function (MPK) {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var modo = 'explorar';          // 'explorar' | 'recorrido'
  var seleccionado = null;
  var aprendiendo = null;         // id del control que espera MIDI para aprenderse
  var esperandoClicAprender = false;
  var bancoActual = 'A';
  var paso = 0, memPaso = {}, pasoHecho = false;
  var ultimoIdFicha = null;

  // ---------------- Fichas ----------------
  function ficha(id) {
    var m;
    if ((m = /^perilla(\d)$/.exec(id))) return MPK.fichaPerilla(+m[1], MPK.MAPEO_FABRICA.perillasCC[+m[1]]);
    if ((m = /^pad(\d)$/.exec(id))) return MPK.fichaPad(+m[1]);
    if ((m = /^tecla(\d+)$/.exec(id))) return MPK.fichaTecla(+m[1], MPK.mapeo.notaDeTecla(+m[1]));
    return MPK.CONTROLES[id] || null;
  }

  function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }

  function mostrarFicha(id) {
    var f = ficha(id);
    if (!f) return;
    seleccionado = id;
    ultimoIdFicha = id;
    MPK.maqueta.seleccionar(id);
    $('#ficha').innerHTML =
      '<span class="etiqueta">' + esc(f.grupo) + '</span>' +
      '<h2>' + esc(f.nombre) + '</h2>' +
      '<p class="que">' + esc(f.que) + '</p>' +
      '<div class="bloque"><h3>Qué envía por MIDI</h3><p>' + esc(f.midi) + '</p></div>' +
      '<div class="bloque"><h3>Qué puedes hacer</h3><ul>' +
        f.acciones.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="bloque techno"><h3>En techno</h3><p>' + esc(f.techno) + '</p></div>' +
      '<div class="valor-vivo" id="valor-vivo"></div>';
  }

  function valorVivo(texto) {
    var v = document.getElementById('valor-vivo');
    if (v) v.textContent = texto;
  }

  // ---------------- Recorrido ----------------
  function mostrarPaso() {
    var p = MPK.RECORRIDO[paso];
    memPaso = {}; pasoHecho = false;
    MPK.maqueta.resaltar(p.resaltar);
    $('#rec-num').textContent = 'Paso ' + (paso + 1) + ' de ' + MPK.RECORRIDO.length;
    $('#rec-titulo').textContent = p.titulo;
    $('#rec-texto').textContent = p.texto;
    $('#rec-estado').className = 'rec-estado' + (p.verificar ? ' esperando' : '');
    $('#rec-estado').textContent = p.verificar ? 'Esperando que lo hagas en tu MPK…' : '';
    $('#rec-ant').disabled = paso === 0;
    $('#rec-sig').textContent = paso === MPK.RECORRIDO.length - 1 ? 'Terminar' : 'Siguiente';
    $('#rec-barra').style.width = ((paso + 1) / MPK.RECORRIDO.length * 100) + '%';
    if (p.ficha) mostrarFicha(p.ficha);
  }

  function irPaso(n) {
    if (n >= MPK.RECORRIDO.length) { cambiarModo('explorar'); return; }
    paso = Math.max(0, n);
    mostrarPaso();
  }

  function verificarPaso(ev, r) {
    var p = MPK.RECORRIDO[paso];
    if (modo !== 'recorrido' || !p.verificar || pasoHecho || ev.simulado) return;
    if (p.verificar(ev, r, memPaso)) {
      pasoHecho = true;
      $('#rec-estado').className = 'rec-estado ok';
      $('#rec-estado').textContent = '✓ ¡Bien hecho!';
      setTimeout(function () { if (pasoHecho) irPaso(paso + 1); }, 1300);
    }
  }

  function cambiarModo(m) {
    modo = m;
    document.body.setAttribute('data-modo', m);
    $('#tab-explorar').setAttribute('aria-selected', m === 'explorar');
    $('#tab-recorrido').setAttribute('aria-selected', m === 'recorrido');
    if (m === 'recorrido') irPaso(0);
    else MPK.maqueta.resaltar(null);
  }

  // ---------------- Monitor MIDI ----------------
  function describir(ev, r) {
    var base = 'Canal ' + ev.canal + ' · ';
    switch (ev.tipo) {
      case 'noteon': return base + 'Nota ON ' + ev.nota + ' (' + MPK.nombreNota(ev.nota) + ') vel ' + ev.velocidad;
      case 'noteoff': return base + 'Nota OFF ' + ev.nota;
      case 'cc': return base + 'CC ' + ev.cc + ' = ' + ev.valor;
      case 'pitchbend': return base + 'Pitch Bend ' + ev.valor;
      case 'program': return base + 'Program Change ' + (ev.valor + 1);
      case 'aftertouch': return base + 'Aftertouch ' + ev.valor;
    }
    return base + ev.tipo;
  }

  function registrar(ev, r) {
    if (ev.tipo === 'aftertouch' && !$('#ver-at').checked) return;
    var li = document.createElement('li');
    var f = r ? ficha(r.id) : null;
    li.innerHTML = '<span class="log-msg">' + esc(describir(ev, r)) + '</span>' +
      '<span class="log-ctl">' + esc(f ? f.nombre : 'sin asignar') + (ev.simulado ? ' · clic' : '') + '</span>';
    if (!r) li.className = 'sin';
    var log = $('#log');
    log.insertBefore(li, log.firstChild);
    while (log.children.length > 60) log.removeChild(log.lastChild);
  }

  // ---------------- Evento MIDI central ----------------
  function alMidi(ev) {
    // Modo aprender: el primer mensaje real se asigna al control elegido
    if (aprendiendo && !ev.simulado && (ev.tipo === 'noteon' || ev.tipo === 'cc' || ev.tipo === 'pitchbend')) {
      var firma = MPK.mapeo.aprender(ev, aprendiendo);
      aviso('Aprendido: ' + ficha(aprendiendo).nombre + ' ← ' + describir(ev));
      terminarAprender();
      actualizarAprendidos();
      return;
    }

    var r = MPK.mapeo.resolver(ev);
    registrar(ev, r);
    if (!r) { verificarPaso(ev, r); return; }

    switch (r.tipoControl) {
      case 'tecla':
        if (ev.tipo === 'noteon') {
          MPK.maqueta.pulsar(r.id, ev.velocidad);
          MPK.sonido.nota(ev.nota, ev.velocidad);
          MPK.maqueta.pantalla('NOTA ' + ev.nota, MPK.nombreNota(ev.nota) + '  v' + ev.velocidad);
          valorSiSel(r.id, 'Nota ' + ev.nota + ' · velocidad ' + ev.velocidad);
        } else {
          MPK.maqueta.soltar(r.id);
          MPK.sonido.soltarNota(ev.nota);
        }
        var oct = MPK.mapeo.octava();
        MPK.maqueta.encender('octMas', oct > 0);
        MPK.maqueta.encender('octMenos', oct < 0);
        $('#octava').textContent = (oct > 0 ? '+' : '') + oct;
        break;
      case 'pad':
        if (r.banco !== '?' && r.banco !== bancoActual) { bancoActual = r.banco; MPK.maqueta.banco(r.banco); }
        if (ev.tipo === 'noteon') {
          MPK.maqueta.pulsar(r.id, ev.velocidad);
          MPK.sonido.pad(r.indice, ev.velocidad);
          MPK.maqueta.encender('fullLevel', ev.velocidad === 127 && !ev.simulado);
          MPK.maqueta.pantalla('PAD ' + (r.indice + 1) + ' · ' + bancoActual, 'NOTA ' + ev.nota + '  v' + ev.velocidad);
          valorSiSel(r.id, 'Banco ' + bancoActual + ' · nota ' + ev.nota + ' · velocidad ' + ev.velocidad);
        } else MPK.maqueta.soltar(r.id);
        break;
      case 'perilla':
        MPK.maqueta.perilla(r.indice, r.valor);
        MPK.sonido.perilla(r.indice, r.valor);
        MPK.maqueta.pantalla('K' + (r.indice + 1) + '  CC ' + ev.cc, String(r.valor));
        valorSiSel(r.id, 'Valor ' + r.valor + ' de 127');
        break;
      case 'joystick':
        MPK.maqueta.joystick(r.eje, r.valor);
        if (r.eje === 'x') { MPK.sonido.pitch(r.valor); MPK.maqueta.pantalla('PITCH', String(r.valor)); }
        else MPK.maqueta.pantalla('MOD  CC ' + ev.cc, String(r.valor));
        valorSiSel(r.id, r.eje === 'x' ? 'Pitch Bend ' + r.valor : 'Modulación ' + r.valor);
        break;
      case 'sustain':
        if (r.valor >= 64) MPK.maqueta.pulsar('sustain'); else MPK.maqueta.soltar('sustain');
        break;
      case 'programa':
        MPK.maqueta.destello('progChange');
        MPK.maqueta.pantalla('PROG CHANGE', String(r.valor + 1));
        break;
    }

    // En modo explorar, la ficha sigue al control que tocas en el MPK real
    if (modo === 'explorar' && !ev.simulado && $('#seguir').checked && r.id !== ultimoIdFicha &&
        (ev.tipo === 'noteon' || ev.tipo === 'cc' || ev.tipo === 'pitchbend')) {
      mostrarFicha(r.id);
    }
    verificarPaso(ev, r);
  }

  function valorSiSel(id, txt) { if (seleccionado === id) valorVivo(txt); }

  // ---------------- Clic en la maqueta ----------------
  function alElegir(id, fase) {
    if (fase === 'down' && esperandoClicAprender) {
      if (!MPK.mapeo.aprendible(id)) { aviso('Ese control no envía MIDI, no se puede aprender. Elige una perilla, pad, tecla o el joystick.'); return; }
      esperandoClicAprender = false;
      aprendiendo = id;
      MPK.maqueta.marcarAprendiendo(id);
      aviso('Ahora mueve o toca en tu MPK el control que corresponde a "' + ficha(id).nombre + '".', true);
      return;
    }
    var m, F = MPK.MAPEO_FABRICA;
    if (fase === 'down') mostrarFicha(id);
    // Pads y teclas suenan también con el mouse (eventos simulados)
    if ((m = /^tecla(\d+)$/.exec(id))) {
      var n = MPK.mapeo.notaDeTecla(+m[1]);
      MPK.midi.simular(fase === 'down'
        ? { tipo: 'noteon', canal: F.canalTeclas, nota: n, velocidad: 100 }
        : { tipo: 'noteoff', canal: F.canalTeclas, nota: n, velocidad: 0 });
    } else if ((m = /^pad(\d)$/.exec(id))) {
      var lista = bancoActual === 'B' ? F.padsBancoB : F.padsBancoA;
      MPK.midi.simular(fase === 'down'
        ? { tipo: 'noteon', canal: F.canalPads, nota: lista[+m[1]], velocidad: 100 }
        : { tipo: 'noteoff', canal: F.canalPads, nota: lista[+m[1]], velocidad: 0 });
    } else if (fase === 'down' && !/^perilla|joystick/.test(id)) {
      MPK.maqueta.destello(id);
    }
  }

  // ---------------- Aprender MIDI ----------------
  function iniciarAprender() {
    if (aprendiendo || esperandoClicAprender) { terminarAprender(); aviso(''); return; }
    esperandoClicAprender = true;
    document.body.classList.add('aprendiendo');
    $('#btn-aprender').textContent = 'Cancelar aprender';
    aviso('Haz clic en la maqueta sobre el control que quieres asignar.', true);
  }
  function terminarAprender() {
    aprendiendo = null; esperandoClicAprender = false;
    document.body.classList.remove('aprendiendo');
    MPK.maqueta.marcarAprendiendo(null);
    $('#btn-aprender').textContent = 'Aprender MIDI';
  }
  function actualizarAprendidos() {
    var n = MPK.mapeo.cantidadAprendida();
    $('#btn-olvidar').hidden = n === 0;
    $('#btn-olvidar').textContent = 'Borrar ' + n + ' asignación' + (n === 1 ? '' : 'es');
  }

  var tAviso;
  function aviso(txt, fijo) {
    var a = $('#aviso');
    a.textContent = txt; a.hidden = !txt;
    clearTimeout(tAviso);
    if (txt && !fijo) tAviso = setTimeout(function () { a.hidden = true; }, 5000);
  }

  // ---------------- Estado MIDI ----------------
  function pintarEstado(e) {
    var pill = $('#estado-midi'), sel = $('#entrada');
    if (!e.soportado) {
      var safari = /^((?!chrome|android|crios|edg).)*safari/i.test(navigator.userAgent);
      pill.className = 'pill error';
      pill.textContent = safari ? 'Safari no soporta MIDI' : 'Navegador sin Web MIDI';
      $('#ayuda-midi').hidden = false;
      return;
    }
    if (!e.conectado) { pill.className = 'pill'; pill.textContent = 'MIDI sin permiso'; return; }
    if (!e.entradas.length) {
      pill.className = 'pill aviso'; pill.textContent = 'Sin dispositivos MIDI';
    } else {
      var mpk = e.activas.some(function (n) { return /mpk/i.test(n); });
      pill.className = 'pill ' + (mpk ? 'ok' : 'aviso');
      pill.textContent = mpk ? 'MPK conectado' : 'Escuchando: ' + e.activas.join(', ');
    }
    $('#btn-midi').hidden = true;
    var actual = sel.value || 'auto';
    sel.innerHTML = '<option value="auto">Automático (MPK)</option><option value="todas">Todas las entradas</option>' +
      e.entradas.map(function (i) { return '<option value="' + esc(i.id) + '">' + esc(i.nombre) + '</option>'; }).join('');
    sel.value = e.elegida || actual;
    sel.hidden = e.entradas.length === 0;
  }

  function conectarMidi() {
    MPK.midi.iniciar().catch(function (err) {
      if (err && err.message === 'sin-soporte') return;
      $('#estado-midi').className = 'pill error';
      $('#estado-midi').textContent = 'Permiso MIDI denegado';
      aviso('El navegador no dio acceso MIDI. Haz clic en el candado de la barra de direcciones y permite "Dispositivos MIDI".');
    });
  }

  // ---------------- Inicio ----------------
  document.addEventListener('DOMContentLoaded', function () {
    MPK.maqueta.crear($('#maqueta'), alElegir);
    MPK.midi.on(alMidi);
    MPK.midi.onEstado(pintarEstado);
    pintarEstado(MPK.midi.estado());

    $('#btn-midi').addEventListener('click', conectarMidi);
    $('#entrada').addEventListener('change', function (e) { MPK.midi.elegirEntrada(e.target.value); });
    $('#sonido').addEventListener('change', function (e) { MPK.sonido.activar(e.target.checked); });
    $('#btn-aprender').addEventListener('click', iniciarAprender);
    $('#btn-olvidar').addEventListener('click', function () { MPK.mapeo.olvidarTodo(); actualizarAprendidos(); aviso('Volviste al mapeo de fábrica.'); });
    $('#tab-explorar').addEventListener('click', function () { cambiarModo('explorar'); });
    $('#tab-recorrido').addEventListener('click', function () { cambiarModo('recorrido'); });
    $('#rec-ant').addEventListener('click', function () { irPaso(paso - 1); });
    $('#rec-sig').addEventListener('click', function () { irPaso(paso + 1); });
    $('#btn-limpiar').addEventListener('click', function () { $('#log').innerHTML = ''; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { terminarAprender(); aviso(''); } });

    actualizarAprendidos();
    mostrarFicha('pad0');
    cambiarModo('explorar');
    // Si el navegador ya tenía permiso, conecta sin pedir clic
    if (navigator.requestMIDIAccess) conectarMidi();
  });
})(window.MPK);
