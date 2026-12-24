/*
 * candado.js — El regalo no se abre antes de la hora.
 * La hora es un instante fijo (hora de Chile): no depende de la zona horaria del computador.
 * Curso, Estudio y Guía cargan este archivo en el <head>; antes de la hora llevan a inicio.html.
 */
(function () {
  'use strict';

  var ABRE = Date.parse('2026-12-24T23:59:59-03:00');
  var CLAVE = 'mpk-studio.ensayo';
  var ensayo = false;

  // El ensayo dura lo que dure la pestaña y se borra de la dirección.
  try { ensayo = sessionStorage.getItem(CLAVE) === '1'; } catch (e) { /* sin almacenamiento */ }
  if (/[?&]ensayo=soundcheck(&|$)/.test(location.search)) {
    ensayo = true;
    try { sessionStorage.setItem(CLAVE, '1'); } catch (e) { /* sigue solo en esta página */ }
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* file:// */ }
  }

  function falta() { return ensayo ? 0 : Math.max(0, ABRE - Date.now()); }

  window.CANDADO = {
    falta: falta,
    cerrado: function () { return falta() > 0; }
  };

  var esInicio = document.documentElement.hasAttribute('data-regalo');
  if (!esInicio && falta() > 0) {
    location.replace('inicio.html');
    // <plaintext> se traga el resto del documento: la página no se dibuja ni corre sus scripts.
    document.write('<plaintext style="display:none">');
  }
})();
