/*
 * maqueta.js
 * Dibuja la maqueta del MPK Mini mk3 (HTML + CSS, sin imágenes)
 * y expone funciones para animarla:
 *   MPK.maqueta.crear(contenedor, alElegir)
 *   MPK.maqueta.pulsar(id, velocidad)   / soltar(id)
 *   MPK.maqueta.perilla(i, valor)       / joystick(eje, valor)
 *   MPK.maqueta.pantalla(linea1, linea2)
 *   MPK.maqueta.resaltar(id | [ids] | null)
 *   MPK.maqueta.seleccionar(id)
 *   MPK.maqueta.banco('A'|'B')          / encender(id, bool)
 *
 * La ubicación de los controles es una aproximación fiel al aparato real.
 */
window.MPK = window.MPK || {};

(function (MPK) {
  'use strict';

  var raiz = null;
  var alElegir = function () {};
  var timersPantalla = null;

  function el(tag, clase, attrs) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (attrs) for (var k in attrs) {
      if (k === 'texto') e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    return e;
  }

  function control(tag, clase, id, etiqueta) {
    var e = el(tag, 'ctl ' + clase, { 'data-id': id, tabindex: '0', role: 'button', 'aria-label': etiqueta || id });
    return e;
  }

  function boton(id, texto, sub) {
    var b = control('div', 'boton', id, texto);
    b.appendChild(el('span', 'boton-luz'));
    var t = el('span', 'boton-texto', { texto: texto });
    b.appendChild(t);
    if (sub) b.appendChild(el('span', 'boton-sub', { texto: sub }));
    return b;
  }

  function construir() {
    var cuerpo = el('div', 'mpk');

    // ---------- Borde superior (marca + entrada de pedal) ----------
    var borde = el('div', 'mpk-borde');
    borde.appendChild(el('span', 'marca', { texto: 'AKAI' }));
    borde.appendChild(el('span', 'modelo', { texto: 'MPK mini' }));
    var sus = control('div', 'jack', 'sustain', 'Entrada de sustain');
    sus.appendChild(el('span', 'jack-agujero'));
    sus.appendChild(el('span', 'jack-texto', { texto: 'SUSTAIN' }));
    borde.appendChild(sus);
    cuerpo.appendChild(borde);

    var arriba = el('div', 'mpk-arriba');

    // ---------- Zona izquierda: joystick + botones ----------
    var izq = el('div', 'zona zona-izq');
    var joy = control('div', 'joystick', 'joystick', 'Joystick');
    joy.appendChild(el('div', 'joy-cruz'));
    joy.appendChild(el('div', 'joy-bola'));
    izq.appendChild(joy);
    var gb = el('div', 'grid-botones');
    gb.appendChild(boton('arp', 'ARP', 'on/off'));
    gb.appendChild(boton('tap', 'TAP', 'tempo'));
    gb.appendChild(boton('octMenos', 'OCT −'));
    gb.appendChild(boton('octMas', 'OCT +'));
    izq.appendChild(gb);
    arriba.appendChild(izq);

    // ---------- Zona central: botones de pads + 8 pads ----------
    var cen = el('div', 'zona zona-pads');
    var fila = el('div', 'fila-botones');
    fila.appendChild(boton('noteRepeat', 'NOTE', 'repeat'));
    fila.appendChild(boton('fullLevel', 'FULL', 'level'));
    fila.appendChild(boton('bank', 'BANK', 'A / B'));
    fila.appendChild(boton('cc', 'CC'));
    fila.appendChild(boton('progChange', 'PROG', 'change'));
    cen.appendChild(fila);
    var pads = el('div', 'pads');
    // En el aparato los pads 5-8 van arriba y 1-4 abajo.
    [4, 5, 6, 7, 0, 1, 2, 3].forEach(function (i) {
      var p = control('div', 'pad', 'pad' + i, 'Pad ' + (i + 1));
      p.appendChild(el('span', 'pad-num', { texto: String(i + 1) }));
      pads.appendChild(p);
    });
    cen.appendChild(pads);
    arriba.appendChild(cen);

    // ---------- Zona derecha: pantalla + perillas ----------
    var der = el('div', 'zona zona-der');
    var cab = el('div', 'fila-pantalla');
    var pan = control('div', 'pantalla', 'pantalla', 'Pantalla');
    pan.appendChild(el('div', 'pantalla-l1', { texto: 'PGM 1  ·  MPK' }));
    pan.appendChild(el('div', 'pantalla-l2', { texto: 'mini mk3' }));
    cab.appendChild(pan);
    cab.appendChild(boton('progSelect', 'PROG', 'select'));
    der.appendChild(cab);
    var per = el('div', 'perillas');
    for (var k = 0; k < 8; k++) {
      var c = control('div', 'perilla', 'perilla' + k, 'Perilla ' + (k + 1));
      var cap = el('div', 'perilla-cap');
      cap.appendChild(el('div', 'perilla-marca'));
      c.appendChild(el('div', 'perilla-arco'));
      c.appendChild(cap);
      c.appendChild(el('span', 'perilla-num', { texto: 'K' + (k + 1) }));
      per.appendChild(c);
    }
    der.appendChild(per);
    arriba.appendChild(der);
    cuerpo.appendChild(arriba);

    // ---------- Teclado de 25 teclas ----------
    var tec = el('div', 'teclado');
    var blancasPatron = [0, 2, 4, 5, 7, 9, 11];
    var nb = 0;
    for (var t = 0; t < 25; t++) {
      var semi = t % 12;
      var negra = blancasPatron.indexOf(semi) < 0;
      var tk = control('div', 'tecla ' + (negra ? 'negra' : 'blanca'), 'tecla' + t, 'Tecla ' + (t + 1));
      if (negra) {
        // se posiciona sobre la unión entre dos blancas
        tk.style.left = 'calc(' + nb + ' * var(--ancho-blanca) - var(--ancho-negra) / 2)';
      } else {
        tk.style.left = 'calc(' + nb + ' * var(--ancho-blanca))';
        if (semi === 0) tk.appendChild(el('span', 'tecla-do', { texto: 'C' }));
        nb++;
      }
      tec.appendChild(tk);
    }
    cuerpo.appendChild(tec);
    return cuerpo;
  }

  function nodo(id) { return raiz && raiz.querySelector('[data-id="' + id + '"]'); }

  function ajustarEscala() {
    if (!raiz) return;
    var cont = raiz.parentElement;
    var ancho = cont.clientWidth;
    var escala = Math.min(1, ancho / 1040);
    raiz.style.transform = 'scale(' + escala + ')';
    cont.style.height = (raiz.offsetHeight * escala) + 'px';
  }

  MPK.maqueta = {
    crear: function (contenedor, fnElegir) {
      alElegir = fnElegir || alElegir;
      raiz = construir();
      contenedor.appendChild(raiz);
      raiz.addEventListener('pointerdown', function (e) {
        var c = e.target.closest('.ctl');
        if (c) alElegir(c.getAttribute('data-id'), 'down', e);
      });
      raiz.addEventListener('pointerup', function (e) {
        var c = e.target.closest('.ctl');
        if (c) alElegir(c.getAttribute('data-id'), 'up', e);
      });
      raiz.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var c = e.target.closest('.ctl');
        if (c) { e.preventDefault(); alElegir(c.getAttribute('data-id'), 'down', e); }
      });
      window.addEventListener('resize', ajustarEscala);
      ajustarEscala();
      setTimeout(ajustarEscala, 50);
    },

    pulsar: function (id, vel) {
      var n = nodo(id); if (!n) return;
      n.classList.add('activo');
      n.style.setProperty('--vel', ((vel == null ? 100 : vel) / 127).toFixed(2));
    },
    soltar: function (id) { var n = nodo(id); if (n) n.classList.remove('activo'); },
    destello: function (id, vel) {
      MPK.maqueta.pulsar(id, vel);
      setTimeout(function () { MPK.maqueta.soltar(id); }, 160);
    },

    perilla: function (i, valor) {
      var n = nodo('perilla' + i); if (!n) return;
      var ang = -135 + (valor / 127) * 270;
      n.style.setProperty('--ang', ang + 'deg');
      n.style.setProperty('--pct', (valor / 127 * 75).toFixed(1) + '%');
      n.classList.add('activo');
      clearTimeout(n._t);
      n._t = setTimeout(function () { n.classList.remove('activo'); }, 400);
    },

    joystick: function (eje, valor) {
      var n = nodo('joystick'); if (!n) return;
      if (eje === 'x') n.style.setProperty('--jx', (valor / 8192 * 34).toFixed(1) + 'px');
      else n.style.setProperty('--jy', (-valor / 127 * 34).toFixed(1) + 'px');
      var centrado = (eje === 'x' ? valor === 0 : valor === 0);
      n.classList.toggle('activo', !centrado);
    },

    pantalla: function (l1, l2) {
      if (!raiz) return;
      raiz.querySelector('.pantalla-l1').textContent = l1;
      raiz.querySelector('.pantalla-l2').textContent = l2 || '';
      clearTimeout(timersPantalla);
      timersPantalla = setTimeout(function () {
        raiz.querySelector('.pantalla-l1').textContent = 'PGM 1  ·  MPK';
        raiz.querySelector('.pantalla-l2').textContent = 'mini mk3';
      }, 2500);
    },

    banco: function (b) {
      if (!raiz) return;
      raiz.classList.toggle('banco-b', b === 'B');
      MPK.maqueta.encender('bank', b === 'B');
    },

    encender: function (id, on) { var n = nodo(id); if (n) n.classList.toggle('encendido', !!on); },

    resaltar: function (ids) {
      if (!raiz) return;
      raiz.querySelectorAll('.resaltado').forEach(function (n) { n.classList.remove('resaltado'); });
      if (!ids) return;
      [].concat(ids).forEach(function (id) {
        if (id === 'teclado') raiz.querySelectorAll('.tecla').forEach(function (n) { n.classList.add('resaltado'); });
        else if (id === 'pads') raiz.querySelectorAll('.pad').forEach(function (n) { n.classList.add('resaltado'); });
        else if (id === 'perillas') raiz.querySelectorAll('.perilla').forEach(function (n) { n.classList.add('resaltado'); });
        else { var n = nodo(id); if (n) n.classList.add('resaltado'); }
      });
    },

    seleccionar: function (id) {
      if (!raiz) return;
      raiz.querySelectorAll('.seleccionado').forEach(function (n) { n.classList.remove('seleccionado'); });
      var n = id && nodo(id); if (n) n.classList.add('seleccionado');
    },

    marcarAprendiendo: function (id) {
      if (!raiz) return;
      raiz.querySelectorAll('.aprendiendo').forEach(function (n) { n.classList.remove('aprendiendo'); });
      var n = id && nodo(id); if (n) n.classList.add('aprendiendo');
    },

    ajustarEscala: ajustarEscala
  };
})(window.MPK);
