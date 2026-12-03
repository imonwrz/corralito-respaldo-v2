/* Corralito respaldo · asistentes.js — registros paso a paso: una pregunta por pantalla. */
'use strict';

/* ---------- piezas reutilizables ---------- */
function opciones(campo, actual, lista, avanza, cols) {
  return '<div class="' + (cols === 3 ? 'rejilla3' : 'rejilla') + '">' + lista.map(o => {
    const [valor, icono, txt, cls] = o;
    const sel = String(actual) === String(valor);
    return '<button class="btn opcion ' + (cls || '') + (sel ? ' sel' : '') + '" type="button" data-act="opt" data-campo="' + campo + '" data-valor="' + esc(valor) + '"' + (avanza ? ' data-avanza="1"' : '') + ' aria-pressed="' + sel + '">' + (icono ? ico(icono) : '') + esc(txt) + '</button>';
  }).join('') + '</div>';
}
function pasoFecha(campo, d, minDias, extra) {
  const hoy = hoyISO(), ayer = sumarDias(hoy, -1);
  const modo = d[campo + 'Modo'] || (d[campo] === hoy ? 'hoy' : d[campo] === ayer ? 'ayer' : d[campo] ? 'otro' : '');
  let h = '<div class="rejilla3">' + [['hoy', 'Hoy'], ['ayer', 'Ayer'], ['otro', 'Otro día']].map(([k, t]) => '<button class="btn opcion' + (modo === k ? ' sel' : '') + '" type="button" data-act="fecha" data-campo="' + campo + '" data-k="' + k + '" aria-pressed="' + (modo === k) + '">' + ico('calendario') + t + '</button>').join('') + '</div>';
  if (modo === 'otro') h += '<label style="display:block;margin-top:1rem"><b>Elija el día:</b><input class="campo" type="date" data-campo="' + campo + '" value="' + esc(d[campo] || '') + '" max="' + hoy + '"' + (minDias ? ' min="' + sumarDias(hoy, -minDias) + '"' : '') + '></label>';
  if (d[campo]) h += '<p style="font-size:1.375rem;text-align:center;margin-top:1rem"><b>' + esc(fechaLarga(d[campo])) + '</b></p>';
  return h + (extra || '');
}
function teclado(campo, d, unidad, decimales) {
  const v = d[campo] == null ? '' : String(d[campo]);
  return '<div class="pantalla-num" aria-live="polite"><span>' + (v ? esc(unidad === '$' ? '$' + v : v) : '<span class="sec">0</span>') + '</span>' + (unidad && unidad !== '$' ? '<small>' + esc(unidad) + '</small>' : '') + '</div>' +
    '<div class="teclado">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', decimales ? '.' : '', '0', '⌫'].map(k => k ? '<button type="button" data-act="tecla" data-campo="' + campo + '" data-k="' + k + '" aria-label="' + (k === '⌫' ? 'Borrar' : k === '.' ? 'Punto' : k) + '">' + k + '</button>' : '<span></span>').join('') + '</div>';
}
function pick(campo, lista, multi, extra) {
  UI.pickCfg = { campo, ids: lista.map(a => a.id), multi, extra };
  UI.pickQ = '';
  return '<label class="buscador">' + ico('buscar') + '<span class="sr">Buscar arete</span><input type="search" inputmode="numeric" autocomplete="off" placeholder="Número de arete" data-pick=""></label><div id="pick" style="margin-top:.75rem"></div>';
}
function pintarPick() {
  const c = UI.pickCfg, cont = document.getElementById('pick'); if (!c || !cont) return;
  const A = UI.asis, sel = A.d[c.campo];
  let L = c.ids.map(animal).filter(Boolean);
  if (UI.pickQ.trim()) L = buscarAnimales(UI.pickQ, L);
  if (!L.length) { cont.innerHTML = '<div class="tarjeta vacio"><p><b>No hay animales con ese arete aquí.</b></p></div>'; return; }
  cont.innerHTML = '<div class="lista">' + L.map(a => {
    const es = c.multi ? (sel || []).includes(a.id) : sel === a.id, e = estadoDe(a);
    return '<button class="fila' + (es ? ' sel' : '') + '" type="button" data-act="pick" data-id="' + a.id + '" aria-pressed="' + es + '"><span class="arete">' + esc(a.arete) + '</span><span class="cuerpo"><span class="linea1"><span class="sexo ' + (a.sexo === 'H' ? 'h' : 'm') + '">' + (a.sexo === 'H' ? 'Hembra' : 'Macho') + '</span><span class="chip ' + e.c + '">' + ico(e.ico) + esc(e.txt) + '</span></span>' + (c.extra ? '<span class="linea2">' + c.extra(a) + '</span>' : '') + '</span>' + (c.multi ? '<span class="marca">' + (es ? '✓' : '') + '</span>' : ico('adelante')) + '</button>';
  }).join('') + '</div>';
}
function resumen(filas) { return '<div class="tarjeta"><dl class="datos">' + filas.filter(Boolean).map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + v + '</dd>').join('') + '</dl></div>'; }
const okPeso = (v, min, max) => { const n = parseFloat(v); return !isNaN(n) && n >= min && n <= max; };
function fechaValida(f, maxAtras) { if (!f) return false; const d = diasEntre(f, hoyISO()); return d >= 0 && (maxAtras == null || d <= maxAtras); }
function parentesco(s, b) {
  if (!s || !b) return null;
  if (b.padreId && b.padreId === s.id) return 'El semental es su papá';
  if (s.madreId && s.madreId === b.id) return 'El semental es su hijo';
  if (s.padreId && s.padreId === b.id) return 'El semental es su hijo';
  const madre = b.madreId && s.madreId && b.madreId === s.madreId, padre = b.padreId && s.padreId && b.padreId === s.padreId;
  if (madre && padre) return 'El semental es su hermano';
  if (madre || padre) return 'El semental es su medio hermano';
  const mb = animal(b.madreId); if (mb && mb.padreId === s.id) return 'El semental es su abuelo';
  return null;
}
const PRODUCTOS = {
  vacuna: ['Bacterina clostridial', 'Contra neumonía', 'Contra ántrax'], vitamina: ['Vitaminas A, D y E', 'Complejo B'],
  selenio: ['Selenio con vitamina E'], desparasitar: ['Ivermectina', 'Albendazol', 'Closantel']
};
const NOMBRE_SAN = { vacuna: 'Vacuna', vitamina: 'Vitaminas', selenio: 'Selenio', desparasitar: 'Desparasitar' };
const ICO_SAN = { vacuna: 'jeringa', vitamina: 'vitamina', selenio: 'selenio', desparasitar: 'desparasitar' };
const RAZAS = ['Dorper', 'Katahdin', 'Pelibuey', 'Blackbelly', 'Pelifolk', 'Suffolk', 'Dorset', 'Charollais', 'Hampshire', 'Cruza'];

/* ---------- definición de cada asistente ---------- */
const DEF = {};

DEF.parto = {
  titulo: 'Registrar parto', ico: 'cria',
  pasos(d) {
    const L = [];
    if (!d.fijo) L.push({
      q: '¿Cuál borrega parió?', ico: 'borrega', ok: d => !!d.madreId,
      html: () => pick('madreId', activos().filter(a => a.cat === 'borrega' && a.sexo === 'H').sort((a, b) => (a.repro === 'prenada' ? 0 : 1) - (b.repro === 'prenada' ? 0 : 1) || String(a.arete).localeCompare(String(b.arete), 'es', { numeric: true })), false, a => a.repro === 'prenada' ? 'Cargada' : esc(nombreCat(a)))
    });
    L.push({
      q: '¿Cuándo parió?', ico: 'calendario', ok: d => fechaValida(d.fecha, 30) && !partoReciente(d),
      html: d => {
        let ex = '';
        if (d.fecha && !fechaValida(d.fecha, 30)) ex = '<div class="bloqueo" style="margin-top:1rem">' + ico('candado', 'g') + '<span>No se puede: pasaron más de 30 días.<br><span style="font-weight:400">Para registrarlo, pida el alta a su asociación con la foto de las crías.</span></span></div>';
        const pr = partoReciente(d);
        if (pr) ex = '<div class="bloqueo" style="margin-top:1rem">' + ico('candado', 'g') + '<span>' + esc(laEl(animal(d.madreId))) + ' ya tiene un parto el ' + esc(fechaCorta(pr.fecha)) + '.<br><span style="font-weight:400">Para corregir, pida el cambio a su asociación.</span></span></div>';
        return pasoFecha('fecha', d, 30, '<p class="nota" style="margin-top:1rem">' + ico('candado') + ' Solo se pueden anotar partos de los últimos 30 días.</p>' + ex);
      }
    });
    L.push({
      q: '¿Cuántas crías tuvo?', ico: 'cria', ok: d => d.n >= 1,
      html: d => opciones('n', d.n, [[1, '', '1'], [2, '', '2'], [3, '', '3']], false, 3).replace(/opcion/g, 'opcion grande') + (d.mas || d.n > 3 ? '<div style="margin-top:.75rem">' + opciones('n', d.n, [[4, '', '4'], [5, '', '5']]) + '</div>' : '<button class="btn" style="margin-top:.75rem" type="button" data-act="masCrias">' + ico('mas') + 'Más</button>')
    });
    for (let i = 0; i < (d.n || 0); i++) {
      const c = d.crias[i] || (d.crias[i] = {});
      L.push({
        q: (d.n > 1 ? 'Cría ' + (i + 1) + ' de ' + d.n + ': ' : '') + '¿Hembra o macho?', ico: 'cria', ok: () => !!c.sexo,
        html: () => '<div class="rejilla"><button class="btn opcion' + (c.sexo === 'H' ? ' sel' : '') + '" style="background:var(--rosa);border-color:var(--rosa);color:#fff" type="button" data-act="criaSexo" data-i="' + i + '" data-v="H">' + ico('hembra') + 'Hembra</button><button class="btn opcion' + (c.sexo === 'M' ? ' sel' : '') + '" style="background:var(--azul);border-color:var(--azul);color:#fff" type="button" data-act="criaSexo" data-i="' + i + '" data-v="M">' + ico('macho') + 'Macho</button></div>' +
          '<button class="btn ' + (c.muerta ? 'alerta sel' : '') + '" style="margin-top:1rem" type="button" data-act="criaMuerta" data-i="' + i + '" aria-pressed="' + !!c.muerta + '">' + ico('cruz') + (c.muerta ? 'Nació muerta' : '¿Nació muerta?') + '</button>'
      });
      if (!c.muerta) L.push({
        q: '¿Cuánto pesó' + (d.n > 1 ? ' la cría ' + (i + 1) : ' la cría') + '?', ico: 'bascula', ok: () => c.sinPeso || okPeso(c.peso, 0.5, 10),
        html: () => (c.sinPeso ? '<div class="nota">No la pesó. Puede pesarla después.</div>' : teclado('peso', c, 'kg', true).replace(/data-campo="peso"/g, 'data-campo="cria.' + i + '.peso"')) +
          (c.peso && !okPeso(c.peso, 0.5, 10) ? '<p class="bloqueo" style="margin-top:.6rem">' + ico('alerta') + 'Revise: una cría pesa entre 0.5 y 10 kg.</p>' : '') +
          '<button class="btn" style="margin-top:.75rem" type="button" data-act="sinPeso" data-i="' + i + '">' + (c.sinPeso ? ico('bascula') + 'Sí la pesé' : ico('x') + 'No la pesé') + '</button>'
      });
    }
    L.push({
      q: 'Foto de la madre con sus crías', ico: 'camara', ok: () => true,
      html: d => d.foto ? '<div class="foto-parto"><img src="' + d.foto + '" alt="Foto con sello"><div class="verif ok">' + ico('sello') + 'Lleva sello de fecha, hora y arete</div></div><button class="btn" style="margin-top:.75rem" type="button" data-act="fotoParto">' + ico('camara') + 'Tomar otra</button>'
        : '<button class="btn grande" style="min-height:160px;flex-direction:column" type="button" data-act="fotoParto">' + ico('camara', 'xg') + 'Tomar foto</button><p class="nota" style="margin-top:1rem">' + ico('sello') + ' La foto lleva la fecha, la hora y el arete de la madre. Sirve de prueba ante la asociación.</p><p class="sec" style="text-align:center">Si no puede tomarla, toque "Siguiente".</p>'
    });
    L.push({
      q: 'Revise y guarde', ico: 'check', ok: () => true,
      html: d => {
        const m = animal(d.madreId); let ar = siguienteArete();
        const lista = d.crias.slice(0, d.n).map((c, i) => c.muerta ? '<div>' + ico('cruz') + ' Cría ' + (i + 1) + ': nació muerta</div>' : '<div style="display:flex;gap:.4rem;align-items:center;flex-wrap:wrap;margin:.2rem 0"><span class="arete ch">' + (ar++) + '</span><span class="sexo ' + (c.sexo === 'H' ? 'h' : 'm') + '">' + (c.sexo === 'H' ? 'Hembra' : 'Macho') + '</span>' + (c.sinPeso ? '' : kg(parseFloat(c.peso))) + '</div>').join('');
        return resumen([['Madre', '<span class="arete ch">' + esc(m.arete) + '</span>'], ['Fecha', esc(fechaLarga(d.fecha))], ['Crías', lista], ['Foto', d.foto ? '<img src="' + d.foto + '" alt="" style="width:100%;border-radius:10px;border:2px solid var(--borde)">' : 'Sin foto']]) +
          '<div class="advertencia" style="margin-top:.9rem">' + ico('candado', 'g') + '<span>Al guardar, el parto queda cerrado y ya no se puede cambiar.<br><span style="font-weight:400">Para corregir, pida el cambio a su asociación.</span></span></div>';
      }
    });
    return L;
  },
  async guardar(d) {
    const m = animal(d.madreId);
    const em = R.empadres.filter(e => e.borregaId === m.id && e.fecha <= d.fecha && diasEntre(e.fecha, d.fecha) <= 220).sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
    const padre = em ? animal(em.sementalId) : null;
    const tot = d.n, tipo = ['SIMPLE', 'SIMPLE', 'GEMELAR', 'TRIPLE', 'CUÁDRUPLE', 'QUÍNTUPLE'][tot] || 'SIMPLE';
    let ar = siguienteArete(); const vivas = []; let muertas = 0;
    d.crias.slice(0, d.n).forEach(c => {
      if (c.muerta) { muertas++; return; }
      const cr = { id: nid(), arete: String(ar++), cat: 'cria', sexo: c.sexo, raza: (padre && padre.raza && padre.raza !== m.raza) ? 'Cruza' : (m.raza || ''), nac: d.fecha, llego: d.fecha, motivo: 'Nacimiento', madreId: m.id, padreId: padre ? padre.id : null, tipoParto: tipo, color: 'CARACTERÍSTICO', concepcion: 'MN', estado: 'activo', corral: m.corral || 'Corral 1' };
      R.animales.push(cr); vivas.push(cr.id);
      agregarEvento(cr.id, d.fecha, 'nacio', 'Nació en el rancho');
      if (!c.sinPeso && c.peso) agregarEvento(cr.id, d.fecha, 'peso', 'Al nacer', { kg: parseFloat(c.peso) });
    });
    const p = { id: nid(), madreId: m.id, padreId: padre ? padre.id : null, fecha: d.fecha, vivas, muertas, creado: new Date().toISOString(), cerrado: true };
    if (d.foto) { p.fotoId = await guardarFoto(d.foto); p.huella = d.huella; }
    R.partos.push(p); m.repro = 'concria';
    agregarEvento(m.id, d.fecha, 'parto', '', { parto: p.id });
    await guardar(); celebrar('Parto guardado');
    ir('ficha', { id: m.id }, true);
    setTimeout(() => toast('Parto guardado y cerrado. Para corregir, pida el cambio a su asociación.', null, 6000), 800);
  }
};
function partoReciente(d) {
  if (!d.madreId || !d.fecha) return null;
  return R.partos.find(p => p.madreId === d.madreId && Math.abs(diasEntre(p.fecha, d.fecha)) < 140) || null;
}

DEF.pesar = {
  titulo: 'Pesar', ico: 'bascula',
  pasos(d) {
    const L = [];
    if (!d.fijo) L.push({ q: '¿Qué animal va a pesar?', ico: 'buscar', ok: d => !!d.animalId, html: () => pick('animalId', activos().sort((a, b) => String(a.arete).localeCompare(String(b.arete), 'es', { numeric: true })), false, a => esc(nombreCat(a))) });
    L.push({ q: '¿Cuánto pesó?', ico: 'bascula', ok: d => okPeso(d.peso, 0.5, 200), html: d => '<p style="display:flex;gap:.5rem;align-items:center;margin-top:0">Arete <span class="arete ch">' + esc(areteDe(d.animalId)) + '</span></p>' + teclado('peso', d, 'kg', true) + (d.peso && !okPeso(d.peso, 0.5, 200) ? '<p class="bloqueo" style="margin-top:.6rem">' + ico('alerta') + 'Revise el número.</p>' : '') });
    L.push({ q: '¿Cuándo lo pesó?', ico: 'calendario', ok: d => fechaValida(d.fecha), html: d => pasoFecha('fecha', d, 365) });
    L.push({
      q: 'Revise y guarde', ico: 'check', ok: () => true, html: d => {
        const ps = pesosDe(d.animalId).filter(e => e.fecha <= d.fecha), prev = ps[ps.length - 1];
        let sube = '';
        if (prev) { const dias = diasEntre(prev.fecha, d.fecha); if (dias > 0) { const g = (parseFloat(d.peso) - prev.datos.kg) / dias * 1000; sube = '<span class="flecha ' + (g >= 0 ? 'bien' : 'mal') + '" style="font-size:1.375rem">' + ico(g >= 0 ? 'subio' : 'bajo') + (g >= 0 ? 'Sube ' : 'Baja ') + Math.abs(Math.round(g)) + ' gramos al día</span><br><span class="sec">Antes pesaba ' + kg(prev.datos.kg) + ' (' + fechaCorta(prev.fecha) + ')</span>'; } }
        return resumen([['Arete', '<span class="arete ch">' + esc(areteDe(d.animalId)) + '</span>'], ['Peso', '<span style="font-size:2rem">' + kg(parseFloat(d.peso)) + '</span>'], ['Fecha', esc(fechaLarga(d.fecha))], sube ? ['Cuánto sube', sube] : null]);
      }
    });
    return L;
  },
  guardar(d) {
    const a = animal(d.animalId);
    conDeshacer('Peso guardado: ' + kg(parseFloat(d.peso)), () => agregarEvento(a.id, d.fecha, 'peso', '', { kg: parseFloat(d.peso) }), () => ir('ficha', { id: a.id }, true));
  }
};

function objetivosSan(d) {
  const ac = activos();
  if (d.grupo === 'uno') return d.animalId ? [animal(d.animalId)] : [];
  if (d.grupo === 'borregas') return ac.filter(a => a.cat === 'borrega');
  if (d.grupo === 'crias') return ac.filter(a => a.cat === 'cria');
  if (d.grupo === 'sementales') return ac.filter(a => a.cat === 'semental');
  if (d.grupo === 'todo') return ac;
  if (d.grupo && d.grupo.startsWith('corral:')) return ac.filter(a => (a.corral || '') === d.grupo.slice(7));
  return [];
}
function nombreGrupo(d) {
  return { uno: 'Un animal', borregas: 'Todas las borregas', crias: 'Todas las crías', sementales: 'Los sementales', todo: 'Todo el rancho' }[d.grupo] || (d.grupo || '').replace('corral:', '');
}
DEF.sanidad = {
  titulo: 'Vacunas y medicinas', ico: 'jeringa',
  pasos(d) {
    const L = [];
    if (!d.subFijo) L.push({ q: '¿Qué le puso?', ico: 'jeringa', ok: d => !!d.sub, html: d => opciones('sub', d.sub, [['vacuna', 'jeringa', 'Vacuna'], ['vitamina', 'vitamina', 'Vitaminas'], ['selenio', 'selenio', 'Selenio'], ['desparasitar', 'desparasitar', 'Desparasitar']], true) });
    if (!d.fijo) {
      const corrales = [...new Set(activos().map(a => a.corral).filter(Boolean))].sort();
      L.push({ q: '¿A quién?', ico: 'usuarios', ok: d => !!d.grupo, html: d => opciones('grupo', d.grupo, [['uno', 'buscar', 'Un animal'], ['todo', 'casa', 'Todo el rancho'], ['borregas', 'borrega', 'Todas las borregas'], ['crias', 'cria', 'Todas las crías'], ['sementales', 'semental', 'Los sementales']].concat(corrales.map(c => ['corral:' + c, 'corral', c])), true) });
      if (d.grupo === 'uno') L.push({ q: '¿Cuál animal?', ico: 'buscar', ok: d => !!d.animalId, html: () => pick('animalId', activos(), false, a => esc(nombreCat(a))) });
    }
    L.push({
      q: '¿Qué producto?', ico: ICO_SAN[d.sub] || 'jeringa', ok: d => !!(d.producto && (d.producto !== 'Otro' || (d.otro || '').trim())),
      html: d => opciones('producto', d.producto, (PRODUCTOS[d.sub] || []).map(p => [p, ICO_SAN[d.sub], p]).concat([['Otro', 'mas', 'Otro']])) + (d.producto === 'Otro' ? '<label style="display:block;margin-top:1rem"><b>Escriba el nombre:</b><input class="campo" data-campo="otro" value="' + esc(d.otro || '') + '" autocomplete="off"></label>' : '')
    });
    L.push({
      q: '¿Cuántos días sin vender?', ico: 'calendario', ok: () => true,
      html: d => '<p>Si la etiqueta de la medicina dice que no se venda por unos días, póngalo aquí.</p><div class="contador"><button class="btn" type="button" data-act="cont" data-campo="retiro" data-d="-1" aria-label="Menos">' + ico('menos') + '</button><span class="valor">' + (d.retiro || 0) + '</span><button class="btn" type="button" data-act="cont" data-campo="retiro" data-d="1" aria-label="Más">' + ico('mas') + '</button></div><p style="text-align:center"><b>días</b></p>' + opciones('retiro', d.retiro || 0, [[0, '', 'Ninguno'], [7, '', '7'], [14, '', '14'], [21, '', '21'], [28, '', '28'], [35, '', '35']], false, 3)
    });
    L.push({ q: '¿Cuándo se lo puso?', ico: 'calendario', ok: d => fechaValida(d.fecha), html: d => pasoFecha('fecha', d, 365) });
    L.push({
      q: 'Revise y guarde', ico: 'check', ok: d => objetivosSan(d).length > 0, html: d => {
        const ob = objetivosSan(d), prod = d.producto === 'Otro' ? d.otro : d.producto;
        return resumen([['Qué', ico(ICO_SAN[d.sub]) + ' ' + esc(NOMBRE_SAN[d.sub])], ['Producto', esc(prod)], ['A quién', ob.length === 1 ? '<span class="arete ch">' + esc(ob[0].arete) + '</span>' : esc(nombreGrupo(d)) + '<br><span style="font-size:1.75rem">' + ob.length + ' animales</span>'], ['Fecha', esc(fechaLarga(d.fecha))], ['Sin vender', d.retiro ? d.retiro + ' días<br><span class="sec">Hasta el ' + esc(fechaCorta(sumarDias(d.fecha, d.retiro))) + '</span>' : 'No hace falta']]) + (ob.length ? '' : '<p class="bloqueo">' + ico('alerta') + 'No hay animales en ese grupo.</p>');
      }
    });
    return L;
  },
  guardar(d) {
    const ob = objetivosSan(d), prod = d.producto === 'Otro' ? d.otro.trim() : d.producto, hoy = hoyISO();
    conDeshacer(NOMBRE_SAN[d.sub] + ' guardada para ' + ob.length + (ob.length === 1 ? ' animal' : ' animales'), () => {
      ob.forEach(a => {
        agregarEvento(a.id, d.fecha, d.sub, '', { producto: prod, retiro: d.retiro || 0, grupo: ob.length > 1 ? nombreGrupo(d) : '' });
        if (d.retiro > 0) { const hasta = sumarDias(d.fecha, d.retiro); if (hasta >= hoy && (!a.retiroHasta || hasta > a.retiroHasta || a.retiroHasta < hoy)) { a.retiroHasta = hasta; a.retiroProducto = prod; } }
      });
    }, () => (ob.length === 1 ? ir('ficha', { id: ob[0].id }, true) : ir('inicio', {}, true)));
  }
};

function criasPorDestetar(madreId) {
  const up = ultimoParto(madreId); if (!up) return [];
  return up.vivas.map(animal).filter(c => c && c.estado === 'activo' && !c.destetado);
}
DEF.destete = {
  titulo: 'Destete', ico: 'biberon',
  pasos(d) {
    const L = [], dd = R.conf.diasDestete || 75;
    if (!d.fijo) L.push({
      q: '¿Qué borrega va a destetar?', ico: 'borrega', ok: d => !!d.madreId,
      html: () => pick('madreId', activos().filter(a => a.repro === 'concria').sort((a, b) => (ultimoParto(a.id) || {}).fecha > (ultimoParto(b.id) || {}).fecha ? 1 : -1), false, a => { const up = ultimoParto(a.id); if (!up) return ''; const dias = diasEntre(up.fecha, hoyISO()); return (dias >= dd ? '<b>Ya cumple ' + dias + ' días</b>' : 'Parió hace ' + dias + ' días'); })
    });
    const crias = d.madreId ? criasPorDestetar(d.madreId) : [];
    crias.forEach((c, i) => {
      const x = d.crias[c.id] || (d.crias[c.id] = {});
      L.push({ q: '¿Cuánto pesa la cría ' + c.arete + '?', ico: 'bascula', ok: () => x.sinPeso || okPeso(x.peso, 3, 60), html: () => '<p style="display:flex;gap:.5rem;align-items:center;margin-top:0">Cría <span class="arete ch">' + esc(c.arete) + '</span><span class="sexo ' + (c.sexo === 'H' ? 'h' : 'm') + '">' + (c.sexo === 'H' ? 'Hembra' : 'Macho') + '</span></p>' + (x.sinPeso ? '<div class="nota">Sin peso.</div>' : teclado('peso', x, 'kg', true).replace(/data-campo="peso"/g, 'data-campo="dest.' + c.id + '.peso"')) + '<button class="btn" style="margin-top:.75rem" type="button" data-act="sinPesoDest" data-id="' + c.id + '">' + (x.sinPeso ? ico('bascula') + 'Sí la pesé' : ico('x') + 'No la pesé') + '</button>' });
      L.push({ q: '¿Qué va a hacer con la ' + c.arete + '?', ico: 'cria', ok: () => !!x.destino, html: () => '<div class="rejilla">' + [['Engorda', 'costal', 'Engorda'], ['Venta', 'billete', 'Venta'], ['Se queda', 'casa', 'Se queda']].map(([v, ic, t]) => '<button class="btn opcion' + (x.destino === v ? ' sel' : '') + '" type="button" data-act="destino" data-id="' + c.id + '" data-v="' + v + '">' + ico(ic) + t + '</button>').join('') + '</div><p class="sec" style="margin-top:.8rem">"Se queda" es para que sea borrega o semental del rancho.</p>' });
    });
    if (d.madreId) L.push({
      q: 'Revise y guarde', ico: 'check', ok: () => true, html: d => {
        const m = animal(d.madreId);
        return resumen([['Madre', '<span class="arete ch">' + esc(m.arete) + '</span><br>Pasa a descansar'], ['Crías', crias.length ? crias.map(c => { const x = d.crias[c.id]; return '<div style="margin:.2rem 0"><span class="arete ch">' + esc(c.arete) + '</span> ' + (x.sinPeso ? '' : kg(parseFloat(x.peso))) + ' · ' + esc(x.destino) + '</div>'; }).join('') : 'No tiene crías por destetar'], ['Fecha', esc(fechaLarga(hoyISO()))]]);
      }
    });
    return L;
  },
  guardar(d) {
    const m = animal(d.madreId), hoy = hoyISO(), crias = criasPorDestetar(m.id);
    conDeshacer(laEl(m) + ' quedó destetada.', () => {
      m.repro = 'descanso'; agregarEvento(m.id, hoy, 'destete', 'Destetó a sus crías', {});
      crias.forEach(c => {
        const x = d.crias[c.id] || {};
        c.destetado = true; c.fechaDestete = hoy; c.destino = x.destino || 'Se queda';
        if (!x.sinPeso && x.peso) { c.pesoDestete = parseFloat(x.peso); agregarEvento(c.id, hoy, 'peso', 'Al destete', { kg: c.pesoDestete }); }
        agregarEvento(c.id, hoy, 'destete', 'Destete', { kg: c.pesoDestete || null, destino: c.destino });
      });
    }, () => ir('ficha', { id: m.id }, true));
  }
};

function candidatasEmpadre() {
  return activos().filter(a => a.sexo === 'H' && ((a.cat === 'borrega' && a.repro !== 'prenada' && a.repro !== 'concria') || (a.cat === 'cria' && a.destetado && a.nac && diasEntre(a.nac, hoyISO()) >= 240)))
    .sort((a, b) => String(a.arete).localeCompare(String(b.arete), 'es', { numeric: true }));
}
DEF.empadre = {
  titulo: 'Empadre (juntar con el macho)', ico: 'semental',
  pasos(d) {
    const L = [];
    L.push({ q: '¿Qué semental?', ico: 'semental', ok: d => !!d.sementalId, html: () => pick('sementalId', activos().filter(a => a.cat === 'semental'), false, a => esc(a.raza || '')) });
    L.push({ q: '¿Qué borregas se juntan con él?', ico: 'borrega', ok: d => d.borregas.length > 0, html: d => '<p class="sec" style="margin-top:0">Toque cada borrega. Puede elegir varias. (' + d.borregas.length + ' elegidas)</p>' + pick('borregas', candidatasEmpadre(), true, a => { const p = parentesco(animal(d.sementalId), a); return p ? '<b>⚠ ' + esc(p) + '</b>' : esc(nombreCat(a)); }) });
    const s = animal(d.sementalId);
    const conf = d.borregas.map(animal).filter(b => parentesco(s, b));
    if (conf.length) L.push({
      q: '⚠ Son familia', ico: 'alerta', ok: () => true,
      html: d => '<p>Juntar animales de la misma familia puede dar crías débiles. Usted decide.</p>' + conf.map(b => '<div class="advertencia" style="margin-top:.75rem;flex-direction:column">' + '<span style="display:flex;gap:.5rem;align-items:center">' + ico('alerta', 'g') + '<span class="arete ch">' + esc(b.arete) + '</span> ⚠ ' + esc(parentesco(s, b)) + '</span>' +
        '<div class="rejilla" style="width:100%"><button class="btn' + (!d.quitar[b.id] ? ' sel' : '') + '" type="button" data-act="quitar" data-id="' + b.id + '" data-v="0">Seguir así</button><button class="btn' + (d.quitar[b.id] ? ' sel' : '') + '" type="button" data-act="quitar" data-id="' + b.id + '" data-v="1">' + ico('x') + 'Quitarla</button></div></div>').join('')
    });
    L.push({ q: '¿Cuándo los juntó?', ico: 'calendario', ok: d => fechaValida(d.fecha), html: d => pasoFecha('fecha', d, 120) });
    L.push({
      q: 'Revise y guarde', ico: 'check', ok: d => d.borregas.filter(id => !d.quitar[id]).length > 0, html: d => {
        const bs = d.borregas.filter(id => !d.quitar[id]).map(animal);
        return resumen([['Semental', '<span class="arete ch">' + esc(s ? s.arete : '') + '</span>'], ['Borregas', bs.length ? bs.map(b => '<span class="arete ch" style="margin:.15rem">' + esc(b.arete) + '</span>').join(' ') : 'Ninguna'], ['Fecha', esc(fechaLarga(d.fecha))], ['Van a parir', 'Como el ' + esc(fechaCorta(sumarDias(d.fecha, R.conf.diasGest || 150))) + ' si quedan cargadas']]);
      }
    });
    return L;
  },
  guardar(d) {
    const s = animal(d.sementalId), bs = d.borregas.filter(id => !d.quitar[id]).map(animal);
    conDeshacer('Empadre guardado: ' + bs.length + (bs.length === 1 ? ' borrega' : ' borregas'), () => {
      bs.forEach(b => {
        R.empadres.push({ id: nid(), borregaId: b.id, sementalId: s.id, fecha: d.fecha });
        b.repro = 'empadre'; if (b.cat === 'cria') b.cat = 'borrega';
        agregarEvento(b.id, d.fecha, 'empadre', 'Empadre con el semental ' + s.arete, { semental: s.id });
      });
    }, () => ir('inicio', {}, true));
  }
};

DEF.baja = {
  titulo: 'Baja del rancho', ico: 'cruz',
  pasos(d) {
    const L = [];
    if (!d.fijo) L.push({ q: '¿Qué animal?', ico: 'buscar', ok: d => !!d.animalId, html: () => pick('animalId', activos().sort((a, b) => String(a.arete).localeCompare(String(b.arete), 'es', { numeric: true })), false, a => esc(nombreCat(a))) });
    if (!d.subFijo) L.push({ q: '¿Qué pasó?', ico: 'alerta', ok: d => !!d.sub, html: d => opciones('sub', d.sub, [['muerte', 'cruz', 'Se murió', 'alerta'], ['venta', 'billete', 'Se vendió']], true) });
    if (d.sub === 'muerte') L.push({ q: '¿De qué se murió?', ico: 'cruz', ok: d => !!d.causa, html: d => opciones('causa', d.causa, [['Enfermedad', 'jeringa', 'Enfermedad'], ['Al parir', 'cria', 'Al parir'], ['Accidente', 'alerta', 'Accidente'], ['Animal del monte', 'alerta', 'Animal del monte'], ['No se sabe', 'x', 'No se sabe']], true) });
    if (d.sub === 'venta') {
      const a = animal(d.animalId);
      if (a && conMedicina(a)) L.push({ q: 'No se puede vender todavía', ico: 'candado', ok: () => false, html: () => '<div class="bloqueo">' + ico('jeringa', 'g') + '<span>' + esc(laEl(a)) + ' tiene medicina (' + esc(a.retiroProducto || '') + ').<br>No vender hasta el ' + esc(fechaLarga(a.retiroHasta)) + '.</span></div><p class="nota" style="margin-top:1rem">La carne puede tener restos de la medicina. Espere a que pasen los días.</p>' });
      else L.push({ q: '¿En cuánto lo vendió?', ico: 'billete', ok: d => d.sinPrecio || okPeso(d.precio, 1, 500000), html: d => (d.sinPrecio ? '<div class="nota">Sin precio.</div>' : teclado('precio', d, '$', false)) + '<button class="btn" style="margin-top:.75rem" type="button" data-act="opt" data-campo="sinPrecio" data-valor="' + (d.sinPrecio ? '' : '1') + '">' + (d.sinPrecio ? ico('billete') + 'Poner precio' : ico('x') + 'No poner precio') + '</button>' });
    }
    L.push({ q: '¿Cuándo?', ico: 'calendario', ok: d => fechaValida(d.fecha), html: d => pasoFecha('fecha', d, 365) });
    L.push({
      q: 'Revise y guarde', ico: 'check', ok: () => true, html: d => {
        const a = animal(d.animalId);
        return resumen([['Animal', '<span class="arete ch">' + esc(a.arete) + '</span> ' + esc(nombreCat(a))], ['Qué pasó', d.sub === 'muerte' ? ico('cruz') + ' Se murió · ' + esc(d.causa) : ico('billete') + ' ' + vendidoTxt(a) + (d.sinPrecio ? '' : ' · ' + pesos(parseFloat(d.precio)))], ['Fecha', esc(fechaLarga(d.fecha))]]) + '<p class="nota" style="margin-top:.9rem">' + ico('libro') + ' No se borra: sale de la lista pero su historia queda para los números del rancho.</p>';
      }
    });
    return L;
  },
  guardar(d) {
    const a = animal(d.animalId);
    const msg = d.sub === 'muerte' ? laEl(a) + ' se marcó como muerta' + (a.sexo === 'M' ? '' : '') + '.' : laEl(a) + ' se marcó como ' + vendidoTxt(a).toLowerCase() + '.';
    conDeshacer(msg.replace('muerta.', a.sexo === 'M' ? 'muerto.' : 'muerta.'), () => {
      a.estado = d.sub === 'muerte' ? 'muerto' : 'vendido';
      a.baja = { fecha: d.fecha, causa: d.sub === 'muerte' ? d.causa : 'Venta', precio: d.sub === 'venta' && !d.sinPrecio ? parseFloat(d.precio) : null };
      agregarEvento(a.id, d.fecha, d.sub === 'muerte' ? 'murio' : 'vendida', '', d.sub === 'muerte' ? { causa: d.causa } : { precio: a.baja.precio });
    }, () => ir('ficha', { id: a.id }, true));
  }
};

DEF.nuevo = {
  titulo: 'Animal nuevo', ico: 'mas',
  pasos(d) {
    const L = [];
    L.push({ q: '¿Qué animal es?', ico: 'borrega', ok: d => !!d.clase, html: d => opciones('clase', d.clase, [['borrega', 'borrega', 'Borrega'], ['semental', 'semental', 'Semental'], ['criaH', 'cria', 'Cría hembra'], ['criaM', 'cria', 'Cría macho']], true) });
    L.push({ q: '¿Qué número de arete tiene?', ico: 'qr', ok: d => !!d.arete && !areteOcupado(d.arete), html: d => teclado('arete', d, '', false) + (d.arete && areteOcupado(d.arete) ? '<p class="bloqueo" style="margin-top:.6rem">' + ico('alerta') + 'Ya hay un animal con el arete ' + esc(d.arete) + '.</p>' : '') });
    L.push({ q: '¿De qué raza es?', ico: 'borrega', ok: d => !!d.raza, html: d => opciones('raza', d.raza, RAZAS.map(r => [r, '', r]), true) });
    L.push({
      q: '¿Cuándo nació?', ico: 'calendario', ok: d => !!d.edad && (d.edad !== 'fecha' || fechaValida(d.nac)),
      html: d => opciones('edad', d.edad, [['0', 'cria', 'Este mes'], ['180', 'calendario', 'Hace como 6 meses'], ['365', 'calendario', 'Hace como 1 año'], ['730', 'calendario', 'Hace como 2 años'], ['1100', 'calendario', 'Hace 3 años o más'], ['fecha', 'calendario', 'Sé la fecha']]) + (d.edad === 'fecha' ? '<label style="display:block;margin-top:1rem"><b>Fecha:</b><input class="campo" type="date" data-campo="nac" value="' + esc(d.nac || '') + '" max="' + hoyISO() + '"></label>' : '')
    });
    L.push({ q: '¿Cómo llegó al rancho?', ico: 'casa', ok: d => !!d.llego, html: d => opciones('llego', d.llego, [['nacio', 'cria', 'Nació aquí'], ['compra', 'billete', 'La compré']], true) });
    L.push({ q: 'Foto del animal', ico: 'camara', ok: () => true, html: d => d.foto ? '<img src="' + d.foto + '" alt="" style="width:100%;border-radius:14px;border:2px solid var(--borde)"><button class="btn" style="margin-top:.75rem" type="button" data-act="fotoNuevo">' + ico('camara') + 'Tomar otra</button>' : '<button class="btn grande" style="min-height:160px;flex-direction:column" type="button" data-act="fotoNuevo">' + ico('camara', 'xg') + 'Tomar foto</button><p class="sec" style="text-align:center">Si no puede tomarla, toque "Siguiente".</p>' });
    L.push({
      q: 'Revise y guarde', ico: 'check', ok: () => true, html: d => {
        const nombres = { borrega: 'Borrega', semental: 'Semental', criaH: 'Cría hembra', criaM: 'Cría macho' };
        return resumen([['Arete', '<span class="arete">' + esc(d.arete) + '</span>'], ['Es', esc(nombres[d.clase])], ['Raza', esc(d.raza)], ['Nació', d.edad === 'fecha' ? esc(fechaCorta(d.nac)) : esc(edadTexto(sumarDias(hoyISO(), -parseInt(d.edad, 10))) + (d.edad === '0' ? '' : ' aprox.'))], ['Llegó', d.llego === 'nacio' ? 'Nació aquí' : 'Comprado'], ['Foto', d.foto ? 'Sí' : 'No']]);
      }
    });
    return L;
  },
  async guardar(d) {
    const hoy = hoyISO();
    const nac = d.edad === 'fecha' ? d.nac : sumarDias(hoy, -parseInt(d.edad, 10));
    const esCria = d.clase === 'criaH' || d.clase === 'criaM';
    const a = { id: nid(), arete: String(d.arete), cat: esCria ? 'cria' : d.clase, sexo: (d.clase === 'semental' || d.clase === 'criaM') ? 'M' : 'H', raza: d.raza, nac, llego: d.llego === 'nacio' ? nac : hoy, motivo: d.llego === 'nacio' ? 'Nacimiento' : 'Compra', estado: 'activo', color: 'CARACTERÍSTICO', concepcion: 'MN', corral: 'Corral 1' };
    if (a.cat === 'borrega') a.repro = 'vacia';
    if (esCria && diasEntre(nac, hoy) >= (R.conf.diasDestete || 75)) a.destetado = true;
    if (d.foto) a.fotoId = await guardarFoto(d.foto);
    conDeshacer('Se agregó el arete ' + a.arete + '.', () => { R.animales.push(a); agregarEvento(a.id, a.llego, a.motivo === 'Compra' ? 'llego' : 'nacio', a.motivo === 'Compra' ? 'Llegó al rancho (compra)' : 'Nació en el rancho'); }, () => ir('ficha', { id: a.id }, true));
  }
};
function areteOcupado(ar) { return R.animales.some(a => a.estado === 'activo' && String(a.arete) === String(ar)); }

/* ---------- motor del asistente ---------- */
function iniciarAsis(tipo, p) {
  const def = DEF[tipo]; if (!def) return;
  const d = { crias: tipo === 'destete' ? {} : [], borregas: [], quitar: {} };
  if (tipo === 'parto' && p.id) { d.madreId = p.id; d.fijo = true; }
  if (tipo === 'pesar' && p.id) { d.animalId = p.id; d.fijo = true; }
  if (tipo === 'sanidad') { if (p.sub) { d.sub = p.sub; d.subFijo = true; } if (p.id) { d.animalId = p.id; d.grupo = 'uno'; d.fijo = true; } }
  if (tipo === 'destete' && p.id) { d.madreId = p.id; d.fijo = true; }
  if (tipo === 'baja') { if (p.id) { d.animalId = p.id; d.fijo = true; } if (p.sub) { d.sub = p.sub; d.subFijo = true; } }
  const tv = document.querySelector('.toast'); if (tv) tv.remove();
  UI.asis = { tipo, def, d, paso: 0 };
  UI.ruta = 'asis'; UI.p = { tipo };
  try { history.pushState({ r: 'asis', p: UI.p }, ''); UI.prof++; } catch (e) { }
  render(); window.scrollTo(0, 0);
}
function renderAsis() {
  const A = UI.asis; if (!A) return P.inicio();
  UI.pickCfg = null;
  const pasos = A.def.pasos(A.d);
  if (A.paso >= pasos.length) A.paso = pasos.length - 1;
  const s = pasos[A.paso], ult = A.paso === pasos.length - 1;
  const cuerpo = s.html(A.d), ok = s.ok ? s.ok(A.d) : true;
  let h = '<div class="asis-top"><button class="btn-ico" type="button" data-act="asisSalir" aria-label="Salir sin guardar">' + ico('x') + '</button><div class="barritas" aria-hidden="true">' + pasos.map((x, i) => '<span class="' + (i <= A.paso ? 'lleno' : '') + '"></span>').join('') + '</div></div>';
  h += '<p class="sec" style="margin:0;display:flex;gap:.4rem;align-items:center">' + ico(A.def.ico) + esc(A.def.titulo) + ' · Paso ' + (A.paso + 1) + ' de ' + pasos.length + '</p>';
  h += '<h1 class="pregunta">' + ico(s.ico || A.def.ico, 'g') + '<span>' + esc(s.q) + '</span></h1>' + cuerpo;
  h += '<div class="asis-pie"><button class="btn" type="button" data-act="asisAtras">' + ico('atras') + (A.paso === 0 ? 'Salir' : 'Atrás') + '</button><button class="btn pri" id="asisSig" type="button" data-act="asisSig"' + (ok ? '' : ' disabled') + '>' + (ult ? ico('check') + 'Guardar' : 'Siguiente' + ico('adelante')) + '</button></div>';
  UI.voz = A.def.titulo + '. Paso ' + (A.paso + 1) + ' de ' + pasos.length + '. ' + s.q;
  if (UI.pickCfg) UI.despues = pintarPick;
  return h;
}
function refrescarAsis() { const y = window.scrollY; render(); window.scrollTo(0, y); }
function setCampo(d, campo, valor) {
  const partesC = campo.split('.');
  if (partesC[0] === 'cria') { const c = d.crias[+partesC[1]]; c[partesC[2]] = valor; return; }
  if (partesC[0] === 'dest') { const c = d.crias[partesC[1]] || (d.crias[partesC[1]] = {}); c[partesC[2]] = valor; return; }
  d[campo] = valor;
}
function getCampo(d, campo) {
  const partesC = campo.split('.');
  if (partesC[0] === 'cria') return (d.crias[+partesC[1]] || {})[partesC[2]];
  if (partesC[0] === 'dest') return (d.crias[partesC[1]] || {})[partesC[2]];
  return d[campo];
}
function campoAsis(input) {
  if (!UI.asis) return;
  setCampo(UI.asis.d, input.dataset.campo, input.value);
  if (input.type === 'date') { refrescarAsis(); return; }
  const pasos = UI.asis.def.pasos(UI.asis.d), s = pasos[UI.asis.paso], b = document.getElementById('asisSig');
  if (b) b.disabled = !(s.ok ? s.ok(UI.asis.d) : true);
}
const ACT_ASIS = {
  asisSig: async el => {
    const A = UI.asis; if (!A || A.guardando) return;
    const pasos = A.def.pasos(A.d), s = pasos[A.paso];
    if (s.ok && !s.ok(A.d)) return;
    if (A.paso === pasos.length - 1) { A.guardando = true; el.disabled = true; try { await A.def.guardar(A.d); } catch (e) { console.error(e); A.guardando = false; toast('No se pudo guardar. Intente otra vez.'); refrescarAsis(); } return; }
    A.paso++;
    try { history.pushState({ r: 'asis', p: UI.p }, ''); UI.prof++; } catch (e) { }
    render(); window.scrollTo(0, 0);
  },
  asisAtras: () => { history.back(); },
  asisSalir: () => { const n = (UI.asis ? UI.asis.paso : 0) + 1; UI.asis = null; UI.prof = Math.max(0, UI.prof - (n - 1)); history.go(-n); },
  pick: el => {
    const c = UI.pickCfg, A = UI.asis; if (!c || !A) return;
    if (c.multi) { const arr = A.d[c.campo]; const i = arr.indexOf(el.dataset.id); if (i >= 0) arr.splice(i, 1); else arr.push(el.dataset.id); const y = window.scrollY; const q = UI.pickQ; render(); window.scrollTo(0, y); if (q) { const inp = document.querySelector('[data-pick]'); inp.value = q; UI.pickQ = q; pintarPick(); } return; }
    A.d[c.campo] = el.dataset.id; pintarPick();
    setTimeout(() => ACT_ASIS.asisSig(document.getElementById('asisSig')), 220);
  },
  opt: el => {
    const A = UI.asis, v = el.dataset.valor, campo = el.dataset.campo;
    let val = v; if (/^\d+(\.\d+)?$/.test(v) && campo !== 'arete' && campo !== 'edad') val = Number(v);
    if (campo === 'sinPrecio') val = !!v;
    setCampo(A.d, campo, val);
    if (campo === 'n') { A.d.crias.length = Math.min(A.d.crias.length, val); }
    if (campo === 'sub' && A.def === DEF.sanidad) { A.d.producto = ''; }
    if (campo === 'producto' && A.def === DEF.sanidad) { const sug = { Ivermectina: 28, Albendazol: 14, Closantel: 28 }[val]; if (sug != null && !A.d.retiro) A.d.retiro = sug; }
    if (el.dataset.avanza) { refrescarAsis(); setTimeout(() => ACT_ASIS.asisSig(document.getElementById('asisSig')), 200); }
    else refrescarAsis();
  },
  masCrias: () => { UI.asis.d.mas = true; refrescarAsis(); },
  fecha: el => {
    const d = UI.asis.d, campo = el.dataset.campo, k = el.dataset.k;
    d[campo + 'Modo'] = k;
    if (k === 'hoy') d[campo] = hoyISO(); else if (k === 'ayer') d[campo] = sumarDias(hoyISO(), -1); else d[campo] = d[campo] && d[campo] !== hoyISO() && d[campo] !== sumarDias(hoyISO(), -1) ? d[campo] : '';
    refrescarAsis();
    if (k !== 'otro') { const pasos = UI.asis.def.pasos(d), s = pasos[UI.asis.paso]; if (!s.ok || s.ok(d)) setTimeout(() => ACT_ASIS.asisSig(document.getElementById('asisSig')), 250); }
  },
  tecla: el => {
    const d = UI.asis.d, campo = el.dataset.campo, k = el.dataset.k;
    let v = String(getCampo(d, campo) || '');
    if (k === '⌫') v = v.slice(0, -1);
    else if (k === '.') { if (!v.includes('.')) v = (v || '0') + '.'; }
    else { if (v.includes('.') && v.split('.')[1].length >= 1) { } else if (v.replace('.', '').length < 7) v = (v === '0' ? '' : v) + k; }
    setCampo(d, campo, v); vibrar(15); refrescarAsis();
  },
  cont: el => { const d = UI.asis.d, c = el.dataset.campo; d[c] = Math.max(0, Math.min(120, (d[c] || 0) + parseInt(el.dataset.d, 10))); refrescarAsis(); },
  criaSexo: el => { UI.asis.d.crias[+el.dataset.i].sexo = el.dataset.v; refrescarAsis(); setTimeout(() => ACT_ASIS.asisSig(document.getElementById('asisSig')), 250); },
  criaMuerta: el => { const c = UI.asis.d.crias[+el.dataset.i]; c.muerta = !c.muerta; refrescarAsis(); },
  sinPeso: el => { const c = UI.asis.d.crias[+el.dataset.i]; c.sinPeso = !c.sinPeso; refrescarAsis(); },
  sinPesoDest: el => { const x = UI.asis.d.crias[el.dataset.id]; x.sinPeso = !x.sinPeso; refrescarAsis(); },
  destino: el => { UI.asis.d.crias[el.dataset.id].destino = el.dataset.v; refrescarAsis(); setTimeout(() => ACT_ASIS.asisSig(document.getElementById('asisSig')), 250); },
  quitar: el => { UI.asis.d.quitar[el.dataset.id] = el.dataset.v === '1'; refrescarAsis(); },
  fotoParto: () => elegirFoto(async file => {
    const d = UI.asis.d, m = animal(d.madreId);
    toast('Poniendo el sello a la foto…', null, 2000);
    d.foto = await procesarFoto(file, m.arete);
    d.huella = huellaFoto(d.foto);   // INNOVACIÓN B: huella digital SHA-256 de la foto sellada
    refrescarAsis();
  }),
  fotoNuevo: () => elegirFoto(async file => { UI.asis.d.foto = await procesarFoto(file, null); refrescarAsis(); })
};
window.ACT_ASIS = ACT_ASIS;
window.pintarPick = pintarPick;
window.campoAsis = campoAsis;
