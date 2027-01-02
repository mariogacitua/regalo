/*
 * est/ui-paneles.js
 * Paneles: Instrumento, Efectos, Mezclador, el navegador de sonidos (izquierda)
 * y la barra de perillas K1–K8 (abajo).
 */
window.EST = window.EST || {};

(function (E) {
  'use strict';

  function P() { return E.proyecto.actual(); }
  function A() { return E.app; }
  function fmt(v, d) {
    if (d && d.opciones) return '';
    var u = d && d.u || '';
    if (u === 's') return v < 1 ? Math.round(v * 1000) + ' ms' : v.toFixed(2) + ' s';
    if (u === 'dB') return (v > 0 ? '+' : '') + (+v).toFixed(1) + ' dB';
    if (u) return (+v).toFixed(1) + ' ' + u;
    if (d && d.max > 2) return (+v).toFixed(1);
    return Math.round(v * 100) + '%';
  }
  function deslizador(k, nombre, v, min, max, paso, desc, extra, fmtDef) {
    return '<label class="param" title="' + E.esc(desc || '') + '"><span class="p-nom">' + E.esc(nombre) + '</span>' +
      '<input type="range" min="' + min + '" max="' + max + '" step="' + paso + '" value="' + v + '" data-k="' + k + '"' + (extra || '') + '>' +
      '<span class="p-val" data-val="' + k + '">' + fmt(v, fmtDef || { max: max }) + '</span></label>';
  }

  // =====================================================================
  // Probar sonidos
  // =====================================================================
  E.probarInstr = function (instr) {
    E.audio.despertar();
    var ctx = E.audio.ctx(); if (!ctx) return;
    var temp = { id: 'prueba', instr: instr };
    var out = ctx.createGain(); out.gain.value = 0.9; out.connect(ctx.destination);
    var t = ctx.currentTime + 0.05, s = 0.17;
    if (instr.tipo === 'bateria') {
      [0, 2, 1, 2, 0, 3, 1, 2].forEach(function (pad, k) { E.tocarNota(ctx, out, temp, pad, 0.85, t + k * s); });
    } else {
      var cat = instr.tipo === 'sinte' ? E.preset(instr.preset).cat : '';
      var base = cat === 'Bajos' ? 36 : 60;
      var seq = cat === 'Acordes y teclados' || cat === 'Atmósferas' ? [[57, 60, 64], [53, 57, 60]] : [[base], [base + 3], [base + 7], [base + 12]];
      var largo = seq.length === 2 ? s * 4 : s;
      seq.forEach(function (acorde, k) {
        acorde.forEach(function (n) { E.tocarNota(ctx, out, temp, n, 0.85, t + k * largo).soltar(t + k * largo + largo * 0.9); });
      });
    }
    setTimeout(function () { try { out.disconnect(); } catch (e) {} }, 6000);
  };
  var fuentePrueba = null;
  E.probarAudio = function (id) {
    E.audio.despertar();
    var ctx = E.audio.ctx();
    if (fuentePrueba) { try { fuentePrueba.stop(); } catch (e) {} fuentePrueba = null; return; }
    E.audio.cargar(id).then(function (b) {
      if (!b) return;
      var s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start();
      fuentePrueba = s; s.onended = function () { if (fuentePrueba === s) fuentePrueba = null; };
    });
  };

  // =====================================================================
  // Navegador de la izquierda
  // =====================================================================
  var nav, navTab = 'sonidos', cerrados = {};   // cerrados: grupos plegados de Mis sonidos
  function renderNav() {
    if (!nav) return;
    E.$$('.nav-tabs button', nav).forEach(function (b) { b.classList.toggle('on', b.dataset.tab === navTab); });
    var cuerpo = E.$('.nav-cuerpo', nav);
    if (navTab === 'sonidos') {
      var grupos = {};
      E.PRESETS.forEach(function (pr) { (grupos[pr.cat] = grupos[pr.cat] || []).push(pr); });
      var html = '<p class="nav-ayuda">▶ escucha el sonido · <b>＋</b> crea una pista nueva con él.</p>';
      html += '<h4>Baterías <small>se tocan con los pads</small></h4>' + E.KITS.map(function (k) {
        return item('kit:' + k.id, '🥁', k.nombre, k.desc);
      }).join('');
      Object.keys(grupos).forEach(function (g) {
        html += '<h4>' + g + ' <small>se tocan con las teclas</small></h4>' + grupos[g].map(function (pr) { return item('sinte:' + pr.id, '🎹', pr.nombre, pr.desc); }).join('');
      });
      html += '<h4>Otros</h4>' +
        item('sampler', '🎛', 'Sampler', 'Toca uno de tus sonidos en todas las teclas, a distintas alturas.', true) +
        item('audio', '🎤', 'Pista de audio', 'Para grabar voz, guitarra o cualquier cosa con un micrófono.', true);
      cuerpo.innerHTML = html;
    } else {
      E.biblioteca.lista().then(function (l) {
        var curso = navTab === 'mios' && E.$('.nav-cuerpo', nav);
        if (!curso) return;
        curso.innerHTML =
          '<div class="nav-acciones"><label class="btn primario">Importar carpeta…<input type="file" webkitdirectory multiple data-n="importar" hidden></label>' +
          '<label class="btn">Archivos…<input type="file" accept="audio/*,.wav,.mp3,.aif,.aiff,.ogg,.m4a,.flac" multiple data-n="importar" hidden></label>' +
          '<button class="btn suave" data-n="curso" title="Trae los samples que cargaste en los pads del curso">Traer del curso</button></div>' +
          '<p class="nav-ayuda">Arrastra un sonido a la línea de tiempo o a un pad de la batería. También puedes soltar aquí archivos o carpetas completas: se ordenan solos por tipo.</p>' +
          (l.length ? E.agruparSonidos(l).map(function (g) {
            return '<details class="grupo-son" data-grupo="' + g.id + '"' + (cerrados[g.id] ? '' : ' open') + '><summary>' + g.icono + ' ' + g.nombre + ' <small>' + g.sonidos.length + '</small></summary>' + g.sonidos.map(function (x) {
            return '<div class="sonido" draggable="true" data-id="' + x.id + '" title="Arrástralo a una pista o a un pad">' +
              '<button class="mini-b" data-n="oir" title="Escuchar">▶</button>' +
              '<span class="s-icono">' + (x.origen === 'grabacion' ? '🎤' : '📁') + '</span>' +
              '<span class="s-nombre" title="' + E.esc(x.nombre) + '">' + E.esc(x.nombre) + '</span><small>' + E.segundosTexto(x.dur) + '</small>' +
              '<button class="mini-b" data-n="menu" title="Opciones">⋯</button></div>';
          }).join('') + '</details>'; }).join('') : '<div class="nav-vacio">Todavía no tienes sonidos propios.<br>Importa una carpeta con samples, un WAV o un MP3, o graba con el micrófono en una pista de audio.</div>');
      });
    }
  }
  function item(id, icono, nombre, desc, sinProbar) {
    return '<div class="item" data-item="' + id + '" title="' + E.esc(desc) + '">' +
      (sinProbar ? '<span class="mini-b fantasma"></span>' : '<button class="mini-b" data-n="probar" title="Escuchar">▶</button>') +
      '<span class="i-nombre">' + icono + ' ' + E.esc(nombre) + '<small>' + E.esc(desc) + '</small></span>' +
      '<button class="mini-b mas" data-n="agregar" title="Crear una pista con este sonido">＋</button></div>';
  }
  function instrDeItem(id) {
    var p = id.split(':');
    if (p[0] === 'kit') return E.nuevoKit(p[1]);
    if (p[0] === 'sinte') return E.nuevoSinte(p[1]);
    return null;
  }
  E.agregarPista = function (id, extra) {
    var p = id.split(':'), datos;
    if (p[0] === 'kit') datos = { nombre: 'Batería', instr: E.nuevoKit(p[1]) };
    else if (p[0] === 'sinte') { var pr = E.preset(p[1]); datos = { nombre: pr.nombre, instr: E.nuevoSinte(p[1]) }; }
    else if (p[0] === 'sampler') datos = { nombre: 'Sampler', instr: { tipo: 'sampler', sample: extra || null, raiz: 60, nombre: extra ? E.biblioteca.nombre(extra) : '' } };
    else datos = { nombre: 'Audio ' + (P().pistas.filter(function (t) { return t.tipo === 'audio'; }).length + 1), tipo: 'audio', instr: null, monitor: false };
    var t;
    E.proyecto.editar(function (pp) { t = E.proyecto.nuevaPista(datos); pp.pistas.push(t); }, 'pistas');
    A().seleccionarPista(t.id);
    E.linea.verPista(t.id);
    if (p[0] === 'sampler' || p[0] === 'audio') A().abrirPanel('instrumento');
    A().aviso('Pista "' + t.nombre + '" creada y seleccionada. ' + (t.tipo === 'audio' ? 'Pulsa ● para grabar con el micrófono.' : 'Toca el MPK para oírla; pulsa ● para grabar.'), 'ok');
    return t;
  };

  function navClic(e) {
    var tab = e.target.closest('.nav-tabs button');
    if (tab) { navTab = tab.dataset.tab; renderNav(); return; }
    var b = e.target.closest('[data-n]'); if (!b) return;
    var it = b.closest('.item'), so = b.closest('.sonido');
    switch (b.dataset.n) {
      case 'probar': E.probarInstr(instrDeItem(it.dataset.item)); break;
      case 'agregar': E.agregarPista(it.dataset.item); break;
      case 'oir': E.probarAudio(so.dataset.id); break;
      case 'menu': menuSonido(so.dataset.id, b); break;
      case 'curso': traerSamplesCurso(); break;
      case 'cerrar-aviso': avisoNav(''); break;
    }
  }
  function traerSamplesCurso() {
    E.samplesCurso().then(function (l) {
      if (!l.length) { A().aviso('No encontré samples cargados en el curso de este navegador.', 'info'); return; }
      return Promise.all(l.map(function (s) { return E.biblioteca.importarBytes(s.datos, s.nombre); }))
        .then(function () { A().aviso('Listo: ' + l.length + ' sonido(s) del curso están en "Mis sonidos".', 'ok'); });
    }).catch(function () { A().aviso('No se pudieron traer los samples del curso.', 'error'); });
  }
  function menuSonido(id, ancla) {
    var sel = A().pistaSel();
    A().menu(ancla, [
      { texto: 'Poner en el cabezal' + (sel && sel.tipo === 'audio' ? ' (' + sel.nombre + ')' : ' (pista de audio nueva)'), fn: function () {
        var info = E.biblioteca.info(id);
        E.proyecto.editar(function (p) {
          var t = sel && sel.tipo === 'audio' ? sel : null;
          if (!t) { t = E.proyecto.nuevaPista({ tipo: 'audio', nombre: info.nombre.slice(0, 30), instr: null }); p.pistas.push(t); }
          t.clips.push({ id: E.uid(), inicio: Math.max(0, Math.round(E.audio.posicion())), audio: id, offset: 0, dur: info.dur, ganancia: 1 });
          sel = t;
        }, 'clips');
        E.audio.cargar(id); A().seleccionarPista(sel.id);
      } },
      { texto: 'Tocarlo con las teclas (sampler)', fn: function () { E.audio.cargar(id); E.agregarPista('sampler', id); } },
      { texto: 'Cambiar nombre', fn: function () {
        A().pedirTexto('Nombre del sonido', E.biblioteca.nombre(id)).then(function (v) { if (v) E.biblioteca.renombrar(id, v.slice(0, 50)).then(function () { E.linea.render(); }); });
      } },
      { texto: 'Mover a otro grupo', fn: function () {
        A().elegir('¿En qué grupo va "' + E.biblioteca.nombre(id) + '"?', E.GRUPOS_SONIDO.map(function (g) { return { valor: g.id, texto: g.icono + ' ' + g.nombre }; }))
          .then(function (g) { if (g) { delete cerrados[g]; E.biblioteca.mover(id, g); } });
      } },
      { texto: 'Descargar como WAV', fn: function () { E.audio.cargar(id).then(function (b) { if (b) E.descargar(E.audio.wav(b), E.nombreArchivo(E.biblioteca.nombre(id), 'wav')); }); } },
      { texto: 'Borrar de mis sonidos', peligro: true, fn: function () {
        var usado = E.audio.idsUsados(P()).indexOf(id) >= 0;
        A().confirmar(usado ? 'Este sonido se usa en la canción abierta. Si lo borras, esas partes quedarán en silencio. ¿Borrarlo igual?' : '¿Borrar "' + E.biblioteca.nombre(id) + '"?', 'Borrar').then(function (ok) {
          if (ok) E.biblioteca.borrar(id).then(function () { E.linea.render(); });
        });
      } }
    ]);
  }

  // =====================================================================
  // Panel Instrumento
  // =====================================================================
  var panelInstr;
  function renderInstr() {
    if (!panelInstr) return;
    var t = A().pistaSel();
    if (!t) { panelInstr.innerHTML = '<div class="panel-vacio">Elige una pista para ver su sonido.</div>'; return; }
    var cab = '<div class="panel-cab"><span class="punto" style="background:' + t.color + '"></span><b>' + E.esc(t.nombre) + '</b>';
    if (t.tipo === 'audio') { panelInstr.innerHTML = cab + '</div>' + htmlAudio(t); pintarDispositivos(); return; }
    var ins = t.instr;
    if (ins.tipo === 'sinte') {
      var grupos = {};
      E.PRESETS.forEach(function (pr) { (grupos[pr.cat] = grupos[pr.cat] || []).push(pr); });
      var sel = '<select data-i="preset">' + Object.keys(grupos).map(function (g) {
        return '<optgroup label="' + g + '">' + grupos[g].map(function (pr) { return '<option value="' + pr.id + '"' + (pr.id === ins.preset ? ' selected' : '') + '>' + pr.nombre + '</option>'; }).join('') + '</optgroup>';
      }).join('') + '</select>';
      var porGrupo = {};
      E.PARAMS_SINTE.forEach(function (d) { (porGrupo[d.grupo] = porGrupo[d.grupo] || []).push(d); });
      panelInstr.innerHTML = cab + '<label class="campo">Sonido ' + sel + '</label>' +
        '<button class="btn" data-i="probar">▶ Escuchar</button><button class="btn suave" data-i="restaurar" title="Vuelve a los valores originales del sonido">Restaurar</button>' +
        '<span class="nota-ayuda">' + E.esc(E.preset(ins.preset).desc) + '</span></div>' +
        '<div class="params-grupos">' +
          '<div class="pgrupo"><h5>Onda</h5><label class="param"><span class="p-nom">Forma principal</span><select data-i="onda">' +
            E.ONDAS.map(function (o) { return '<option value="' + o.id + '"' + (ins.p.ondas[0].tipo === o.id ? ' selected' : '') + '>' + o.nombre + '</option>'; }).join('') + '</select></label></div>' +
          Object.keys(porGrupo).map(function (g) {
            return '<div class="pgrupo"><h5>' + g + '</h5>' + porGrupo[g].map(function (d) {
              return deslizador(d.k, d.nombre, ins.p[d.k] || 0, d.min, d.max, d.paso, d.desc, '', d);
            }).join('') + '</div>';
          }).join('') +
        '</div>';
      return;
    }
    if (ins.tipo === 'bateria') {
      panelInstr.innerHTML = cab + '<label class="campo">Kit <select data-i="kit">' + E.KITS.map(function (k) { return '<option value="' + k.id + '"' + (k.id === ins.kit ? ' selected' : '') + '>' + k.nombre + '</option>'; }).join('') + '</select></label>' +
        '<button class="btn" data-i="probar">▶ Escuchar</button>' +
        '<span class="nota-ayuda">Haz clic en un pad para oírlo. Cambia su sonido con la lista o arrastra encima un sonido de "Mis sonidos".</span></div>' +
        '<div class="pads-grid">' + [0, 8].map(function (base) {
          return '<div class="banco"><h5>Banco ' + (base ? 'B' : 'A') + ' <small>' + (base ? 'botón PAD BANK en B' : 'por defecto') + '</small></h5><div class="pads">' +
            [0, 1, 2, 3, 4, 5, 6, 7].map(function (k) {
              var i = base + k, pd = ins.pads[i];
              var opciones = Object.keys(E.VOCES).map(function (v) { return '<option value="' + v + '"' + (!pd.sample && pd.voz === v ? ' selected' : '') + '>' + E.VOCES[v].nombre + '</option>'; }).join('');
              return '<div class="pad' + (pd.sample ? ' propio' : '') + '" data-pad="' + i + '">' +
                '<button class="pad-golpe" data-i="golpe"><b>' + (k + 1) + '</b><span>' + E.esc(E.nombrePad(pd)) + '</span></button>' +
                '<select data-i="voz">' + (pd.sample ? '<option value="" selected>🎵 ' + E.esc(pd.nombre || 'Sample') + '</option>' : '') + opciones + '<option value="__sample">Elegir de mis sonidos…</option></select>' +
                (pd.sample ? '<label class="param mini"><span class="p-nom">Tono</span><input type="range" min="-12" max="12" step="1" value="' + (pd.tono || 0) + '" data-i="tono"></label>' : '') +
              '</div>';
            }).join('') + '</div></div>';
        }).join('') + '</div>';
      return;
    }
    if (ins.tipo === 'sampler') {
      E.biblioteca.lista().then(function (l) {
        panelInstr.innerHTML = cab + '</div>' +
          '<div class="sampler">' +
          (l.length ? '<label class="campo">Sonido <select data-i="sample"><option value="">— elige uno —</option>' + E.agruparSonidos(l).map(function (g) { return '<optgroup label="' + g.nombre + '">' + g.sonidos.map(function (x) {
            return '<option value="' + x.id + '"' + (x.id === ins.sample ? ' selected' : '') + '>' + E.esc(x.nombre) + '</option>';
          }).join('') + '</optgroup>'; }).join('') + '</select></label>' : '<p>Primero importa un sonido en "Mis sonidos" (a la izquierda).</p>') +
          '<label class="campo">Nota original <select data-i="raiz">' + rangoNotas(36, 84).map(function (n) {
            return '<option value="' + n + '"' + (n === (ins.raiz || 60) ? ' selected' : '') + '>' + E.nombreNota(n) + '</option>';
          }).join('') + '</select></label>' +
          '<p class="nota-ayuda">La tecla de la "nota original" suena tal cual. Las de arriba suenan más agudas y rápidas; las de abajo, más graves y lentas.</p></div>';
      });
    }
  }
  function rangoNotas(a, b) { var r = []; for (var n = a; n <= b; n++) r.push(n); return r; }

  function htmlAudio(t) {
    var ajuste = 0; try { ajuste = +(localStorage.getItem('mpk-estudio.latencia') || 0); } catch (e) {}
    return '<div class="audio-panel">' +
      '<div class="paso"><b>1.</b> Conecta tu micrófono o interfaz y ' +
        (E.audio.mic.activo() ? '<span class="ok">✓ el micrófono está activo.</span>' : '<button class="btn primario" data-i="mic">Activar micrófono</button>') + '</div>' +
      '<label class="campo">Entrada <select data-i="disp"><option value="">Predeterminada</option></select></label>' +
      '<div class="medidor-entrada"><span>Nivel de entrada</span><canvas data-medidor="mic" width="240" height="12"></canvas></div>' +
      '<label class="chk"><input type="checkbox" data-i="monitor"' + (t.monitor ? ' checked' : '') + '> Escucharme mientras grabo <small>(usa audífonos para que no se acople)</small></label>' +
      '<div class="paso"><b>2.</b> Deja esta pista seleccionada y pulsa <b>● Grabar</b>. Habrá una cuenta de 4 tiempos.</div>' +
      '<details class="avanzado"><summary>Ajuste fino de sincronía</summary>' +
        deslizador('latencia', 'Corrección', ajuste, -100, 200, 1, 'Si tus grabaciones quedan un poco tarde o temprano respecto del ritmo, ajústalo aquí.', ' data-i="latencia"', { u: 'ms', max: 200 }) +
        '<p class="nota-ayuda">Si lo que grabas queda un poco atrasado respecto del metrónomo, súbelo; si queda adelantado, bájalo.</p></details>' +
    '</div>';
  }
  function pintarDispositivos() {
    var s = panelInstr && E.$('[data-i="disp"]', panelInstr); if (!s) return;
    E.audio.mic.dispositivos().then(function (l) {
      var elegido = E.audio.mic.elegido();
      s.innerHTML = '<option value="">Predeterminada</option>' + l.filter(function (d) { return d.deviceId && d.deviceId !== 'default'; }).map(function (d, i) {
        return '<option value="' + E.esc(d.deviceId) + '"' + (d.deviceId === elegido ? ' selected' : '') + '>' + E.esc(d.label || 'Entrada ' + (i + 1)) + '</option>';
      }).join('');
    });
  }

  function instrEvento(e) {
    var t = A().pistaSel(); if (!t) return;
    var el = e.target, k = el.dataset.i || el.dataset.k;
    if (!k) return;
    var ins = t.instr;
    if (e.type === 'click') {
      if (k === 'probar') E.probarInstr(ins);
      if (k === 'restaurar') { E.proyecto.editar(function () { ins.p = E.copia(E.preset(ins.preset).p); }, 'instr'); renderInstr(); }
      if (k === 'golpe') { var i = +el.closest('.pad').dataset.pad; E.audio.tocarVivo(t, i, 0.9); }
      if (k === 'mic') E.audio.mic.preparar().then(renderInstr).catch(function (er) { A().aviso(E.audio.mensajeMic(er), 'error'); });
      return;
    }
    if (e.type === 'input' && el.type === 'range') {
      var v = +el.value;
      if (k === 'latencia') { try { localStorage.setItem('mpk-estudio.latencia', v); } catch (er) {} }
      else if (k === 'tono') { ins.pads[+el.closest('.pad').dataset.pad].tono = v; E.proyecto.tocar('instr'); }
      else { ins.p[k] = v; E.proyecto.tocar('instr'); }
      var lab = el.parentNode.querySelector('.p-val');
      if (lab) lab.textContent = fmt(v, E.PARAMS_SINTE.filter(function (d) { return d.k === k; })[0] || (k === 'latencia' ? { u: 'ms', max: 200 } : { max: +el.max }));
      return;
    }
    if (e.type !== 'change') return;
    switch (k) {
      case 'preset': E.proyecto.editar(function () { t.instr = E.nuevoSinte(el.value); }, 'instr'); renderInstr(); E.probarInstr(t.instr); break;
      case 'onda': ins.p.ondas[0].tipo = el.value; E.proyecto.tocar('instr'); break;
      case 'kit': E.proyecto.editar(function () {
        var nuevo = E.nuevoKit(el.value);
        ins.kit = nuevo.kit;
        ins.pads = ins.pads.map(function (pd, i) { return pd.sample ? pd : nuevo.pads[i]; });
      }, 'instr'); renderInstr(); E.probarInstr(t.instr); break;
      case 'voz':
        var pad = +el.closest('.pad').dataset.pad;
        if (el.value === '__sample') { elegirSampleParaPad(t, pad); renderInstr(); break; }
        if (!el.value) break;
        E.proyecto.editar(function () { ins.pads[pad] = { voz: el.value }; }, 'instr');
        E.audio.tocarVivo(t, pad, 0.9); renderInstr(); break;
      case 'sample': E.audio.cargar(el.value).then(function () {
        E.proyecto.editar(function () { ins.sample = el.value || null; ins.nombre = el.value ? E.biblioteca.nombre(el.value) : ''; }, 'instr');
        E.linea.render();
      }); break;
      case 'raiz': ins.raiz = +el.value; E.proyecto.tocar('instr'); break;
      case 'disp': E.audio.mic.preparar(el.value || null).then(renderInstr).catch(function (er) { A().aviso(E.audio.mensajeMic(er), 'error'); }); break;
      case 'monitor': t.monitor = el.checked; E.proyecto.tocar('mezcla'); E.audio.mic.rutear(); break;
    }
  }
  function asignarPad(t, pad, id) {
    E.audio.cargar(id).then(function () {
      E.proyecto.editar(function () { t.instr.pads[pad] = { sample: id, nombre: E.biblioteca.nombre(id), tono: 0 }; }, 'instr');
      renderInstr(); E.audio.tocarVivo(t, pad, 0.9);
    });
  }
  function elegirSampleParaPad(t, pad) {
    E.biblioteca.lista().then(function (l) {
      if (!l.length) { A().aviso('Primero importa un sonido en "Mis sonidos" (panel de la izquierda).', 'info'); return; }
      A().elegir('¿Qué sonido va en el pad ' + (pad % 8 + 1) + (pad >= 8 ? ' (banco B)' : '') + '?', [].concat.apply([], E.agruparSonidos(l).map(function (g) {
        return g.sonidos.map(function (x) { return { valor: x.id, texto: g.icono + ' ' + x.nombre + ' · ' + E.segundosTexto(x.dur) }; });
      })))
        .then(function (id) { if (id) asignarPad(t, pad, id); });
    });
  }

  // =====================================================================
  // Panel Efectos
  // =====================================================================
  var panelFx, fxMaster = false;
  function destinoFx() { return fxMaster ? P().master : A().pistaSel(); }
  function renderFx() {
    if (!panelFx) return;
    var t = A().pistaSel(), d = destinoFx();
    if (!d) { panelFx.innerHTML = '<div class="panel-vacio">Elige una pista.</div>'; return; }
    var ms = P().master;
    var envios = fxMaster ?
      '<div class="fx-tarjeta envios"><h5>Salida general</h5>' +
        deslizador('m-vol', 'Volumen general', ms.volumen, 0, 1, 0.01, 'Volumen de todo') +
        '<h5>Reverb compartida</h5>' + deslizador('m-rtam', 'Tamaño de la sala', ms.reverb.tamano, 0.4, 8, 0.1, '', '', { u: 's', max: 8 }) +
        deslizador('m-rbri', 'Brillo', ms.reverb.brillo, 0, 1, 0.01) +
        '<h5>Eco compartido</h5><label class="param"><span class="p-nom">Tiempo</span><select data-k="m-etie">' +
          E.TIEMPOS_ECO.map(function (x) { return '<option value="' + x.v + '"' + (x.v === ms.eco.tiempo ? ' selected' : '') + '>' + x.nombre + '</option>'; }).join('') + '</select></label>' +
        deslizador('m-erep', 'Repeticiones', ms.eco.repet, 0, 0.9, 0.01) + '</div>' :
      '<div class="fx-tarjeta envios"><h5>Espacio <small>(rápido, sin añadir efectos)</small></h5>' +
        deslizador('envRev', 'Reverb', t.envRev || 0, 0, 1, 0.01, 'Cuánto de esta pista se manda a la reverb compartida') +
        deslizador('envEco', 'Eco', t.envEco || 0, 0, 1, 0.01, 'Cuánto de esta pista se manda al eco compartido') +
        deslizador('filtro', 'Filtro DJ', t.filtro || 0, -1, 1, 0.01, 'Izquierda: quita agudos. Derecha: quita graves. Al centro: apagado.', '', { u: '', max: 1, dj: true }) +
        deslizador('pan', 'Paneo', t.pan || 0, -1, 1, 0.01, 'Izquierda o derecha') + '</div>';
    panelFx.innerHTML = '<div class="panel-cab"><div class="seg"><button data-f="pista" class="' + (fxMaster ? '' : 'on') + '">' + (t ? E.esc(t.nombre) : 'Pista') + '</button>' +
      '<button data-f="master" class="' + (fxMaster ? 'on' : '') + '">Salida general</button></div>' +
      '<span class="nota-ayuda">Los efectos se aplican en orden, de izquierda a derecha.</span></div>' +
      '<div class="fx-lista">' + envios + d.efectos.map(function (fx, i) {
        var def = E.EFECTOS[fx.tipo];
        return '<div class="fx-tarjeta' + (fx.on ? '' : ' apagado') + '" data-fx="' + fx.id + '"><div class="fx-cab"><b>' + def.icono + ' ' + def.nombre + '</b>' +
          '<label class="interruptor" title="Encender / apagar"><input type="checkbox" data-f="on"' + (fx.on ? ' checked' : '') + '><span></span></label>' +
          (i > 0 ? '<button class="mini-b" data-f="izq" title="Mover antes">◀</button>' : '') +
          (i < d.efectos.length - 1 ? '<button class="mini-b" data-f="der" title="Mover después">▶</button>' : '') +
          '<button class="mini-b" data-f="quitar" title="Quitar efecto">✕</button></div>' +
          '<p class="fx-desc">' + def.desc + '</p>' +
          def.params.map(function (pd) {
            if (pd.opciones) return '<label class="param"><span class="p-nom">' + pd.nombre + '</span><select data-k="' + pd.k + '">' + pd.opciones.map(function (o) {
              return '<option value="' + o.v + '"' + (String(o.v) === String(fx.p[pd.k]) ? ' selected' : '') + '>' + o.nombre + '</option>'; }).join('') + '</select></label>';
            return deslizador(pd.k, pd.nombre, fx.p[pd.k], pd.min, pd.max, pd.paso, '', '', pd);
          }).join('') + '</div>';
      }).join('') +
      '<div class="fx-tarjeta agregar"><h5>Añadir efecto</h5>' + Object.keys(E.EFECTOS).map(function (k) {
        var def = E.EFECTOS[k];
        return '<button class="fx-nuevo" data-f="nuevo" data-tipo="' + k + '" title="' + E.esc(def.desc) + '">' + def.icono + ' ' + def.nombre + '</button>';
      }).join('') + '</div></div>';
    pintarFiltroDj();
  }
  function pintarFiltroDj() {
    var el = panelFx && E.$('[data-val="filtro"]', panelFx); if (!el) return;
    var t = A().pistaSel(), f = t ? t.filtro || 0 : 0;
    el.textContent = Math.abs(f) < 0.03 ? 'apagado' : f < 0 ? 'agudos −' + Math.round(-f * 100) + '%' : 'graves −' + Math.round(f * 100) + '%';
  }
  function fxEvento(e) {
    var el = e.target, f = el.dataset.f, k = el.dataset.k, d = destinoFx();
    if (e.type === 'click' && f) {
      if (f === 'pista' || f === 'master') { fxMaster = f === 'master'; renderFx(); return; }
      var card = el.closest('[data-fx]'), id = card && card.dataset.fx, i = d.efectos.map(function (x) { return x.id; }).indexOf(id);
      if (f === 'nuevo') { E.proyecto.editar(function () { d.efectos.push(E.nuevoEfecto(el.dataset.tipo)); }, 'efectos'); renderFx(); E.linea.render(); }
      if (f === 'quitar') { E.proyecto.editar(function () { d.efectos.splice(i, 1); }, 'efectos'); renderFx(); }
      if (f === 'izq' || f === 'der') { var j = f === 'izq' ? i - 1 : i + 1; E.proyecto.editar(function () { d.efectos.splice(j, 0, d.efectos.splice(i, 1)[0]); }, 'efectos'); renderFx(); }
      return;
    }
    if (f === 'on' && e.type === 'change') {
      var c2 = el.closest('[data-fx]'), fx = d.efectos.filter(function (x) { return x.id === c2.dataset.fx; })[0];
      fx.on = el.checked; c2.classList.toggle('apagado', !el.checked); E.proyecto.tocar('efectos'); return;
    }
    if (!k) return;
    if (e.type === 'input' && el.type !== 'range') return;
    if (e.type === 'change' && el.type === 'range') return;
    var v = el.type === 'range' ? +el.value : (isNaN(+el.value) ? el.value : +el.value);
    var ms = P().master, t = A().pistaSel();
    var tarjeta = el.closest('[data-fx]');
    if (tarjeta) {
      var efx = d.efectos.filter(function (x) { return x.id === tarjeta.dataset.fx; })[0];
      efx.p[k] = v;
      var pd = E.EFECTOS[efx.tipo].params.filter(function (x) { return x.k === k; })[0];
      var lab = el.parentNode.querySelector('.p-val'); if (lab) lab.textContent = fmt(v, pd);
    } else {
      if (k === 'm-vol') ms.volumen = v; else if (k === 'm-rtam') ms.reverb.tamano = v; else if (k === 'm-rbri') ms.reverb.brillo = v;
      else if (k === 'm-etie') ms.eco.tiempo = v; else if (k === 'm-erep') ms.eco.repet = v;
      else if (t) { if (k === 'filtro' && Math.abs(v) < 0.03) v = 0; t[k] = v; }
      var l2 = el.parentNode.querySelector('.p-val');
      if (l2) l2.textContent = fmt(v, k === 'm-rtam' ? { u: 's', max: 8 } : { max: +el.max || 1 });
      if (k === 'pan') l2.textContent = textoPan(v);
      pintarFiltroDj();
    }
    E.proyecto.tocar('mezcla');
  }
  function textoPan(v) { return Math.abs(v) < 0.03 ? 'centro' : (v < 0 ? 'izq ' : 'der ') + Math.round(Math.abs(v) * 100) + '%'; }

  // =====================================================================
  // Mezclador
  // =====================================================================
  var panelMez;
  function renderMez() {
    if (!panelMez) return;
    var p = P(), sel = A().pistaSel();
    panelMez.innerHTML = '<div class="mezclador">' + p.pistas.map(function (t) {
      return '<div class="canal' + (sel && sel.id === t.id ? ' sel' : '') + '" data-id="' + t.id + '" style="--color:' + t.color + '">' +
        '<div class="c-nombre" title="' + E.esc(t.nombre) + '">' + E.esc(t.nombre) + '</div>' +
        '<label class="c-mini" title="Reverb">Rev<input type="range" min="0" max="1" step="0.01" value="' + (t.envRev || 0) + '" data-m="envRev"></label>' +
        '<label class="c-mini" title="Eco">Eco<input type="range" min="0" max="1" step="0.01" value="' + (t.envEco || 0) + '" data-m="envEco"></label>' +
        '<label class="c-mini" title="Filtro DJ: izquierda quita agudos, derecha quita graves">Filtro<input type="range" min="-1" max="1" step="0.01" value="' + (t.filtro || 0) + '" data-m="filtro"></label>' +
        '<label class="c-mini" title="Paneo: izquierda / derecha">Pan<input type="range" min="-1" max="1" step="0.01" value="' + (t.pan || 0) + '" data-m="pan"></label>' +
        '<div class="c-fader"><canvas data-medidor="' + t.id + '" width="10" height="92"></canvas><input type="range" class="vertical" min="0" max="1" step="0.01" value="' + t.volumen + '" data-m="volumen" title="Volumen"></div>' +
        '<div class="c-val" data-v="' + t.id + '">' + db(t.volumen) + '</div>' +
        '<div class="c-botones"><button class="ms' + (t.mute ? ' on' : '') + '" data-m="mute">M</button><button class="ms solo' + (t.solo ? ' on' : '') + '" data-m="solo">S</button></div>' +
        '<button class="c-fx" data-m="fx" title="Efectos de esta pista">' + (t.efectos.length ? t.efectos.length + ' efecto' + (t.efectos.length > 1 ? 's' : '') : '+ efectos') + '</button>' +
      '</div>';
    }).join('') +
      '<div class="canal master"><div class="c-nombre">General</div><div class="c-espacio"></div>' +
      '<div class="c-fader"><canvas data-medidor="master" width="10" height="92"></canvas><input type="range" class="vertical" min="0" max="1" step="0.01" value="' + p.master.volumen + '" data-m="master" title="Volumen general"></div>' +
      '<div class="c-val" data-v="master">' + db(p.master.volumen) + '</div>' +
      '<button class="c-fx" data-m="fx-master">' + (p.master.efectos.length ? p.master.efectos.length + ' efecto(s)' : '+ efectos') + '</button></div>' +
    '</div>';
  }
  function db(v) { var g = v * v * 1.25; return g <= 0.0001 ? '−∞' : (20 * Math.log10(g)).toFixed(1) + ' dB'; }
  function mezEvento(e) {
    var el = e.target, m = el.dataset.m; if (!m) return;
    var canal = el.closest('.canal'), t = canal && canal.dataset.id ? E.proyecto.pista(canal.dataset.id) : null;
    if (e.type === 'click') {
      if (m === 'mute' || m === 'solo') { t[m] = !t[m]; el.classList.toggle('on', t[m]); E.proyecto.tocar('mezcla'); E.linea.render(); }
      if (m === 'fx') { A().seleccionarPista(t.id); fxMaster = false; A().abrirPanel('efectos'); }
      if (m === 'fx-master') { fxMaster = true; A().abrirPanel('efectos'); }
      if (!t || m === 'fx') return;
      return;
    }
    if (e.type !== 'input') return;
    var v = +el.value;
    if (m === 'master') { P().master.volumen = v; E.$('[data-v="master"]', panelMez).textContent = db(v); }
    else { if (m === 'filtro' && Math.abs(v) < 0.03) v = 0; t[m] = v; if (m === 'volumen') E.$('[data-v="' + t.id + '"]', panelMez).textContent = db(v); }
    E.proyecto.tocar('mezcla');
  }

  // Medidores (los llama la app en cada cuadro)
  var datosMed = new Float32Array(1024), picos = {};
  function nivel(an) {
    if (!an) return 0;
    var n = Math.min(datosMed.length, an.fftSize), d = datosMed.subarray(0, n), m = 0;
    an.getFloatTimeDomainData(d);
    for (var i = 0; i < n; i++) { var x = Math.abs(d[i]); if (x > m) m = x; }
    return m;
  }
  function pintarMedidor(cv, v, horizontal) {
    var g = cv.getContext('2d'), w = cv.width, h = cv.height, id = cv.dataset.medidor;
    picos[id] = Math.max(v, (picos[id] || 0) * 0.92);
    var x = picos[id], dbv = x > 0 ? 20 * Math.log10(x) : -60, f = E.clamp((dbv + 48) / 48, 0, 1);
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#0e1013'; g.fillRect(0, 0, w, h);
    g.fillStyle = x > 0.98 ? '#f87171' : x > 0.7 ? '#fbbf24' : '#4ade80';
    if (horizontal) g.fillRect(0, 0, w * f, h); else g.fillRect(0, h * (1 - f), w, h * f);
  }
  E.medidores = function () {
    var cvs = E.$$('canvas[data-medidor]');
    cvs.forEach(function (cv) {
      if (!cv.offsetParent) return;
      var id = cv.dataset.medidor, an;
      if (id === 'master') an = E.audio.medidorMaster();
      else if (id === 'mic') an = E.audio.mic.medidor();
      else an = E.audio.medidorPista(id);
      pintarMedidor(cv, nivel(an), id === 'mic');
    });
  };

  // =====================================================================
  // Perillas K1–K8
  // =====================================================================
  var CLAVE_PER = 'mpk-estudio.perillas';
  E.DESTINOS = [
    { id: 'corte', nombre: 'Brillo', sinte: true, leer: function (t) { return t.instr.p.corte; }, poner: function (t, x) { t.instr.p.corte = x; } },
    { id: 'reso', nombre: 'Resonancia', sinte: true, leer: function (t) { return (t.instr.p.q - 0.5) / 19.5; }, poner: function (t, x) { t.instr.p.q = 0.5 + x * 19.5; } },
    { id: 'eco', nombre: 'Eco', leer: function (t) { return t.envEco || 0; }, poner: function (t, x) { t.envEco = x; } },
    { id: 'rev', nombre: 'Reverb', leer: function (t) { return t.envRev || 0; }, poner: function (t, x) { t.envRev = x; } },
    { id: 'vol', nombre: 'Volumen', leer: function (t) { return t.volumen; }, poner: function (t, x) { t.volumen = x; } },
    { id: 'pan', nombre: 'Paneo', leer: function (t) { return (t.pan + 1) / 2; }, poner: function (t, x) { t.pan = Math.abs(x - 0.5) < 0.03 ? 0 : x * 2 - 1; } },
    { id: 'filtro', nombre: 'Filtro DJ', leer: function (t) { return ((t.filtro || 0) + 1) / 2; }, poner: function (t, x) { t.filtro = Math.abs(x - 0.5) < 0.04 ? 0 : x * 2 - 1; } },
    { id: 'master', nombre: 'Vol. general', global: true, leer: function () { return P().master.volumen; }, poner: function (t, x) { P().master.volumen = x; } },
    { id: 'ataque', nombre: 'Ataque', sinte: true, leer: function (t) { return Math.sqrt((t.instr.p.ataque - 0.002) / 2); }, poner: function (t, x) { t.instr.p.ataque = 0.002 + x * x * 2; } },
    { id: 'cola', nombre: 'Cola', sinte: true, leer: function (t) { return Math.sqrt((t.instr.p.relajar - 0.02) / 3); }, poner: function (t, x) { t.instr.p.relajar = 0.02 + x * x * 3; } },
    { id: 'golpe', nombre: 'Golpe filtro', sinte: true, leer: function (t) { return (t.instr.p.golpeFiltro - 1) / 7; }, poner: function (t, x) { t.instr.p.golpeFiltro = 1 + x * 7; } },
    { id: 'rtam', nombre: 'Tamaño reverb', global: true, leer: function () { return (P().master.reverb.tamano - 0.4) / 7.6; }, poner: function (t, x) { P().master.reverb.tamano = 0.4 + x * 7.6; } },
    { id: 'bpm', nombre: 'Tempo', global: true, leer: function () { return (P().bpm - 60) / 120; }, poner: function (t, x) { P().bpm = Math.round(60 + x * 120); E.emit('tempo'); } },
    { id: 'nada', nombre: '(nada)', global: true, leer: function () { return 0; }, poner: function () {} }
  ];
  var POR_DEFECTO = ['corte', 'reso', 'eco', 'rev', 'vol', 'pan', 'filtro', 'master'];
  var asignadas = POR_DEFECTO.slice();
  try { var g = JSON.parse(localStorage.getItem(CLAVE_PER)); if (g && g.length === 8) asignadas = g; } catch (e) {}
  function destino(id) { return E.DESTINOS.filter(function (d) { return d.id === id; })[0] || E.DESTINOS[E.DESTINOS.length - 1]; }
  function pistaPara(d) {
    if (d.global) return null;
    var sel = A().pistaSel();
    if (d.sinte) { if (sel && sel.instr && sel.instr.tipo === 'sinte') return sel; var t = A().pistaTeclas(); return t && t.instr && t.instr.tipo === 'sinte' ? t : null; }
    return sel;
  }
  var pieEl;
  function renderPerillas() {
    if (!pieEl) return;
    pieEl.innerHTML = asignadas.map(function (id, i) {
      return '<div class="perilla" data-k="' + i + '"><div class="k-cab"><b>K' + (i + 1) + '</b><select data-pk="' + i + '" title="Elige qué controla la perilla K' + (i + 1) + '">' +
        E.DESTINOS.map(function (d) { return '<option value="' + d.id + '"' + (d.id === id ? ' selected' : '') + '>' + d.nombre + '</option>'; }).join('') + '</select></div>' +
        '<div class="k-barra"><span></span></div><small class="k-pista"></small></div>';
    }).join('') + '<button class="btn suave mini" data-pk="reset" title="Volver a la asignación original">↺</button>';
    pintarPerillas();
  }
  function pintarPerillas() {
    if (!pieEl) return;
    asignadas.forEach(function (id, i) {
      var d = destino(id), t = pistaPara(d), el = pieEl.querySelector('.perilla[data-k="' + i + '"]'); if (!el) return;
      var v = 0, ok = d.global || !!t;
      if (ok) { try { v = d.leer(t); } catch (e) { v = 0; } }
      el.classList.toggle('inactiva', !ok);
      E.$('.k-barra span', el).style.width = Math.round(E.clamp(v, 0, 1) * 100) + '%';
      E.$('.k-pista', el).textContent = d.global ? 'todo' : t ? t.nombre : (d.sinte ? 'elige un sinte' : '—');
    });
  }
  E.perillas = {
    mover: function (k, x) {
      var d = destino(asignadas[k]), t = pistaPara(d);
      if (!d.global && !t) return null;
      d.poner(t, x);
      E.proyecto.tocar(d.id === 'bpm' ? 'tempo' : 'mezcla');
      var el = pieEl && pieEl.querySelector('.perilla[data-k="' + k + '"]');
      if (el) { el.classList.add('activa'); clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('activa'); }, 300); }
      return { nombre: d.nombre, pista: t ? t.nombre : null };
    },
    pintar: pintarPerillas
  };

  // =====================================================================
  // Montaje
  // =====================================================================
  E.paneles = {
    crear: function () {
      nav = E.$('#navegador');
      nav.innerHTML = '<div class="nav-tabs"><button data-tab="sonidos" class="on">Sonidos</button><button data-tab="mios">Mis sonidos</button></div><div class="nav-aviso" hidden></div><div class="nav-cuerpo"></div>';
      nav.addEventListener('toggle', function (e) {
        var g = e.target.dataset.grupo; if (g) cerrados[g] = !e.target.open;
      }, true);
      nav.addEventListener('click', navClic);
      nav.addEventListener('change', function (e) {
        if (e.target.dataset.n !== 'importar') return;
        var fs = Array.prototype.slice.call(e.target.files); e.target.value = '';
        importarVarios(fs.map(function (f) { return { archivo: f, ruta: f.webkitRelativePath || f.name }; }));
      });
      nav.addEventListener('dragstart', function (e) {
        var s = e.target.closest('.sonido'); if (!s) return;
        e.dataTransfer.setData('text/mpk-sonido', s.dataset.id); e.dataTransfer.effectAllowed = 'copy';
      });
      nav.addEventListener('dblclick', function (e) {
        var s = e.target.closest('.s-nombre'); if (!s) return;
        var id = s.closest('.sonido').dataset.id;
        A().pedirTexto('Nombre del sonido', E.biblioteca.nombre(id)).then(function (v) { if (v) E.biblioteca.renombrar(id, v.slice(0, 50)); });
      });
      nav.addEventListener('dragover', function (e) { if (Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') >= 0) { e.preventDefault(); nav.classList.add('soltar'); } });
      nav.addEventListener('dragleave', function () { nav.classList.remove('soltar'); });
      nav.addEventListener('drop', function (e) {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault(); nav.classList.remove('soltar');
        var leer = E.archivosSoltados(e.dataTransfer);
        navTab = 'mios'; renderNav();
        leer.then(importarVarios, function () { A().aviso('No pude leer esa carpeta. Prueba con el botón "Importar carpeta…".', 'error'); });
      });

      panelInstr = E.$('#panel-instrumento'); panelFx = E.$('#panel-efectos'); panelMez = E.$('#panel-mezclador');
      ['click', 'input', 'change'].forEach(function (tipo) {
        panelInstr.addEventListener(tipo, instrEvento);
        panelFx.addEventListener(tipo, fxEvento);
        panelMez.addEventListener(tipo, mezEvento);
      });
      // soltar sonidos sobre los pads
      panelInstr.addEventListener('dragover', function (e) { var pd = e.target.closest('.pad'); if (pd) { e.preventDefault(); pd.classList.add('soltar'); } });
      panelInstr.addEventListener('dragleave', function (e) { var pd = e.target.closest('.pad'); if (pd) pd.classList.remove('soltar'); });
      panelInstr.addEventListener('drop', function (e) {
        var pd = e.target.closest('.pad'); if (!pd) return;
        e.preventDefault(); pd.classList.remove('soltar');
        var t = A().pistaSel(), pad = +pd.dataset.pad, id = e.dataTransfer.getData('text/mpk-sonido');
        if (id) { asignarPad(t, pad, id); return; }
        var f = e.dataTransfer.files[0];
        if (f) E.biblioteca.importar(f).then(function (nid) { asignarPad(t, pad, nid); }).catch(function (er) { A().aviso(er.message, 'error'); });
      });

      pieEl = E.$('#perillas');
      pieEl.addEventListener('change', function (e) {
        var k = e.target.dataset.pk; if (k == null) return;
        asignadas[+k] = e.target.value;
        try { localStorage.setItem(CLAVE_PER, JSON.stringify(asignadas)); } catch (er) {}
        pintarPerillas();
      });
      pieEl.addEventListener('click', function (e) {
        if (e.target.dataset.pk !== 'reset') return;
        asignadas = POR_DEFECTO.slice();
        try { localStorage.setItem(CLAVE_PER, JSON.stringify(asignadas)); } catch (er) {}
        renderPerillas();
      });
      renderNav(); renderPerillas();
      E.on('biblioteca', function () { if (navTab === 'mios' && !importando) renderNav(); });
      E.on('mic', function () { if (A().panel() === 'instrumento') renderInstr(); });
    },
    renderInstr: renderInstr, renderFx: renderFx, renderMez: renderMez, renderNav: renderNav,
    verMios: function () { navTab = 'mios'; renderNav(); },
    fxDeMaster: function (on) { fxMaster = on; }
  };
  // Mensaje fijo sobre la lista (avance y resumen de la importación)
  function avisoNav(html) { var el = E.$('.nav-aviso', nav); el.innerHTML = html; el.hidden = !html; }
  function cuantos(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  var importando = false;
  function importarVarios(lista) {
    if (!lista.length) return;
    if (importando) { A().aviso('Espera a que termine la importación anterior.', 'info'); return; }
    var n = lista.filter(function (x) { return E.esAudio(x.archivo); }).length;
    if (!n) { A().aviso('Ahí no hay archivos de audio (WAV, MP3…).', 'info'); return; }
    (n > 300 ? A().confirmar('Son ' + n + ' archivos de audio. Puede tardar varios minutos y ocupar bastante espacio. ¿Los importo?', 'Importar') : Promise.resolve(true)).then(function (si) {
      if (!si) return;
      importando = true;
      E.biblioteca.importarVarios(lista, function (i, total) { avisoNav('Importando ' + (i + 1) + ' de ' + total + '…'); })
        .then(function (r) { importando = false; renderNav(); avisoNav(resumen(r)); },
          function () { importando = false; renderNav(); avisoNav(''); A().aviso('No se pudo terminar la importación.', 'error'); });
    });
  }
  function resumen(r) {
    function nombres(l) { return E.esc(l.slice(0, 5).join(', ')) + (l.length > 5 ? ' y ' + (l.length - 5) + ' más' : ''); }
    var h = '<button class="mini-b" data-n="cerrar-aviso" title="Cerrar">✕</button><b>' +
      (r.nuevos.length ? cuantos(r.nuevos.length, 'sonido nuevo, ordenado', 'sonidos nuevos, ordenados') + ' por tipo.' : 'No agregué sonidos nuevos.') + '</b>';
    if (r.repetidos) h += '<br>' + cuantos(r.repetidos, 'ya lo tenías', 'ya los tenías') + '.';
    if (r.largos.length) h += '<br>Salté canciones o audios largos: ' + nombres(r.largos) + '. Si quieres uno, arrástralo a la línea de tiempo.';
    if (r.fallidos.length) h += '<br>No pude leer: ' + nombres(r.fallidos) + '. Conviértelos a WAV o MP3.';
    if (r.lleno) h += '<br>Se acabó el espacio del navegador; el resto quedó fuera.';
    return h;
  }
})(window.EST);
