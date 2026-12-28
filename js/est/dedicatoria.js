/*
 * est/dedicatoria.js
 * Mensaje personal que aparece en la bienvenida del estudio (la primera vez que se abre)
 * y en la nota que se abre desde el pie de la página de inicio (inicio.html).
 * Escribe aquí tu dedicatoria. Si "texto" queda vacío, no se muestra nada.
 * Cada línea de la lista es un párrafo. Lo que va entre ** y ** sale en negrita.
 */
window.EST = window.EST || {};
window.EST.DEDICATORIA = {
  texto: [
    'Para que empieces a darle vida a todas esas melodías que llevas dentro.',
    'Ojalá este sea el comienzo de muchas canciones, ideas y proyectos propios. No esperes a sentirte lista ni a tener todo perfecto. Solo empieza, experimenta, equivócate y disfruta el proceso.',
    'Porque si hay algo que merece la pena es dedicarle tiempo a eso que amas.',
    '**Que algún día pueda escuchar una canción y saber que nació de ti.**',
    'Te Amo. ❤️'
  ].join('\n\n'),
  de: 'Mario Gacitúa'
};
