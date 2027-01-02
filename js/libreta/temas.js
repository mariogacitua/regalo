/*
 * libreta/temas.js
 * Curso "Teoría con libreta": temas de básico a avanzado. Cada tema es una página de la libreta de papel.
 *
 * Un tema:
 *   id      guarda el progreso: no cambiarlo
 *   t       título
 *   de      id de una lección de teoria/lecciones.js de donde toma escucha, toca, adivina y estudio (si no trae los suyos)
 *   usa     ids de temas anteriores que conviene releer
 *   escucha, toca, adivina, estudio   con el formato de teoria/lecciones.js
 *   anota   { i: idea principal, p: [puntos cortos], d: dibujo, l: cómo se lee el dibujo, m: algo propio para agregar }
 *   rec     [pregunta para responder sin mirar, respuesta]   La respuesta tiene que estar en "anota".
 *
 * Dibujos: ['grilla', [[nombre, patrón]]]  ['piano', { semitono: texto }, octavas]  ['tabla', [[celdas]]]
 *          ['escalera', [[nombre, [notas], [pasos]]]]  ['bloques', [[nombre, alto 0..1]]]  ['ondas']  ['curva', tipo]
 * Regla: ninguna palabra se usa antes de explicarla, y lo que se copia no pasa de 50 palabras.
 */
(function (T) {
  'use strict';

  var KICK = 'x...x...x...x...', CLAP = '....x.......x...', OFF = '..x...x...x...x.', H8 = 'x.x.x.x.x.x.x.x.';
  function esc(p, op) { var r = { bpm: 124, compases: 1, p: p }; for (var k in op || {}) r[k] = op[k]; return r; }
  function fila(notas, dur, desde) { return notas.map(function (n, i) { return [(desde || 0) + i * dur, n, dur * 0.9]; }); }
  function largos(acordes) { return acordes.map(function (a, i) { return [i * 16, a, 15.5, 0.8]; }); }
  function sube(a, n) { return a.map(function (x) { return x + n; }); }
  var Am = [57, 60, 64], F = [53, 57, 60], C = [55, 60, 64], G = [55, 59, 62];
  var bajoOff = [[2, 33, 1.6], [6, 33, 1.6], [10, 33, 1.6], [14, 33, 1.6]];
  var BLANCAS = [0, 2, 4, 5, 7, 9, 11];

  T.NIVELES = [
    { n: 'Básico', d: 'Desde cero: sonidos, ritmo y notas', u: [
      { id: 'u1', n: 'Los sonidos', c: '#5fd6c3', l: [
        { id: 'kick', t: 'El kick', de: 'kick',
          anota: { i: 'El kick es el "tum" que marca el paso.', p: ['Golpe grueso, siempre igual.', 'También se llama bombo.', 'Kick no es lo mismo que beat: beat es el ritmo completo.'], d: ['grilla', [['Kick', KICK]]], l: 'Cada cuadro pintado es un "tum". Más adelante aprenderás a leer este dibujo con calma.', m: 'El nombre de una canción donde sientas fuerte el kick.' },
          rec: ['¿Kick y beat son lo mismo?', 'No. El kick es un sonido; el beat es el ritmo completo.'] },
        { id: 'clap-hat', t: 'Clap y hat', de: 'clap-hat',
          anota: { i: 'Kick "tum", clap "pa", hat "tss". Juntos son la batería.', p: ['Clap: suena a aplauso.', 'Hat: platillo pequeño y brillante.', 'Hat cerrado es corto. Hat abierto queda sonando.'], d: ['tabla', [['Sonido', 'Dice', 'Pad del MPK'], ['Kick', 'tum', '1'], ['Clap', 'pa', '2'], ['Hat cerrado', 'ts', '3'], ['Hat abierto', 'tsss', '4']]], l: 'Lee cada fila de izquierda a derecha: el sonido, cómo suena y dónde tocarlo.', m: 'Inventa tu propia palabra para cada sonido, si otra te ayuda más.' },
          rec: ['¿Cuál es la diferencia entre hat cerrado y hat abierto?', 'El cerrado es corto ("ts"). El abierto queda sonando ("tsss").'] },
        { id: 'que-es-bajo', t: 'El bajo', de: 'que-es-bajo',
          anota: { i: 'El bajo es profundo, pero cambia de nota.', p: ['Grave = profundo, como un trueno.', 'Agudo = fino, como un silbido.', 'Se siente más de lo que se escucha.'], d: ['tabla', [['Kick', 'Bajo'], ['Golpe', 'Notas'], ['Siempre igual', 'Sube y baja'], ['Marca el paso', 'Se puede tararear']]], l: 'Compara las dos columnas: los dos son profundos, pero hacen cosas distintas.', m: 'Escucha una canción con audífonos y anota qué hace su bajo.' },
          rec: ['¿Cómo distingues el bajo del kick?', 'El kick es un golpe siempre igual. El bajo cambia de nota.'] },
        { id: 'que-es-melodia', t: 'Acordes y melodía', de: 'que-es-melodia',
          anota: { i: 'Acordes: notas juntas, de fondo. Melodía: notas de a una.', p: ['Los acordes dan el ánimo.', 'La melodía es lo que tarareas.'], d: ['curva', 'acordemelodia'], l: 'Los puntos son notas. Uno sobre otro suenan a la vez; uno al lado del otro, por turnos.', m: 'Una melodía que tengas pegada.' },
          rec: ['¿Qué diferencia hay entre un acorde y una melodía?', 'El acorde son varias notas a la vez. La melodía son notas una tras otra.'] },
        { id: 'todo-junto', t: 'Las partes de una canción', de: 'todo-junto', usa: ['kick', 'que-es-bajo', 'que-es-melodia'],
          anota: { i: 'Batería, bajo, acordes y melodía: con eso se arma casi todo.', p: ['Cada sonido vive en su fila, llamada pista.', 'Para oír mejor, sigue un solo sonido a la vez.'], d: ['bloques', [['Batería', 0.35], ['Bajo', 0.55], ['Acordes', 0.75], ['Melodía', 1]]], l: 'Léelo de izquierda a derecha: cada sonido que entra hace crecer la canción.', m: 'Elige una canción y marca cuáles de las 4 partes tiene.' },
          rec: ['Nombra las 4 partes de una canción electrónica.', 'Batería, bajo, acordes y melodía.'] }] },
      { id: 'u2', n: 'El ritmo', c: '#ff7a59', l: [
        { id: 'pulso', t: 'El pulso y los BPM', de: 'pulso',
          anota: { i: 'El pulso es el golpe parejo que sigues con el pie.', p: ['BPM = golpes por minuto.', 'Más BPM, más rápido.', 'El pulso lo puede marcar cualquier sonido.'], d: ['tabla', [['BPM', 'Se siente'], ['90', 'Lento, para caminar'], ['124', 'Cómodo para bailar'], ['174', 'Muy rápido']]], l: 'A la izquierda el número, a la derecha cómo se siente.', m: 'Cuenta los golpes de una canción en 15 segundos y multiplica por 4: esos son sus BPM.' },
          rec: ['¿Qué significa BPM?', 'Golpes por minuto: qué tan rápido va la canción.'] },
        { id: 'compas', t: 'Contar 1, 2, 3, 4', de: 'compas', usa: ['pulso'],
          anota: { i: 'Un compás es una vuelta de 1, 2, 3, 4.', p: ['Después del 4 se vuelve al 1.', '4/4 se lee "cuatro cuartos": 4 golpes por compás.', 'El clap suele caer en el 2 y el 4.'], d: ['tabla', [['1', '2', '3', '4'], ['tum', 'tum', 'tum', 'tum'], ['', 'pa', '', 'pa']]], l: 'Arriba los números que cuentas. Abajo, qué suena en cada uno.', m: 'Pon una canción y cuenta 8 compases marcando rayitas.' },
          rec: ['¿En qué números suele caer el clap?', 'En el 2 y en el 4.'] },
        { id: 'leer-rejilla', t: 'Cómo leer la grilla', de: 'leer-rejilla', usa: ['compas'],
          anota: { i: 'La grilla es un compás dibujado en 16 cuadritos.', p: ['Se lee de izquierda a derecha y vuelve a empezar.', 'Pintado: suena. Vacío: silencio.', 'Cada fila es un sonido.', 'Hay 4 cuadritos por cada número.'], d: ['grilla', [['Kick', KICK], ['Clap', CLAP]]], l: 'Los números de arriba son los que cuentas: 1, 2, 3, 4. Dos cuadros, uno sobre otro, suenan juntos.', m: 'Dibuja una grilla vacía. Te servirá para inventar ritmos.' },
          rec: ['¿Cuántos cuadritos tiene un compás y cuántos hay por cada número?', '16 cuadritos en total: 4 por cada número.'] },
        { id: 'rejilla', t: 'El 4x4', de: 'rejilla', usa: ['leer-rejilla'],
          anota: { i: '4x4: un kick en el 1, el 2, el 3 y el 4.', p: ['En inglés: "four on the floor", cuatro al piso.', 'El hat puede ir más rápido que el kick.', 'Más cuadritos pintados, más movimiento.'], d: ['grilla', [['Hat', H8], ['Kick', KICK]]], l: 'Aquí hay dos hats por cada kick: uno junto con él y otro en el medio.', m: 'Dibuja el 4x4 de memoria en una grilla vacía.' },
          rec: ['¿Dónde van los kicks en un 4x4?', 'Uno en cada número: 1, 2, 3 y 4.'] },
        { id: 'contratiempo', t: 'El contratiempo', de: 'contratiempo', usa: ['leer-rejilla', 'rejilla'],
          anota: { i: 'El contratiempo es el hueco justo al medio entre dos golpes.', p: ['Se cuenta "1 y 2 y 3 y 4 y". Los "y" son el contratiempo.', 'Poner ahí el hat abierto hace rebotar la música.'], d: ['grilla', [['Hat', OFF], ['Kick', KICK]]], l: 'Kick y hat nunca están uno sobre otro: se turnan.', m: 'Di en voz alta "tum, tss, tum, tss" mientras miras tu dibujo.' },
          rec: ['¿Cómo se cuenta para encontrar el contratiempo?', '"1 y 2 y 3 y 4 y": cae en cada "y".'] }] },
      { id: 'u3', n: 'Las notas', c: '#ffc94d', l: [
        { id: 'altura', t: 'Grave, agudo y octavas', de: 'altura',
          anota: { i: 'Una nota es aire vibrando. Más rápido, más agudo.', p: ['Se mide en hercios (Hz): vibraciones por segundo.', 'El doble de vibraciones es una octava.', 'Octava: la misma nota, más aguda.'], d: ['curva', 'vibra'], l: 'Arriba una vibración lenta: grave. Abajo una rápida: aguda.', m: 'Toca la misma nota en dos alturas y anota cómo cambia la sensación.' },
          rec: ['Si un La vibra a 220 Hz, ¿a cuánto vibra el La de una octava más arriba?', 'A 440 Hz: el doble.'] },
        { id: 'doce', t: 'Las 12 notas', usa: ['altura'],
          escucha: { p: 'El teclado parece enorme, pero son solo 12 notas que se repiten: 7 blancas y 5 negras.', ops: [
            { e: 'Las 7 blancas', n: 'Do, Re, Mi, Fa, Sol, La, Si. Y otra vez Do.', s: esc({ melodia: fila([60, 62, 64, 65, 67, 69, 71, 72], 2) }, { bpm: 100 }) },
            { e: 'Las 12', n: 'Blancas y negras, una por una, sin saltarse ninguna.', s: esc({ melodia: fila([60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72], 2) }, { bpm: 130, compases: 2 }) },
            { e: 'Semitono', n: 'De una tecla a la de al lado: un paso mínimo.', s: esc({ melodia: [[0, 64, 4], [4, 65, 6]] }, { bpm: 100 }) },
            { e: 'Tono', n: 'Dos semitonos: un paso un poco más grande.', s: esc({ melodia: [[0, 60, 4], [4, 62, 6]] }, { bpm: 100 }) }] },
          toca: { p: 'Toca 5 teclas vecinas sin saltarte ninguna: Do, Do♯, Re, Re♯, Mi. El signo ♯ se lee "sostenido".', tipo: 'teclado', inst: 'melodia', marca: [0, 1, 2, 3, 4], meta: { frases: [[0, 1, 2, 3, 4]] }, bien: 'Avanzaste 4 semitonos: cuatro pasos mínimos.' },
          adivina: { q: 'Suenan dos notas. ¿Están pegadas (un semitono) o muy lejos?', s: esc({ melodia: [[0, 64, 4], [4, 65, 6]] }, { bpm: 90 }), ops: ['Pegadas', 'Muy lejos'], ok: 0, por: 'Son Mi y Fa: un semitono.' },
          anota: { i: 'Son 12 notas que se repiten: 7 blancas y 5 negras.', p: ['♯ (sostenido): la tecla de la derecha.', 'Semitono: a la tecla de al lado.', 'Tono: dos semitonos.', 'Entre Mi y Fa, y entre Si y Do, no hay negra.'], d: ['piano', { 0: 'Do C', 2: 'Re D', 4: 'Mi E', 5: 'Fa F', 7: 'Sol G', 9: 'La A', 11: 'Si B' }, 1], l: 'Cada tecla blanca lleva su nombre en español y en inglés. El Do está a la izquierda de las dos negras juntas.', m: 'Escribe al lado los nombres de las 5 negras: Do♯, Re♯, Fa♯, Sol♯, La♯.' },
          rec: ['¿Entre qué teclas blancas no hay una negra?', 'Entre Mi y Fa, y entre Si y Do.'], estudio: 'En el editor de notas, las teclas de la izquierda son estas mismas 12, acostadas.' },
        { id: 'escala', t: 'La escala', de: 'escala', usa: ['doce'],
          anota: { i: 'Una escala es un grupo de 7 notas que combinan.', p: ['Elegir menos notas hace más fácil acertar.', 'La menor usa solo teclas blancas.', 'Una nota de fuera no está prohibida: llama la atención.'], d: ['piano', { 9: 'La', 11: 'Si', 0: 'Do', 2: 'Re', 4: 'Mi', 5: 'Fa', 7: 'Sol' }, 1], l: 'Las teclas con nombre son La menor. Si partes desde La, tocas la escala en orden.', m: 'Anota 4 notas de la escala que te hayan gustado juntas.' },
          rec: ['¿Qué teclas usa la escala de La menor?', 'Solo las blancas: La, Si, Do, Re, Mi, Fa, Sol.'] },
        { id: 'tonica', t: 'La tónica', de: 'tonica', usa: ['escala'],
          anota: { i: 'La tónica es la nota casa: ahí la música descansa.', p: ['Le da el nombre a la escala. En La menor, es La.', 'Terminar en ella suena a respuesta.', 'Terminar en otra suena a pregunta.'], d: ['curva', 'casa'], l: 'La línea es una melodía: se aleja de casa, crea tensión y vuelve a descansar.', m: 'Escribe una frase de 5 notas que termine en La.' },
          rec: ['¿Qué se siente cuando una melodía termina en la tónica?', 'Descanso: suena terminada, como una respuesta.'] }] }
    ] },
    { n: 'Intermedio', d: 'Groove, acordes, sonido, mezcla y canción', u: [
      { id: 'u4', n: 'Ritmo con gracia', c: '#ff9d5c', l: [
        { id: 'sincopa', t: 'La síncopa', de: 'sincopa', usa: ['leer-rejilla', 'rejilla'],
          anota: { i: 'Síncopa: un golpe fuerte donde no se espera.', p: ['Los lugares esperados son el 1, 2, 3 y 4.', 'Sacar un kick de ahí quiebra el ritmo.', 'Un ritmo quebrado se llama breakbeat.'], d: ['grilla', [['Clap', CLAP], ['Kick', 'x.....x...x.....']]], l: 'Mira la fila del kick: después del primero, ninguno cae debajo de un número.', m: 'Inventa un ritmo quebrado en tu grilla y luego tócalo.' },
          rec: ['¿Qué es una síncopa?', 'Un golpe fuerte en un lugar donde no se espera.'] },
        { id: 'swing', t: 'El swing', de: 'swing', usa: ['leer-rejilla'],
          anota: { i: 'El swing atrasa un cuadrito sí y uno no.', p: ['50% es recto, como un reloj.', 'Cerca de 66% suena a trote.', 'Groove: las ganas de moverse que da un ritmo.'], d: ['curva', 'swing'], l: 'Cada raya es un golpe. Arriba están parejas; abajo, una por medio llega tarde.', m: 'Anota el porcentaje de swing que más te gustó.' },
          rec: ['¿Qué golpes mueve el swing?', 'Uno por medio: los atrasa un poquito.'] },
        { id: 'acentos', t: 'Fuerte y suave', usa: ['leer-rejilla'],
          escucha: { p: 'Un golpe no solo suena o calla: también puede sonar fuerte o suave. Los fuertes se llaman acentos.', grilla: [['hat', 'Hat'], ['kick', 'Kick']], ops: [
            { e: 'Todo igual', n: 'Los 16 hats con la misma fuerza. Cansa.', s: esc({ kick: KICK, hat: 'x'.repeat(16) }) },
            { e: 'Con acentos', n: 'Mismos cuadritos, pero solo algunos van fuertes. Respira.', s: esc({ kick: KICK, hat: 'ooxoooxoooxoooxo' }, { fx: { 'vol.hat': 1.3 } }) }] },
          toca: { p: 'El hat ya suena suave en todos los cuadritos. Pinta 4 o más para que esos suenen fuertes.', tipo: 'pasos', filas: [['hat', 'Hat fuerte']], libre: { hat: { min: 4, fuera: 1 } }, s: esc({ kick: KICK, hat: 'o'.repeat(16) }, { fx: { 'vol.hat': 1.3 } }), bien: 'Con la misma cantidad de golpes, ahora hay una frase.' },
          adivina: { q: 'Escucha el "ts" del hat. ¿Son todos iguales, o unos más fuertes que otros?', s: esc({ kick: KICK, hat: 'xoooxoooxoooxooo' }, { fx: { 'vol.hat': 1.3 } }), ops: ['Todos iguales', 'Unos más fuertes'], ok: 1, por: 'Uno de cada cuatro va acentuado.' },
          anota: { i: 'Acento: un golpe más fuerte que los demás.', p: ['La fuerza se llama velocidad y va de 1 a 127.', 'Golpes muy suaves entre los fuertes: notas fantasma.', 'Variar la fuerza hace humano el ritmo.'], d: ['curva', 'acentos'], l: 'Cada barra es un golpe. Más alta es más fuerte.', m: 'Dibuja tu propio patrón de barras altas y bajas.' },
          rec: ['¿Entre qué números va la velocidad de un golpe?', 'De 1 a 127. Más alto, más fuerte.'], estudio: 'En el MPK, la velocidad depende de qué tan fuerte golpeas el pad.' }] },
      { id: 'u5', n: 'Acordes y melodías', c: '#7ddc7a', l: [
        { id: 'receta', t: 'La receta de las escalas', usa: ['doce', 'escala'],
          escucha: { p: 'Una escala se arma con pasos de tono (T) y semitono (S). Cambiar el orden de los pasos cambia el ánimo.', ops: [
            { e: 'Mayor', n: 'T T S T T T S. A mucha gente le suena luminosa.', s: esc({ melodia: fila([57, 59, 61, 62, 64, 66, 68, 69], 2) }, { bpm: 110 }) },
            { e: 'Menor', n: 'T S T T S T T. A mucha gente le suena oscura.', s: esc({ melodia: fila([57, 59, 60, 62, 64, 65, 67, 69], 2) }, { bpm: 110 }) }] },
          toca: { p: 'Toca Do mayor: todas las blancas, de Do a Do. Cuenta los pasos: tono, tono, semitono, tono, tono, tono, semitono.', tipo: 'teclado', inst: 'melodia', marca: BLANCAS, casa: 0, meta: { frases: [[0, 2, 4, 5, 7, 9, 11, 0]] }, bien: 'Esa misma receta funciona desde cualquier tecla.' },
          adivina: { q: '¿Te suena luminosa (mayor) u oscura (menor)?', s: esc({ melodia: fila([60, 62, 63, 65, 67, 68, 70, 72], 2) }, { bpm: 110 }), ops: ['Mayor', 'Menor'], ok: 1, por: 'Es Do menor: T S T T S T T partiendo de Do.' },
          anota: { i: 'Una escala es una receta de tonos (T) y semitonos (S).', p: ['Mayor: T T S T T T S.', 'Menor: T S T T S T T.', 'Parte en cualquier nota: esa es la tónica.'], d: ['escalera', [['Do mayor', ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do'], ['T', 'T', 'S', 'T', 'T', 'T', 'S']], ['La menor', ['La', 'Si', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La'], ['T', 'S', 'T', 'T', 'S', 'T', 'T']]]], l: 'Entre cada par de notas está el paso que las separa: T salta una tecla, S va a la de al lado.', m: 'Arma Mi menor con la receta: Mi, Fa♯, Sol, La, Si, Do, Re.' },
          rec: ['Escribe la receta de la escala menor.', 'T S T T S T T.'], estudio: 'Elige una tónica antes de empezar y anota su escala en tu libreta.' },
        { id: 'intervalos', t: 'Intervalos', usa: ['doce'],
          escucha: { p: 'Un intervalo es la distancia entre dos notas, contada en semitonos. Cada distancia tiene su carácter.', ops: [
            { e: '1: semitono', n: 'Pegadas. Tensión, como película de miedo.', s: esc({ acordes: [[0, [57, 58], 14]] }) },
            { e: '3: tercera menor', n: 'Oscura, íntima.', s: esc({ acordes: [[0, [57, 60], 14]] }) },
            { e: '4: tercera mayor', n: 'Luminosa.', s: esc({ acordes: [[0, [57, 61], 14]] }) },
            { e: '7: quinta', n: 'Firme, abierta, sin ánimo definido.', s: esc({ acordes: [[0, [57, 64], 14]] }) }] },
          toca: { p: 'Toca La y Mi: una quinta. Después La y Do: una tercera menor.', tipo: 'teclado', inst: 'acordes', marca: [9, 0, 4], meta: { frases: [[9, 4], [9, 0]] }, bien: 'Con esas dos distancias se arma un acorde menor.' },
          adivina: { q: 'Dos notas a la vez. ¿Suenan firmes o chocan?', s: esc({ acordes: [[0, [60, 61], 14]] }), ops: ['Firmes: quinta', 'Chocan: semitono'], ok: 1, por: 'Están pegadas, a un semitono.' },
          anota: { i: 'Intervalo: la distancia entre dos notas, en semitonos.', p: ['Se cuenta tecla por tecla, sin contar la primera.'], d: ['tabla', [['Semitonos', 'Nombre', 'Suena'], ['1', 'Semitono', 'Tenso'], ['3', 'Tercera menor', 'Oscuro'], ['4', 'Tercera mayor', 'Luminoso'], ['7', 'Quinta', 'Firme'], ['12', 'Octava', 'La misma nota']]], l: 'Cada fila es una distancia: cuántas teclas, cómo se llama y qué se siente.', m: 'Agrega una palabra tuya para describir cada uno.' },
          rec: ['¿Cuántos semitonos tiene una quinta?', '7.'], estudio: 'Duplica tu bajo una quinta más arriba y escucha cómo gana cuerpo.' },
        { id: 'acorde', t: 'Armar acordes', de: 'acorde', usa: ['intervalos'],
          anota: { i: 'Acorde: 3 notas, saltando una de la escala entre medio.', p: ['La primera se llama fundamental y le da el nombre.', 'Menor: fundamental, +3 y +7 semitonos.', 'Mayor: fundamental, +4 y +7 semitonos.'], d: ['piano', { 9: 'La', 12: 'Do', 16: 'Mi' }, 2], l: 'La, Do y Mi forman La menor. Desde La, Do está a 3 teclas y Mi a 7.', m: 'Arma Do mayor con la receta (+4 y +7): Do, Mi, Sol.' },
          rec: ['¿Cuál es la única nota que cambia entre un acorde mayor y uno menor?', 'La del medio: +4 en el mayor, +3 en el menor.'] },
        { id: 'numeros', t: 'Progresiones con números', de: 'progresion', usa: ['escala', 'acorde'],
          escucha: { p: 'Una progresión es una fila de acordes. Si numeras las notas de la escala, puedes llevarla a cualquier tónica.', ops: [
            { e: 'En La menor', n: 'La menor, Fa, Do, Sol. En números: 1, 6, 3, 7.', s: esc({ kick: KICK, acordes: largos([Am, F, C, G]) }, { compases: 4 }) },
            { e: 'En Do menor', n: 'Otras notas, los mismos números: 1, 6, 3, 7. Se reconoce igual.', s: esc({ kick: KICK, acordes: largos([sube(Am, 3), sube(F, 3), sube(C, 3), sube(G, 3)]) }, { compases: 4 }) },
            { e: 'Otra: 1, 4, 1, 5', n: 'La menor, Re menor, La menor, Mi menor. Más oscura.', s: esc({ kick: KICK, acordes: largos([Am, [57, 62, 65], Am, [55, 59, 64]]) }, { compases: 4 }) }] },
          anota: { i: 'Progresión: acordes en orden, con números que sirven en cualquier tónica.', p: ['Minúscula: acorde menor. Mayúscula: mayor.', 'Muy usada: i, VI, III, VII.', 'En La menor: La m, Fa, Do, Sol.'], d: ['tabla', [['i', 'III', 'iv', 'v', 'VI', 'VII'], ['1', '3', '4', '5', '6', '7'], ['La m', 'Do', 'Re m', 'Mi m', 'Fa', 'Sol']]], l: 'Arriba el número romano, al medio el número común y abajo el acorde en La menor. La "m" es menor.', m: 'Inventa una progresión de 4 números que empiece en i.' },
          rec: ['¿Qué significan i, VI, III, VII en La menor?', 'La menor, Fa, Do y Sol.'], estudio: 'Anota tus progresiones con números: así las puedes subir o bajar sin rehacerlas.' },
        { id: 'septimas', t: 'Acordes con séptima', de: 'septimas', usa: ['acorde'],
          anota: { i: 'Séptima: una cuarta nota que suaviza el acorde.', p: ['Sigue la receta: salta una y agrega otra.', 'La menor séptima: La, Do, Mi, Sol.', 'Se escribe Am7. "Am" es La menor en inglés.'], d: ['piano', { 9: 'La', 12: 'Do', 16: 'Mi', 19: 'Sol' }, 2], l: 'Son cuatro teclas blancas, siempre con una blanca libre entre medio.', m: 'Arma la séptima de Fa: Fa, La, Do, Mi.' },
          rec: ['¿Qué nota le agregas a La, Do, Mi para hacer La menor séptima?', 'Sol.'] },
        { id: 'bajo', t: 'La línea de bajo', de: 'bajo', usa: ['acorde', 'contratiempo'],
          anota: { i: 'El bajo toca la fundamental del acorde y deja espacio al kick.', p: ['En el hueco: rebota.', 'Tres notas entre kicks: bajo rodante, empuja.', 'Notas cortas: más ritmo. Largas: más peso.'], d: ['grilla', [['Bajo', '.xxx.xxx.xxx.xxx'], ['Kick', KICK]]], l: 'Este es el bajo rodante: llena todo lo que el kick deja libre.', m: 'Escribe las fundamentales de tu progresión: son las notas de tu bajo.' },
          rec: ['¿Qué nota del acorde es la más segura para el bajo?', 'La fundamental, la que le da el nombre.'] },
        { id: 'riff', t: 'El riff', de: 'riff', usa: ['tonica'],
          anota: { i: 'Riff: una melodía corta que se repite.', p: ['Con 3 a 5 notas basta.', 'Repite 3 veces y cambia la cuarta.', 'Los silencios también son parte.'], d: ['bloques', [['Igual', 0.5], ['Igual', 0.5], ['Igual', 0.5], ['Cambia', 1]]], l: 'Cada bloque es una vuelta del riff. Solo la última es distinta.', m: 'Anota un riff tuyo con nombres de notas.' },
          rec: ['¿Cómo haces que un riff se recuerde sin aburrir?', 'Lo repites y cambias un detalle, por ejemplo en la cuarta vuelta.'] }] },
      { id: 'u6', n: 'Diseñar sonidos', c: '#5cc8ff', l: [
        { id: 'ondas', t: 'Las formas de onda', de: 'ondas', usa: ['altura'],
          anota: { i: 'La onda es la materia prima de un sintetizador.', p: ['Sintetizador o sinte: instrumento que fabrica sonidos.', 'Oscilador: la parte que crea la onda.', 'Más esquinas, más brillo.'], d: ['ondas'], l: 'Cada dibujo es una vibración vista de cerca. Las redondas suenan suaves; las con puntas, brillantes.', m: 'Ponle un apodo a cada onda según cómo te suena.' },
          rec: ['¿Cuál onda es la más suave y cuál la más brillante?', 'La seno es la más suave; la sierra, la más brillante.'] },
        { id: 'filtro', t: 'El filtro', de: 'filtro', usa: ['ondas'],
          anota: { i: 'El filtro quita parte del sonido.', p: ['Corte: desde dónde empieza a quitar.', 'Resonancia: refuerza justo ese punto.', 'Abierto brilla; cerrado suena desde lejos.'], d: ['curva', 'filtro'], l: 'Izquierda es grave, derecha es agudo. Donde la línea cae, el sonido desaparece.', m: 'Gira K1 en el MPK y anota en qué punto te gusta más.' },
          rec: ['¿Qué hace la resonancia?', 'Refuerza el sonido justo en el punto de corte.'] },
        { id: 'envolvente', t: 'La envolvente', de: 'envolvente',
          anota: { i: 'La envolvente es la vida de una nota: cómo aparece y se va.', p: ['Ataque: cuánto tarda en aparecer.', 'Caída: cuánto baja después del golpe.', 'Sostenido: cuánto queda mientras mantienes.', 'Cola: cuánto tarda en irse.'], d: ['curva', 'adsr'], l: 'De izquierda a derecha pasa el tiempo. Más alto es más volumen.', m: 'Dibuja la envolvente de un aplauso y la de una ola.' },
          rec: ['Nombra las 4 partes de la envolvente.', 'Ataque, caída, sostenido y cola. En inglés, ADSR.'] },
        { id: 'lfo', t: 'El LFO', de: 'lfo', usa: ['filtro'],
          anota: { i: 'El LFO es una onda lenta que mueve una perilla por ti.', p: ['No se escucha: se nota lo que mueve.', 'Velocidad: qué tan rápido se mueve.', 'Cantidad: cuánto la mueve.'], d: ['curva', 'lfo'], l: 'La línea sube y baja sola: así se mueve la perilla en el tiempo.', m: 'Anota 3 cosas que te gustaría mover con un LFO.' },
          rec: ['¿Un LFO se escucha?', 'No. Se nota porque mueve otra cosa, como el filtro.'] },
        { id: 'sampling', t: 'Samples', de: 'sampling',
          anota: { i: 'Sample: un pedazo de audio grabado que usas en tu música.', p: ['Más rápido, más agudo. Más lento, más grave.', 'También se puede cortar o dar vuelta.', 'One shot: un solo golpe. Loop: un pedazo que se repite.'], d: ['tabla', [['Qué haces', 'Qué pasa'], ['Acelerar', 'Más agudo y corto'], ['Frenar', 'Más grave y largo'], ['Dar vuelta', 'Crece en vez de apagarse']]], l: 'A la izquierda lo que haces; a la derecha, lo que escuchas.', m: 'Haz una lista de 5 sonidos de tu casa para grabar.' },
          rec: ['¿Qué le pasa a un sample si lo pones más lento?', 'Suena más grave y dura más.'] }] },
      { id: 'u7', n: 'La mezcla', c: '#b79bff', l: [
        { id: 'volumen', t: 'El volumen', de: 'volumen',
          anota: { i: 'Mezclar es elegir el volumen de cada sonido.', p: ['Fuerte se siente cerca; suave, lejos.', 'Para bailar mandan kick y bajo.', 'Primero baja lo que molesta.'], d: ['bloques', [['Kick', 1], ['Bajo', 0.85], ['Clap', 0.65], ['Acordes', 0.5], ['Melodía', 0.5], ['Hat', 0.35]]], l: 'Más alto es más volumen. Es un punto de partida, no una regla.', m: 'Escucha una canción y ordena sus sonidos del más fuerte al más suave.' },
          rec: ['Si algo no se escucha, ¿qué pruebas primero?', 'Bajar lo que lo tapa, antes de subir lo que falta.'] },
        { id: 'eq', t: 'Ecualizar', de: 'eq', usa: ['volumen'],
          anota: { i: 'Ecualizar: quitarle a cada sonido la parte que no necesita.', p: ['EQ es la abreviación de ecualizador.', 'Dos sonidos en la misma zona se tapan.', 'Graves: solo para kick y bajo.'], d: ['tabla', [['Zona', 'Quién vive ahí'], ['Graves', 'Kick y bajo'], ['Medios', 'Acordes, melodía, clap'], ['Agudos', 'Hat y brillo']]], l: 'Lee cada zona como un piso de un edificio: un lugar para cada uno.', m: 'Anota qué sonidos de tu canción pelean por el mismo piso.' },
          rec: ['¿A quiénes les dejas los graves?', 'Al kick y al bajo.'] },
        { id: 'espacio', t: 'Reverb y eco', de: 'espacio',
          anota: { i: 'Reverb: una sala. Eco: repeticiones.', p: ['Seco (sin efecto) se siente cerca.', 'Mojado (con efecto) se siente lejos.', 'El kick casi siempre va seco.'], d: ['curva', 'eco'], l: 'Cada raya es un sonido que rebota. En la reverb los rebotes se pegan; en el eco se distinguen.', m: 'Aplaude en el baño y en tu pieza. Anota la diferencia.' },
          rec: ['¿Cómo distingues el eco de la reverb?', 'En el eco cuentas las repeticiones; en la reverb se funden.'] },
        { id: 'estereo', t: 'Izquierda y derecha', de: 'estereo',
          anota: { i: 'Paneo: poner un sonido a la izquierda, al centro o a la derecha.', p: ['Al centro: kick, bajo y lo importante.', 'A los lados: adornos.', 'Se escucha mejor con audífonos.'], d: ['curva', 'pan'], l: 'Es una pista de baile vista desde arriba: tú estás abajo, al medio.', m: 'Dibuja dónde está cada sonido de una canción que te guste.' },
          rec: ['¿Qué sonidos dejas al centro?', 'El kick, el bajo y lo más importante.'] },
        { id: 'sidechain', t: 'El sidechain', de: 'sidechain', usa: ['volumen'],
          anota: { i: 'Sidechain: cuando suena el kick, los demás se agachan.', p: ['Poco: limpia la mezcla.', 'Mucho: bombea y se vuelve ritmo.', 'Así el kick siempre pasa.'], d: ['curva', 'duck'], l: 'La línea es el volumen de los acordes. Cada caída es un kick.', m: 'Busca una canción que bombee y anota su nombre.' },
          rec: ['¿Qué sonido controla el volumen de los demás en el sidechain?', 'El kick.'] },
        { id: 'dinamica', t: 'Compresión y distorsión', de: 'dinamica', usa: ['acentos'],
          anota: { i: 'Comprimir empareja. Distorsionar ensucia.', p: ['Compresor: baja lo fuerte y lo suave se nota más.', 'Distorsión: deforma la onda y agrega filo.', 'Poca da calor; mucha da rabia.'], d: ['curva', 'comp'], l: 'Las barras son golpes. A la izquierda, desparejos; a la derecha, comprimidos.', m: 'Elige un sonido de tu canción para ensuciar.' },
          rec: ['¿Qué hace un compresor?', 'Baja lo fuerte, y así lo suave se nota más.'] }] },
      { id: 'u8', n: 'Armar la canción', c: '#ff8fb8', l: [
        { id: 'capas', t: 'Sumar y quitar capas', de: 'capas', usa: ['todo-junto'],
          anota: { i: 'La energía sube al sumar capas y baja al quitarlas.', p: ['Capa: cada sonido que se apila.', 'Quitar el kick crea ganas de que vuelva.', 'Un pedazo que se repite se llama loop.'], d: ['grilla', [['Melodía', '............xxxx'], ['Acordes', '........xxxxxxxx'], ['Bajo', '....xxxxxxxxxxxx'], ['Kick', 'xxxxxxxxxxxxxxxx']]], l: 'Aquí cada cuadrito es un compás completo. Los sonidos entran de a uno.', m: 'Elige en qué orden entrarían tus sonidos.' },
          rec: ['¿Cómo bajas la energía sin cambiar las notas?', 'Quitando capas, por ejemplo el kick.'] },
        { id: 'estructura', t: 'Las partes de un tema', de: 'estructura', usa: ['capas', 'compas'],
          anota: { i: 'Intro, subida, drop, break, drop, outro.', p: ['Drop: el momento más fuerte.', 'Break: la pausa, casi siempre sin kick.', 'Subida: la tensión que lleva al drop.', 'Cambia cada 4, 8 o 16 compases.'], d: ['bloques', [['Intro', 0.3], ['Subida', 0.55], ['Drop', 1], ['Break', 0.25], ['Drop', 1], ['Outro', 0.35]]], l: 'Es el mapa de energía de la canción: más alto, más fuerte.', m: 'Dibuja el mapa de una canción mientras la escuchas.' },
          rec: ['¿Qué parte viene justo antes del drop y para qué sirve?', 'La subida: crea tensión.'] },
        { id: 'tension', t: 'Tensión y liberación', de: 'tension', usa: ['estructura'],
          anota: { i: 'Primero promete, después entrega.', p: ['Riser: un ruido que sube.', 'Redoble: golpes cada vez más seguidos.', 'Silencio justo antes: el drop pega más.'], d: ['grilla', [['Clap', 'x...x...xxxxxx..']]], l: 'Los golpes se juntan y al final hay dos cuadritos vacíos: el silencio antes del drop.', m: 'Escribe tu receta de 3 pasos para anunciar un drop.' },
          rec: ['Nombra 3 recursos para crear tensión.', 'Riser, redoble y silencio.'] },
        { id: 'generos', t: 'Los géneros', de: 'generos', usa: ['pulso', 'rejilla', 'sincopa'],
          anota: { i: 'Un género es una mezcla de BPM, ritmo y sonidos.', p: ['Fíjate primero en los BPM y en el kick.'], d: ['tabla', [['Género', 'BPM', 'Kick'], ['House', '115 a 130', 'Parejo'], ['Techno', '120 a 140', 'Parejo, oscuro'], ['Dubstep', 'Cerca de 140', 'Se siente a la mitad'], ['Drum and bass', '160 a 180', 'Quebrado']]], l: 'Cada fila es un género. Son rangos típicos, no leyes.', m: 'Agrega una canción de ejemplo en cada fila.' },
          rec: ['¿Qué diferencia al house del drum and bass?', 'El house va a 115-130 con kick parejo; el drum and bass, a 160-180 con ritmo quebrado.'] }] }
    ] },
    { n: 'Avanzado', d: 'Más color, sonidos propios y terminar temas', u: [
      { id: 'u9', n: 'Armonía con color', c: '#a5d65a', l: [
        { id: 'inversiones', t: 'Inversiones', usa: ['acorde', 'numeros'],
          escucha: { p: 'Un acorde sigue siendo el mismo aunque cambies el orden de sus notas. Eso se llama inversión, y evita los saltos.', ops: [
            { e: 'Sin invertir', n: 'Todos parten de su fundamental: la mano salta.', s: esc({ kick: KICK, acordes: largos([Am, F, [48, 52, 55], [55, 59, 62]]) }, { compases: 4 }) },
            { e: 'Con inversiones', n: 'Mismos acordes, notas cercanas: fluye.', s: esc({ kick: KICK, acordes: largos([Am, [57, 60, 65], [55, 60, 64], [55, 59, 62]]) }, { compases: 4 }) }] },
          toca: { p: 'Toca La menor en dos órdenes, nota por nota. Primero La, Do, Mi. Después Do, Mi, La, con el La de más arriba.', tipo: 'teclado', inst: 'acordes', marca: [9, 0, 4], meta: { frases: [[9, 0, 4], [0, 4, 9]] }, bien: 'Mismas tres notas, otro orden: es una inversión.' },
          adivina: { q: '¿En cuál los acordes se mueven más suave, sin saltos?', suenan: [{ e: 'A', s: esc({ acordes: largos([Am, [57, 60, 65], [55, 60, 64], [55, 59, 62]]) }, { compases: 4, bpm: 140 }) }, { e: 'B', s: esc({ acordes: largos([Am, [65, 69, 72], [48, 52, 55], [67, 71, 74]]) }, { compases: 4, bpm: 140 }) }], ops: ['A', 'B'], ok: 0, por: 'En A las notas apenas se mueven entre un acorde y otro.' },
          anota: { i: 'Inversión: el mismo acorde con las notas en otro orden.', p: ['Mantén quietas las notas que se repiten.', 'Mueve las demás a la tecla más cercana.'], d: ['tabla', [['', 'La m', 'Fa', 'Do', 'Sol'], ['Arriba', 'Mi', 'Fa', 'Mi', 'Re'], ['Medio', 'Do', 'Do', 'Do', 'Si'], ['Abajo', 'La', 'La', 'Sol', 'Sol']]], l: 'Cada columna es un acorde. Sigue una fila: cada dedo se mueve muy poco.', m: 'Haz la misma tabla con tu progresión.' },
          rec: ['¿Para qué sirven las inversiones?', 'Para pasar de un acorde a otro sin saltos.'], estudio: 'En el editor de notas, sube o baja una nota del acorde 12 semitonos: eso es invertir.' },
        { id: 'sus', t: 'Acordes suspendidos', usa: ['acorde', 'intervalos'],
          escucha: { p: 'Si cambias la nota del medio, el acorde deja de ser mayor o menor: queda suspendido, flotando.', ops: [
            { e: 'Sus4', n: 'La, Re, Mi. Pide resolverse.', s: esc({ kick: KICK, acordes: [[0, [57, 62, 64], 15]] }) },
            { e: 'Sus2', n: 'La, Si, Mi. Abierto, espacial.', s: esc({ kick: KICK, acordes: [[0, [57, 59, 64], 15]] }) },
            { e: 'Sus4 que resuelve', n: 'El Re baja a Do: la tensión se suelta.', s: esc({ kick: KICK, acordes: [[0, [57, 62, 64], 15], [16, Am, 15]] }, { compases: 2 }) }] },
          toca: { p: 'Arma La sus4: La, Re, Mi. Con el mouse las teclas quedan apretadas.', tipo: 'teclado', inst: 'acordes', marca: [9, 2, 4], meta: { acorde: [9, 2, 4] }, bien: 'Ahora cambia el Re por Do y escucha cómo descansa.' },
          adivina: { q: 'Escucha el final. ¿La tensión se suelta o queda flotando?', s: esc({ acordes: [[0, [57, 62, 64], 15], [16, Am, 15]] }, { compases: 2 }), ops: ['Se suelta', 'Queda flotando'], ok: 0, por: 'El segundo acorde es La menor: el Re bajó a Do.' },
          anota: { i: 'Suspendido: un acorde sin la nota que lo hace mayor o menor.', p: ['Sus2: fundamental, +2, +7.', 'Sus4: fundamental, +5, +7.', 'Resolver: volver al acorde normal.'], d: ['piano', { 9: 'La', 11: 'sus2', 12: 'Do', 14: 'sus4', 16: 'Mi' }, 2], l: 'La y Mi se quedan. En el medio eliges: Si (sus2), Do (menor) o Re (sus4).', m: 'Prueba un sus en el último acorde de tu progresión.' },
          rec: ['¿Qué nota del acorde se cambia para hacerlo suspendido?', 'La del medio, la que lo hacía mayor o menor.'], estudio: 'Un sus largo con Reverb es un buen fondo para un break.' },
        { id: 'modos', t: 'Modos: dórico y frigio', usa: ['receta', 'tonica'],
          escucha: { p: 'Un modo es una escala menor con una nota cambiada. Cambia poco, pero el color es otro. La tónica sigue siendo La.', ops: [
            { e: 'Menor', n: 'La de siempre.', s: esc({ kick: KICK, bajo: bajoOff, melodia: fila([69, 71, 72, 74, 76, 77, 76, 72], 2) }) },
            { e: 'Dórico', n: 'La sexta nota sube un semitono: más cálido.', s: esc({ kick: KICK, bajo: bajoOff, melodia: fila([69, 71, 72, 74, 76, 78, 76, 72], 2) }) },
            { e: 'Frigio', n: 'La segunda nota baja un semitono: más oscuro.', s: esc({ kick: KICK, bajo: bajoOff, melodia: fila([69, 70, 72, 74, 76, 77, 76, 70], 2) }) }] },
          toca: { p: 'Las teclas de color son La frigio. Toca 8 notas y busca la tensión entre La y la negra de al lado.', tipo: 'teclado', inst: 'melodia', marca: [9, 10, 0, 2, 4, 5, 7], casa: 9, s: esc({ kick: KICK, bajo: bajoOff }, { bpm: 132 }), meta: { cuenta: 8, de: [9, 10, 0, 2, 4, 5, 7] }, bien: 'Ese semitono pegado a la tónica es el sabor del frigio.' },
          adivina: { q: '¿Cuál suena más oscuro y tenso?', suenan: [{ e: 'A', s: esc({ bajo: bajoOff, melodia: fila([69, 71, 72, 74, 76, 78, 76, 72], 2) }) }, { e: 'B', s: esc({ bajo: bajoOff, melodia: fila([69, 70, 72, 70, 69, 70, 72, 70], 2) }) }], ops: ['A', 'B'], ok: 1, por: 'B es frigio: insiste en el semitono pegado a La.' },
          anota: { i: 'Modo: una escala menor con una nota cambiada.', p: ['Dórico: la sexta sube un semitono. Cálido.', 'Frigio: la segunda baja un semitono. Oscuro.'], d: ['tabla', [['Nota', '1', '2', '3', '4', '5', '6', '7'], ['Menor', 'La', 'Si', 'Do', 'Re', 'Mi', 'Fa', 'Sol'], ['Dórico', 'La', 'Si', 'Do', 'Re', 'Mi', 'Fa♯', 'Sol'], ['Frigio', 'La', 'La♯', 'Do', 'Re', 'Mi', 'Fa', 'Sol']]], l: 'Compara cada fila con la primera y encierra en un círculo la nota que cambia.', m: '¿Cuál va más contigo? Anótalo con una palabra.' },
          rec: ['¿Qué nota cambia en el modo frigio?', 'La segunda: baja un semitono.'], estudio: 'En los libros, el La♯ del frigio se escribe Si♭ (Si bemol). Es la misma tecla.' },
        { id: 'claves', t: 'Tonalidades vecinas', usa: ['tonica', 'receta'],
          escucha: { p: 'Tonalidad es la tónica más su escala. Algunas comparten casi todas las notas: son vecinas, y pasar de una a otra suena natural.', ops: [
            { e: 'De La menor a Mi menor', n: 'Vecinas: cambia una sola nota de la escala.', s: esc({ kick: KICK, acordes: largos([Am, Am, [55, 59, 64], [55, 59, 64]]) }, { compases: 4, bpm: 130 }) },
            { e: 'De La menor a La♯ menor', n: 'Lejanas: el cambio se siente como un golpe.', s: esc({ kick: KICK, acordes: largos([Am, Am, sube(Am, 1), sube(Am, 1)]) }, { compases: 4, bpm: 130 }) }] },
          toca: { p: 'Las vecinas de La menor están a una quinta: Mi hacia un lado, Re hacia el otro. Toca La, Mi. Después La, Re.', tipo: 'teclado', inst: 'acordes', marca: [9, 4, 2], casa: 9, meta: { frases: [[9, 4], [9, 2]] }, bien: 'Esas son las dos vecinas de La menor.' },
          adivina: { q: 'La música cambia de tonalidad a mitad de camino. ¿Suena natural o brusco?', s: esc({ kick: KICK, acordes: largos([Am, Am, sube(Am, 1), sube(Am, 1)]) }, { compases: 4, bpm: 140 }), ops: ['Natural: son vecinas', 'Brusco: son lejanas'], ok: 1, por: 'Todo sube un semitono. Casi ninguna nota se mantiene.' },
          anota: { i: 'Tonalidades vecinas comparten casi todas sus notas.', p: ['Los DJ usan la rueda Camelot: del 1 al 12, con A (menor) o B (mayor).', 'Combinan: el mismo número, o uno más o uno menos con la misma letra.'], d: ['tabla', [['7A', '8A', '9A'], ['Re menor', 'La menor', 'Mi menor'], ['', '8B: Do mayor', '']]], l: '8A está al centro. Sus vecinas están al lado (7A y 9A) y abajo (8B).', m: 'Anota la tonalidad de tus 3 canciones favoritas.' },
          rec: ['¿Cuáles son las vecinas de 8A?', '7A, 9A y 8B.'], estudio: 'Si unes dos ideas en una canción, prueba que estén en tonalidades vecinas.' }] },
      { id: 'u10', n: 'Ritmo y sonido propios', c: '#ffb0a0', l: [
        { id: 'poli', t: 'Tres contra cuatro', usa: ['leer-rejilla', 'sincopa'],
          escucha: { p: 'Si un sonido se repite cada 3 cuadritos y otro cada 4, se cruzan y se vuelven a encontrar. Eso hipnotiza. Aquí, la madera es un "toc".', grilla: [['rim', 'Madera'], ['kick', 'Kick']], ops: [
            { e: 'Cada 4', n: 'Kick y madera van juntos siempre.', s: esc({ kick: KICK, rim: KICK }) },
            { e: 'Cada 3', n: 'La madera se corre y cruza al kick.', s: esc({ kick: KICK, rim: 'x..x..x..x..x..x' }, { fx: { 'eco.rim': 0.2 } }) }] },
          toca: { p: 'Pinta la madera cada 3 cuadritos: uno sí, dos no. Los punteados te guían.', tipo: 'pasos', filas: [['rim', 'Madera'], ['kick', 'Kick']], fijas: ['kick'], meta: { rim: 'x..x..x..x..x..x' }, s: esc({ kick: KICK, rim: '', hat: 'o'.repeat(16) }), bien: 'Dos ritmos distintos dentro del mismo compás.' },
          adivina: { q: '¿En cuál el "toc" de la madera cruza al kick?', suenan: [{ e: 'A', s: esc({ kick: KICK, rim: 'x..x..x..x..x..x' }) }, { e: 'B', s: esc({ kick: KICK, rim: H8 }) }], ops: ['A', 'B'], ok: 0, por: 'En A va cada 3. En B va parejo, cada 2.' },
          anota: { i: '3 contra 4: un sonido cada 3 cuadritos y otro cada 4.', p: ['Solo el primer golpe cae junto al principio; después se cruzan.', 'Se encuentran cada 12 cuadritos.', 'Nombre técnico: polirritmia.'], d: ['grilla', [['Madera', 'x..x..x..x..x..x'], ['Kick', KICK]]], l: 'Busca las columnas donde los dos están pintados: cuadrito 1 y cuadrito 13.', m: 'Dibuja un patrón cada 5 cuadritos y pruébalo.' },
          rec: ['¿Cada cuántos cuadritos se encuentran un ritmo de 3 y uno de 4?', 'Cada 12.'], estudio: 'Prueba una melodía de notas cada 3 cuadritos sobre un 4x4.' },
        { id: 'unisono', t: 'Unísono: sonido grande', usa: ['ondas', 'estereo'],
          escucha: { p: 'Una sola onda suena delgada. Si tocas varias copias apenas desafinadas entre sí, suena enorme.', vista: 'onda', ops: [
            { e: 'Una onda', n: 'Clara, pero delgada.', s: esc({ lab: largos([Am, F]) }, { compases: 2, fx: { onda: 2, corte: 0.8, 'vol.lab': 0.7 } }) },
            { e: 'Cinco copias', n: 'Ancho y en movimiento.', s: esc({ lab: largos([Am, F]) }, { compases: 2, fx: { onda: 2, corte: 0.8, uni: 0.5, 'vol.lab': 0.7 } }) }] },
          toca: { p: 'Sube la desafinación despacio. Un poco engorda; demasiado suena fuera de tono.', tipo: 'perillas', vista: 'onda', s: esc({ kick: KICK, lab: [[2, Am, 1.5], [6, Am, 1.5], [10, Am, 1.5], [14, Am, 1.5]] }, { fx: { onda: 2, corte: 0.8, 'vol.lab': 0.7, 'rev.lab': 0.2 } }), controles: [{ k: 'uni', e: 'Desafinación', min: 0, max: 1, paso: 0.01, def: 0, f: function (x) { return Math.round(x * 100) + '%'; } }], bien: 'Ese sonido ancho es típico de los temas de festival.' },
          adivina: { q: '¿Cuál suena más grande y ancho?', suenan: [{ e: 'A', s: esc({ lab: [[0, Am, 14]] }, { fx: { onda: 2, corte: 0.8, uni: 0.5, 'vol.lab': 0.7 } }) }, { e: 'B', s: esc({ lab: [[0, Am, 14]] }, { fx: { onda: 2, corte: 0.8, 'vol.lab': 0.7 } }) }], ops: ['A', 'B'], ok: 0, por: 'A tiene cinco copias; B, una sola.' },
          anota: { i: 'Unísono: varias copias de la misma nota, apenas desafinadas.', p: ['Desafinar en inglés es "detune".', 'Poco engorda; mucho desafina.', 'No lo uses en el bajo más grave: lo ensucia.'], d: ['curva', 'unisono'], l: 'Son varias ondas casi iguales. Se separan y se juntan: por eso el sonido se mueve.', m: '¿En qué parte de una canción usarías este sonido?' },
          rec: ['¿Por qué no conviene el unísono en el bajo más grave?', 'Porque lo ensucia y pierde fuerza.'], estudio: 'En Instrumento, la perilla Grosor hace esto.' },
        { id: 'fm', t: 'Síntesis FM', usa: ['ondas', 'lfo'],
          escucha: { p: 'Si una onda mueve a otra muy, muy rápido, ya no se oye el movimiento: aparece un timbre nuevo, metálico.', vista: 'onda', ops: [
            { e: 'Sin FM', n: 'Una onda seno, lisa.', s: esc({ lab: fila([57, 64, 69, 64], 4) }, { fx: { onda: 0, corte: 1, d: 0.5, s: 0.2, r: 0.3 } }) },
            { e: 'Con FM', n: 'Campana, metal, vidrio.', s: esc({ lab: fila([57, 64, 69, 64], 4) }, { fx: { onda: 0, corte: 1, fm: 0.5, d: 0.5, s: 0.2, r: 0.3 } }) }] },
          toca: { p: 'Sube la cantidad de FM y mira cómo se arruga la onda.', tipo: 'perillas', vista: 'onda', s: esc({ kick: KICK, lab: [[0, 57, 2], [3, 64, 2], [6, 60, 2], [10, 69, 2], [13, 64, 2]] }, { bpm: 130, fx: { onda: 0, corte: 1, d: 0.3, s: 0.2, r: 0.2, 'eco.lab': 0.3 } }), controles: [{ k: 'fm', e: 'Cantidad de FM', min: 0, max: 1, paso: 0.01, def: 0, f: function (x) { return Math.round(x * 100) + '%'; } }], bien: 'Con una sola perilla pasaste de silbido a metal.' },
          adivina: { q: '¿Cuál suena metálico, como una campana?', suenan: [{ e: 'A', s: esc({ lab: fila([57, 64], 8) }, { fx: { onda: 0, corte: 1 } }) }, { e: 'B', s: esc({ lab: fila([57, 64], 8) }, { fx: { onda: 0, corte: 1, fm: 0.6 } }) }], ops: ['A', 'B'], ok: 1, por: 'B tiene FM: una onda sacude a la otra.' },
          anota: { i: 'FM: una onda mueve la altura de otra a toda velocidad.', p: ['Portadora: la que escuchas.', 'Moduladora: la que la mueve.', 'Sirve para campanas, metales y bajos duros.'], d: ['curva', 'fm'], l: 'Arriba la onda lisa. Abajo la misma, arrugada por la otra.', m: 'Anota un objeto de metal que te gustaría imitar.' },
          rec: ['¿Qué hace la moduladora?', 'Mueve muy rápido la altura de la portadora, la onda que escuchas.'], estudio: 'En Instrumento, la perilla Metálico (FM) hace esto.' },
        { id: 'automat', t: 'Automatización', usa: ['filtro', 'estructura'],
          escucha: { p: 'Automatizar es dejar escrito cómo se mueve una perilla durante la canción. Así un loop corto no aburre.', ops: [
            { e: 'Perilla quieta', n: 'El mismo loop, siempre igual.', s: esc({ kick: KICK, lab: [[0, 33, 0.9], [2, 33, 0.9], [3, 45, 0.9], [6, 36, 0.9], [8, 33, 0.9], [10, 45, 0.9], [11, 33, 0.9], [14, 36, 0.9]] }, { bpm: 130, fx: { corte: 0.35, reso: 0.5 } }) },
            { e: 'Automatizada', n: 'El filtro se abre durante 4 compases.', s: { bpm: 130, compases: 1, repite: true, fx: { reso: 0.5 }, p: { kick: KICK, lab: [[0, 33, 0.9], [2, 33, 0.9], [3, 45, 0.9], [6, 36, 0.9], [8, 33, 0.9], [10, 45, 0.9], [11, 33, 0.9], [14, 36, 0.9]] }, secciones: [{ nombre: '', compases: 4, on: ['kick', 'lab'], auto: { corte: [0.15, 0.85] } }] } }] },
          toca: { p: 'Hazlo tú a mano: pon el loop y abre el corte muy despacio, mientras cuentas 4 compases.', tipo: 'perillas', vista: 'filtro', s: esc({ kick: KICK, hatA: OFF, lab: [[0, 33, 0.9], [2, 33, 0.9], [3, 45, 0.9], [6, 36, 0.9], [8, 33, 0.9], [10, 45, 0.9], [11, 33, 0.9], [14, 36, 0.9]] }, { bpm: 130, fx: { reso: 0.5, 'vol.hatA': 0.5 } }), controles: [{ k: 'corte', e: 'Corte', min: 0, max: 1, paso: 0.005, def: 0.12, f: function (x) { return Math.round(x * 100) + '%'; } }], bien: 'Eso que hiciste con la mano es lo que se escribe como automatización.' },
          adivina: { q: '¿Qué se mueve durante este loop?', s: { bpm: 126, compases: 4, repite: true, fx: {}, p: { kick: KICK, acordes: largos([Am, Am, Am, Am]) }, secciones: [{ nombre: '', compases: 4, on: ['kick', 'acordes'], auto: { 'rev.acordes': [0, 0], 'vol.acordes': [0.1, 1.5] } }] }, ops: ['El volumen de los acordes crece', 'El kick se acelera'], ok: 0, por: 'Los acordes entran de a poco. El kick no cambia.' },
          anota: { i: 'Automatizar: escribir cómo se mueve una perilla en el tiempo.', p: ['Lo más usado: corte, reverb y volumen.', 'Lento crea tensión; rápido sorprende.', 'Mueve una cosa a la vez.'], d: ['curva', 'auto'], l: 'De izquierda a derecha pasan los compases. La línea es la posición de la perilla.', m: 'Dibuja la línea de una perilla para tu próxima subida.' },
          rec: ['Nombra 3 cosas que se suelen automatizar.', 'El corte del filtro, la reverb y el volumen.'], estudio: 'Al grabar un audio o tocar en vivo, mueve las perillas K1 a K8: también es una forma de dar movimiento.' }] },
      { id: 'u11', n: 'Terminar un tema', c: '#9fb4ff', l: [
        { id: 'graves', t: 'Kick y bajo sin pelear', usa: ['contratiempo', 'eq', 'sidechain'],
          escucha: { p: 'Kick y bajo viven en la misma zona. Si suenan a la vez, se tapan. Ya conoces las tres soluciones.', ops: [
            { e: 'Peleando', n: 'Los dos a la vez: confuso.', s: esc({ kick: KICK, bajo: [[0, 33, 15.8]] }, { fx: { 'vol.bajo': 1.5, 'brillo.bajo': 0.2 } }) },
            { e: 'Por turnos', n: 'El bajo solo toca en los huecos.', s: esc({ kick: KICK, bajo: bajoOff }, { fx: { 'vol.bajo': 1.3, 'brillo.bajo': 0.2 } }) },
            { e: 'Con sidechain', n: 'El bajo es largo, pero se agacha.', s: esc({ kick: KICK, bajo: [[0, 33, 15.8]] }, { fx: { 'vol.bajo': 1.5, 'brillo.bajo': 0.2, duck: 0.95 } }) }] },
          toca: { p: 'Separa al kick del bajo. Prueba el sidechain y quitar graves. Escucha cuándo el kick vuelve a pegar.', tipo: 'perillas', vista: 'nivel', s: esc({ kick: KICK, hatA: OFF, bajo: [[0, 33, 7.8], [8, 36, 7.8]] }, { fx: { 'vol.bajo': 1.5, 'brillo.bajo': 0.2, 'vol.hatA': 0.5 } }), controles: [{ k: 'duck', e: 'Sidechain', min: 0, max: 1, paso: 0.01, def: 0, f: function (x) { return Math.round(x * 100) + '%'; } }, { k: 'hp.bajo', e: 'Quitar graves al bajo', min: 0, max: 0.6, paso: 0.01, def: 0, f: function (x) { return Math.round(x / 0.6 * 100) + '%'; } }], bien: 'Casi siempre basta con una o dos soluciones, sin exagerar.' },
          adivina: { q: '¿En cuál se escucha más claro cada "tum" del kick?', suenan: [{ e: 'A', s: esc({ kick: KICK, bajo: [[0, 33, 15.8]] }, { fx: { 'vol.bajo': 1.7, 'brillo.bajo': 0.2 } }) }, { e: 'B', s: esc({ kick: KICK, bajo: bajoOff }, { fx: { 'vol.bajo': 1.3, 'brillo.bajo': 0.2 } }) }], ops: ['A', 'B'], ok: 1, por: 'En B el bajo espera su turno.' },
          anota: { i: 'Kick y bajo comparten los graves: uno a la vez.', p: ['Turnos: bajo en los huecos.', 'Sidechain: el bajo se agacha.', 'EQ: cada uno con su zona.', 'Los dos siempre al centro.'], d: ['grilla', [['Bajo', '..xx..xx..xx..xx'], ['Kick', 'xx..xx..xx..xx..']]], l: 'Cada uno ocupa su espacio. Cuando uno está, el otro no.', m: '¿Cuál de las soluciones usarás en tu próximo tema?' },
          rec: ['Nombra 3 formas de que kick y bajo no peleen.', 'Turnarse, sidechain y EQ.'], estudio: 'Empieza por los turnos: es gratis y no usa efectos.' },
        { id: 'final', t: 'El volumen final', usa: ['volumen', 'dinamica'],
          escucha: { p: 'Masterizar es el último ajuste de la canción entera. Apretar demasiado para sonar fuerte mata el golpe.', ops: [
            { e: 'Con aire', n: 'El kick salta hacia adelante.', s: esc({ kick: KICK, clap: CLAP, hatA: OFF, bajo: bajoOff, acordes: largos([Am]) }, { fx: { 'vol.hatA': 0.6 } }) },
            { e: 'Aplastada', n: 'Todo fuerte, nada destaca.', s: esc({ kick: KICK, clap: CLAP, hatA: OFF, bajo: bajoOff, acordes: largos([Am]) }, { fx: { 'vol.kick': 0.55, 'dist.kick': 0.7, 'dist.bajo': 0.7, 'dist.acordes': 0.8, 'dist.clap': 0.7, 'comp.acordes': 0.8, 'comp.hatA': 0.8 } }) }] },
          toca: { p: 'Empuja el kick y los acordes hasta que se rompan. Después vuelve al punto donde todavía respiran.', tipo: 'perillas', vista: 'onda', s: esc({ kick: KICK, hatA: OFF, acordes: largos([Am]) }, { fx: { 'vol.hatA': 0.5 } }), controles: [['dist.kick', 'Empujar el kick'], ['dist.acordes', 'Empujar los acordes']].map(function (x) { return { k: x[0], e: x[1], min: 0, max: 1, paso: 0.01, def: 0, f: function (v) { return Math.round(v * 100) + '%'; } }; }), bien: 'Ahora reconoces el sonido de pasarse.' },
          adivina: { q: '¿Cuál está aplastada, sin aire?', suenan: [{ e: 'A', s: esc({ kick: KICK, clap: CLAP, bajo: bajoOff, acordes: largos([Am]) }, { fx: { 'vol.kick': 0.55, 'dist.kick': 0.7, 'dist.bajo': 0.7, 'dist.acordes': 0.8, 'dist.clap': 0.7 } }) }, { e: 'B', s: esc({ kick: KICK, clap: CLAP, bajo: bajoOff, acordes: largos([Am]) }) }], ops: ['A', 'B'], ok: 0, por: 'En A todo está empujado al límite.' },
          anota: { i: 'Masterizar: el último ajuste de la canción completa.', p: ['El volumen digital se mide en dB y su techo es 0.', 'Al mezclar, deja aire: máximo cerca de −6 dB.', 'LUFS mide qué tan fuerte se siente.', 'Spotify iguala las canciones cerca de −14 LUFS.'], d: ['bloques', [['Techo: 0 dB', 1], ['Tu mezcla: −6', 0.72]]], l: 'El espacio entre tu mezcla y el techo es el aire que necesita el golpe.', m: 'Anota a qué volumen escuchas siempre, para comparar igual.' },
          rec: ['¿Qué pasa si empujas demasiado el volumen final?', 'Se aplasta: nada destaca y el golpe se pierde.'], estudio: 'Exporta en WAV y escucha en audífonos, en el celular y en un parlante.' },
        { id: 'terminar', t: 'Terminar una canción', de: 'estructura', usa: ['estructura', 'capas', 'volumen'],
          escucha: { p: 'Muchas ideas quedan en un loop. Terminar es una habilidad aparte, y se entrena con pasos chicos.', ops: [
            { e: 'El loop', n: 'La idea: 1 compás que te gusta.', s: esc({ kick: KICK, hatA: OFF, bajo: bajoOff, acordes: [[2, Am, 1.2], [7, Am, 1], [10, Am, 1.2]] }) },
            { e: 'La canción', n: 'El mismo loop: solo entran y salen capas.', s: { bpm: 126, compases: 1, p: { kick: KICK, hatA: OFF, clap: CLAP, bajo: bajoOff, acordes: [[2, Am, 1.2], [7, Am, 1], [10, Am, 1.2]] }, secciones: [{ nombre: '', compases: 2, on: ['kick'] }, { nombre: '', compases: 2, on: ['kick', 'hatA', 'bajo'] }, { nombre: '', compases: 2, on: ['acordes'], auto: { 'lp.acordes': [0.3, 1] } }, { nombre: '', compases: 4, on: ['kick', 'hatA', 'clap', 'bajo', 'acordes'] }], repite: true } }] },
          toca: { p: 'Recorre este mapa y di en voz alta qué entra o sale en cada parte.', tipo: 'linea', meta: 4, s: { bpm: 126, compases: 1, p: { kick: KICK, hatA: OFF, clap: CLAP, bajo: bajoOff, acordes: [[2, Am, 1.2], [7, Am, 1], [10, Am, 1.2]] }, secciones: [
            { nombre: 'Intro', compases: 4, on: ['kick', 'hatA'], e: 0.3 }, { nombre: 'Crece', compases: 4, on: ['kick', 'hatA', 'bajo'], e: 0.55 }, { nombre: 'Break', compases: 4, on: ['acordes'], e: 0.25, auto: { 'lp.acordes': [0.3, 1] } }, { nombre: 'Drop', compases: 4, on: ['kick', 'hatA', 'clap', 'bajo', 'acordes'], e: 1 }, { nombre: 'Outro', compases: 4, on: ['kick', 'hatA'], e: 0.3 }] }, bien: 'Cinco sonidos bastaron para una canción entera.' },
          adivina: { q: 'El loop pasa de pocos sonidos a muchos. ¿Qué truco es?', s: { bpm: 126, compases: 1, repite: true, p: { kick: KICK, hatA: OFF, clap: CLAP, bajo: bajoOff }, secciones: [{ nombre: '', compases: 1, on: ['kick'] }, { nombre: '', compases: 1, on: ['kick', 'hatA'] }, { nombre: '', compases: 2, on: ['kick', 'hatA', 'clap', 'bajo'] }] }, ops: ['Cambiar las notas', 'Sumar capas'], ok: 1, por: 'Las notas son las mismas: solo se suman sonidos.' },
          anota: { i: 'Terminada es mejor que perfecta.', p: ['1. Un loop que te guste.', '2. El mapa de energía.', '3. Quitar capas en cada parte.', '4. Volúmenes y graves.', '5. Exportar y escuchar mañana.'], d: ['bloques', [['Intro', 0.3], ['Crece', 0.55], ['Break', 0.25], ['Drop', 1], ['Outro', 0.3]]], l: 'Es el mapa de energía del paso 2. Escribe bajo cada bloque qué sonidos tiene.', m: 'Ponle nombre y fecha a tu próxima canción.' },
          rec: ['¿Cuál es el primer paso y cuál es el último?', 'Primero, un loop que te guste. Al final, exportar y escuchar al día siguiente.'], estudio: 'Abre el Estudio con esta página al lado y sigue los 5 pasos.' }] }
    ] }
  ];

  // Completa cada tema con la lección de donde viene y le pone número de página
  var viejas = {}, n = 0;
  T.MODULOS.forEach(function (m) { m.l.forEach(function (l) { viejas[l.id] = l; }); });
  T.TEMAS = [];
  T.NIVELES.forEach(function (niv, ni) { niv.u.forEach(function (u) { u.niv = ni; u.l.forEach(function (x) {
    var v = viejas[x.de];
    if (v) { ['escucha', 'toca', 'adivina'].forEach(function (k) { if (!x[k]) x[k] = v[k]; }); if (!x.estudio) x.estudio = v.lleva.estudio; }
    x.u = u; x.pag = ++n; T.TEMAS.push(x);
  }); }); });
})(window.TEO);
