/*
 * inicio.js — Página de inicio: una caja de regalo que se abre con un clic.
 * Sin dependencias: CSS para la caja, canvas para el confeti, Web Audio para el sonidito.
 */
(function () {
  'use strict';

  var escena = document.querySelector('.escena');
  var regalo = document.getElementById('regalo');
  var tarjeta = document.getElementById('tarjeta');
  var canvas = document.getElementById('confeti');
  var ctx = canvas.getContext('2d');
  var abriendo = false;
  var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Dedicatoria (js/est/dedicatoria.js) ----------
  // Se escribe en la página recién al abrir el regalo, no antes.
  function ponerDedicatoria() {
    var d = (window.EST && window.EST.DEDICATORIA) || {};
    if (!d.texto) return;
    var texto = document.getElementById('ded-texto');
    texto.textContent = '';
    d.texto.split('**').forEach(function (trozo, i) {
      // los trozos impares van entre ** y **: negrita
      var nodo = document.createElement(i % 2 ? 'b' : 'span');
      nodo.textContent = trozo;
      texto.appendChild(nodo);
    });
    if (d.de) {
      var cite = document.getElementById('ded-de');
      cite.textContent = '— ' + d.de;
      cite.hidden = false;
    }
    document.getElementById('dedicatoria').hidden = false;
  }

  // ---------- Candado y cuenta regresiva (js/candado.js) ----------
  var invita = document.getElementById('invita');
  var cuenta = document.getElementById('cuenta');
  var reloj = null;

  function dos(n) { return (n < 10 ? '0' : '') + n; }

  function cerrar() {
    regalo.classList.add('cerrado');
    regalo.setAttribute('aria-disabled', 'true');
    regalo.setAttribute('aria-label', 'Regalo cerrado: todavía no se puede abrir');
    invita.textContent = 'Se abre el 24 de diciembre a las 23:59:59 (hora de Chile)';
    cuenta.hidden = false;
    pintarCuenta();
    reloj = setInterval(pintarCuenta, 200);
    document.addEventListener('visibilitychange', pintarCuenta);
  }

  function pintarCuenta() {
    if (!reloj && !window.CANDADO.cerrado()) return;
    var s = Math.ceil(window.CANDADO.falta() / 1000);
    if (s <= 0) { desbloquear(); return; }
    document.getElementById('c-horas').textContent = dos(Math.floor(s / 3600));
    document.getElementById('c-minutos').textContent = dos(Math.floor(s / 60) % 60);
    document.getElementById('c-segundos').textContent = dos(s % 60);
  }

  function desbloquear() {
    clearInterval(reloj);
    reloj = null;
    document.removeEventListener('visibilitychange', pintarCuenta);
    cuenta.hidden = true;
    regalo.classList.remove('cerrado', 'todavia-no');
    regalo.removeAttribute('aria-disabled');
    regalo.setAttribute('aria-label', 'Abrir el regalo');
    invita.textContent = '¡Llegó la hora! Haz clic para abrirlo';
  }

  function todaviaNo() {
    regalo.classList.remove('todavia-no');
    void regalo.offsetWidth;
    regalo.classList.add('todavia-no');
  }

  // ---------- Sonidito de apertura ----------
  function campanita() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ac = new AC();
      var notas = [523.25, 659.25, 783.99, 1046.5, 1318.5]; // Do mayor hacia arriba
      var t0 = ac.currentTime + 0.05;
      var salida = ac.createGain();
      salida.gain.value = 0.18;
      salida.connect(ac.destination);
      notas.forEach(function (f, i) {
        var o = ac.createOscillator();
        var g = ac.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        var t = t0 + i * 0.075;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(1, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
        o.connect(g); g.connect(salida);
        o.start(t); o.stop(t + 1);
      });
      setTimeout(function () { ac.close && ac.close(); }, 2000);
    } catch (e) { /* sin sonido, no pasa nada */ }
  }

  // ---------- Confeti ----------
  var piezas = [];
  var colores = ['#ff5a36', '#ffd84d', '#39c6ff', '#4ade80', '#ffffff', '#ff8fb1'];
  var animando = false;

  function ajustar() {
    var r = window.devicePixelRatio || 1;
    canvas.width = innerWidth * r;
    canvas.height = innerHeight * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
  }
  window.addEventListener('resize', ajustar);
  ajustar();

  function lanzar(x, y, n) {
    for (var i = 0; i < n; i++) {
      var ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
      var vel = 7 + Math.random() * 11;
      piezas.push({
        x: x, y: y,
        vx: Math.cos(ang) * vel,
        vy: Math.sin(ang) * vel,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.35,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 10,
        c: colores[(Math.random() * colores.length) | 0],
        circulo: Math.random() < 0.25,
        vida: 0
      });
    }
    if (!animando) { animando = true; requestAnimationFrame(cuadro); }
  }

  function cuadro() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (var i = piezas.length - 1; i >= 0; i--) {
      var p = piezas[i];
      p.vida++;
      p.vy += 0.28;          // gravedad
      p.vx *= 0.985;          // aire
      p.vy *= 0.985;
      p.x += p.vx + Math.sin(p.vida / 9) * 0.6;
      p.y += p.vy;
      p.rot += p.vr;
      if (p.y > innerHeight + 40) { piezas.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      if (p.circulo) {
        ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill();
      } else {
        // el "aleteo" del papel: escala vertical que oscila
        ctx.scale(1, Math.cos(p.vida / 6));
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    if (piezas.length) requestAnimationFrame(cuadro);
    else { animando = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  // ---------- Secuencia ----------
  function abrir() {
    if (window.CANDADO.cerrado()) { todaviaNo(); return; }
    if (abriendo) return;
    abriendo = true;
    regalo.setAttribute('aria-label', 'Abriendo el regalo');

    if (quieto) { mostrarTarjeta(); return; }

    regalo.classList.add('temblando');
    setTimeout(function () {
      regalo.classList.remove('temblando');
      regalo.classList.add('abierto');
      campanita();
      var r = regalo.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height * 0.4;
      lanzar(cx, cy, 160);
      setTimeout(function () { lanzar(cx - 120, cy, 60); lanzar(cx + 120, cy, 60); }, 250);
    }, 550);

    setTimeout(function () { escena.classList.add('revelado'); }, 1700);
    setTimeout(mostrarTarjeta, 2300);
  }

  function mostrarTarjeta() {
    ponerDedicatoria();
    document.title = 'MPK Studio · Un regalo para ti';
    escena.classList.add('final');
    tarjeta.hidden = false;
    var primera = tarjeta.querySelector('.opcion');
    if (primera) primera.focus({ preventScroll: true });
    if (!quieto) {
      setTimeout(function () { lanzar(innerWidth * 0.15, innerHeight, 50); lanzar(innerWidth * 0.85, innerHeight, 50); }, 300);
    }
  }

  function reiniciar() {
    abriendo = false;
    tarjeta.hidden = true;
    escena.classList.remove('final', 'revelado');
    regalo.classList.remove('abierto', 'temblando');
    regalo.setAttribute('aria-label', 'Abrir el regalo');
    // reinicia las animaciones de entrada
    regalo.style.animation = 'none';
    void regalo.offsetWidth;
    regalo.style.animation = '';
    regalo.focus({ preventScroll: true });
  }

  if (window.CANDADO.cerrado()) cerrar();
  regalo.addEventListener('click', abrir);
  document.getElementById('otra-vez').addEventListener('click', reiniciar);
})();
