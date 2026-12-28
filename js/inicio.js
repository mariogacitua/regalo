/*
 * inicio.js — Página de inicio: el ícono del pie abre la nota (js/est/dedicatoria.js).
 */
(function () {
  'use strict';

  var d = (window.EST && window.EST.DEDICATORIA) || {};
  var boton = document.getElementById('ver-nota');
  var nota = document.getElementById('nota');
  if (!d.texto || !boton || !nota) return;

  var texto = document.getElementById('nota-texto');
  d.texto.split('**').forEach(function (trozo, i) {
    // los trozos impares van entre ** y **: negrita
    var nodo = document.createElement(i % 2 ? 'b' : 'span');
    nodo.textContent = trozo;
    texto.appendChild(nodo);
  });
  if (d.de) {
    var de = document.getElementById('nota-de');
    de.textContent = '— ' + d.de;
    de.hidden = false;
  }

  boton.hidden = false;
  boton.addEventListener('click', function () { nota.showModal(); });
  document.getElementById('cerrar-nota').addEventListener('click', function () { nota.close(); });
  // un clic en el fondo oscuro también la cierra
  nota.addEventListener('click', function (e) {
    var r = nota.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) nota.close();
  });
})();
