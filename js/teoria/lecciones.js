/*
 * teoria/lecciones.js
 * Contenido del curso "Teoría para hacer música electrónica".
 *
 * Todas las lecciones tienen los mismos 4 pasos, siempre en el mismo orden:
 *   escucha  { p, ops: [{ e: etiqueta, n: qué notar, s: escena }] }
 *   toca     { p, tipo: 'pasos' | 'perillas' | 'teclado' | 'capas' | 'linea', ... , bien: texto al lograrlo }
 *            opcionales: numeros: true (cuenta 1 2 3 4), grilla: [[pista, nombre]] (muestra el patrón)
 *   adivina  { q, s: escena  o  suenan: [{ e, s }], ops: [textos], ok: índice, por: explicación }
 *   lleva    { frase, palabras: [[término, definición]], estudio: dónde se usa en el Estudio }
 *
 * Reglas para escribir: una idea por lección y máximo 35 palabras por pantalla.
 * El "id" guarda el progreso: no lo cambies aunque cambies el título.
 * El formato de las escenas está explicado en audio.js. Notas MIDI: 60 = Do central, 57 = La.
 */
window.TEO = window.TEO || {};

(function (T) {
  'use strict';

  // ---------- Piezas que se repiten ----------
  var KICK = 'x...x...x...x...', CLAP = '....x.......x...', OFF = '..x...x...x...x.', H8 = 'x.x.x.x.x.x.x.x.', H16 = 'xoxoxoxoxoxoxoxo';
  var CLIC = 'X...x...x...x...';
  function m() {                       // mezcla objetos: m({..}, {..})
    var r = {}; for (var i = 0; i < arguments.length; i++) for (var k in arguments[i]) r[k] = arguments[i][k]; return r;
  }
  function esc(p, op) { return m({ bpm: 124, compases: 1, p: p }, op || {}); }
  // repite una nota en los pasos pedidos
  function notas(pasos, nota, dur, v) { return pasos.map(function (i) { return [i, nota, dur, v]; }); }
  function mueve(lista, pasos, tono) {
    return lista.map(function (x) { return [x[0] + pasos, [].concat(x[1]).map(function (n) { return n + (tono || 0); }), x[2], x[3]]; });
  }
  function porCompas(raices, fn) { return raices.reduce(function (a, r, i) { return a.concat(mueve(fn(r), i * 16)); }, []); }

  // Acordes en una zona cómoda del teclado
  var Am = [57, 60, 64], F = [53, 57, 60], C = [55, 60, 64], G = [55, 59, 62], A_ = [57, 61, 64];
  var bajoOff = function (n) { return notas([2, 6, 10, 14], n, 1.6); };
  var BAJO4 = porCompas([33, 29, 36, 31], bajoOff);
  function colchon(lista) { return lista.map(function (a, i) { return [i * 16, a, 15.5, 0.8]; }); }
  function stabs(lista) { return lista.reduce(function (r, a, i) { return r.concat([[i * 16 + 2, a, 1.2], [i * 16 + 7, a, 1], [i * 16 + 10, a, 1.2]]); }, []); }
  var PROG = [Am, F, C, G];
  var RIFF = [[0, 69, 1.5], [3, 72, 1.5], [6, 76, 1.5], [10, 74, 1.5], [12, 72, 2]];
  var MEL4 = RIFF.concat(mueve(RIFF, 16), mueve(RIFF, 32), [[48, 71, 1.5], [51, 74, 1.5], [54, 79, 1.5], [58, 76, 1.5], [60, 74, 3]]);
  var TODO = { kick: KICK, clap: CLAP, hatA: OFF, hat: H16, bajo: BAJO4, acordes: stabs(PROG), melodia: MEL4 };
  var FX_TODO = { 'vol.hat': 0.45, 'vol.hatA': 0.7, 'vol.acordes': 0.8, 'vol.melodia': 0.6, 'rev.acordes': 0.2, 'eco.melodia': 0.35, duck: 0.5 };
  function pocas(ks) { var r = {}; ks.forEach(function (k) { r[k] = TODO[k]; }); return r; }
  function labFijo(nota) { return [[0, nota, 6], [8, nota, 6]]; }

  function pct(x) { return Math.round(x * 100) + '%'; }
  function bpm(x) { return Math.round(x) + ' BPM'; }

  // Palabras que se pueden tocar en cualquier texto: explican y suenan solas.
  T.VOCES = [
    { p: ['kicks', 'kick'], n: 'Kick', d: 'El golpe grueso: "tum".', s: esc({ kick: KICK }) },
    { p: ['claps', 'clap'], n: 'Clap', d: 'El aplauso: "pa".', s: esc({ clap: CLAP }) },
    { p: ['hat abierto'], n: 'Hat abierto', d: 'Platillo pequeño que queda sonando: "tsss".', s: esc({ hatA: OFF }) },
    { p: ['hats', 'hat'], n: 'Hat', d: 'Platillo pequeño y brillante: "ts".', s: esc({ hat: H8 }) },
    { p: ['bajos', 'bajo'], n: 'Bajo', d: 'Lo profundo que cambia de nota.', s: esc({ bajo: BAJO4 }, { compases: 4 }) },
    { p: ['acordes', 'acorde'], n: 'Acorde', d: 'Varias notas a la vez.', s: esc({ acordes: colchon(PROG) }, { compases: 4 }) },
    { p: ['melodías', 'melodía'], n: 'Melodía', d: 'Notas una tras otra: lo que tarareas.', s: esc({ melodia: MEL4 }, { compases: 4 }) },
    { p: ['compases', 'compás'], n: 'Compás', d: 'Un grupo de 4 golpes. El clic más agudo marca el primero.', s: esc({ clic: CLIC }) },
    { p: ['madera'], n: 'Madera', d: 'Un golpecito seco: "toc".', s: esc({ rim: '...x..x....x..x.' }) }
  ];

  T.MODULOS = [
    // ======================================================== 1: desde cero, los sonidos
    {
      id: 'sonidos', n: 'Conoce los sonidos', d: 'Quién es quién en una canción', c: '#5fd6c3',
      l: [
        {
          id: 'kick', t: 'El kick: el "tum"',
          escucha: { p: 'El kick es el golpe grueso que sientes en el pecho cuando una fiesta suena fuerte. También se llama bombo.', ops: [
            { e: 'Solo', n: 'Tum, tum, tum, tum. Siempre el mismo golpe.', s: esc({ kick: KICK }) },
            { e: 'Con más sonidos', n: 'Sigue ahí, debajo de todo. Marca el paso.', s: { bpm: 124, compases: 4, p: TODO, fx: FX_TODO } }] },
          toca: { p: 'Toca el kick 8 veces. No tiene que quedar perfecto: solo conoce el sonido.', tipo: 'golpes', pads: [['kick', 'Kick', 'tum']], veces: 8, bien: 'Ese es el kick. Lo vas a encontrar en casi toda la música electrónica.' },
          adivina: { q: '¿En cuál de los dos suena el "tum" del kick?', suenan: [{ e: 'A', s: esc({ hatA: OFF, hat: H8 }) }, { e: 'B', s: esc({ kick: KICK, hatA: OFF }) }], ops: ['A', 'B'], ok: 1, por: 'En B está el golpe grueso. En A solo hay sonidos finitos.' },
          lleva: { frase: 'El kick es el "tum" grueso que marca el paso.', palabras: [['Kick', 'El golpe grueso que marca el paso. También: bombo.'], ['¿Kick y beat son lo mismo?', 'No. El kick es un sonido. Beat es el ritmo completo, o cada golpe del pulso.']], estudio: 'En el MPK, el kick es el pad 1: abajo a la izquierda.' }
        },
        {
          id: 'clap-hat', t: 'Clap y hat: "pa" y "tss"',
          escucha: { p: 'El clap imita un aplauso. El hat es un platillo pequeño y brillante. Junto con el kick arman la batería.', ops: [
            { e: 'Clap', n: 'Pa. Un aplauso seco.', s: esc({ clap: CLAP }) },
            { e: 'Hat cerrado', n: 'Ts, ts, ts. Cortito.', s: esc({ hat: H8 }) },
            { e: 'Hat abierto', n: 'Tsss. El mismo platillo, pero queda sonando.', s: esc({ hatA: OFF }) },
            { e: 'Los tres y el kick', n: 'Esto es una batería completa.', s: esc({ kick: KICK, clap: CLAP, hat: H8, hatA: OFF }) }] },
          toca: { p: 'Toca cada uno 3 veces y fíjate en qué se diferencian.', tipo: 'golpes', pads: [['kick', 'Kick', 'tum'], ['clap', 'Clap', 'pa'], ['hat', 'Hat cerrado', 'ts'], ['hatA', 'Hat abierto', 'tsss']], veces: 3, bien: 'Ya conoces los cuatro golpes principales.' },
          adivina: { q: 'Además del "tum" del kick, ¿qué otro sonido escuchas?', s: esc({ kick: KICK, clap: CLAP }), ops: ['Clap: "pa"', 'Hat: "tss"'], ok: 0, por: 'Tum, pa, tum, pa: es el clap.' },
          lleva: { frase: 'Kick hace "tum", clap hace "pa" y hat hace "tss".', palabras: [['Clap', 'Sonido de aplauso.'], ['Hat', 'Platillo pequeño y brillante. Cerrado es corto; abierto queda sonando.'], ['Batería', 'El grupo de golpes: kick, clap, hat y otros.']], estudio: 'En el MPK: pad 2 es clap, pad 3 hat cerrado y pad 4 hat abierto.' }
        },
        {
          id: 'que-es-bajo', t: 'El bajo: lo profundo que cambia de nota',
          escucha: { p: 'El bajo es fácil de confundir con el kick, porque los dos son profundos. La pista: el kick es un golpe siempre igual; el bajo cambia de nota.', ops: [
            { e: 'Solo el kick', n: 'Tum, tum. Siempre igual.', s: esc({ kick: KICK }) },
            { e: 'Solo el bajo', n: 'Sube y baja. Lo podrías tararear.', s: esc({ bajo: BAJO4 }, { compases: 4 }) },
            { e: 'Los dos juntos', n: 'El kick golpea y el bajo le contesta.', s: esc({ kick: KICK, bajo: BAJO4 }, { compases: 4 }) }] },
          toca: { p: 'Toca 6 teclas y escucha cómo el bajo cambia de nota. Cualquiera sirve.', tipo: 'teclado', inst: 'bajo', octava: -24, marca: [], meta: { cuenta: 6, de: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }, bien: 'Profundo, pero con notas: eso es un bajo.' },
          adivina: { q: '¿Qué está sonando?', s: esc({ bajo: porCompas([33, 36, 31, 28], bajoOff) }, { compases: 4 }), ops: ['El kick: un golpe siempre igual', 'El bajo: va cambiando de nota'], ok: 1, por: 'Es profundo, pero las notas cambian. Entonces es el bajo.' },
          lleva: { frase: 'El kick golpea siempre igual. El bajo es profundo, pero cambia de nota.', palabras: [['Bajo', 'La parte profunda que cambia de nota. Se siente más de lo que se escucha.'], ['Grave', 'Profundo, como un trueno. Lo contrario es agudo, como un silbido.']], estudio: 'En parlantes de celular casi no se escucha: usa audífonos.' }
        },
        {
          id: 'que-es-melodia', t: 'Acordes y melodía',
          escucha: { p: 'Los acordes son varias notas a la vez: el fondo que da el ánimo. La melodía son notas de a una: lo que después tarareas.', ops: [
            { e: 'Solo acordes', n: 'Varias notas juntas, como una alfombra.', s: esc({ acordes: colchon(PROG) }, { compases: 4 }) },
            { e: 'Solo melodía', n: 'Una nota después de otra.', s: esc({ melodia: MEL4 }, { compases: 4 }) },
            { e: 'Las dos juntas', n: 'La melodía va adelante y los acordes la acompañan.', s: esc({ acordes: colchon(PROG), melodia: MEL4 }, { compases: 4 }) }] },
          toca: { p: 'Pon los acordes de fondo y toca 6 notas encima, de a una. Las teclas de color combinan entre sí.', tipo: 'teclado', inst: 'melodia', marca: [9, 0, 2, 4, 7], boton: 'Poner los acordes', s: esc({ acordes: colchon([Am, F, C, G]) }, { compases: 4 }), meta: { cuenta: 6, de: [9, 0, 2, 4, 7] }, bien: 'Acabas de tocar una melodía sobre acordes.' },
          adivina: { q: '¿Qué está sonando?', s: esc({ acordes: colchon([Am, C, G, F]) }, { compases: 4 }), ops: ['Acordes: varias notas a la vez', 'Melodía: una nota tras otra'], ok: 0, por: 'Son varias notas juntas que quedan sonando.' },
          lleva: { frase: 'Acordes: notas juntas, de fondo. Melodía: notas de a una, lo que tarareas.', palabras: [['Melodía', 'Notas una tras otra. Lo que uno canta o silba.']], estudio: 'En el Estudio, cada uno de estos sonidos va en su propia fila, llamada pista.' }
        },
        {
          id: 'todo-junto', t: 'Reconocerlos en una canción',
          escucha: { p: 'Una canción es la suma de estos sonidos. Escucha cómo entran de a uno. Intenta seguir solo al nuevo.', ops: [
            { e: 'Batería', n: 'Kick, clap y hat.', s: esc({ kick: KICK, clap: CLAP, hatA: OFF }) },
            { e: '+ Bajo', n: 'Aparece lo profundo que cambia de nota.', s: esc({ kick: KICK, clap: CLAP, hatA: OFF, bajo: BAJO4 }, { compases: 4 }) },
            { e: '+ Acordes', n: 'Aparece el ánimo.', s: { bpm: 124, compases: 4, p: pocas(['kick', 'clap', 'hatA', 'bajo', 'acordes']), fx: FX_TODO } },
            { e: '+ Melodía', n: 'Aparece lo que vas a tararear.', s: { bpm: 124, compases: 4, p: pocas(['kick', 'clap', 'hatA', 'bajo', 'acordes', 'melodia']), fx: FX_TODO } }] },
          toca: { p: 'Prende todos los sonidos, de a uno. Después apaga el bajo y escucha qué se pierde.', tipo: 'capas', s: { bpm: 124, compases: 4, p: TODO, fx: FX_TODO }, pistas: [['kick', 'Kick'], ['clap', 'Clap'], ['hatA', 'Hat'], ['bajo', 'Bajo'], ['acordes', 'Acordes'], ['melodia', 'Melodía']], meta: { min: 6, apaga: 'bajo' }, bien: 'Sin el bajo queda más liviana, ¿cierto?' },
          adivina: { q: '¿En cuál está el bajo, lo profundo que cambia de nota?', suenan: [{ e: 'A', s: esc({ kick: KICK, clap: CLAP, hatA: OFF, bajo: BAJO4 }, { compases: 4 }) }, { e: 'B', s: esc({ kick: KICK, clap: CLAP, hatA: OFF }) }], ops: ['A', 'B'], ok: 0, por: 'En A hay notas profundas entre los golpes del kick. En B solo hay batería.' },
          lleva: { frase: 'Batería, bajo, acordes y melodía: con eso se arma casi todo.', palabras: [['Pista', 'La fila donde vive cada sonido. También se le dice así al lugar donde se baila.']], estudio: 'Si olvidas un sonido, toca su palabra subrayada en cualquier lección y lo escuchas solo.' }
        }
      ]
    },
    // ======================================================== 1
    {
      id: 'ritmo', n: 'El ritmo', d: 'Lo que te hace mover la cabeza', c: '#ff7a59',
      l: [
        {
          id: 'pulso', t: 'El pulso y los BPM',
          escucha: { p: 'El pulso, o beat, es el golpe parejo que sigues con el pie. Aquí lo marca el kick, pero podría marcarlo otro sonido. Escucha qué tan rápido va.', ops: [
            { e: 'Lento', n: '90 golpes por minuto. Para caminar con calma.', s: esc({ kick: KICK }, { bpm: 90 }) },
            { e: 'Medio', n: '124 golpes por minuto. Cómodo para bailar.', s: esc({ kick: KICK }, { bpm: 124 }) },
            { e: 'Rápido', n: '174 golpes por minuto. Mucha energía.', s: esc({ kick: KICK }, { bpm: 174 }) }] },
          toca: { p: 'BPM significa golpes por minuto. Mueve la perilla de un extremo al otro y siente cómo cambia la energía.', tipo: 'perillas',
            s: esc({ kick: KICK, hatA: OFF }), controles: [{ k: 'bpm', e: 'Tempo', min: 80, max: 180, paso: 1, def: 124, f: bpm }], bien: 'El mismo ritmo se siente distinto solo por la velocidad.' },
          adivina: { q: '¿Cuál de los dos va más rápido?', suenan: [{ e: 'A', s: esc({ kick: KICK, hatA: OFF }, { bpm: 138 }) }, { e: 'B', s: esc({ kick: KICK, hatA: OFF }, { bpm: 118 }) }],
            ops: ['A es más rápido', 'B es más rápido'], ok: 0, por: 'A va a 138 BPM y B a 118.' },
          lleva: { frase: 'El pulso es el golpe parejo. Los BPM dicen qué tan rápido va.', palabras: [['Pulso', 'El golpe parejo que marcas con el pie.'], ['Beat', 'Puede ser cada golpe del pulso o un ritmo completo: "hice un beat".'], ['BPM', 'Golpes por minuto: la velocidad de la canción.']], estudio: 'La casilla BPM está arriba, junto a los botones de reproducir.' }
        },
        {
          id: 'compas', t: 'Contar 1, 2, 3, 4',
          escucha: { p: 'En esta música los golpes se cuentan de a 4: 1, 2, 3, 4, y de nuevo 1. Cada vuelta de 4 se llama compás.', numeros: true, ops: [
            { e: 'Solo el conteo', n: 'El clic más agudo es el 1. Cuenta en voz alta con los números.', s: esc({ clic: CLIC }, { bpm: 100 }) },
            { e: 'Con kick', n: 'Un "tum" en cada número: 1, 2, 3, 4.', s: esc({ clic: CLIC, kick: KICK }, { bpm: 100 }) },
            { e: 'Con clap', n: 'El "pa" cae en el 2 y en el 4.', s: esc({ clic: CLIC, kick: KICK, clap: CLAP }, { bpm: 100 }) }] },
          toca: { p: 'Pon el conteo y toca el kick 8 veces siguiendo los números. Si te corres un poco, no pasa nada.', tipo: 'golpes', pads: [['kick', 'Kick', 'tum']], veces: 8, boton: 'Poner el conteo', s: esc({ clic: CLIC, hat: H8 }, { bpm: 92, fx: { 'vol.hat': 0.4 } }), bien: 'Tocaste dos compases: dos vueltas de 1, 2, 3, 4.' },
          adivina: { q: 'Cuenta 1, 2, 3, 4 con el kick. ¿En qué número suena el "pa" del clap?', s: esc({ clic: 'X...............', kick: KICK, clap: '............x...' }, { bpm: 100 }), ops: ['En el 1', 'En el 2', 'En el 4'], ok: 2, por: 'Tum, tum, tum, tum-pa: en el 4. El clic te marca el 1.' },
          lleva: { frase: 'Un compás es una vuelta de 1, 2, 3, 4.', palabras: [['Compás', 'Una vuelta de 4 golpes: 1, 2, 3, 4.'], ['4/4', 'Se lee "cuatro cuartos". Quiere decir que cada compás tiene 4 golpes.']], estudio: 'Los números de arriba, en la línea de tiempo, cuentan los compases.' }
        },
        {
          id: 'leer-rejilla', t: 'Cómo leer la grilla',
          escucha: { p: 'Esta fila es un compás dibujado. Cuadrito pintado: suena. Vacío: silencio. La luz avanza hacia la derecha y vuelve a empezar.', grilla: [['kick', 'Kick'], ['clap', 'Clap']], ops: [
            { e: 'Un golpe', n: 'Un solo cuadrito pintado, debajo del 1.', s: esc({ kick: 'x...............', clap: '' }, { bpm: 90 }) },
            { e: 'Cuatro golpes', n: 'Un cuadrito debajo de cada número: 1, 2, 3, 4.', s: esc({ kick: KICK, clap: '' }, { bpm: 90 }) },
            { e: 'Dos sonidos', n: 'Cada fila es un sonido. Si están uno sobre otro, suenan juntos.', s: esc({ kick: KICK, clap: CLAP }, { bpm: 90 }) }] },
          toca: { p: 'Pinta 4 cuadritos, donde quieras, y mira cuándo pasa la luz por ellos. Si tocas uno pintado, se borra.', tipo: 'pasos', filas: [['kick', 'Kick']], libre: { kick: { min: 4 } }, s: esc({ kick: '' }, { bpm: 90 }), bien: 'Cada vez que la luz pisa un cuadrito pintado, suena. Eso es todo.' },
          adivina: { q: 'Cuenta los "tum". ¿Qué dibujo es el que suena?', s: esc({ clic: 'X...............', kick: 'x.......x.......' }, { bpm: 90 }), ops: ['Dibujo 1', 'Dibujo 2'], dibujos: ['x...x...x...x...', 'x.......x.......'], ok: 1, por: 'Suenan 2 golpes por vuelta: uno en el 1 y otro en el 3.' },
          lleva: { frase: 'La grilla se lee de izquierda a derecha. Pintado suena; vacío es silencio.', palabras: [['Grilla', 'El dibujo de un compás en cuadritos. También: rejilla o secuenciador.'], ['Fila', 'Un sonido. Cada sonido tiene la suya.']], estudio: 'Los bloques de color se llaman clips. Haz doble clic en uno y verás sus notas en una grilla.' }
        },
        {
          id: 'rejilla', t: 'Más cuadritos, más movimiento',
          escucha: { p: 'La grilla tiene 16 cuadritos: 4 por cada número. Mira cómo el hat llena cada vez más, mientras el kick sigue igual.', grilla: [['hat', 'Hat'], ['kick', 'Kick']], ops: [
            { e: '4 hats', n: 'El hat suena junto con cada kick.', s: esc({ kick: KICK, hat: KICK }) },
            { e: '8 hats', n: 'Dos hats por cada kick.', s: esc({ kick: KICK, hat: H8 }) },
            { e: '16 hats', n: 'Todo pintado: cuatro hats por cada kick.', s: esc({ kick: KICK, hat: 'x'.repeat(16) }) }] },
          toca: { p: 'Pinta los 4 cuadritos de borde punteado: un kick debajo de cada número.', tipo: 'pasos',
            filas: [['kick', 'Kick']], meta: { kick: KICK }, s: esc({ kick: '', hatA: OFF }), bien: 'Tum en el 1, 2, 3 y 4: el ritmo más famoso de la electrónica.' },
          adivina: { q: 'Por cada "tum" del kick, ¿cuántos "ts" del hat escuchas?', s: esc({ kick: KICK, hat: H8 }, { bpm: 110 }),
            ops: ['1', '2', '4'], ok: 1, por: 'Uno suena junto al kick y otro en el medio.' },
          lleva: { frase: 'Hacer un ritmo es elegir cuáles de los 16 cuadritos suenan.', palabras: [['Paso', 'Un cuadrito de la grilla. En los programas aparece como 1/16.'], ['Four on the floor (4x4)', 'En inglés, "cuatro al piso": un kick en el 1, el 2, el 3 y el 4.']], estudio: 'Parte por aquí: un kick debajo de cada número y encima, lo demás.' }
        },
        {
          id: 'contratiempo', t: 'El contratiempo',
          escucha: { p: 'Justo en la mitad entre dos kicks hay un hueco. Si pones un hat ahí, la música empieza a rebotar.', grilla: [['hatA', 'Hat'], ['kick', 'Kick']], ops: [
            { e: 'Hat con el kick', n: 'Suenan juntos: queda plano.', s: esc({ kick: KICK, hatA: KICK }) },
            { e: 'Hat en el hueco', n: 'Se turnan: "tum, tss, tum, tss".', s: esc({ kick: KICK, hatA: OFF }) }] },
          toca: { p: 'Pon el hat abierto, el "tsss", en los cuadritos punteados: justo al medio entre los kicks.', tipo: 'pasos',
            filas: [['hatA', 'Hat abierto'], ['kick', 'Kick']], fijas: ['kick'], meta: { hatA: OFF }, s: esc({ kick: KICK, hatA: '', clap: CLAP }), bien: 'Tum, tsss, tum, tsss: eso hace bailar a medio mundo.' },
          adivina: { q: 'Aquí hay dos sonidos: el kick ("tum") y el bajo (profundo, con nota). ¿Cómo suenan?', s: esc({ kick: KICK, bajo: bajoOff(33) }), ops: ['Los dos al mismo tiempo', 'Se turnan'], ok: 1, por: 'El kick golpea y el bajo contesta en el hueco, o sea, en el contratiempo.' },
          lleva: { frase: 'El contratiempo es el hueco entre dos golpes. Llenarlo hace rebotar la música.', palabras: [['Contratiempo', 'El punto medio entre dos golpes. En inglés, offbeat.']], estudio: 'Prueba poner ahí el hat abierto o el bajo.' }
        },
        {
          id: 'sincopa', t: 'La síncopa',
          escucha: { p: 'Cuando un golpe cae donde no lo esperas, el cuerpo reacciona. Eso es síncopa.', grilla: [['clap', 'Clap'], ['kick', 'Kick']], ops: [
            { e: 'Todo en su lugar', n: 'El kick suena parejo: tum, tum, tum, tum.', s: esc({ kick: KICK, clap: CLAP, hat: H8 }, { bpm: 132 }) },
            { e: 'Kick corrido', n: 'El kick cae en otros lugares: tum... tum-pa.', s: esc({ kick: 'x.....x...x.....', clap: CLAP, hat: H8 }, { bpm: 132 }) }] },
          toca: { p: 'El clap ya está puesto. Pon 3 kicks o más, y al menos uno en un cuadrito oscuro, entre los números. No hay respuesta incorrecta.', tipo: 'pasos',
            filas: [['kick', 'Kick'], ['clap', 'Clap']], fijas: ['clap'], libre: { kick: { min: 3, fuera: 1 } }, s: esc({ kick: '', clap: CLAP, hat: H8 }, { bpm: 132 }), bien: 'Tu propio ritmo con síncopa. Cámbialo las veces que quieras.' },
          adivina: { q: '¿En cuál el "tum" del kick cae donde no lo esperas?', suenan: [{ e: 'A', s: esc({ kick: KICK, clap: CLAP, hat: H8 }, { bpm: 132 }) }, { e: 'B', s: esc({ kick: 'x..x......x..x..', clap: CLAP, hat: H8 }, { bpm: 132 }) }],
            ops: ['A', 'B'], ok: 1, por: 'En B el kick no va parejo. Eso es síncopa.' },
          lleva: { frase: 'Síncopa es acentuar donde no se espera. Es lo que quiebra el ritmo.', palabras: [['Síncopa', 'Un golpe fuerte en un lugar débil del compás.'], ['Breakbeat', 'Ritmo quebrado, sin kick en todos los golpes.']], estudio: 'Mueve un solo kick de cuadrito y escucha qué pasa.' }
        },
        {
          id: 'swing', t: 'Swing: que no suene a robot',
          escucha: { p: 'El swing atrasa un poquito un cuadrito sí y uno no. Fíjate en el "ts, ts, ts" del hat.', ops: [
            { e: 'Recto', n: 'Exacto como una máquina.', s: esc({ kick: KICK, clap: CLAP, hat: H16 }, { bpm: 120 }) },
            { e: 'Con swing', n: 'Se balancea, camina.', s: esc({ kick: KICK, clap: CLAP, hat: H16 }, { bpm: 120, swing: 0.8 }) }] },
          toca: { p: 'Mueve el swing de lado a lado. Busca el punto donde te den ganas de moverte.', tipo: 'perillas', s: esc({ kick: KICK, clap: CLAP, hat: H16, rim: '...x..x....x..x.' }, { bpm: 122 }),
            controles: [{ k: 'swing', e: 'Swing', min: 0, max: 1, paso: 0.01, def: 0, f: function (x) { return Math.round(50 + x * 16.7) + '%'; } }], bien: '50% es recto. Cerca de 66% ya suena a trote.' },
          adivina: { q: 'Escucha los "ts" del hat. ¿Van parejos o se balancean?', s: esc({ kick: KICK, clap: CLAP, hat: 'x'.repeat(16) }, { bpm: 116, swing: 1 }), ops: ['Parejos, como un reloj', 'Se balancean: tienen swing'], ok: 1, por: 'Van de a pares: uno largo, uno corto.' },
          lleva: { frase: 'El swing atrasa cuadritos alternados para que el ritmo se balancee.', palabras: [['Swing', 'Atraso leve de un cuadrito por medio.'], ['Groove', 'Las ganas de moverse que da un ritmo.']], estudio: 'La opción Cuantizar corrige tus golpes. Ponla en No y tus pequeños atrasos se quedan: también dan groove.' }
        }
      ]
    },
    // ======================================================== 2
    {
      id: 'notas', n: 'Las notas', d: 'Elegir sonidos que se llevan bien', c: '#ffc94d',
      l: [
        {
          id: 'altura', t: 'Grave, agudo y octavas',
          escucha: { p: 'Una nota es aire vibrando. Si vibra lento suena grave; si vibra rápido suena aguda. Se mide en hercios (Hz).', ops: [
            { e: '55 Hz', n: 'La nota La, muy grave. Aquí vive el bajo.', s: esc({ lab: labFijo(33) }, { fx: { onda: 1, corte: 0.8 } }) },
            { e: '220 Hz', n: 'También es La, más arriba. Aquí viven los acordes.', s: esc({ lab: labFijo(57) }, { fx: { onda: 1, corte: 0.8 } }) },
            { e: '880 Hz', n: 'Otro La, aún más arriba. Aquí viven muchas melodías.', s: esc({ lab: labFijo(81) }, { fx: { onda: 1, corte: 0.8 } }) }] },
          toca: { p: 'Cuando la vibración se duplica, vuelve la misma nota: eso es una octava. Toca los tres Do iluminados.', tipo: 'teclado', inst: 'melodia', marca: [0], meta: { notas: [48, 60, 72] }, bien: 'Misma nota, distinta altura.' },
          adivina: { q: 'Suenan dos notas. ¿Se parecen, como la misma nota más arriba?', s: esc({ melodia: [[0, 57, 6], [8, 69, 6]] }, { bpm: 110 }), ops: ['Sí, la misma', 'No, son distintas'], ok: 0, por: 'Las dos son La: 220 Hz y 440 Hz, justo el doble. Eso es una octava.' },
          lleva: { frase: 'Más vibraciones, más agudo. El doble de vibraciones es una octava.', palabras: [['Frecuencia (Hz)', 'Cuántas veces vibra el aire por segundo.'], ['Octava', 'La misma nota, el doble de aguda.']], estudio: 'Los botones OCT − y OCT + del MPK mueven el teclado una octava.' }
        },
        {
          id: 'escala', t: 'Escalas: notas que combinan',
          escucha: { p: 'Hay 12 notas, pero casi ninguna canción las usa todas. Una escala elige 7 que se llevan bien.', ops: [
            { e: 'Al azar', n: 'Notas de las 12, sin elegir.', s: esc({ kick: KICK, melodia: [[0, 69, 1.5], [2, 73, 1.5], [4, 66, 1.5], [6, 75, 1.5], [8, 70, 1.5], [10, 78, 1.5], [12, 68, 1.5], [14, 74, 1.5]] }) },
            { e: 'Con escala', n: 'El mismo ritmo, solo notas que combinan.', s: esc({ kick: KICK, melodia: [[0, 69, 1.5], [2, 72, 1.5], [4, 67, 1.5], [6, 76, 1.5], [8, 69, 1.5], [10, 79, 1.5], [12, 67, 1.5], [14, 74, 1.5]] }) }] },
          toca: { p: 'Las teclas de color son una escala que se llama La menor. Toca 10 notas de ahí, en el orden que quieras, sobre el ritmo.', tipo: 'teclado', inst: 'melodia', marca: [9, 11, 0, 2, 4, 5, 7],
            s: esc({ kick: KICK, hatA: OFF, bajo: bajoOff(33) }), meta: { cuenta: 10, de: [9, 11, 0, 2, 4, 5, 7] }, bien: 'Improvisaste. Con la escala puesta, casi todo calza.' },
          adivina: { q: 'Una de las dos melodías termina en una nota rara, que no combina. ¿Cuál?', suenan: [{ e: 'A', s: esc({ melodia: [[0, 69, 2], [3, 72, 2], [6, 76, 2], [10, 75, 4]], bajo: [[0, 33, 14]] }) }, { e: 'B', s: esc({ melodia: [[0, 69, 2], [3, 72, 2], [6, 76, 2], [10, 74, 4]], bajo: [[0, 33, 14]] }) }],
            ops: ['En A', 'En B'], ok: 0, por: 'La última nota de A no es de la escala. No está prohibido: llama la atención.' },
          lleva: { frase: 'Una escala es un grupo de notas que combinan. Menos opciones, menos errores.', palabras: [['Escala', 'Notas elegidas para sonar bien juntas, casi siempre 7.'], ['Semitono', 'La distancia más chica: de una tecla a la de al lado, contando las negras.']], estudio: 'La menor usa solo teclas blancas: buen punto de partida.' }
        },
        {
          id: 'mayor-menor', t: 'Mayor o menor: el ánimo',
          escucha: { p: 'Hay dos familias de escalas: mayor y menor. A mucha gente la mayor le suena luminosa y la menor, oscura.', ops: [
            { e: 'La mayor', n: 'Abierto, luminoso.', s: esc({ kick: KICK, acordes: [[0, A_, 15]], melodia: [[0, 69, 2], [3, 73, 2], [6, 76, 2], [10, 73, 3]] }) },
            { e: 'La menor', n: 'Más serio, nocturno.', s: esc({ kick: KICK, acordes: [[0, Am, 15]], melodia: [[0, 69, 2], [3, 72, 2], [6, 76, 2], [10, 72, 3]] }) }] },
          toca: { p: 'Toca La, Do, Mi. Después La, Do♯, Mi. Do♯ se lee "Do sostenido" y es la tecla negra a la derecha del Do.', tipo: 'teclado', inst: 'acordes', marca: [9, 0, 1, 4], meta: { frases: [[9, 0, 4], [9, 1, 4]] }, bien: 'Cambiaste una sola tecla por la de al lado y cambió el ánimo.' },
          adivina: { q: '¿Cómo te suena: luminoso (mayor) u oscuro (menor)?', s: esc({ kick: KICK, hatA: OFF, acordes: stabs([[60, 63, 67]]), bajo: bajoOff(36) }), ops: ['Mayor', 'Menor'], ok: 1, por: 'Es menor. Mucha música electrónica nocturna usa escalas menores.' },
          lleva: { frase: 'Mayor suele sentirse luminoso; menor, oscuro. Cambia la tercera nota.', palabras: [['Mayor', 'La tercera nota está a 4 semitonos de la primera.'], ['Menor', 'La tercera nota está a 3 semitonos de la primera.']], estudio: 'Prueba una melodía en La menor y otra en La mayor, y compara.' }
        },
        {
          id: 'tonica', t: 'La tónica: la nota casa',
          escucha: { p: 'Cada escala tiene una nota donde todo descansa: la tónica. Terminar ahí se siente como llegar a casa.', ops: [
            { e: 'Termina fuera', n: 'Queda en el aire, como una pregunta.', s: esc({ melodia: [[0, 69, 2], [2, 72, 2], [4, 76, 2], [6, 74, 2], [8, 71, 7]] }, { bpm: 112 }) },
            { e: 'Termina en casa', n: 'Cierra. Es una respuesta.', s: esc({ melodia: [[0, 69, 2], [2, 72, 2], [4, 76, 2], [6, 71, 2], [8, 69, 7]] }, { bpm: 112 }) }] },
          toca: { p: 'Aquí la casa es La, la tecla de color más intenso. Inventa una frase de 5 notas o más y termínala ahí.', tipo: 'teclado', inst: 'melodia', marca: [9, 11, 0, 2, 4, 5, 7], casa: 9,
            s: esc({ kick: KICK, bajo: bajoOff(33) }), meta: { termina: 9, min: 5 }, bien: 'Escucha cómo descansa al llegar.' },
          adivina: { q: '¿Esta frase llega a casa?', s: esc({ bajo: [[0, 33, 14]], melodia: [[0, 76, 2], [2, 74, 2], [4, 72, 2], [6, 69, 2], [8, 74, 7]] }, { bpm: 112 }), ops: ['Sí, descansa', 'No, queda en el aire'], ok: 1, por: 'Termina en Re. Muchas canciones hacen eso a propósito para que sigas escuchando.' },
          lleva: { frase: 'La tónica es la nota de descanso. Aléjate para crear tensión, vuelve para cerrar.', palabras: [['Tónica', 'La nota principal de la escala. Le da el nombre.'], ['Tonalidad', 'La tónica más su escala. Por ejemplo, La menor.']], estudio: 'Prueba que tu bajo vuelva a La al empezar cada compás.' }
        }
      ]
    },
    // ======================================================== 3
    {
      id: 'armonia', n: 'Acordes y melodía', d: 'Emoción con pocas teclas', c: '#7ddc7a',
      l: [
        {
          id: 'acorde', t: 'Qué es un acorde',
          escucha: { p: 'Ya escuchaste acordes: son 3 o más notas a la vez. Compara una nota sola con un acorde.', ops: [
            { e: 'Una nota', n: 'Solo La.', s: esc({ kick: KICK, acordes: [[0, [57], 15]] }) },
            { e: 'Tres notas', n: 'La, Do y Mi juntas. Este acorde se llama La menor.', s: esc({ kick: KICK, acordes: [[0, Am, 15]] }) }] },
          toca: { p: 'La receta: una tecla blanca, salta una, toca otra, salta una, toca otra. Arma La, Do, Mi. Con el mouse quedan apretadas.', tipo: 'teclado', inst: 'acordes', marca: [9, 0, 4], meta: { acorde: [9, 0, 4] }, bien: 'Eso es La menor. Con la misma receta salen muchos más.' },
          adivina: { q: '¿Cuál de los dos es un acorde?', suenan: [{ e: 'A', s: esc({ acordes: [[0, [53], 7], [8, [53], 7]] }) }, { e: 'B', s: esc({ acordes: [[0, F, 7], [8, F, 7]] }) }], ops: ['A', 'B'], ok: 1, por: 'B son tres notas juntas: Fa, La y Do.' },
          lleva: { frase: 'Tres teclas blancas saltando una entre medio ya son un acorde.', palabras: [['Acorde', 'Tres o más notas que suenan a la vez.'], ['Fundamental', 'La nota que le da nombre al acorde.']], estudio: 'Agrega una pista con el sonido Piano eléctrico y prueba la receta.' }
        },
        {
          id: 'progresion', t: 'Progresiones: un viaje de 4 acordes',
          escucha: { p: 'Una progresión es una fila de acordes que se repite. Mover el acorde cuenta una historia; dejarlo quieto hipnotiza.', ops: [
            { e: 'Un acorde quieto', n: 'No se mueve: hipnotiza.', s: esc({ kick: KICK, hatA: OFF, acordes: stabs([Am, Am, Am, Am]) }, { compases: 4 }) },
            { e: 'Cuatro acordes', n: 'Se mueve: cuenta algo.', s: esc({ kick: KICK, hatA: OFF, acordes: stabs(PROG) }, { compases: 4 }) }] },
          toca: { p: 'Cada acorde tiene una nota principal, la que le da el nombre. Toca las cuatro en orden: La, Fa, Do, Sol.', tipo: 'teclado', inst: 'acordes', marca: [9, 5, 0, 7], meta: { frases: [[9, 5, 0, 7]] }, bien: 'Esas cuatro notas ya son el esqueleto de una canción.' },
          adivina: { q: 'Escucha los acordes del fondo. ¿Cambian o es siempre el mismo?', s: esc({ kick: KICK, hatA: OFF, acordes: colchon(PROG) }, { compases: 4, bpm: 128 }), ops: ['Siempre el mismo', 'Van cambiando'], ok: 1, por: 'Cambian una vez por compás: La menor, Fa, Do y Sol.' },
          lleva: { frase: 'Acordes que se mueven cuentan algo. Un acorde quieto hipnotiza. Las dos sirven.', palabras: [['Progresión', 'Una serie de acordes en orden que se repite.']], estudio: 'En el curso del MPK grabas justo esta: La menor, Fa, Do, Sol.' }
        },
        {
          id: 'septimas', t: 'El color de las séptimas',
          escucha: { p: 'Si sigues la receta y agregas una cuarta nota, el acorde se pone más suave. Esa nota se llama séptima.', ops: [
            { e: '3 notas', n: 'La menor: directo.', s: esc({ kick: KICK, hatA: OFF, clap: CLAP, acordes: stabs([Am]) }, { bpm: 120, fx: { 'rev.acordes': 0.35 } }) },
            { e: '4 notas', n: 'Más suave, un poco nostálgico.', s: esc({ kick: KICK, hatA: OFF, clap: CLAP, acordes: stabs([[57, 60, 64, 67]]) }, { bpm: 120, fx: { 'rev.acordes': 0.35 } }) }] },
          toca: { p: 'Arma el acorde de 4 notas: La, Do, Mi, Sol. Con el mouse quedan apretadas.', tipo: 'teclado', inst: 'acordes', marca: [9, 0, 4, 7], meta: { acorde: [9, 0, 4, 7] }, bien: 'Agregaste una séptima.' },
          adivina: { q: '¿Cuál acorde suena más suave, con una nota extra?', suenan: [{ e: 'A', s: esc({ acordes: [[0, [53, 57, 60, 64], 14]] }) }, { e: 'B', s: esc({ acordes: [[0, F, 14]] }) }], ops: ['A', 'B'], ok: 0, por: 'A suma un Mi arriba de Fa, La, Do: más nostálgico.' },
          lleva: { frase: 'Una cuarta nota le da color al acorde sin cambiar su función.', palabras: [['Séptima', 'La cuarta nota de la receta: a 7 notas de la fundamental, contando ambas.'], ['Stab', 'Un acorde corto y con golpe.']], estudio: 'Prueba este acorde con el sonido Stab techno.' }
        },
        {
          id: 'bajo', t: 'Armar una línea de bajo',
          escucha: { p: 'Ya conoces el bajo. ¿Qué notas toca? Lo más seguro: la nota principal de cada acorde.', ops: [
            { e: 'Sin bajo', n: 'Falta peso.', s: esc({ kick: KICK, hatA: OFF, acordes: stabs(PROG) }, { compases: 4 }) },
            { e: 'Con bajo', n: 'Ahora hay piso.', s: esc({ kick: KICK, hatA: OFF, acordes: stabs(PROG), bajo: BAJO4 }, { compases: 4 }) },
            { e: 'Bajo rodante', n: 'Tres notas entre cada kick: empuja.', s: esc({ kick: KICK, hatA: OFF, acordes: stabs(PROG), bajo: porCompas([33, 29, 36, 31], function (n) { return notas([1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15], n, 0.8); }) }, { compases: 4 }) }] },
          toca: { p: 'Arma tu línea: pon el bajo en los cuadritos donde no hay kick. Con 4 o más ya funciona.', tipo: 'pasos', filas: [['bajo', 'Bajo'], ['kick', 'Kick']], fijas: ['kick'], nota: 33, libre: { bajo: { min: 4, evita: [0, 4, 8, 12] } },
            s: esc({ kick: KICK, hatA: OFF, bajo: [] }), bien: 'Kick y bajo conversan sin pisarse.' },
          adivina: { q: '¿En cuál el bajo toca más notas entre cada "tum" del kick?', suenan: [{ e: 'A', s: esc({ kick: KICK, bajo: bajoOff(33) }, { bpm: 130 }) }, { e: 'B', s: esc({ kick: KICK, bajo: notas([1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15], 33, 0.8) }, { bpm: 130 }) }], ops: ['A', 'B'], ok: 1, por: 'B llena todos los huecos. Se llama bajo rodante.' },
          lleva: { frase: 'El bajo toca la nota principal del acorde y deja espacio al kick.', palabras: [['Línea de bajo', 'La parte más grave con notas. Sostiene los acordes.'], ['Bajo rodante', 'Notas cortas que llenan los huecos entre kicks.']], estudio: 'Prueba Bajo techno o Sub grave en una pista nueva.' }
        },
        {
          id: 'riff', t: 'El riff: repetir y cambiar poquito',
          escucha: { p: 'Un riff es una melodía corta que se repite. El cerebro la aprende rápido, y un cambio chico lo sorprende.', ops: [
            { e: 'Nunca se repite', n: 'Difícil de recordar.', s: esc({ kick: KICK, hatA: OFF, melodia: RIFF.concat([[16, 79, 1.5], [19, 71, 1.5], [21, 74, 1.5], [27, 69, 3], [33, 72, 1], [35, 81, 1.5], [38, 67, 2], [43, 76, 3], [49, 74, 2], [53, 72, 1], [55, 64, 2], [59, 77, 3]]) }, { compases: 4 }) },
            { e: 'Se repite y cambia', n: 'Tres veces igual, la cuarta distinta.', s: esc({ kick: KICK, hatA: OFF, melodia: MEL4 }, { compases: 4, fx: { 'eco.melodia': 0.3 } }) }] },
          toca: { p: 'Inventa un riff de 3 notas de la escala y tócalo dos veces seguidas igual.', tipo: 'teclado', inst: 'melodia', marca: [9, 11, 0, 2, 4, 5, 7], casa: 9, s: esc({ kick: KICK, hatA: OFF, bajo: bajoOff(33) }), meta: { repite: 3 }, bien: 'Lo repetiste: ya es un riff.' },
          adivina: { q: '¿Qué vuelta del riff es distinta?', s: esc({ clic: 'X' + '.'.repeat(15), melodia: MEL4 }, { compases: 4 }), ops: ['La segunda', 'La tercera', 'La cuarta'], ok: 2, por: 'Las tres primeras son iguales y la última sube. El clic marca cada vuelta.' },
          lleva: { frase: 'Repite para que se recuerde. Cambia un detalle para que no aburra.', palabras: [['Riff', 'Una frase corta que se repite. También se le dice motivo.']], estudio: 'Copia un clip 4 veces y cambia solo la última copia.' }
        }
      ]
    },
    // ======================================================== 4
    {
      id: 'sonido', n: 'El sonido', d: 'Cómo una máquina fabrica un sonido', c: '#5cc8ff',
      l: [
        {
          id: 'ondas', t: 'Las formas de onda',
          escucha: { p: 'Un sintetizador (o sinte) es un instrumento que fabrica sonidos con electricidad. Parte de una onda. Misma nota, distinta forma, distinto carácter.', vista: 'onda', ops: [
            { e: 'Seno', n: 'Suave y redonda, como un silbido.', s: esc({ lab: labFijo(45) }, { fx: { onda: 0, corte: 1 } }) },
            { e: 'Cuadrada', n: 'Hueca, como videojuego antiguo.', s: esc({ lab: labFijo(45) }, { fx: { onda: 3, corte: 1 } }) },
            { e: 'Sierra', n: 'Brillante y llena. Muy usada en bajos y melodías.', s: esc({ lab: labFijo(45) }, { fx: { onda: 2, corte: 1 } }) }] },
          toca: { p: 'Pasa por las cuatro ondas y mira cómo cambia el dibujo junto con el sonido.', tipo: 'perillas', vista: 'onda', s: esc({ kick: KICK, lab: notas([2, 3, 6, 7, 10, 11, 14, 15], 45, 0.8) }, { fx: { corte: 0.85 } }),
            controles: [{ k: 'onda', e: 'Onda', min: 0, max: 3, paso: 1, def: 0, f: function (x) { return ['Seno', 'Triángulo', 'Sierra', 'Cuadrada'][x]; } }], bien: 'Más esquinas en el dibujo, más brillo en el sonido.' },
          adivina: { q: '¿Es la onda suave y redonda (seno) o la brillante (sierra)?', s: esc({ lab: labFijo(57) }, { fx: { onda: 0, corte: 1 } }), ops: ['Seno', 'Sierra'], ok: 0, por: 'Suave, sin filo: es un seno.' },
          lleva: { frase: 'La forma de onda es la materia prima del sonido.', palabras: [['Oscilador', 'La parte del sinte que genera la vibración.'], ['Timbre', 'El carácter de un sonido: lo que distingue un piano de una flauta.']], estudio: 'En Instrumento puedes elegir la onda: Sierra, Cuadrada, Triángulo o Seno.' }
        },
        {
          id: 'filtro', t: 'El filtro',
          escucha: { p: 'Un filtro quita parte del sonido. El más usado deja pasar los graves y corta los agudos.', ops: [
            { e: 'Abierto', n: 'Pasa todo: brillante.', s: esc({ kick: KICK, lab: notas([0, 2, 3, 6, 7, 10, 11, 14], 45, 0.8) }, { fx: { corte: 0.95 } }) },
            { e: 'Cerrado', n: 'Como una fiesta escuchada desde afuera.', s: esc({ kick: KICK, lab: notas([0, 2, 3, 6, 7, 10, 11, 14], 45, 0.8) }, { fx: { corte: 0.25 } }) }] },
          toca: { p: 'Mueve el corte lento, de punta a punta. Después sube la resonancia y vuelve a mover el corte.', tipo: 'perillas', vista: 'filtro', s: esc({ kick: KICK, hatA: OFF, lab: [[0, 33, 0.9], [2, 33, 0.9], [3, 45, 0.9], [5, 33, 0.9], [6, 36, 0.9], [8, 33, 0.9], [10, 45, 0.9], [11, 33, 0.9], [13, 40, 0.9], [14, 36, 0.9]] }, { bpm: 130, fx: { corte: 0.3, 'vol.hatA': 0.6 } }),
            controles: [{ k: 'corte', e: 'Corte', min: 0, max: 1, paso: 0.005, def: 0.3, f: pct }, { k: 'reso', e: 'Resonancia', min: 0, max: 1, paso: 0.01, def: 0.1, f: pct }], bien: 'Ese chillido que se mueve tiene nombre propio: sonido acid.' },
          adivina: { q: '¿El sonido se va poniendo más brillante o más apagado?', s: { bpm: 126, compases: 1, repite: true, p: { kick: KICK, lab: notas([0, 2, 3, 6, 7, 10, 11, 14], 45, 0.8) }, secciones: [{ nombre: '', compases: 4, on: ['kick', 'lab'], auto: { corte: [0.15, 0.95] } }] }, ops: ['Más brillante: el filtro se abre', 'Más apagado: el filtro se cierra'], ok: 0, por: 'Parte apagado y termina brillante.' },
          lleva: { frase: 'El corte decide cuánto brillo pasa. La resonancia le pone filo.', palabras: [['Corte (cutoff)', 'El punto donde el filtro empieza a quitar.'], ['Resonancia', 'Un refuerzo justo donde el filtro empieza a quitar.']], estudio: 'La perilla K1 del MPK controla el brillo, que es justo esto.' }
        },
        {
          id: 'envolvente', t: 'La envolvente: la vida de una nota',
          escucha: { p: 'La envolvente dibuja cómo nace, vive y muere el volumen de una nota.', ops: [
            { e: 'Pluck', n: 'Aparece de golpe y muere rápido, como pellizcar una cuerda.', s: esc({ lab: [[0, 57, 4], [4, 60, 4], [8, 64, 4], [12, 67, 4]] }, { fx: { a: 0.003, d: 0.18, s: 0, r: 0.1 } }) },
            { e: 'Pad', n: 'Entra lento y se queda flotando, como una nube.', s: esc({ lab: [[0, Am, 13]] }, { bpm: 100, fx: { a: 0.8, d: 0.4, s: 0.8, r: 1.2, corte: 0.45 } }) }] },
          toca: { p: 'Mueve los dos controles de lado a lado: Ataque es cuánto tarda en aparecer. Cola es cuánto tarda en irse.', tipo: 'perillas', vista: 'adsr', s: esc({ kick: 'x.......x.......', lab: [[0, 57, 3], [8, 64, 3]] }, { bpm: 110, fx: { d: 0.2, s: 0.7 } }),
            controles: [{ k: 'a', e: 'Ataque', min: 0.003, max: 0.6, paso: 0.001, def: 0.003, f: function (x) { return Math.round(x * 1000) + ' ms'; } }, { k: 'r', e: 'Cola', min: 0.02, max: 1.2, paso: 0.01, def: 0.1, f: function (x) { return Math.round(x * 1000) + ' ms'; } }], bien: 'Con el mismo timbre hiciste un golpe y una nube.' },
          adivina: { q: '¿Cómo aparece este sonido?', s: esc({ lab: [[0, 57, 7], [8, 60, 7]] }, { bpm: 96, fx: { a: 0.55, d: 0.1, s: 1, r: 0.2 } }), ops: ['De golpe: ataque corto', 'De a poco: ataque largo'], ok: 1, por: 'El volumen crece como una ola.' },
          lleva: { frase: 'Ataque corto golpea; ataque largo flota. La cola decide cuánto queda en el aire.', palabras: [['Envolvente (ADSR)', 'Ataque, caída, sostenido y cola: el volumen de una nota en el tiempo. En inglés: attack, decay, sustain, release.'], ['Pluck', 'Sonido corto, como una cuerda pellizcada.'], ['Pad', 'Sonido largo y suave que rellena el fondo.']], estudio: 'En Instrumento están Ataque, Caída, Sostenido y Cola.' }
        },
        {
          id: 'lfo', t: 'El LFO: una mano invisible',
          escucha: { p: 'Un LFO es una onda tan lenta que no se escucha. En vez de sonar, mueve una perilla por ti.', ops: [
            { e: 'Quieto', n: 'El filtro no se mueve.', s: esc({ kick: 'x.......x.......', lab: [[0, 33, 15.5]] }, { fx: { corte: 0.35, reso: 0.25 } }) },
            { e: 'LFO en el filtro', n: 'Se abre y se cierra solo: wob, wob.', s: esc({ kick: 'x.......x.......', lab: [[0, 33, 15.5]] }, { fx: { corte: 0.35, reso: 0.25, lfo: 0.8, lfoVel: 2 } }) }] },
          toca: { p: 'Sube la cantidad para que el LFO mueva el filtro. Después cambia la velocidad.', tipo: 'perillas', vista: 'onda', s: esc({ kick: 'x.........x.....', clap: '........x.......', lab: [[0, 33, 7.8], [8, 36, 3.8], [12, 31, 3.8]] }, { bpm: 140, fx: { corte: 0.35, reso: 0.3 } }),
            controles: [{ k: 'lfo', e: 'Cantidad', min: 0, max: 1, paso: 0.01, def: 0, f: pct }, { k: 'lfoVel', e: 'Velocidad', min: 0, max: 4, paso: 1, def: 2, f: function (x) { return T.audio.LFO_VEL[x] + (T.audio.LFO_VEL[x] === 1 ? ' vuelta' : ' vueltas') + ' por golpe'; } }], bien: 'Ese es el famoso bajo que parece hablar.' },
          adivina: { q: '¿En cuál el "wob, wob" va más rápido?', suenan: [{ e: 'A', s: esc({ lab: [[0, 33, 15.5]] }, { fx: { corte: 0.35, reso: 0.25, lfo: 0.8, lfoVel: 1 } }) }, { e: 'B', s: esc({ lab: [[0, 33, 15.5]] }, { fx: { corte: 0.35, reso: 0.25, lfo: 0.8, lfoVel: 4 } }) }], ops: ['En A', 'En B'], ok: 1, por: 'En A el LFO da 1 vuelta por golpe y en B da 4.' },
          lleva: { frase: 'El LFO mueve una perilla solo, una y otra vez. Da vida a sonidos quietos.', palabras: [['LFO', 'Oscilador de baja frecuencia: una onda lenta que controla otra cosa.'], ['Modulación', 'Cualquier cambio automático de un parámetro.']], estudio: 'El efecto Chorus usa un LFO por dentro: hace ondular el sonido.' }
        },
        {
          id: 'sampling', t: 'Samples: cortar y transformar',
          escucha: { p: 'Un sample es un pedazo de audio grabado. Lo entretenido es deformarlo hasta que parezca otra cosa.', ops: [
            { e: 'Original', n: 'Una frase corta.', s: esc({ sample: [[0, 0, 16]] }) },
            { e: 'Más lento', n: 'Más lento también es más grave.', s: esc({ sample: [[0, 0, 16]], }, { fx: { sVel: 0.6 }, compases: 2 }) },
            { e: 'Al revés', n: 'Los sonidos crecen en vez de apagarse.', s: esc({ sample: [[0, 0, 16]] }, { fx: { sRev: 1 } }) }] },
          toca: { p: 'Cambia la velocidad y dalo vuelta. El kick te ayuda a sentir cómo calza.', tipo: 'perillas', vista: 'onda', s: esc({ kick: KICK, sample: [[0, 0, 8], [8, 0, 4], [12, 0, 4]] }, { fx: { 'rev.sample': 0.2 } }),
            controles: [{ k: 'sVel', e: 'Velocidad', min: 0.5, max: 2, paso: 0.01, def: 1, f: function (x) { return x.toFixed(2).replace('.', ',') + '×'; } }, { k: 'sRev', e: 'Dirección', min: 0, max: 1, paso: 1, def: 0, f: function (x) { return x ? 'Al revés' : 'Normal'; } }], bien: 'Tomar solo un pedacito y repetirlo se llama cortar un sample.' },
          adivina: { q: 'Es la misma grabación de antes. ¿Qué le pasó?', s: esc({ kick: KICK, sample: [[0, 0, 16]] }, { fx: { sVel: 1.6 } }), ops: ['Está más lento', 'Está más rápido', 'Está al revés'], ok: 1, por: 'Más rápido y también más agudo, como una ardilla.' },
          lleva: { frase: 'Cualquier sonido grabado puede ser un instrumento.', palabras: [['Sample', 'Un pedazo de audio que usas en tu música.'], ['One shot', 'Un sample de un solo golpe, como un kick.'], ['Loop', 'Un sample que se repite calzando con el ritmo.']], estudio: 'Puedes cargar tus sonidos o grabar con el micrófono. Usa samples propios o con licencia.' }
        }
      ]
    },
    // ======================================================== 5
    {
      id: 'mezcla', n: 'La mezcla', d: 'Que todo se escuche claro', c: '#b79bff',
      l: [
        {
          id: 'volumen', t: 'Volumen: quién va adelante',
          escucha: { p: 'Mezclar es elegir el volumen de cada sonido. Lo fuerte se siente cerca; lo suave, lejos. Para bailar, casi siempre mandan el kick y el bajo.', ops: [
            { e: 'Todo igual de fuerte', n: 'Todos hablan a la vez.', s: { bpm: 124, compases: 4, p: TODO, fx: { 'vol.kick': 0.5, 'vol.hat': 1.3, 'vol.hatA': 1.3, 'vol.acordes': 1.5, 'vol.melodia': 1.3, 'vol.bajo': 0.6 } } },
            { e: 'Con orden', n: 'El kick adelante, lo demás acompaña.', s: { bpm: 124, compases: 4, p: TODO, fx: FX_TODO } }] },
          toca: { p: 'Arma tu mezcla. Prueba bajar los hats y la melodía hasta que el kick respire.', tipo: 'perillas', s: { bpm: 124, compases: 4, p: TODO, fx: m(FX_TODO, { 'vol.hat': 1 }) },
            controles: [['kick', 'Kick', 0.6], ['bajo', 'Bajo', 0.8], ['hat', 'Hats', 1.2], ['melodia', 'Melodía', 1.2]].map(function (x) { return { k: 'vol.' + x[0], e: x[1], min: 0, max: 1.4, paso: 0.01, def: x[2], f: function (v) { return pct(v / 1.4); } }; }), minimo: 3, bien: 'Truco: baja lo que molesta antes de subir lo que falta.' },
          adivina: { q: 'Hay un sonido demasiado fuerte. ¿Cuál es?', s: { bpm: 124, compases: 4, p: TODO, fx: m(FX_TODO, { 'vol.hat': 2.2, 'vol.kick': 0.6 }) }, ops: ['El kick: "tum"', 'Los hats: "ts, ts"', 'El bajo: lo profundo'], ok: 1, por: 'Los hats tapan todo. Cansan el oído rápido.' },
          lleva: { frase: 'La mezcla empieza por el volumen. Primero baja, después sube.', palabras: [['Mezcla', 'El equilibrio entre todas las pistas.'], ['Saturar (clipping)', 'Pasarse del volumen máximo: el sonido se rompe.']], estudio: 'El panel Mezclador muestra todas las pistas juntas.' }
        },
        {
          id: 'eq', t: 'Ecualizar: un lugar para cada uno',
          escucha: { p: 'Si dos sonidos ocupan los mismos graves, se tapan. Ecualizar es quitarle a cada uno la parte que no necesita.', ops: [
            { e: 'Todos con graves', n: 'Barroso, confuso.', s: { bpm: 124, compases: 4, p: { kick: KICK, bajo: BAJO4, acordes: colchon(PROG.map(function (a) { return a.map(function (n) { return n - 12; }); })) }, fx: { 'vol.acordes': 1.9, 'brillo.acordes': 0.3 } } },
            { e: 'Acordes sin graves', n: 'El kick y el bajo aparecen.', s: { bpm: 124, compases: 4, p: { kick: KICK, bajo: BAJO4, acordes: colchon(PROG.map(function (a) { return a.map(function (n) { return n - 12; }); })) }, fx: { 'vol.acordes': 1.9, 'brillo.acordes': 0.3, 'hp.acordes': 0.6 } } }] },
          toca: { p: 'Quítale graves a los acordes hasta que el bajo se escuche limpio. Prueba también pasarte de largo.', tipo: 'perillas', s: { bpm: 124, compases: 4, p: { kick: KICK, hatA: OFF, bajo: BAJO4, acordes: colchon(PROG.map(function (a) { return a.map(function (n) { return n - 12; }); })) }, fx: { 'vol.acordes': 1.9, 'vol.hatA': 0.6, 'brillo.acordes': 0.35 } },
            controles: [{ k: 'hp.acordes', e: 'Quitar graves', min: 0, max: 1, paso: 0.01, def: 0, f: pct }], bien: 'Cuando nadie se pisa, todo suena más fuerte sin subir nada.' },
          adivina: { q: 'A esta canción le falta una parte. ¿Cuál?', s: { bpm: 124, compases: 4, p: TODO, fx: m(FX_TODO, { 'hp.kick': 0.72, 'hp.bajo': 0.75, 'hp.acordes': 0.6 }) }, ops: ['Lo grave, lo profundo', 'Lo agudo, lo brillante'], ok: 0, por: 'Suena como parlante de celular: falta todo lo de abajo.' },
          lleva: { frase: 'Graves para el kick y el bajo. A lo demás, quítaselos.', palabras: [['Ecualizador (EQ)', 'Sube o baja zonas del sonido: graves, medios y agudos.'], ['Enmascarar', 'Cuando un sonido tapa a otro porque ocupan la misma zona.']], estudio: 'El efecto Ecualizador está en el panel Efectos.' }
        },
        {
          id: 'espacio', t: 'Reverb y eco: el espacio',
          escucha: { p: 'Un sonido seco está pegado a tu oreja. La reverb lo pone en una sala. El eco lo repite a lo lejos.', ops: [
            { e: 'Seco', n: 'Cerca, sin espacio.', s: esc({ clap: '....x...........', melodia: [[8, 69, 1], [10, 76, 1]] }) },
            { e: 'Reverb', n: 'Una sala grande.', s: esc({ clap: '....x...........', melodia: [[8, 69, 1], [10, 76, 1]] }, { fx: { 'rev.clap': 0.8, 'rev.melodia': 0.8 } }) },
            { e: 'Eco', n: 'Repeticiones que calzan con el ritmo.', s: esc({ clap: '....x...........', melodia: [[8, 69, 1], [10, 76, 1]] }, { fx: { 'eco.clap': 0.7, 'eco.melodia': 0.9 } }) }] },
          toca: { p: 'Dale espacio a este acorde. Pásate a propósito y después vuelve a un punto que te guste.', tipo: 'perillas', s: esc({ kick: KICK, hatA: OFF, acordes: [[3, Am, 1], [10, Am, 1]] }, { fx: { 'vol.hatA': 0.5 } }),
            controles: [{ k: 'rev.acordes', e: 'Reverb', min: 0, max: 1, paso: 0.01, def: 0, f: pct }, { k: 'eco.acordes', e: 'Eco', min: 0, max: 1, paso: 0.01, def: 0, f: pct }], bien: 'Un acorde corto con mucho eco suena a noche y a humo.' },
          adivina: { q: '¿La nota se repite, o queda flotando como en una sala grande?', s: esc({ kick: KICK, melodia: [[0, 76, 1]] }, { compases: 2, fx: { 'eco.melodia': 1 } }), ops: ['Flota: es reverb', 'Se repite: es eco'], ok: 1, por: 'Se distingue cada repetición. En la reverb se funden en una nube.' },
          lleva: { frase: 'Seco está cerca, mojado está lejos. El kick casi siempre va seco.', palabras: [['Reverb', 'El rebote del sonido en un espacio.'], ['Eco (delay)', 'Copias del sonido que se repiten.'], ['Seco / mojado', 'Sin efecto / con efecto. En inglés: dry / wet.']], estudio: 'Los efectos Reverb y Eco están en el panel Efectos.' }
        },
        {
          id: 'estereo', t: 'Izquierda, centro, derecha',
          escucha: { p: 'Ponte audífonos para esta. Repartir los sonidos entre los dos oídos hace la mezcla más ancha.', ops: [
            { e: 'Todo al centro', n: 'Amontonado.', s: esc({ kick: KICK, hat: H16, rim: '...x..x....x..x.', acordes: stabs([Am]) }) },
            { e: 'Repartido', n: 'El hat a la izquierda y un golpecito de madera a la derecha.', s: esc({ kick: KICK, hat: H16, rim: '...x..x....x..x.', acordes: stabs([Am]) }, { fx: { 'pan.hat': -0.7, 'pan.rim': 0.75, 'pan.acordes': 0.2 } }) }] },
          toca: { p: 'Mueve los hats y la madera (un "toc" seco) de lado a lado. El kick se queda al centro.', tipo: 'perillas', s: esc({ kick: KICK, hat: H16, rim: '...x..x....x..x.', bajo: bajoOff(33) }),
            controles: [['hat', 'Hats'], ['rim', 'Madera (toc)']].map(function (x) { return { k: 'pan.' + x[0], e: x[1], min: -1, max: 1, paso: 0.02, def: 0, f: function (v) { return Math.abs(v) < 0.05 ? 'Centro' : pct(Math.abs(v)) + (v < 0 ? ' izquierda' : ' derecha'); } }; }), bien: 'Graves al centro, adornos a los lados.' },
          adivina: { q: 'Con audífonos: ¿de qué lado suena la madera, el "toc"?', s: esc({ kick: KICK, hat: H8, rim: '...x..x....x..x.' }, { fx: { 'pan.rim': -0.95, 'pan.hat': 0.5 } }), ops: ['Izquierda', 'Derecha'], ok: 0, por: 'Está a la izquierda, y los hats un poco a la derecha.' },
          lleva: { frase: 'Lo grave y lo importante al centro. Los adornos, a los lados.', palabras: [['Paneo', 'La posición de un sonido entre izquierda y derecha.'], ['Mono', 'El mismo sonido en los dos lados.']], estudio: 'Cada pista del Mezclador tiene su control Pan.' }
        },
        {
          id: 'sidechain', t: 'Sidechain: el bombeo',
          escucha: { p: 'Cada vez que suena el kick, lo demás baja el volumen un instante. Así el kick pasa limpio y todo respira.', ops: [
            { e: 'Sin sidechain', n: 'Los acordes suenan siempre igual de fuerte.', s: esc({ kick: KICK, acordes: colchon(PROG), bajo: [[0, 33, 15.5], [16, 29, 15.5], [32, 36, 15.5], [48, 31, 15.5]] }, { compases: 4, fx: { 'vol.acordes': 1.4 } }) },
            { e: 'Con sidechain', n: 'Los acordes se agachan con cada kick.', s: esc({ kick: KICK, acordes: colchon(PROG), bajo: [[0, 33, 15.5], [16, 29, 15.5], [32, 36, 15.5], [48, 31, 15.5]] }, { compases: 4, fx: { 'vol.acordes': 1.4, duck: 0.95 } }) }] },
          toca: { p: 'Sube la cantidad de a poco. Con poca, limpia. Con mucha, se vuelve parte del ritmo.', tipo: 'perillas', vista: 'nivel', s: esc({ kick: KICK, hatA: OFF, acordes: colchon(PROG), bajo: [[0, 33, 15.5], [16, 29, 15.5], [32, 36, 15.5], [48, 31, 15.5]] }, { compases: 4, bpm: 126, fx: { 'vol.acordes': 1.5, 'vol.hatA': 0.5 } }),
            controles: [{ k: 'duck', e: 'Sidechain', min: 0, max: 1, paso: 0.01, def: 0, f: pct }], bien: 'Ese vaivén se llama bombeo. Lo vas a notar en muchas canciones.' },
          adivina: { q: '¿En cuál los acordes se agachan con cada "tum" del kick?', suenan: [{ e: 'A', s: esc({ kick: KICK, acordes: colchon([Am, F]) }, { compases: 2, fx: { duck: 1, 'vol.acordes': 1.4 } }) }, { e: 'B', s: esc({ kick: KICK, acordes: colchon([Am, F]) }, { compases: 2, fx: { 'vol.acordes': 1.4 } }) }], ops: ['A', 'B'], ok: 0, por: 'En A. Eso es el sidechain.' },
          lleva: { frase: 'Con sidechain, el kick empuja y los demás se agachan.', palabras: [['Sidechain', 'Cuando un sonido controla el volumen de otro.'], ['Bombeo (pumping)', 'El vaivén de volumen que produce.']], estudio: 'Otra forma de dejarle espacio al kick: pon el bajo solo en los huecos.' }
        },
        {
          id: 'dinamica', t: 'Compresión y distorsión',
          escucha: { p: 'Dos formas de dar fuerza: el compresor empareja lo suave con lo fuerte. La distorsión ensucia y agrega filo.', ops: [
            { e: 'Natural', n: 'Golpes fuertes y suaves muy distintos.', s: esc({ kick: KICK, tom: '..o..ox...o..ox.', rim: 'o..o..o...x..o..' }, { bpm: 130 }) },
            { e: 'Comprimido', n: 'Los golpes suaves se acercan.', s: esc({ kick: KICK, tom: '..o..ox...o..ox.', rim: 'o..o..o...x..o..' }, { bpm: 130, fx: { 'comp.tom': 0.9, 'comp.rim': 0.9 } }) },
            { e: 'Distorsionado', n: 'Sucio y agresivo.', s: esc({ kick: KICK, tom: '..o..ox...o..ox.', rim: 'o..o..o...x..o..' }, { bpm: 130, fx: { 'dist.kick': 0.5, 'dist.tom': 0.7, 'dist.rim': 0.6 } }) }] },
          toca: { p: 'Endurece este kick y este bajo. Escucha cómo se pone áspero.', tipo: 'perillas', vista: 'onda', s: esc({ kick: KICK, hatA: OFF, bajo: notas([2, 3, 6, 7, 10, 11, 14, 15], 33, 0.8) }, { bpm: 140, fx: { 'vol.hatA': 0.5 } }),
            controles: [{ k: 'dist.kick', e: 'Distorsión del kick', min: 0, max: 1, paso: 0.01, def: 0, f: pct }, { k: 'dist.bajo', e: 'Distorsión del bajo', min: 0, max: 1, paso: 0.01, def: 0, f: pct }], bien: 'Poca da calor. Mucha da rabia.' },
          adivina: { q: '¿Qué kick suena más sucio y áspero?', suenan: [{ e: 'A', s: esc({ kick: KICK }, { bpm: 135 }) }, { e: 'B', s: esc({ kick: KICK }, { bpm: 135, fx: { 'dist.kick': 0.8 } }) }], ops: ['A', 'B'], ok: 1, por: 'B tiene distorsión.' },
          lleva: { frase: 'Comprimir empareja. Distorsionar ensucia. Las dos dan fuerza.', palabras: [['Compresor', 'Baja lo fuerte para que lo suave se note más.'], ['Distorsión', 'Deformar la onda para agregar brillo y suciedad.'], ['Dinámica', 'La diferencia entre lo suave y lo fuerte.']], estudio: 'Compresor y Distorsión están en el panel Efectos.' }
        }
      ]
    },
    // ======================================================== 6
    {
      id: 'cancion', n: 'La canción', d: 'De un ratito que se repite a una historia', c: '#ff8fb8',
      l: [
        {
          id: 'capas', t: 'Capas: sumar y restar',
          escucha: { p: 'Cada sonido es una capa. La energía sube cuando se suman capas y baja cuando se quitan.', ops: [
            { e: '1 capa', n: 'Solo el kick.', s: { bpm: 126, compases: 4, p: pocas(['kick']), fx: FX_TODO } },
            { e: '3 capas', n: 'Se suman hats y bajo.', s: { bpm: 126, compases: 4, p: pocas(['kick', 'hatA', 'bajo']), fx: FX_TODO } },
            { e: 'Todas', n: 'Energía completa.', s: { bpm: 126, compases: 4, p: TODO, fx: FX_TODO } }] },
          toca: { p: 'Eres DJ. Prende al menos 5 capas y después apaga el kick. Escucha qué se siente.', tipo: 'capas', s: { bpm: 126, compases: 4, p: TODO, fx: FX_TODO },
            pistas: [['kick', 'Kick'], ['clap', 'Clap'], ['hatA', 'Hat abierto'], ['hat', 'Hats'], ['bajo', 'Bajo'], ['acordes', 'Acordes'], ['melodia', 'Melodía']], meta: { min: 5, apaga: 'kick' }, bien: 'Quitar el kick es el truco más simple para crear expectativa.' },
          adivina: { q: 'Falta un sonido importante. ¿Cuál es?', s: { bpm: 126, compases: 4, p: pocas(['clap', 'hatA', 'hat', 'bajo', 'acordes', 'melodia']), fx: FX_TODO }, ops: ['El hat: "tss"', 'El kick: "tum"', 'La melodía'], ok: 1, por: 'No hay "tum". Sin kick, todo flota.' },
          lleva: { frase: 'La energía sube al sumar capas y baja al quitarlas.', palabras: [['Capa', 'Cada sonido que se apila sobre los otros.'], ['Loop', 'Un pedazo de música que se repite.']], estudio: 'En cada pista, el botón M la silencia y el botón S la deja sola.' }
        },
        {
          id: 'estructura', t: 'Intro, subida, drop, break',
          escucha: { p: 'Las canciones electrónicas tienen partes con nombre. Escucha las tres más importantes.', ops: [
            { e: 'Break', n: 'La pausa: se va el kick.', s: { bpm: 126, compases: 4, p: pocas(['acordes', 'melodia']), fx: m(FX_TODO, { 'rev.acordes': 0.5, 'rev.melodia': 0.4 }) } },
            { e: 'Subida', n: 'Algo viene: los golpes se aceleran y sube un ruido.', s: { bpm: 126, compases: 4, p: { clap: 'x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxxxxxx', acordes: stabs(PROG), riser: [[0, 0, 64]] }, fx: { 'vol.clap': 0.5 } } },
            { e: 'Drop', n: 'El momento más fuerte: vuelve todo de golpe.', s: { bpm: 126, compases: 4, p: TODO, fx: FX_TODO } }] },
          toca: { p: 'Una canción en miniatura. Intro es el comienzo y outro, el final. Escúchala entera o salta entre partes.', tipo: 'linea', meta: 4, s: { bpm: 126, compases: 4, p: m(TODO, { rim: '', riser: [[0, 0, 64]] }), fx: FX_TODO, secciones: [
            { nombre: 'Intro', compases: 4, on: ['kick', 'hatA'], e: 0.3 }, { nombre: 'Subida', compases: 4, on: ['clap', 'hat', 'acordes', 'riser'], e: 0.55, auto: { 'lp.acordes': [0.35, 1] } },
            { nombre: 'Drop', compases: 4, on: ['kick', 'clap', 'hatA', 'hat', 'bajo', 'acordes', 'melodia'], e: 1, auto: { 'lp.acordes': [1, 1] } }, { nombre: 'Break', compases: 4, on: ['acordes', 'melodia'], e: 0.25 },
            { nombre: 'Drop 2', compases: 4, on: ['kick', 'clap', 'hatA', 'hat', 'bajo', 'acordes', 'melodia'], e: 1 }, { nombre: 'Outro', compases: 4, on: ['kick', 'hatA', 'bajo'], e: 0.35 }] }, bien: 'Cada parte dura 4 compases: cuatro vueltas de 1, 2, 3, 4.' },
          adivina: { q: '¿Es la pausa sin kick o el momento más fuerte?', s: { bpm: 126, compases: 4, p: { acordes: colchon(PROG), melodia: MEL4 }, fx: { 'rev.acordes': 0.6, 'eco.melodia': 0.5, 'vol.melodia': 0.6 } }, ops: ['El momento más fuerte: drop', 'La pausa: break'], ok: 1, por: 'Sin kick ni bajo, puro espacio: es un break.' },
          lleva: { frase: 'Intro, subida, drop, break, drop, outro: energía que sube y baja.', palabras: [['Frase', 'Un grupo de compases, casi siempre 4, 8 o 16. Las partes cambian ahí.'], ['Drop', 'El momento de máxima energía, cuando vuelve todo.'], ['Break', 'La pausa, casi siempre sin kick.'], ['Subida (build-up)', 'La tensión que lleva al drop.'], ['Intro / outro', 'Comienzo y final, simples para que un DJ pueda mezclar.']], estudio: 'Arrastra los clips en la línea de tiempo para armar estas partes.' }
        },
        {
          id: 'tension', t: 'Tensión y liberación',
          escucha: { p: 'Un drop pega fuerte por lo que pasa justo antes. Compara la misma llegada con y sin preparación.', ops: [
            { e: 'Sin aviso', n: 'Entra y ya.', s: { bpm: 128, compases: 2, repite: true, p: m(pocas(['clap', 'hatA', 'hat', 'kick']), { bajo: bajoOff(33).concat(mueve(bajoOff(33), 16)), acordes: stabs([Am, Am]) }), fx: FX_TODO, secciones: [{ nombre: '', compases: 2, on: ['acordes'] }, { nombre: '', compases: 2, on: ['kick', 'clap', 'hatA', 'hat', 'bajo', 'acordes'] }] } },
            { e: 'Con tensión', n: 'Un ruido que sube, golpes que se aceleran y un silencio.', s: { bpm: 128, compases: 2, repite: true, p: m(pocas(['hatA', 'hat', 'kick']), { clap: CLAP + CLAP, tom: 'x...x...x...x...x.x.x.x.xxxx....', bajo: bajoOff(33).concat(mueve(bajoOff(33), 16)), acordes: stabs([Am, Am]), riser: [[0, 0, 28]] }), fx: FX_TODO, secciones: [{ nombre: '', compases: 2, on: ['acordes', 'tom', 'riser'], auto: { 'hp.acordes': [0, 0.8] } }, { nombre: '', compases: 2, on: ['kick', 'clap', 'hatA', 'hat', 'bajo', 'acordes'], auto: { 'hp.acordes': [0, 0] } }] } }] },
          toca: { p: 'Haz un redoble: golpes cada vez más seguidos. Llena los cuadritos punteados con el clap.', tipo: 'pasos', filas: [['clap', 'Clap']], meta: { clap: 'x...x...xxxxxxxx' }, s: esc({ clap: '', riser: [[0, 0, 16]], acordes: stabs([Am]) }, { bpm: 128, fx: { 'vol.riser': 0.8 } }), bien: 'Más golpes en menos tiempo: el cuerpo pide el drop.' },
          adivina: { q: 'Algo anuncia que viene un cambio. ¿Qué es?', s: { bpm: 126, compases: 4, p: { kick: KICK, hatA: OFF, riser: [[0, 0, 64]] }, fx: { 'vol.riser': 1.3 } }, ops: ['Golpes cada vez más seguidos', 'Un ruido que sube'], ok: 1, por: 'Se llama riser: ruido que se va poniendo más agudo.' },
          lleva: { frase: 'Primero quita y promete, después entrega. El silencio también cuenta.', palabras: [['Riser', 'Un sonido que sube para anunciar algo.'], ['Redoble', 'Golpes cada vez más seguidos.']], estudio: 'Prueba el sonido FX (subida) o el efecto Filtro antes de un drop.' }
        },
        {
          id: 'generos', t: 'Los géneros por dentro',
          escucha: { p: 'Un género es un estilo de música. Para reconocerlo, fíjate en los BPM y en dónde cae el kick.', ops: [
            { e: 'House', n: '115 a 130 BPM. Kick parejo, hat en el hueco, acordes cálidos.', s: esc({ kick: KICK, clap: CLAP, hatA: OFF, acordes: stabs([[57, 60, 64, 67]]), bajo: [[0, 33, 1.5], [3, 33, 1], [6, 36, 1.5], [10, 31, 1.5], [14, 33, 1]] }, { bpm: 122, fx: { 'rev.acordes': 0.3, duck: 0.4 } }) },
            { e: 'Techno', n: '120 a 140 BPM. Kick parejo, oscuro, casi sin melodía.', s: esc({ kick: KICK, hatA: OFF, hat: H16, rim: '...x......x.....', bajo: notas([1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15], 28, 0.8) }, { bpm: 134, fx: { 'dist.kick': 0.25, 'brillo.bajo': 0.2, 'vol.hat': 0.4, 'eco.rim': 0.7, 'rev.rim': 0.4 } }) },
            { e: 'Dubstep', n: 'Cerca de 140 BPM, pero se siente a la mitad. Bajo con LFO.', s: esc({ kick: 'x.........x.....', clap: '........x.......', hat: 'x..x..x...x..x..', lab: [[0, 33, 7.8], [8, 36, 3.8], [12, 31, 3.8]] }, { bpm: 140, fx: { corte: 0.35, reso: 0.3, lfo: 0.8, lfoVel: 3, 'rev.clap': 0.3 } }) },
            { e: 'Drum and bass', n: '160 a 180 BPM. Ritmo quebrado y bajo largo.', s: esc({ kick: 'x.........x.....', clap: '....x.......x...', hat: 'x.xox.xox.xox.xo', bajo: [[0, 33, 9], [10, 36, 5]] }, { bpm: 174, fx: { 'brillo.bajo': 0.25 } }) }] },
          toca: { p: 'Arma el ritmo base del drum and bass. Llena los cuadritos punteados de cada fila.', tipo: 'pasos', filas: [['clap', 'Clap'], ['kick', 'Kick']], meta: { kick: 'x.........x.....', clap: CLAP }, s: esc({ kick: '', clap: '', hat: 'x.xox.xox.xox.xo', bajo: [[0, 33, 9], [10, 36, 5]] }, { bpm: 174, fx: { 'brillo.bajo': 0.25 } }), bien: 'Con 4 golpes ya armaste un género.' },
          adivina: { q: 'Es rápido y el kick no va parejo. ¿Qué género es?', s: esc({ kick: 'x.........x.....', clap: '....x.......x...', hat: 'xoxoxoxoxoxoxoxo', ride: 'x...............', bajo: [[0, 31, 6], [8, 34, 7]] }, { bpm: 172, fx: { 'brillo.bajo': 0.3 } }), ops: ['House', 'Techno', 'Drum and bass'], ok: 2, por: 'Va a 172 BPM y el ritmo está quebrado.' },
          lleva: { frase: 'Un género es una combinación de BPM, ritmo y sonidos. Puedes mezclarlos.', palabras: [['House', 'Kick parejo, 115 a 130 BPM, cálido.'], ['Techno', 'Kick parejo, 120 a 140 BPM, hipnótico.'], ['Dubstep', 'Cerca de 140 BPM con sensación de mitad de velocidad.'], ['Drum and bass', 'Ritmo quebrado, 160 a 180 BPM.']], estudio: 'Elige un género, pon sus BPM y parte por el kick.' }
        }
      ]
    }
  ];
})(window.TEO);
