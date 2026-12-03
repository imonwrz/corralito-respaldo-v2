/* Corralito respaldo · app.js — pantallas, avisos, indicadores e innovaciones.
   Los asistentes paso a paso están en asistentes.js. */
'use strict';

let R = null;                       // el rancho (todo lo guardado en el celular)
const UI = { ruta: 'inicio', p: {}, prof: 0, filtro: 'todos', q: '', voz: '', asis: null, pickQ: '', grabando: null };
const FOTOS = {};                   // fotos ya cargadas en memoria
const $ = s => document.querySelector(s);

/* ======================= DATOS DEL RANCHO ======================= */
function ranchoVacio() {
  return { v: 2, nombre: 'Mi rancho', ejemplo: false, animales: [], eventos: [], partos: [], empadres: [], conf: { precioKg: 1.8, consumo: 1.2, ms: 0.9, diasDestete: 75, diasGest: 150 }, ajustes: { sol: false, tutorialVisto: true } };
}
const animal = id => R.animales.find(a => a.id === id);
const activos = () => R.animales.filter(a => a.estado === 'activo');
const eventosDe = id => R.eventos.filter(e => e.animalId === id).sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.orden || 0) - (a.orden || 0));
const partosDe = id => R.partos.filter(p => p.madreId === id).sort((a, b) => b.fecha.localeCompare(a.fecha));
const ultimoParto = id => partosDe(id)[0];
const pesosDe = id => R.eventos.filter(e => e.animalId === id && e.tipo === 'peso').sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.orden || 0) - (b.orden || 0));
const hijosDe = id => R.animales.filter(a => a.madreId === id || a.padreId === id).sort((a, b) => (b.nac || '').localeCompare(a.nac || ''));
const costoDia = () => R.conf.consumo / R.conf.ms * R.conf.precioKg;
const esHembraAdulta = a => a.sexo === 'H' && (a.cat === 'borrega');
let ordenEv = 0;
function agregarEvento(animalId, fecha, tipo, txt, datos) { R.eventos.push({ id: nid(), animalId, fecha, tipo, txt: txt || '', datos: datos || {}, orden: Date.now() + (ordenEv++) }); }
function siguienteArete() {
  let max = 100;
  R.animales.forEach(a => { const n = parseInt(a.arete, 10); if (!isNaN(n) && n < 1000 && n > max) max = n; });
  return max + 1;
}
function nombreCat(a) {
  if (a.cat === 'semental') return 'Semental';
  if (a.cat === 'cria') return a.sexo === 'H' ? 'Cría hembra' : 'Cría macho';
  return a.sexo === 'H' ? 'Borrega' : 'Macho';
}
function vendidoTxt(a) { return a.sexo === 'H' ? 'Vendida' : 'Vendido'; }
function estadoDe(a) {
  if (a.estado === 'muerto') return { ico: 'cruz', txt: 'Se murió', c: 'rojo' };
  if (a.estado === 'vendido') return { ico: 'billete', txt: vendidoTxt(a), c: 'barro' };
  if (a.cat === 'semental') return { ico: 'semental', txt: 'Semental', c: '' };
  if (a.cat === 'cria') return a.destetado ? { ico: 'cria', txt: a.sexo === 'H' ? 'Destetada' : 'Destetado', c: '' } : { ico: 'biberon', txt: 'Mamando', c: 'amarillo' };
  switch (a.repro) {
    case 'prenada': return { ico: 'corazon', txt: 'Preñada', c: 'verde' };
    case 'concria': return { ico: 'biberon', txt: 'Con cría', c: 'amarillo' };
    case 'empadre': return { ico: 'semental', txt: 'En empadre', c: '' };
    case 'descanso': return { ico: 'reloj', txt: 'Descansando', c: '' };
    default: return { ico: 'borrega', txt: 'Vacía', c: '' };
  }
}
function conMedicina(a) { return a.estado === 'activo' && a.retiroHasta && a.retiroHasta >= hoyISO(); }
function areteDe(id) { const a = animal(id); return a ? a.arete : ''; }
function laEl(a) { return (a.sexo === 'H' ? 'La ' : 'El ') + a.arete; }

/* ---- sinónimos para la búsqueda (preñada = cargada = gestante) ---- */
const SINONIMOS = [
  { claves: ['prenada', 'prenadas', 'cargada', 'cargadas', 'gestante', 'gestantes', 'embarazada', 'panzona', 'carga'], f: a => a.repro === 'prenada' && a.estado === 'activo' },
  { claves: ['con cria', 'lactancia', 'lactando', 'criando', 'parida', 'paridas', 'amamantando', 'recien parida'], f: a => a.repro === 'concria' && a.estado === 'activo' },
  { claves: ['vacia', 'vacias', 'horra', 'horras', 'sin cargar', 'no prenada'], f: a => a.cat === 'borrega' && (a.repro === 'vacia' || !a.repro) && a.estado === 'activo' },
  { claves: ['descanso', 'descansando'], f: a => a.repro === 'descanso' && a.estado === 'activo' },
  { claves: ['empadre', 'con el macho', 'juntas'], f: a => a.repro === 'empadre' && a.estado === 'activo' },
  { claves: ['semental', 'sementales', 'carnero', 'carneros', 'macho', 'machos', 'padrote', 'reproductor'], f: a => a.cat === 'semental' && a.estado === 'activo' },
  { claves: ['borrega', 'borregas', 'oveja', 'ovejas', 'vientre', 'vientres', 'hembra', 'hembras', 'madre', 'madres', 'reproductora'], f: a => a.cat === 'borrega' && a.estado === 'activo' },
  { claves: ['cria', 'crias', 'cordero', 'corderos', 'cordera', 'corderas', 'borreguito', 'borreguita', 'borrego', 'chiquito'], f: a => a.cat === 'cria' && a.estado === 'activo' },
  { claves: ['murio', 'muerta', 'muerto', 'muertas', 'se murio', 'baja', 'bajas', 'mortalidad'], f: a => a.estado === 'muerto' },
  { claves: ['vendida', 'vendido', 'vendidas', 'venta'], f: a => a.estado === 'vendido' },
  { claves: ['medicina', 'retiro', 'tratamiento', 'antibiotico'], f: a => conMedicina(a) }
];
function buscarAnimales(q, base) {
  const t = quitarAcentos(q).trim();
  base = base || R.animales;
  if (!t) return base;
  const num = t.replace(/^(la|el|arete|numero|no\.?)\s*/, '').trim();
  if (/^\d+$/.test(num)) return base.filter(a => String(a.arete).startsWith(num) || String(a.arete).includes(num)).sort((a, b) => (a.arete === num ? -1 : 0) - (b.arete === num ? -1 : 0));
  const sin = SINONIMOS.find(s => s.claves.some(k => t === k || t.startsWith(k) || k.startsWith(t) && t.length >= 4));
  if (sin) return base.filter(sin.f);
  return base.filter(a => quitarAcentos([a.arete, a.raza, a.folio, a.registro, a.corral, nombreCat(a), estadoDe(a).txt].join(' ')).includes(t));
}

/* ======================= INNOVACIÓN A: ¿Cuánto le cuesta cada borrega? ======================= */
function costosBorregas() {
  const hoy = hoyISO(), dia = costoDia();
  return activos().filter(a => a.cat === 'borrega' && a.sexo === 'H' && a.repro !== 'prenada' && a.repro !== 'concria').map(a => {
    const up = ultimoParto(a.id);
    const desde = up ? up.fecha : (a.llego || a.nac || hoy);
    const dias = Math.max(0, diasEntre(desde, hoy));
    const costo = dias * dia;
    const nivel = dias <= 275 ? 'verde' : dias <= 365 ? 'amarillo' : 'rojo';
    const tiempo = mesesTexto(dias);
    const frase = up ? laEl(a) + ' no ha parido en ' + tiempo + '.' : laEl(a) + ' no ha parido desde que llegó, hace ' + tiempo + '.';
    return { a, dias, costo, nivel, frase, conParto: !!up };
  }).sort((x, y) => y.costo - x.costo);
}
function redondeo10(n) { return Math.round(n / 10) * 10; }
const NIVEL = { verde: { txt: 'Va bien', cara: 'feliz' }, amarillo: { txt: 'Revisar', cara: 'serio' }, rojo: { txt: 'No le está dejando', cara: 'triste' } };
function semaforo(nivel, txt) { return '<span class="semaforo ' + nivel + '">' + ico(NIVEL[nivel].cara) + esc(txt || NIVEL[nivel].txt) + '</span>'; }

/* ======================= PARTOS QUE VIENEN ======================= */
function partosQueVienen() {
  const hoy = hoyISO();
  return activos().filter(a => a.repro === 'prenada').map(a => {
    const em = R.empadres.filter(e => e.borregaId === a.id).sort((x, y) => y.fecha.localeCompare(x.fecha))[0];
    if (!em) return null;
    const fecha = sumarDias(em.fecha, R.conf.diasGest || 150);
    return { a, fecha, faltan: diasEntre(hoy, fecha), semental: animal(em.sementalId) };
  }).filter(Boolean).sort((x, y) => x.fecha.localeCompare(y.fecha));
}

/* ======================= AVISOS DEL DÍA ======================= */
function avisos() {
  const L = [], hoy = hoyISO(), dd = R.conf.diasDestete || 75;
  const destetar = activos().filter(a => a.repro === 'concria' && ultimoParto(a.id) && diasEntre(ultimoParto(a.id).fecha, hoy) >= dd);
  if (destetar.length) L.push({ c: 'amarillo', ico: 'biberon', txt: destetar.length === 1 ? laEl(destetar[0]) + ' ya cumple ' + dd + ' días. Toca destetar.' : destetar.length + ' borregas ya cumplen ' + dd + ' días. Toca destetar.', sub: 'Aretes: ' + destetar.map(a => a.arete).join(', '), ir: 'asis', p: { tipo: 'destete' } });
  const vienen = partosQueVienen().filter(x => x.faltan >= -10 && x.faltan <= 14);
  if (vienen.length) {
    const max = Math.max(...vienen.map(v => v.faltan));
    const cuando = max <= 7 ? 'Esta semana' : 'En 2 semanas';
    L.push({ c: 'verde', ico: 'corazon', txt: cuando + (vienen.length === 1 ? ' va a parir 1 borrega.' : ' van a parir ' + vienen.length + ' borregas.'), sub: 'Aretes: ' + vienen.map(v => v.a.arete).join(', '), ir: 'proximos', p: {} });
  }
  const malas = costosBorregas().filter(x => x.nivel !== 'verde');
  if (malas.length) {
    const total = malas.reduce((s, x) => s + x.costo, 0);
    L.push({ c: 'rojo', ico: 'costal', txt: malas.length === 1 ? malas[0].frase + ' Le ha costado unos ' + pesos(redondeo10(malas[0].costo)) + '.' : malas.length + ' borregas no le están dejando. Ya le costaron ' + pesos(redondeo10(total)) + ' de alimento.', sub: 'Toque para ver cuáles', ir: 'nodejan', p: {} });
  }
  activos().filter(conMedicina).forEach(a => L.push({ c: 'rojo', ico: 'jeringa', txt: laEl(a) + ' tiene medicina. No vender hasta el ' + fechaCorta(a.retiroHasta) + '.', sub: a.retiroProducto || '', ir: 'ficha', p: { id: a.id } }));
  const revisar = activos().filter(a => a.repro === 'empadre').filter(a => { const em = R.empadres.filter(e => e.borregaId === a.id).sort((x, y) => y.fecha.localeCompare(x.fecha))[0]; return em && diasEntre(em.fecha, hoy) >= 45; });
  if (revisar.length) L.push({ c: 'amarillo', ico: 'corazon', txt: 'Revise si ya están cargadas: ' + revisar.length + (revisar.length === 1 ? ' borrega.' : ' borregas.'), sub: 'Aretes: ' + revisar.map(a => a.arete).join(', '), ir: 'animales', p: { filtro: 'empadre' } });
  return L;
}

/* ======================= INDICADORES (fórmulas del Excel del Mtro. Meléndez) ======================= */
function indicadores() {
  const hoy = hoyISO(), desde = sumarDias(hoy, -365), dd = R.conf.diasDestete || 75;
  const partos = R.partos.filter(p => p.fecha >= desde);
  const nacidas = partos.reduce((s, p) => s + p.vivas.length + (p.muertas || 0), 0);
  const muertasNacer = partos.reduce((s, p) => s + (p.muertas || 0), 0);
  const criasPeriodo = R.animales.filter(a => a.cat === 'cria' && a.nac && a.nac >= desde);
  const criasMuertas = criasPeriodo.filter(a => a.estado === 'muerto');
  const murieron = muertasNacer + criasMuertas.length;
  // % de preñez: preñadas / expuestas al empadre
  const emps = R.empadres.filter(e => e.fecha >= desde && diasEntre(e.fecha, hoy) >= 35);
  const prenadas = emps.filter(e => {
    const b = animal(e.borregaId); if (!b) return false;
    if (R.partos.some(p => p.madreId === b.id && p.fecha > e.fecha && diasEntre(e.fecha, p.fecha) <= 200)) return true;
    const ult = R.empadres.filter(x => x.borregaId === b.id).sort((x, y) => y.fecha.localeCompare(x.fecha))[0];
    return ult && ult.id === e.id && b.repro === 'prenada';
  }).length;
  // llegan vivas al destete
  const edadSuf = R.animales.filter(a => a.cat === 'cria' && a.nac && a.nac >= sumarDias(hoy, -500) && diasEntre(a.nac, hoy) >= dd);
  const llegaron = edadSuf.filter(a => a.destetado || a.estado !== 'muerto' || (a.baja && diasEntre(a.nac, a.baja.fecha) >= dd)).length;
  const muertasAntes = edadSuf.filter(a => a.estado === 'muerto' && !a.destetado && !(a.baja && diasEntre(a.nac, a.baja.fecha) >= dd)).length
    + R.partos.filter(p => p.fecha >= sumarDias(hoy, -500) && diasEntre(p.fecha, hoy) >= dd).reduce((s, p) => s + (p.muertas || 0), 0);
  // peso al destete y cuánto suben al día
  const dest = R.animales.filter(a => a.pesoDestete && a.fechaDestete && a.fechaDestete >= desde);
  const pesoDest = dest.length ? dest.reduce((s, a) => s + a.pesoDestete, 0) / dest.length : null;
  const gdps = dest.map(a => { const pn = pesosDe(a.id)[0]; if (!pn || !a.nac) return null; const d = diasEntre(a.nac, a.fechaDestete); return d > 0 ? (a.pesoDestete - pn.datos.kg) / d : null; }).filter(x => x != null && x > 0);
  const gdp = gdps.length ? gdps.reduce((s, x) => s + x, 0) / gdps.length : null;
  const adultos = R.animales.filter(a => a.cat !== 'cria');
  const adultosMuertos = adultos.filter(a => a.estado === 'muerto' && a.baja && a.baja.fecha >= desde).length;
  const vendidos = R.animales.filter(a => a.estado === 'vendido' && a.baja && a.baja.fecha >= desde);
  return {
    partos: partos.length, nacidas, murieron,
    prenez: emps.length ? { si: prenadas, de: emps.length, r: prenadas / emps.length } : null,
    porParto: partos.length ? nacidas / partos.length : null,
    muerte: nacidas ? { si: murieron, de: nacidas, r: murieron / nacidas } : null,
    destete: (llegaron + muertasAntes) ? { si: llegaron, de: llegaron + muertasAntes, r: llegaron / (llegaron + muertasAntes) } : null,
    pesoDest, gdp, adultosMuertos, adultos: adultos.length,
    vendidos: vendidos.length, ventas: vendidos.reduce((s, a) => s + (a.baja.precio || 0), 0)
  };
}
// Metas tomadas de la hoja Parámetros del Excel de Proyección
const META = { prenez: 0.88, porParto: 1.5, muerte: 0.10, pesoDest: 17, gdp: (17 - 3.2) / 60 };

function figuritas(de10, icono, mala) {
  let h = '<div class="figuritas" aria-hidden="true">';
  for (let i = 0; i < 10; i++) h += i < de10 ? '<span class="lleno' + (mala ? ' rojo' : '') + '">' + ico(icono) + '</span>' : '<span class="vacio2">' + ico(icono) + '</span>';
  return h + '</div>';
}
function flecha(bien, txt) { return '<span class="flecha ' + (bien ? 'bien' : 'mal') + '">' + ico(bien ? (txt.includes('Abajo') ? 'bajo' : 'subio') : (txt.includes('Abajo') ? 'bajo' : 'subio')) + esc(txt) + '</span>'; }
function nivelPor(v, verde, amarillo, alReves) {
  if (v == null) return null;
  if (!alReves) return v >= verde ? 'verde' : v >= amarillo ? 'amarillo' : 'rojo';
  return v <= verde ? 'verde' : v <= amarillo ? 'amarillo' : 'rojo';
}

/* ======================= GUARDAR, AVISAR, DESHACER ======================= */
async function guardar() {
  const g = $('#guardado');
  g.className = 'guardado guardando'; g.innerHTML = ico('nube') + '<span>Guardando…</span>';
  const ok = await Almacen.guardar('rancho', R);
  pintarGuardado(ok);
  return ok;
}
function pintarGuardado(ok) {
  const g = $('#guardado');
  if (ok === false) { g.className = 'guardado error'; g.innerHTML = ico('alerta') + '<span>No se pudo guardar. Revise el espacio de su celular.</span>'; return; }
  g.className = 'guardado';
  const enLinea = navigator.onLine;
  g.innerHTML = ico('nubecheck') + '<span>✓ Guardado en el celular<small>' + (enLinea ? 'Subir a la nube: próximamente' : 'Sin señal: todo sigue guardado aquí') + '</small></span>';
}
let audioCtx = null;
function sonido() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(660, audioCtx.currentTime); o.frequency.linearRampToValueAtTime(990, audioCtx.currentTime + .12);
    g.gain.setValueAtTime(0.0001, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.12, audioCtx.currentTime + .02); g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + .25);
    o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + .26);
  } catch (e) { }
}
function vibrar(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 60); } catch (e) { } }
function celebrar(txt) {
  const d = document.createElement('div'); d.className = 'palomita';
  d.innerHTML = '<div>' + ico('check') + '<span>' + esc(txt || 'Guardado') + '</span></div>';
  document.body.appendChild(d); vibrar(60); sonido();
  setTimeout(() => d.remove(), 900);
}
let toastTimer = null;
function toast(txt, deshacer, ms) {
  const v = document.querySelector('.toast'); if (v) v.remove();
  clearTimeout(toastTimer);
  ms = ms || (deshacer ? 7000 : 3500);
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
  t.innerHTML = '<span class="txt">' + esc(txt) + '</span>' + (deshacer ? '<button type="button">' + ico('deshacer') + 'Deshacer</button>' : '') + '<span class="barra-t" style="animation-duration:' + ms + 'ms"></span>';
  document.body.appendChild(t);
  if (deshacer) t.querySelector('button').onclick = async () => { t.remove(); await deshacer(); toast('Listo, se deshizo.'); };
  toastTimer = setTimeout(() => t.remove(), ms);
}
async function conDeshacer(msg, fn, despues) {
  const antes = JSON.stringify(R);
  fn();
  await guardar(); celebrar();
  if (despues) despues(); else render();
  setTimeout(() => toast(msg, async () => { R = JSON.parse(antes); await guardar(); render(); }), 700);
}

/* ======================= VOZ (lectura en voz alta) ======================= */
let vozEs = null;
function prepararVoz() {
  const b = $('#btnVoz');
  if (!('speechSynthesis' in window)) { b.classList.add('oculto'); return; }
  const elegir = () => {
    const vs = speechSynthesis.getVoices() || [];
    vozEs = vs.find(v => /es[-_]MX/i.test(v.lang)) || vs.find(v => /es[-_]US/i.test(v.lang)) || vs.find(v => /^es/i.test(v.lang)) || null;
    if (vs.length && !vozEs) b.classList.add('oculto'); else b.classList.remove('oculto');
  };
  elegir();
  try { speechSynthesis.addEventListener('voiceschanged', elegir); } catch (e) { speechSynthesis.onvoiceschanged = elegir; }
}
function hablar(texto) {
  try {
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); pintarVoz(false); return; }
    const u = new SpeechSynthesisUtterance(texto.slice(0, 900));
    u.lang = vozEs ? vozEs.lang : 'es-MX'; if (vozEs) u.voice = vozEs; u.rate = 0.95;
    u.onend = u.onerror = () => pintarVoz(false);
    speechSynthesis.speak(u); pintarVoz(true);
  } catch (e) { toast('Su celular no puede leer en voz alta.'); }
}
function pintarVoz(hablando) { const b = $('#btnVoz'); b.innerHTML = ico(hablando ? 'callar' : 'bocina'); b.setAttribute('aria-label', hablando ? 'Callar' : 'Escuchar la pantalla'); }
function textoPantalla() {
  if (UI.voz) return UI.voz;
  const m = $('#pantalla').cloneNode(true);
  m.querySelectorAll('.sr, script, .oculto').forEach(n => n.remove());
  return m.innerText.replace(/\s+\n/g, '\n').replace(/\n{2,}/g, '. ').replace(/\s{2,}/g, ' ').trim();
}

/* ======================= FOTOS ======================= */
function leerImagen(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => { res(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    img.onerror = () => rej(new Error('No se pudo abrir la foto'));
    img.src = url;
  });
}
function canvasDe(img, max) {
  const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
  const k = Math.min(1, max / Math.max(w0, h0));
  const c = document.createElement('canvas'); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}
/* INNOVACIÓN B: sello con fecha, hora y arete de la madre */
function sellar(c, fechaTxt, horaTxt, arete) {
  const g = c.getContext('2d'), h = Math.max(60, Math.round(c.height * 0.1));
  g.fillStyle = '#1E1B16'; g.fillRect(0, c.height - h, c.width, h);
  const fs = Math.round(h * 0.42);
  // arete amarillo
  g.font = 'bold ' + fs + 'px Atkinson, Arial, sans-serif';
  const tw = g.measureText(arete).width + fs * 0.9;
  g.fillStyle = '#F2C230'; g.fillRect(h * 0.18, c.height - h * 0.82, tw, h * 0.64);
  g.fillStyle = '#1E1B16'; g.textBaseline = 'middle'; g.fillText(arete, h * 0.18 + fs * 0.45, c.height - h / 2);
  g.fillStyle = '#FFFFFF'; g.font = 'bold ' + Math.round(fs * 0.9) + 'px Atkinson, Arial, sans-serif';
  g.fillText(fechaTxt + '  ' + horaTxt + '  ·  Madre ' + arete + '  ·  Corralito', h * 0.18 + tw + fs * 0.5, c.height - h / 2, c.width - tw - h);
  return c;
}
async function procesarFoto(file, selloArete) {
  const img = await leerImagen(file);
  const c = canvasDe(img, 1280);
  if (selloArete) { const now = new Date(); sellar(c, fechaDMY(iso(now)), horaTexto(now), selloArete); }
  return c.toDataURL('image/jpeg', 0.82);
}
async function cargarFoto(id) {
  if (!id) return null;
  if (FOTOS[id]) return FOTOS[id];
  const v = await Almacen.leer('foto:' + id);
  if (v) FOTOS[id] = v;
  return v || null;
}
async function guardarFoto(dataUrl) { const id = nid(); FOTOS[id] = dataUrl; await Almacen.guardar('foto:' + id, dataUrl); return id; }
function pintarFotos() {
  document.querySelectorAll('img[data-foto]').forEach(async img => {
    const u = await cargarFoto(img.dataset.foto);
    if (u) { img.src = u; img.classList.remove('oculto'); const ph = img.parentElement.querySelector('.ph'); if (ph) ph.remove(); }
  });
  document.querySelectorAll('[data-verif]').forEach(async el => {
    const p = R.partos.find(x => x.id === el.dataset.verif); if (!p) return;
    const u = await cargarFoto(p.fotoId); if (!u) return;
    const ok = huellaFoto(u) === p.huella;
    el.className = 'verif ' + (ok ? 'ok' : 'mal');
    el.innerHTML = ok ? ico('sello') + '✓ Foto original' : ico('alerta') + '⚠ Foto cambiada: no coincide con la del día del parto';
  });
  document.querySelectorAll('audio[data-audio]').forEach(async au => { const u = await Almacen.leer('audio:' + au.dataset.audio); if (u) au.src = u; });
}
/* fotos dibujadas para el rancho de ejemplo (dibujo propio, no son fotos de internet) */
function dibujoEjemplo(variante) {
  const c = document.createElement('canvas'); c.width = 960; c.height = 720;
  const g = c.getContext('2d');
  g.fillStyle = '#BFD8E8'; g.fillRect(0, 0, 960, 360);
  g.fillStyle = '#7FA65A'; g.fillRect(0, 330, 960, 390);
  g.fillStyle = '#C9A46A'; for (let x = 0; x < 960; x += 120) g.fillRect(x, 250, 18, 160);
  g.fillRect(0, 290, 960, 14); g.fillRect(0, 350, 960, 14);
  const oveja = (x, y, s, cara) => {
    g.fillStyle = '#FFFFFF';
    [[0, 0, 70], [-55, 10, 55], [55, 10, 55], [-25, -35, 50], [30, -35, 50], [0, 30, 60]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); });
    g.fillStyle = '#3A2F25'; g.fillRect(x - 40 * s, y + 70 * s, 14 * s, 60 * s); g.fillRect(x + 28 * s, y + 70 * s, 14 * s, 60 * s);
    g.fillStyle = cara; g.beginPath(); g.ellipse(x - 95 * s, y - 10 * s, 38 * s, 46 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#1E1B16'; g.beginPath(); g.arc(x - 108 * s, y - 18 * s, 6 * s, 0, 7); g.fill();
    g.fillStyle = '#F2C230'; g.fillRect(x - 70 * s, y - 40 * s, 16 * s, 20 * s);
  };
  oveja(560, 440, 1.25, '#F3D5B5');
  oveja(300, 520, 0.6, '#F3D5B5');
  oveja(400, 560, 0.55, '#E9C29B');
  if (variante === 'cambiada') oveja(760, 580, 0.5, '#F3D5B5');
  return c;
}
async function fotosDeEjemplo() {
  for (const p of R.partos) {
    if (!p.fotoEjemplo) continue;
    const madre = animal(p.madreId);
    const hora = p.creado ? p.creado.slice(11, 16) : '08:00';
    const c = sellar(dibujoEjemplo('original'), fechaDMY(p.fecha), hora, madre.arete);
    let url = c.toDataURL('image/jpeg', 0.8);
    p.huella = huellaFoto(url);
    if (p.fotoEjemplo === 'cambiada') {      // alguien la cambió después: se agregó otra cría al dibujo
      const c2 = sellar(dibujoEjemplo('cambiada'), fechaDMY(p.fecha), hora, madre.arete);
      url = c2.toDataURL('image/jpeg', 0.8);
    }
    p.fotoId = await guardarFoto(url);
    delete p.fotoEjemplo;
  }
}

/* ======================= COMPARTIR ======================= */
async function compartirTexto(titulo, texto) {
  try { if (navigator.share) { await navigator.share({ title: titulo, text: texto }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(texto); toast('Texto copiado. Péguelo en WhatsApp.'); return; } catch (e) { }
  mostrarTextoCopiar(texto);
}
function mostrarTextoCopiar(texto) {
  const c = document.createElement('div'); c.className = 'capa';
  c.innerHTML = '<div class="contenido pila"><h1>Copie este texto</h1><p>Deje el dedo sobre el texto, toque "Seleccionar todo" y luego "Copiar".</p><textarea class="campo" style="min-height:280px;font-size:1.125rem;padding:.6rem">' + esc(texto) + '</textarea><button class="btn pri" type="button">' + ico('check') + 'Listo</button></div>';
  document.body.appendChild(c); c.querySelector('button').onclick = () => c.remove();
}
function textoFicha(a) {
  const ps = pesosDe(a.id), up = ps[ps.length - 1];
  const madre = animal(a.madreId), padre = animal(a.padreId);
  const crias = hijosDe(a.id);
  let t = 'Corralito · ' + R.nombre + '\n';
  t += 'Arete ' + a.arete + ' · ' + (a.sexo === 'H' ? 'Hembra' : 'Macho') + ' · ' + nombreCat(a) + '\n';
  t += 'Raza: ' + (a.raza || '—') + '\n';
  if (a.nac) t += 'Nació: ' + fechaCorta(a.nac) + ' (' + edadTexto(a.nac) + ')\n';
  t += 'Estado: ' + estadoDe(a).txt + '\n';
  if (up) t += 'Último peso: ' + kg(up.datos.kg) + ' (' + fechaCorta(up.fecha) + ')\n';
  if (madre || a.madreExt) t += 'Madre: ' + (madre ? madre.arete : a.madreExt) + '\n';
  if (padre || a.padreExt) t += 'Semental: ' + (padre ? padre.arete : a.padreExt) + '\n';
  if (crias.length) t += 'Crías: ' + crias.map(c => c.arete).join(', ') + '\n';
  if (conMedicina(a)) t += 'No vender hasta el ' + fechaCorta(a.retiroHasta) + '\n';
  return t;
}
function textoResumenMes() {
  const hoy = hoyISO(), desde = sumarDias(hoy, -30);
  const partos = R.partos.filter(p => p.fecha >= desde);
  const nac = partos.reduce((s, p) => s + p.vivas.length, 0), muertasN = partos.reduce((s, p) => s + (p.muertas || 0), 0);
  const ev = R.eventos.filter(e => e.fecha >= desde);
  const muertos = ev.filter(e => e.tipo === 'murio').length, vend = ev.filter(e => e.tipo === 'vendida').length;
  const pesajes = ev.filter(e => e.tipo === 'peso').length, salud = ev.filter(e => ['vacuna', 'vitamina', 'selenio', 'desparasitar'].includes(e.tipo)).length;
  const c = contar();
  let t = 'Corralito · ' + R.nombre + '\nResumen de los últimos 30 días (al ' + fechaCorta(hoy) + ')\n\n';
  t += 'Borregas: ' + c.borregas + ' · Sementales: ' + c.sementales + ' · Crías: ' + c.crias + '\n';
  t += 'Partos: ' + partos.length + ' · Crías nacidas vivas: ' + nac + (muertasN ? ' · Nacieron muertas: ' + muertasN : '') + '\n';
  t += 'Se murieron: ' + muertos + ' · Vendidos: ' + vend + '\n';
  t += 'Pesadas: ' + pesajes + ' · Vacunas y medicinas: ' + salud + '\n';
  const av = avisos(); if (av.length) t += '\nAvisos:\n' + av.map(a => '• ' + a.txt).join('\n') + '\n';
  return t;
}

/* ======================= QR POR ANIMAL ======================= */
function urlBase() { return location.href.split('#')[0].split('?')[0]; }
function datosQR(a) {
  const ps = pesosDe(a.id), up = ps[ps.length - 1];
  const madre = animal(a.madreId), padre = animal(a.padreId);
  const o = { r: R.nombre.slice(0, 40), a: a.arete, s: a.sexo, c: nombreCat(a), z: a.raza || '', n: a.nac || '', e: estadoDe(a).txt, h: hoyISO() };
  if (madre || a.madreExt) o.m = madre ? madre.arete : a.madreExt;
  if (padre || a.padreExt) o.p = padre ? padre.arete : a.padreExt;
  if (up) { o.k = up.datos.kg; o.f = up.fecha; }
  if (a.siniiga) o.x = a.siniiga;
  if (a.registro) o.g = a.registro;
  const hs = hijosDe(a.id).map(c => c.arete).slice(0, 12); if (hs.length) o.cr = hs.join(',');
  return o;
}
function enlaceQR(a) { return urlBase() + '#qr=' + aB64url(datosQR(a)); }

/* ======================= EXCEL: LA SÁBANA ======================= */
function pesoCerca(id, nac, dias) {
  if (!nac) return null;
  let mejor = null, dist = 999;
  pesosDe(id).forEach(e => { const d = Math.abs(diasEntre(nac, e.fecha) - dias); if (d <= 20 && d < dist) { dist = d; mejor = e.datos.kg; } });
  return mejor;
}
function filasSabana() {
  const hoy = hoyISO();
  const enc = ['FOLIO', 'ADN', 'CHIP SINIIGA', 'FECHA NAC', 'FECHA DESTETE', 'EDAD MESES', 'EDAD DIAS', 'PESO NAC', 'PESO 120 DIAS', 'PESO 150 DIAS', 'PESO A LA EVALUACION', 'CIRCUNFERENCIA', 'PESO DESTETE', 'TIPO DESTETE', 'PADRE', 'FOLIO PADRE', 'MADRE', 'FOLIO MADRE', 'RAZA', 'TIPO PARTO', 'CONCEPCION', 'COLOR', 'SEXO', 'FECHA CORTE'];
  const lista = R.animales.slice().sort((x, y) => (x.cat === 'cria' ? 0 : 1) - (y.cat === 'cria' ? 0 : 1) || (x.nac || '').localeCompare(y.nac || '') || String(x.arete).localeCompare(String(y.arete), 'es', { numeric: true }));
  const filas = [enc];
  lista.forEach((a, i) => {
    const n = i + 2, ps = pesosDe(a.id), madre = animal(a.madreId), padre = animal(a.padreId);
    const pn = a.nac ? pesoCerca(a.id, a.nac, 0) : null;
    const dias = a.nac ? diasEntre(a.nac, hoy) : null;
    filas.push([
      a.arete, a.adn || '', a.siniiga || '',
      a.nac ? { fecha: a.nac } : '', a.fechaDestete ? { fecha: a.fechaDestete } : '',
      a.nac ? { f: 'IF(D' + n + '="","",ROUND((X' + n + '-D' + n + ')/30.4,2))', v: Math.round(dias / 30.4 * 100) / 100 } : '',
      a.nac ? { f: 'IF(D' + n + '="","",X' + n + '-D' + n + ')', v: dias } : '',
      pn, pesoCerca(a.id, a.nac, 120), pesoCerca(a.id, a.nac, 150),
      ps.length ? ps[ps.length - 1].datos.kg : '', a.sexo === 'M' && a.circ ? a.circ : '', a.pesoDestete || '',
      a.destetado ? (a.tipoParto || '') : '',
      padre ? (padre.folio || padre.arete) : (a.padreExt || ''), padre ? (padre.registro || '') : '',
      madre ? (madre.folio || madre.arete) : (a.madreExt || ''), madre ? (madre.registro || '') : '',
      (a.raza || '').toUpperCase(), a.tipoParto || '', a.concepcion || '', a.color || '', a.sexo === 'H' ? 'HEMBRA' : 'MACHO', { fecha: hoy }
    ]);
  });
  return filas;
}
function libroSabana() {
  const est = [['ARETE', 'TIPO', 'ESTADO', 'FECHA', 'MOTIVO', 'PRECIO', 'NO VENDER HASTA']];
  R.animales.forEach(a => est.push([a.arete, nombreCat(a), estadoDe(a).txt.toUpperCase(), a.baja ? { fecha: a.baja.fecha } : '', a.baja ? (a.baja.causa || '') : '', a.baja && a.baja.precio ? a.baja.precio : '', conMedicina(a) ? { fecha: a.retiroHasta } : '']));
  const I = indicadores(), c = contar();
  const ind = [['INDICADOR (ÚLTIMOS 12 MESES)', 'VALOR', 'META DEL EXCEL DE PROYECCIÓN'],
  ['Borregas activas', c.borregas, ''], ['Sementales activos', c.sementales, ''], ['Crías activas', c.crias, ''],
  ['Partos', I.partos, ''], ['Crías nacidas', I.nacidas, ''],
  ['Preñez (preñadas / expuestas)', I.prenez ? Math.round(I.prenez.r * 1000) / 1000 : '', META.prenez],
  ['Crías por parto (prolificidad)', I.porParto ? Math.round(I.porParto * 100) / 100 : '', META.porParto],
  ['Crías que se murieron (nacimiento a destete)', I.muerte ? Math.round(I.muerte.r * 1000) / 1000 : '', META.muerte],
  ['Crías que llegan vivas al destete', I.destete ? Math.round(I.destete.r * 1000) / 1000 : '', 1 - META.muerte],
  ['Peso promedio al destete (kg)', I.pesoDest ? Math.round(I.pesoDest * 10) / 10 : '', META.pesoDest],
  ['Cuánto suben al día antes del destete (kg)', I.gdp ? Math.round(I.gdp * 1000) / 1000 : '', Math.round(META.gdp * 1000) / 1000],
  ['Costo de alimento por borrega vacía al día ($)', Math.round(costoDia() * 100) / 100, '1.20 kg MS ÷ 0.90 × precio por kg'],
  ['Fecha de corte', { fecha: hoyISO() }, '']];
  return XLSX.libro([
    { nombre: 'SABANA', filas: filasSabana(), anchos: [8, 6, 14, 12, 14, 11, 10, 9, 13, 13, 18, 15, 13, 13, 14, 15, 14, 15, 11, 11, 12, 17, 9, 13] },
    { nombre: 'ESTADO Y BAJAS', filas: est, anchos: [9, 14, 14, 12, 26, 10, 18] },
    { nombre: 'INDICADORES', filas: ind, anchos: [48, 14, 34] }
  ]);
}
async function descargarSabana(compartir) {
  try {
    const blob = libroSabana();
    const nombre = 'Sabana_' + quitarAcentos(R.nombre).replace(/[^a-z0-9]+/g, '_') + '_' + hoyISO() + '.xlsx';
    if (compartir) {
      const f = new File([blob], nombre, { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Sábana ' + R.nombre }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    }
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    celebrar('Excel listo'); toast('Se descargó: ' + nombre);
  } catch (e) { toast('No se pudo crear el Excel.'); }
}

/* ======================= NAVEGACIÓN ======================= */
function ir(ruta, p, reemplazar) {
  UI.ruta = ruta; UI.p = p || {};
  if (ruta !== 'asis') UI.asis = null;
  const st = { r: ruta, p: UI.p };
  try { if (reemplazar) history.replaceState(st, ''); else { history.pushState(st, ''); UI.prof++; } } catch (e) { }
  render(); window.scrollTo(0, 0);
}
function atras() { if (UI.prof > 0) history.back(); else ir('inicio', {}, true); }
window.addEventListener('popstate', e => {
  if (UI.ruta === 'asis' && UI.asis && UI.asis.paso > 0) {   // atrás dentro del asistente = paso anterior
    UI.asis.paso--; UI.prof = Math.max(0, UI.prof - 1);
    render(); window.scrollTo(0, 0); return;
  }
  UI.prof = Math.max(0, UI.prof - 1);
  const st = e.state || { r: 'inicio', p: {} };
  UI.ruta = st.r; UI.p = st.p || {};
  if (UI.ruta === 'asis' && !UI.asis) UI.ruta = 'inicio';
  if (UI.ruta !== 'asis') UI.asis = null;
  render();
});

/* ======================= DIBUJO DE PANTALLAS ======================= */
function contar() {
  const ac = activos();
  return { borregas: ac.filter(a => a.cat === 'borrega').length, sementales: ac.filter(a => a.cat === 'semental').length, crias: ac.filter(a => a.cat === 'cria').length };
}
function encabezado(titulo, icono) {
  return '<div class="asis-top"><button class="btn-ico" type="button" data-act="atras" aria-label="Atrás">' + ico('atras') + '</button><h1 style="flex:1;display:flex;align-items:center;gap:.5rem">' + (icono ? ico(icono) : '') + esc(titulo) + '</h1></div>';
}
function filaAnimal(a, extra) {
  const e = estadoDe(a);
  return '<button class="fila" type="button" data-ir="ficha" data-id="' + a.id + '">' +
    '<span class="foto">' + (a.fotoId ? '<img class="oculto" alt="" data-foto="' + a.fotoId + '"><span class="ph">' + ico(a.cat === 'semental' ? 'semental' : a.cat === 'cria' ? 'cria' : 'borrega', 'g') + '</span>' : ico(a.cat === 'semental' ? 'semental' : a.cat === 'cria' ? 'cria' : 'borrega', 'g')) + '</span>' +
    '<span class="cuerpo"><span class="linea1"><span class="arete ch">' + esc(a.arete) + '</span><span class="sexo ' + (a.sexo === 'H' ? 'h' : 'm') + '">' + ico(a.sexo === 'H' ? 'hembra' : 'macho') + (a.sexo === 'H' ? 'Hembra' : 'Macho') + '</span></span>' +
    '<span class="linea2 sr-no">' + esc(nombreCat(a)) + ' · ' + esc(a.raza || '') + (a.nac ? ' · ' + esc(edadTexto(a.nac)) : '') + (extra ? '<br>' + extra : '') + '</span></span>' +
    '<span class="lado"><span class="chip ' + e.c + '">' + ico(e.ico) + '</span>' + esc(e.txt) + (conMedicina(a) ? '<span class="chip rojo">' + ico('jeringa') + '</span>' : '') + '</span></button>';
}

const P = {};   // pantallas

P.inicio = function () {
  const c = contar(), hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
  if (!R.animales.length) {
    UI.voz = saludo + '. Su rancho está vacío. Toque Agregar mi primer animal.';
    return '<div class="tarjeta vacio pila">' + ico('borrega', 'xg') + '<h1>' + saludo + '</h1><p>Su rancho todavía no tiene animales.</p>' +
      '<button class="btn pri grande" type="button" data-ir="asis" data-tipo="nuevo">' + ico('mas') + 'Agregar mi primer animal</button>' +
      '<button class="btn" type="button" data-act="volverEjemplo">' + ico('libro') + 'Ver rancho de ejemplo</button></div>';
  }
  const av = avisos();
  const I = indicadores(), cos = costosBorregas().filter(x => x.nivel !== 'verde');
  let h = '<p class="sec" style="margin:.2rem 0 .6rem">' + saludo + ' · ' + fechaLarga(hoyISO()) + '</p>';
  h += '<div class="conteos">' +
    '<button class="conteo" type="button" data-ir="animales" data-filtro="borregas">' + ico('borrega', 'g') + '<span class="num">' + c.borregas + '</span><span class="lbl">Borregas</span></button>' +
    '<button class="conteo" type="button" data-ir="animales" data-filtro="sementales">' + ico('semental', 'g') + '<span class="num">' + c.sementales + '</span><span class="lbl">Sementales</span></button>' +
    '<button class="conteo" type="button" data-ir="animales" data-filtro="crias">' + ico('cria', 'g') + '<span class="num">' + c.crias + '</span><span class="lbl">Crías</span></button></div>';
  h += '<div class="bloque"><h2>' + ico('alerta') + 'Avisos de hoy</h2>';
  if (!av.length) h += '<div class="aviso-item verde"><span class="circ verde">' + ico('feliz') + '</span><span class="txt">Todo en orden por hoy.</span></div>';
  av.forEach(a => { h += '<button class="aviso-item ' + a.c + '" type="button" data-ir="' + a.ir + '"' + (a.p.tipo ? ' data-tipo="' + a.p.tipo + '"' : '') + (a.p.id ? ' data-id="' + a.p.id + '"' : '') + (a.p.filtro ? ' data-filtro="' + a.p.filtro + '"' : '') + '><span class="circ ' + a.c + '">' + ico(a.ico) + '</span><span class="txt">' + esc(a.txt) + (a.sub ? '<small>' + esc(a.sub) + '</small>' : '') + '</span>' + ico('adelante') + '</button>'; });
  h += '</div>';
  h += '<div class="bloque"><button class="btn pri grande" type="button" data-ir="anotar">' + ico('mas') + 'Anotar algo</button>';
  h += '<div class="rejilla" style="margin-top:.75rem">' +
    '<button class="btn opcion" type="button" data-ir="asis" data-tipo="parto">' + ico('cria') + 'Parto</button>' +
    '<button class="btn opcion" type="button" data-ir="asis" data-tipo="pesar">' + ico('bascula') + 'Pesar</button>' +
    '<button class="btn opcion" type="button" data-ir="asis" data-tipo="sanidad" data-sub="vacuna">' + ico('jeringa') + 'Vacuna</button>' +
    '<button class="btn opcion" type="button" data-ir="asis" data-tipo="destete">' + ico('biberon') + 'Destete</button></div></div>';
  // números
  h += '<div class="bloque"><h2>' + ico('numeros') + 'Números del rancho</h2><div class="tarjeta pila">';
  if (I.porParto != null) h += '<div class="mini-fila"><span>' + ico('cria') + ' Crías por parto</span><b class="dinero" style="font-size:1.75rem">' + I.porParto.toFixed(1) + '</b></div>';
  if (I.muerte) { const n10 = Math.round(I.muerte.r * 10); h += '<div class="mini-fila"><span>' + ico('cruz') + ' Crías que se murieron</span><b style="font-size:1.375rem">' + (n10 === 0 ? 'Menos de 1' : n10) + ' de cada 10</b></div>'; }
  h += '<button class="btn" type="button" data-ir="indicadores">' + ico('numeros') + 'Ver números</button></div></div>';
  // innovación A
  h += '<div class="bloque"><h2>' + ico('costal') + '¿Cuánto le cuestan sus borregas?</h2><div class="tarjeta pila">';
  if (cos.length) h += '<p><b>' + cos.length + (cos.length === 1 ? ' borrega no le está dejando.' : ' borregas no le están dejando.') + '</b></p><div class="dinero">' + pesos(redondeo10(cos.reduce((s, x) => s + x.costo, 0))) + '</div><p class="sec">de alimento sin que hayan parido</p>';
  else h += '<p>' + semaforo('verde', 'Todas sus borregas van bien') + '</p>';
  h += '<button class="btn" type="button" data-ir="nodejan">' + ico('billete') + 'Ver cuáles</button></div></div>';
  UI.voz = saludo + '. Tiene ' + c.borregas + ' borregas, ' + c.sementales + ' sementales y ' + c.crias + ' crías. ' + (av.length ? 'Avisos: ' + av.map(a => a.txt).join(' ') : 'Todo en orden por hoy.');
  return h;
};

P.animales = function () {
  const F = [['todos', 'lista', 'Todos'], ['borregas', 'borrega', 'Borregas'], ['sementales', 'semental', 'Sementales'], ['crias', 'cria', 'Crías'], ['prenadas', 'corazon', 'Preñadas'], ['concria', 'biberon', 'Con cría'], ['empadre', 'semental', 'En empadre'], ['medicina', 'jeringa', 'Con medicina'], ['bajas', 'cruz', 'Bajas']];
  if (UI.p.filtro) { UI.filtro = UI.p.filtro; UI.p.filtro = null; }
  let h = '<h1 style="margin-bottom:.6rem">' + ico('lista') + ' Mis animales</h1>';
  h += '<label class="buscador">' + ico('buscar') + '<span class="sr">Buscar por arete o palabra</span><input id="buscar" type="search" inputmode="search" autocomplete="off" placeholder="Arete o palabra (cargada, cría…)" value="' + esc(UI.q) + '"></label>';
  h += '<div class="filtros" role="group" aria-label="Filtros">' + F.map(f => '<button class="filtro" type="button" data-act="filtro" data-f="' + f[0] + '" aria-pressed="' + (UI.filtro === f[0]) + '">' + ico(f[1]) + f[2] + '</button>').join('') + '</div>';
  h += '<div id="listaAnimales"></div>';
  h += '<div class="bloque"><button class="btn" type="button" data-ir="asis" data-tipo="nuevo">' + ico('mas') + 'Agregar animal</button></div>';
  UI.despues = pintarListaAnimales;
  UI.voz = '';
  return h;
};
function filtrados() {
  const f = UI.filtro;
  let base = R.animales;
  const m = {
    todos: a => a.estado === 'activo', borregas: a => a.estado === 'activo' && a.cat === 'borrega', sementales: a => a.estado === 'activo' && a.cat === 'semental',
    crias: a => a.estado === 'activo' && a.cat === 'cria', prenadas: a => a.estado === 'activo' && a.repro === 'prenada', concria: a => a.estado === 'activo' && a.repro === 'concria',
    empadre: a => a.estado === 'activo' && a.repro === 'empadre', medicina: conMedicina, bajas: a => a.estado !== 'activo'
  };
  if (UI.q.trim()) { const r = buscarAnimales(UI.q, R.animales); return f === 'todos' ? r : r.filter(m[f] || (() => true)); }
  return base.filter(m[f] || m.todos).sort((a, b) => String(a.arete).localeCompare(String(b.arete), 'es', { numeric: true }));
}
function pintarListaAnimales() {
  const L = filtrados(), cont = $('#listaAnimales'); if (!cont) return;
  if (!L.length) { cont.innerHTML = '<div class="tarjeta vacio">' + ico('buscar') + '<p><b>No encontré animales.</b></p><p class="sec">Pruebe con otro número de arete o quite el filtro.</p></div>'; return; }
  cont.innerHTML = '<p class="sec" style="margin:.2rem 0 .5rem"><b>' + L.length + '</b> ' + (L.length === 1 ? 'animal' : 'animales') + '</p><div class="lista">' + L.map(a => filaAnimal(a)).join('') + '</div>';
  pintarFotos();
}

P.ficha = function () {
  const a = animal(UI.p.id);
  if (!a) return encabezado('No encontrado') + '<p>Este animal no existe.</p>';
  const e = estadoDe(a), ps = pesosDe(a.id), up = ps[ps.length - 1], prev = ps[ps.length - 2];
  const madre = animal(a.madreId), padre = animal(a.padreId), hijos = hijosDe(a.id);
  let h = encabezado('Ficha del animal');
  h += '<div class="ficha-top"><button class="ficha-foto" type="button" data-act="fotoAnimal" data-id="' + a.id + '" aria-label="' + (a.fotoId ? 'Cambiar foto' : 'Tomar foto') + '">' +
    (a.fotoId ? '<img class="oculto" alt="Foto del animal" data-foto="' + a.fotoId + '"><span class="ph">' + ico('camara', 'g') + '</span>' : ico('camara', 'xg') + '<span>Tomar foto</span>') + '</button>' +
    '<div class="pila" style="flex:1;min-width:0"><span class="arete xg">' + esc(a.arete) + '</span><div class="chips"><span class="sexo ' + (a.sexo === 'H' ? 'h' : 'm') + '">' + ico(a.sexo === 'H' ? 'hembra' : 'macho') + (a.sexo === 'H' ? 'Hembra' : 'Macho') + '</span></div>' +
    '<div class="chips"><span class="chip">' + ico(a.cat === 'semental' ? 'semental' : a.cat === 'cria' ? 'cria' : 'borrega') + esc(nombreCat(a)) + '</span><span class="chip ' + e.c + '">' + ico(e.ico) + esc(e.txt) + '</span></div></div></div>';
  if (conMedicina(a)) h += '<div class="retiro" style="margin-top:.9rem">' + ico('jeringa', 'g') + '<span>No vender hasta el ' + esc(fechaLarga(a.retiroHasta)) + '<br><small style="font-size:1.125rem">Tiene medicina: ' + esc(a.retiroProducto || '') + '</small></span></div>';
  if (a.estado !== 'activo' && a.baja) h += '<div class="tarjeta" style="margin-top:.9rem;border-color:' + (a.estado === 'muerto' ? 'var(--rojo)' : 'var(--barro)') + ';border-width:3px"><b style="display:flex;gap:.5rem;align-items:center">' + ico(e.ico) + esc(e.txt) + ' el ' + esc(fechaLarga(a.baja.fecha)) + '</b><p>' + esc(a.baja.causa || '') + (a.baja.precio ? ' · ' + pesos(a.baja.precio) : '') + '</p><p class="sec">Ya no está en la lista de animales, pero su historia se guarda para los números del rancho.</p></div>';
  const cb = costosBorregas().find(x => x.a.id === a.id);
  if (cb) h += '<div class="tarjeta pila" style="margin-top:.9rem"><h3>' + ico('costal') + '¿Cuánto le ha costado?</h3><p><b>' + esc(cb.frase) + '</b></p><div class="dinero">Unos ' + pesos(redondeo10(cb.costo)) + '</div><p class="sec">de alimento, a $' + costoDia().toFixed(2) + ' al día aprox.</p>' + semaforo(cb.nivel) + '</div>';
  // acciones
  if (a.estado === 'activo') {
    h += '<div class="bloque"><button class="btn pri grande" type="button" data-ir="asis" data-tipo="pesar" data-id="' + a.id + '">' + ico('bascula') + 'Pesar</button><div class="rejilla" style="margin-top:.75rem">';
    h += '<button class="btn opcion" type="button" data-ir="asis" data-tipo="sanidad" data-id="' + a.id + '">' + ico('jeringa') + 'Vacuna o medicina</button>';
    if (a.cat === 'borrega' && a.repro !== 'concria') h += '<button class="btn opcion" type="button" data-ir="asis" data-tipo="parto" data-id="' + a.id + '">' + ico('cria') + 'Parto</button>';
    if (a.repro === 'concria') h += '<button class="btn opcion" type="button" data-ir="asis" data-tipo="destete" data-id="' + a.id + '">' + ico('biberon') + 'Destetar</button>';
    if (a.cat === 'borrega' && (a.repro === 'empadre' || a.repro === 'vacia' || a.repro === 'descanso' || !a.repro)) h += '<button class="btn opcion" type="button" data-act="cargada" data-id="' + a.id + '">' + ico('corazon') + 'Ya está cargada</button>';
    if (puedeGrabar()) h += '<button class="btn opcion" type="button" data-act="grabar" data-id="' + a.id + '" id="btnGrabar">' + ico('microfono') + 'Nota de voz</button>';
    h += '<button class="btn opcion" type="button" data-ir="qr" data-id="' + a.id + '">' + ico('qr') + 'Código QR</button>';
    h += '<button class="btn opcion" type="button" data-act="compartirFicha" data-id="' + a.id + '">' + ico('compartir') + 'Enviar por WhatsApp</button>';
    h += '<button class="btn opcion" type="button" data-ir="asis" data-tipo="baja" data-sub="muerte" data-id="' + a.id + '">' + ico('cruz') + 'Se murió</button>';
    h += '<button class="btn opcion" type="button" data-ir="asis" data-tipo="baja" data-sub="venta" data-id="' + a.id + '">' + ico('billete') + vendidoTxt(a) + '</button>';
    h += '</div></div>';
  } else {
    h += '<div class="bloque"><button class="btn" type="button" data-act="compartirFicha" data-id="' + a.id + '">' + ico('compartir') + 'Enviar por WhatsApp</button></div>';
  }
  // datos
  h += '<div class="bloque"><h2>' + ico('libro') + 'Datos</h2><div class="tarjeta"><dl class="datos">';
  h += '<dt>Raza</dt><dd>' + esc(a.raza || '—') + '</dd>';
  h += '<dt>Nació</dt><dd>' + (a.nac ? esc(fechaCorta(a.nac)) + '<br>' + esc(edadTexto(a.nac)) : 'No se sabe') + '</dd>';
  h += '<dt>Llegó</dt><dd>' + esc(a.motivo === 'Compra' ? 'Comprada' + (a.llego ? ' · ' + fechaCorta(a.llego) : '') : 'Nació aquí') + '</dd>';
  if (a.corral) h += '<dt>Corral</dt><dd>' + esc(a.corral) + '</dd>';
  if (up) {
    let sube = '';
    if (prev) { const d = diasEntre(prev.fecha, up.fecha); if (d > 0) { const g = (up.datos.kg - prev.datos.kg) / d * 1000; sube = '<br><span class="flecha ' + (g >= 0 ? 'bien' : 'mal') + '">' + ico(g >= 0 ? 'subio' : 'bajo') + (g >= 0 ? 'Sube ' : 'Baja ') + Math.abs(Math.round(g)) + ' gramos al día</span>'; } }
    h += '<dt>Último peso</dt><dd><span style="font-size:1.75rem">' + kg(up.datos.kg) + '</span><br><span class="sec">' + esc(fechaCorta(up.fecha)) + '</span>' + sube + '</dd>';
  }
  if (a.pesoDestete) h += '<dt>Al destete</dt><dd>' + kg(a.pesoDestete) + (a.destino ? ' · ' + esc(a.destino) : '') + '</dd>';
  if (a.tipoParto) h += '<dt>Parto</dt><dd>' + esc(a.tipoParto.charAt(0) + a.tipoParto.slice(1).toLowerCase()) + '</dd>';
  if (a.siniiga) h += '<dt>SINIIGA</dt><dd>' + esc(a.siniiga) + '</dd>';
  if (a.registro) h += '<dt>Registro</dt><dd>' + esc((a.folio ? a.folio + ' · ' : '') + a.registro) + '</dd>';
  if (a.circ) h += '<dt>Testículos</dt><dd>' + esc(a.circ) + ' cm</dd>';
  h += '</dl></div></div>';
  // familia
  h += '<div class="bloque"><h2>' + ico('familia') + 'Familia</h2><div class="familia">';
  h += madre ? famBtn(madre, 'Madre') : '<div class="fam ext">' + ico('borrega') + '<span><small>Madre</small>' + esc(a.madreExt || 'No registrada') + '</span></div>';
  h += padre ? famBtn(padre, 'Semental (papá)') : '<div class="fam ext">' + ico('semental') + '<span><small>Semental (papá)</small>' + esc(a.padreExt || 'No registrado') + '</span></div>';
  h += '</div>';
  if (hijos.length) h += '<h3 style="margin:.9rem 0 .5rem">' + ico('cria') + ' Sus crías (' + hijos.length + ')</h3><div class="familia">' + hijos.map(c => famBtn(c, c.estado === 'activo' ? edadTexto(c.nac) : estadoDe(c).txt)).join('') + '</div>';
  h += '</div>';
  // partos con foto sellada
  const ps2 = partosDe(a.id);
  if (ps2.length) {
    h += '<div class="bloque"><h2>' + ico('cria') + 'Partos (' + ps2.length + ')</h2>';
    ps2.forEach(p => {
      const tot = p.vivas.length + (p.muertas || 0);
      h += '<div class="tarjeta"><b>' + esc(fechaLarga(p.fecha)) + '</b><p>' + tot + (tot === 1 ? ' cría' : ' crías') + (p.muertas ? ' · ' + p.muertas + ' nació muerta' + (p.muertas > 1 ? 's' : '') : '') + (p.vivas.length ? ' · Aretes: ' + p.vivas.map(areteDe).join(', ') : '') + '</p>';
      if (p.fotoId) h += '<div class="foto-parto"><img class="oculto" alt="Foto del parto con sello de fecha, hora y arete" data-foto="' + p.fotoId + '"><span class="ph" style="display:block;padding:1rem">Cargando foto…</span><div class="verif" data-verif="' + p.id + '">' + ico('reloj') + 'Revisando la huella de la foto…</div></div>';
      h += '<p class="candado">' + ico('candado') + 'Parto cerrado. Para corregir, pida el cambio a su asociación.</p></div>';
    });
    h += '</div>';
  }
  // historial
  const evs = eventosDe(a.id);
  h += '<div class="bloque"><h2>' + ico('reloj') + 'Historial</h2>';
  h += evs.length ? '<ul class="tiempo">' + evs.map(eventoHTML).join('') + '</ul>' : '<p class="sec">Sin movimientos todavía.</p>';
  h += '</div>';
  UI.voz = laEl(a) + '. ' + (a.sexo === 'H' ? 'Hembra' : 'Macho') + '. ' + nombreCat(a) + '. ' + e.txt + '. ' + (a.nac ? 'Edad: ' + edadTexto(a.nac) + '. ' : '') + (up ? 'Último peso: ' + kg(up.datos.kg) + '. ' : '') + (conMedicina(a) ? 'No vender hasta el ' + fechaLarga(a.retiroHasta) + '. ' : '') + (cb ? cb.frase + ' Le ha costado unos ' + pesos(redondeo10(cb.costo)) + '.' : '');
  return h;
};
function famBtn(x, sub) {
  return '<button class="fam" type="button" data-ir="ficha" data-id="' + x.id + '">' + '<span class="arete ch">' + esc(x.arete) + '</span><span><small>' + esc(sub) + '</small>' + '<span class="sexo ' + (x.sexo === 'H' ? 'h' : 'm') + '" style="margin-top:.2rem">' + (x.sexo === 'H' ? 'Hembra' : 'Macho') + '</span></span></button>';
}
const TIPO_EV = {
  nacio: ['cria', 'Nació', 'verde'], llego: ['casa', 'Llegó al rancho', ''], peso: ['bascula', 'Pesada', ''], vacuna: ['jeringa', 'Vacuna', ''],
  vitamina: ['vitamina', 'Vitaminas', ''], selenio: ['selenio', 'Selenio', ''], desparasitar: ['desparasitar', 'Desparasitada', ''], parto: ['cria', 'Parió', 'verde'],
  destete: ['biberon', 'Destete', 'amarillo'], empadre: ['semental', 'Empadre (con el macho)', ''], prenada: ['corazon', 'Preñada', 'verde'], murio: ['cruz', 'Se murió', 'rojo'],
  vendida: ['billete', 'Vendida', 'barro'], nota: ['libro', 'Nota', ''], audio: ['microfono', 'Nota de voz', ''], foto: ['camara', 'Foto nueva', '']
};
function eventoHTML(e) {
  const t = TIPO_EV[e.tipo] || ['libro', e.tipo, ''];
  let det = '';
  if (e.tipo === 'peso') det = '<span style="font-size:1.5rem;font-weight:700">' + kg(e.datos.kg) + '</span>' + (e.txt ? ' · ' + esc(e.txt) : '');
  else if (e.tipo === 'parto') { const p = R.partos.find(x => x.id === e.datos.parto); if (p) det = (p.vivas.length + (p.muertas || 0)) + ' cría(s)' + (p.vivas.length ? ': ' + p.vivas.map(areteDe).join(', ') : '') + (p.muertas ? ' · ' + p.muertas + ' muerta(s)' : ''); }
  else if (['vacuna', 'vitamina', 'selenio', 'desparasitar'].includes(e.tipo)) det = esc(e.datos.producto || '') + (e.datos.retiro ? ' · ' + e.datos.retiro + ' días sin vender' : '') + (e.datos.grupo ? '<br><span class="sec">' + esc(e.datos.grupo) + '</span>' : '');
  else if (e.tipo === 'destete') det = (e.datos.kg ? kg(e.datos.kg) : '') + (e.datos.destino ? ' · ' + esc(e.datos.destino) : '') + (e.txt && !e.datos.kg ? esc(e.txt) : '');
  else if (e.tipo === 'murio') det = esc(e.datos.causa || '');
  else if (e.tipo === 'vendida') det = e.datos.precio ? pesos(e.datos.precio) : '';
  else if (e.tipo === 'audio') det = '<audio controls preload="none" data-audio="' + esc(e.datos.audioId) + '"></audio>';
  else det = esc(e.txt || '');
  if (e.tipo === 'vendida') t[1] = 'Venta';
  return '<li><span class="circ' + (t[2] ? ' ' + t[2] : '') + '">' + ico(t[0]) + '</span><div class="burbuja"><b>' + esc(t[1]) + '</b>' + (det ? '<div>' + det + '</div>' : '') + '<span class="fecha">' + esc(fechaCorta(e.fecha)) + '</span></div></li>';
}

P.anotar = function () {
  const O = [['parto', '', 'cria', 'Parto'], ['pesar', '', 'bascula', 'Pesar'], ['sanidad', 'vacuna', 'jeringa', 'Vacuna'], ['sanidad', 'vitamina', 'vitamina', 'Vitaminas'],
  ['sanidad', 'selenio', 'selenio', 'Selenio'], ['sanidad', 'desparasitar', 'desparasitar', 'Desparasitar'], ['destete', '', 'biberon', 'Destete'], ['empadre', '', 'semental', 'Empadre'],
  ['nuevo', '', 'mas', 'Animal nuevo'], ['baja', 'muerte', 'cruz', 'Se murió'], ['baja', 'venta', 'billete', 'Vendida']];
  UI.voz = '¿Qué quiere anotar? Parto, pesar, vacuna, vitaminas, selenio, desparasitar, destete, empadre, animal nuevo, se murió o vendida.';
  return '<h1 style="margin-bottom:.8rem">' + ico('mas') + ' ¿Qué quiere anotar?</h1><div class="rejilla">' + O.map(o => '<button class="btn opcion" type="button" data-ir="asis" data-tipo="' + o[0] + '"' + (o[1] ? ' data-sub="' + o[1] + '"' : '') + '>' + ico(o[2]) + o[3] + '</button>').join('') + '</div>';
};

P.indicadores = function () {
  const I = indicadores();
  let h = encabezado('Números del rancho', 'numeros') + '<p class="sec">De los últimos 12 meses. Las metas vienen del Excel de Proyección del Mtro. Meléndez.</p>';
  const tarjeta = (titulo, icono, cuerpo) => '<div class="tarjeta ind pila"><h3>' + ico(icono) + esc(titulo) + '</h3>' + cuerpo + '</div>';
  const voz = [];
  if (I.prenez) {
    const n = Math.round(I.prenez.r * 10), niv = nivelPor(I.prenez.r, 0.85, 0.7);
    h += tarjeta('Quedan cargadas', 'corazon', '<div class="grande">' + n + ' de cada 10</div>' + figuritas(n, 'borrega') + '<p>' + I.prenez.si + ' de ' + I.prenez.de + ' borregas que se juntaron con el macho quedaron cargadas.</p><div class="chips">' + semaforo(niv, niv === 'verde' ? 'Bien' : niv === 'amarillo' ? 'Regular' : 'Mal') + flecha(I.prenez.r >= META.prenez, I.prenez.r >= META.prenez ? 'Arriba de la meta' : 'Abajo de la meta (9 de cada 10)') + '</div>');
    voz.push(n + ' de cada 10 borregas quedan cargadas.');
  }
  if (I.porParto != null) {
    const niv = nivelPor(I.porParto, 1.4, 1.2);
    h += tarjeta('Crías por parto', 'cria', '<div class="grande">' + I.porParto.toFixed(1) + '</div><p>' + I.nacidas + ' crías nacieron en ' + I.partos + ' partos.</p><div class="chips">' + semaforo(niv, niv === 'verde' ? 'Bien' : niv === 'amarillo' ? 'Regular' : 'Mal') + flecha(I.porParto >= META.porParto, I.porParto >= META.porParto ? 'Arriba de la meta' : 'Abajo de la meta (1.5)') + '</div>');
    voz.push('Nacen ' + I.porParto.toFixed(1) + ' crías por parto.');
  }
  if (I.muerte) {
    const n = Math.round(I.muerte.r * 10), niv = nivelPor(I.muerte.r, 0.10, 0.15, true), ok = I.muerte.r <= META.muerte;
    h += tarjeta('Crías que se murieron', 'cruz', '<div class="grande">' + (n === 0 && I.muerte.si ? 'Menos de 1' : n) + ' de cada 10</div>' + figuritas(n, 'cria', true) + '<p>Se murieron ' + I.muerte.si + ' de ' + I.muerte.de + ' crías que nacieron.</p><div class="chips">' + semaforo(niv, niv === 'verde' ? 'Bien' : niv === 'amarillo' ? 'Cuidado' : 'Mal') + flecha(ok, ok ? 'Abajo del límite (1 de cada 10)' : 'Arriba del límite (1 de cada 10)') + '</div>');
    voz.push('Se murieron ' + I.muerte.si + ' de ' + I.muerte.de + ' crías.');
  }
  if (I.destete) {
    const n = Math.round(I.destete.r * 10), niv = nivelPor(I.destete.r, 0.9, 0.8);
    h += tarjeta('Llegan vivas al destete', 'biberon', '<div class="grande">' + n + ' de cada 10</div>' + figuritas(n, 'cria') + '<p>' + I.destete.si + ' de ' + I.destete.de + ' crías llegaron vivas al destete.</p><div class="chips">' + semaforo(niv, niv === 'verde' ? 'Bien' : niv === 'amarillo' ? 'Regular' : 'Mal') + '</div>');
    voz.push(n + ' de cada 10 crías llegan vivas al destete.');
  }
  if (I.pesoDest) {
    const niv = nivelPor(I.pesoDest, 17, 15), ok = I.pesoDest >= META.pesoDest;
    h += tarjeta('Peso al destete', 'bascula', '<div class="grande">' + kg(I.pesoDest) + '</div><p>Es lo que pesan en promedio sus crías al destetarlas.</p><div class="chips">' + semaforo(niv, niv === 'verde' ? 'Bien' : niv === 'amarillo' ? 'Regular' : 'Mal') + flecha(ok, ok ? 'Arriba de la meta (17 kg)' : 'Abajo de la meta (17 kg)') + '</div>');
    voz.push('Sus crías pesan ' + kg(I.pesoDest) + ' al destete.');
  }
  if (I.gdp) {
    const g = Math.round(I.gdp * 1000), niv = nivelPor(I.gdp, 0.22, 0.18), ok = I.gdp >= META.gdp;
    h += tarjeta('Cuánto suben al día', 'subio', '<div class="grande">' + g + ' gramos</div><p>Lo que suben sus crías cada día, desde que nacen hasta el destete.</p><div class="chips">' + semaforo(niv, niv === 'verde' ? 'Bien' : niv === 'amarillo' ? 'Regular' : 'Mal') + flecha(ok, ok ? 'Arriba de la meta (230 g)' : 'Abajo de la meta (230 g)') + '</div>');
    voz.push('Sus crías suben ' + g + ' gramos al día.');
  }
  h += tarjeta('Animales grandes que se murieron', 'cruz', '<div class="grande">' + I.adultosMuertos + '</div><p>De ' + I.adultos + ' borregas y sementales registrados.</p>');
  h += tarjeta('Ventas', 'billete', '<div class="grande">' + I.vendidos + '</div><p>' + (I.ventas ? 'Por ' + pesos(I.ventas) : 'Animales vendidos') + '</p>');
  if (!I.partos && !I.prenez) h += '<div class="tarjeta vacio">' + ico('numeros') + '<p>Todavía no hay datos. Anote partos, pesos y empadres para ver sus números.</p></div>';
  h += '<div class="bloque"><button class="btn" type="button" data-ir="nodejan">' + ico('costal') + 'Borregas que no le están dejando</button></div>';
  UI.voz = 'Números del rancho. ' + voz.join(' ');
  return h;
};

P.nodejan = function () {
  const L = costosBorregas(), malas = L.filter(x => x.nivel !== 'verde'), buenas = L.filter(x => x.nivel === 'verde');
  const total = malas.reduce((s, x) => s + x.costo, 0);
  let h = encabezado('Borregas que no le están dejando', 'costal');
  h += '<div class="tarjeta pila"><p>Cada borrega vacía come unos <b>' + '$' + costoDia().toFixed(2) + ' de alimento al día</b>.</p>';
  if (malas.length) h += '<p>Estas ' + malas.length + ' ya le han costado:</p><div class="dinero">' + pesos(redondeo10(total)) + '</div>';
  h += '<button class="btn" type="button" data-ir="ajustes">' + ico('billete') + 'Cambiar precio del alimento</button></div>';
  const fila = x => '<button class="fila" type="button" data-ir="ficha" data-id="' + x.a.id + '"><span class="arete">' + esc(x.a.arete) + '</span><span class="cuerpo"><span style="display:block;font-weight:700">' + esc(x.frase) + '</span><span class="dinero" style="font-size:1.6rem">Unos ' + pesos(redondeo10(x.costo)) + '</span><span style="display:block;margin-top:.3rem">' + semaforo(x.nivel) + '</span></span></button>';
  if (malas.length) h += '<div class="bloque"><h2>' + ico('triste') + 'No han parido en mucho tiempo</h2><div class="lista">' + malas.map(fila).join('') + '</div></div>';
  else h += '<div class="tarjeta vacio" style="margin-top:.9rem">' + ico('feliz') + '<p><b>¡Muy bien! Ninguna borrega le está saliendo cara.</b></p></div>';
  if (buenas.length) h += '<div class="bloque"><h2>' + ico('feliz') + 'Estas van bien</h2><div class="lista">' + buenas.map(fila).join('') + '</div></div>';
  h += '<p class="nota" style="margin-top:1rem">' + ico('libro') + ' Se cuenta desde su último parto (o desde que llegó). Más de 9 meses sin parir: revisar. Más de 1 año: no le está dejando.</p>';
  UI.voz = malas.length ? malas.length + ' borregas no le están dejando. Ya le costaron ' + pesos(redondeo10(total)) + '. ' + malas.map(x => x.frase + ' Le ha costado unos ' + pesos(redondeo10(x.costo)) + '.').join(' ') : 'Ninguna borrega le está saliendo cara.';
  return h;
};

P.proximos = function () {
  const L = partosQueVienen();
  let h = encabezado('Partos que vienen', 'corazon');
  const en2 = L.filter(x => x.faltan >= -10 && x.faltan <= 14).length;
  if (en2) h += '<div class="advertencia">' + ico('corazon', 'g') + '<span>En 2 semanas van a parir ' + en2 + (en2 === 1 ? ' borrega.' : ' borregas.') + '<br><small style="font-weight:400">Prepare el corral de partos.</small></span></div>';
  if (!L.length) h += '<div class="tarjeta vacio">' + ico('corazon') + '<p>No hay borregas cargadas con fecha de empadre.</p></div>';
  h += '<div class="lista" style="margin-top:.9rem">' + L.map(x => '<button class="fila" type="button" data-ir="ficha" data-id="' + x.a.id + '"><span class="arete">' + esc(x.a.arete) + '</span><span class="cuerpo"><b style="display:block">Va a parir como el ' + esc(fechaCorta(x.fecha)) + '</b><span class="linea2">' + (x.faltan > 0 ? 'Faltan ' + x.faltan + ' días' : x.faltan === 0 ? 'Es hoy' : 'Ya se pasó ' + (-x.faltan) + ' días') + (x.semental ? ' · Semental ' + esc(x.semental.arete) : '') + '</span></span><span class="lado"><span class="chip verde">' + ico('corazon') + '</span>Preñada</span></button>').join('') + '</div>';
  h += '<p class="nota" style="margin-top:1rem">Se calcula con la fecha del empadre más 150 días de preñez.</p>';
  UI.voz = en2 ? 'En 2 semanas van a parir ' + en2 + ' borregas.' : 'Partos que vienen.';
  return h;
};

P.qr = function () {
  const a = animal(UI.p.id); if (!a) return encabezado('Código QR');
  const url = enlaceQR(a);
  UI.despues = () => { try { QR.dibujar($('#lienzoQR'), url, 640); } catch (e) { $('#lienzoQR').replaceWith(document.createTextNode('No se pudo crear el código.')); } };
  UI.voz = 'Código QR de ' + laEl(a) + '. Muéstrelo para que lo escaneen con la cámara del celular.';
  return encabezado('Código QR', 'qr') + '<div class="qr-caja pila"><span class="arete xg">' + esc(a.arete) + '</span><canvas id="lienzoQR" width="320" height="320" aria-label="Código QR de la ficha"></canvas><p><b>Escanee con la cámara del celular para ver la ficha.</b></p><p class="sec">Funciona sin servidor: los datos van dentro del código.</p></div>' +
    '<div class="bloque pila"><button class="btn pri" type="button" data-act="descargarQR" data-id="' + a.id + '">' + ico('descargar') + 'Guardar imagen</button><button class="btn" type="button" data-act="compartirQR" data-id="' + a.id + '">' + ico('compartir') + 'Enviar enlace</button></div>';
};

P.compartida = function () {
  let d; try { d = deB64url(UI.p.datos); } catch (e) { d = null; }
  if (!d) return '<div class="tarjeta vacio">' + ico('alerta') + '<p>Este código QR no se pudo leer.</p></div><button class="btn pri" type="button" data-act="salirCompartida">' + ico('casa') + 'Ir a mi rancho</button>';
  UI.voz = 'Ficha del arete ' + d.a + '. ' + (d.s === 'H' ? 'Hembra' : 'Macho') + '. ' + d.c + ' ' + (d.z || '') + '. Del ' + d.r + '.';
  let h = '<div class="tarjeta pila"><p class="sec">' + ico('qr') + ' Ficha compartida por código QR</p><h1>' + esc(d.r) + '</h1>' +
    '<span class="arete xg">' + esc(d.a) + '</span><div class="chips"><span class="sexo ' + (d.s === 'H' ? 'h' : 'm') + '">' + ico(d.s === 'H' ? 'hembra' : 'macho') + (d.s === 'H' ? 'Hembra' : 'Macho') + '</span><span class="chip">' + esc(d.c) + '</span><span class="chip">' + esc(d.e) + '</span></div><dl class="datos">';
  h += '<dt>Raza</dt><dd>' + esc(d.z || '—') + '</dd>';
  if (d.n) h += '<dt>Nació</dt><dd>' + esc(fechaCorta(d.n)) + '<br>' + esc(edadTexto(d.n, d.h)) + '</dd>';
  if (d.k) h += '<dt>Último peso</dt><dd><span style="font-size:1.75rem">' + kg(d.k) + '</span><br><span class="sec">' + esc(fechaCorta(d.f)) + '</span></dd>';
  if (d.m) h += '<dt>Madre</dt><dd><span class="arete ch">' + esc(d.m) + '</span></dd>';
  if (d.p) h += '<dt>Semental</dt><dd><span class="arete ch">' + esc(d.p) + '</span></dd>';
  if (d.cr) h += '<dt>Crías</dt><dd>' + esc(d.cr) + '</dd>';
  if (d.x) h += '<dt>SINIIGA</dt><dd>' + esc(d.x) + '</dd>';
  if (d.g) h += '<dt>Registro</dt><dd>' + esc(d.g) + '</dd>';
  h += '</dl><p class="sec">Datos al ' + esc(fechaCorta(d.h)) + '.</p></div><div class="bloque"><button class="btn pri" type="button" data-act="salirCompartida">' + ico('casa') + 'Ir a mi rancho</button></div>';
  return h;
};

P.mas = function () {
  UI.voz = 'Más opciones: descargar la sábana en Excel, enviar resumen por WhatsApp, números del rancho, borregas que no le están dejando, partos que vienen, precio del alimento, modo sol y tutorial.';
  const btn = (attrs, icono, txt, cls) => '<button class="btn ' + (cls || '') + '" type="button" ' + attrs + '>' + ico(icono) + txt + '</button>';
  let h = '<div class="marca-grande"><div class="logo">' + LOGO_SVG + '</div><div><b>Corralito</b><span class="sec">El control de su rancho</span></div></div>';
  h += '<div class="bloque pila"><h2>' + ico('papel') + 'Sábana para la asociación</h2>' + btn('data-act="sabana"', 'descargar', 'Descargar Excel', 'pri grande') + ((navigator.canShare) ? btn('data-act="sabanaCompartir"', 'compartir', 'Enviar Excel') : '') + '</div>';
  h += '<div class="bloque pila"><h2>' + ico('lista') + 'Mi rancho</h2>' + btn('data-ir="indicadores"', 'numeros', 'Números del rancho') + btn('data-ir="nodejan"', 'costal', 'Borregas que no dejan') + btn('data-ir="proximos"', 'corazon', 'Partos que vienen') + btn('data-act="resumenMes"', 'compartir', 'Resumen del mes por WhatsApp') + '</div>';
  h += '<div class="bloque pila"><h2>' + ico('menu') + 'Ajustes</h2>' + btn('data-ir="ajustes"', 'billete', 'Precio del alimento y destete') + btn('data-act="sol"', 'sol', R.ajustes.sol ? 'Quitar modo sol' : 'Poner modo sol') + btn('data-act="tutorial"', 'libro', 'Ver cómo se usa') + '</div>';
  h += '<div class="bloque pila"><h2>' + ico('borrega') + 'Datos de ejemplo</h2>' + btn('data-act="volverEjemplo"', 'deshacer', 'Volver al ejemplo') + btn('data-act="desdeCero"', 'borrar', 'Empezar mi rancho desde cero') + '<p class="sec">"Empezar desde cero" se puede deshacer durante unos segundos.</p></div>';
  h += '<div class="bloque pila">' + btn('data-ir="qrapp"', 'qr', 'QR de la app') + btn('data-ir="proximamente"', 'cohete', 'Próximamente') + '</div>';
  h += '<p class="pie-legal">Corralito · AgroTech Challenge 2027<br>Letra Atkinson Hyperlegible (licencia OFL). Íconos y dibujos propios.<br>Funciona sin internet. Sus datos se quedan en su celular.</p>';
  return h;
};

P.ajustes = function () {
  const d = UI.aj || (UI.aj = { precio: R.conf.precioKg, dd: R.conf.diasDestete, nombre: R.nombre });
  const dia = R.conf.consumo / R.conf.ms * d.precio;
  UI.voz = 'Precio del kilo de alimento: ' + d.precio.toFixed(2) + ' pesos. Cada borrega vacía cuesta unos ' + dia.toFixed(2) + ' pesos al día.';
  return encabezado('Ajustes', 'menu') +
    '<div class="tarjeta pila"><h3>' + ico('costal') + 'Precio del kilo de alimento</h3><div class="contador"><button class="btn" type="button" data-act="aj" data-k="precio" data-d="-0.1" aria-label="Menos">' + ico('menos') + '</button><span class="valor">$' + d.precio.toFixed(2) + '</span><button class="btn" type="button" data-act="aj" data-k="precio" data-d="0.1" aria-label="Más">' + ico('mas') + '</button></div>' +
    '<p style="text-align:center">Cada borrega vacía le cuesta unos <b style="font-size:1.4rem">$' + dia.toFixed(2) + '</b> al día.</p><p class="sec" style="text-align:center">Come 1.2 kg de materia seca al día (dato del Excel de Proyección).</p></div>' +
    '<div class="tarjeta pila"><h3>' + ico('biberon') + 'Días para destetar</h3><div class="contador"><button class="btn" type="button" data-act="aj" data-k="dd" data-d="-5" aria-label="Menos">' + ico('menos') + '</button><span class="valor">' + d.dd + '</span><button class="btn" type="button" data-act="aj" data-k="dd" data-d="5" aria-label="Más">' + ico('mas') + '</button></div></div>' +
    '<div class="tarjeta pila"><h3>' + ico('casa') + 'Nombre del rancho</h3><input class="campo" id="nombreR" maxlength="40" value="' + esc(d.nombre) + '" autocomplete="off"></div>' +
    '<div class="bloque"><button class="btn pri grande" type="button" data-act="guardarAjustes">' + ico('check') + 'Guardar</button></div>';
};

P.qrapp = function () {
  const url = urlBase();
  UI.despues = () => { try { QR.dibujar($('#lienzoQR'), url, 640); } catch (e) { } };
  UI.voz = 'Código QR para abrir Corralito en otro celular.';
  return encabezado('QR de la app', 'qr') + '<div class="qr-caja pila"><canvas id="lienzoQR" width="320" height="320" aria-label="Código QR para abrir la app"></canvas><p><b>Escanee para abrir Corralito en otro celular.</b></p><p class="sec" style="word-break:break-all">' + esc(url) + '</p></div>';
};

P.proximamente = function () {
  const L = [['costal', 'Calculadora de dietas', 'Arme la mezcla de alimento y vea si cumple lo que necesita cada etapa.'], ['billete', 'Ventas y subastas', 'Publique animales en venta y reciba ofertas.'], ['usuarios', 'Cuentas de asociación y trabajadores', 'Que su encargado anote desde su celular y la asociación revise.'], ['nube', 'Subir datos a la nube', 'Respaldo automático cuando haya señal.']];
  UI.voz = 'Próximamente: ' + L.map(x => x[1]).join(', ') + '.';
  return encabezado('Próximamente', 'cohete') + '<div class="pila">' + L.map(x => '<div class="tarjeta prox"><span class="circ barro">' + ico(x[0]) + '</span><span><b style="font-size:1.25rem">' + x[1] + '</b><br><span class="sec">' + x[2] + '</span></span></div>').join('') + '</div>';
};

/* ======================= TUTORIAL ======================= */
const VINETAS = [
  { t: 'Bienvenido a Corralito', p: 'Aquí lleva el control de su rancho. Funciona sin internet.', d: '<div style="width:160px;height:160px;margin:auto">' + LOGO_SVG + '</div>' },
  { t: 'Busque por arete', p: 'Escriba el número del arete, como "la 80", y aparece su ficha.', d: '<div style="display:flex;gap:1rem;align-items:center;justify-content:center"><span class="arete xg">80</span>' + ico('buscar', 'xg') + '</div>' },
  { t: 'Anote paso a paso', p: 'Toque "Anotar" para registrar partos, pesos y vacunas. Una pregunta a la vez.', d: '<div style="display:flex;gap:.8rem;justify-content:center">' + ico('cria', 'xg') + ico('bascula', 'xg') + ico('jeringa', 'xg') + '</div>' },
  { t: 'Todo queda guardado', p: 'Cuando vea la palomita verde, ya quedó guardado en su celular.', d: '<div style="display:flex;gap:1rem;justify-content:center;color:var(--verde)">' + ico('check', 'xg') + ico('nubecheck', 'xg') + '</div>' }
];
function tutorial(i) {
  i = i || 0;
  let c = document.querySelector('.capa.tuto');
  if (!c) { c = document.createElement('div'); c.className = 'capa tuto'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); document.body.appendChild(c); }
  const v = VINETAS[i], ult = i === VINETAS.length - 1;
  c.innerHTML = '<div class="contenido"><div style="display:flex;justify-content:space-between;gap:.5rem"><button class="btn-ico" type="button" data-t="voz" aria-label="Escuchar">' + ico('bocina') + '</button><button class="btn" style="width:auto" type="button" data-t="saltar">Saltar</button></div>' +
    '<div class="vineta">' + v.d + '<h1 style="margin-top:1rem">' + esc(v.t) + '</h1><p style="font-size:1.375rem">' + esc(v.p) + '</p></div>' +
    '<div class="puntos">' + VINETAS.map((x, j) => '<span class="' + (j === i ? 'on' : '') + '"></span>').join('') + '</div>' +
    '<div class="asis-pie" style="position:static;border:0;padding:0;background:none"><button class="btn" type="button" data-t="atras"' + (i === 0 ? ' disabled' : '') + '>' + ico('atras') + 'Atrás</button><button class="btn pri" type="button" data-t="sig">' + (ult ? ico('check') + 'Empezar' : 'Siguiente' + ico('adelante')) + '</button></div></div>';
  c.onclick = async ev => {
    const b = ev.target.closest('[data-t]'); if (!b) return;
    const t = b.dataset.t;
    if (t === 'voz') hablar(v.t + '. ' + v.p);
    if (t === 'atras' && i > 0) tutorial(i - 1);
    if (t === 'sig' && !ult) tutorial(i + 1);
    if (t === 'saltar' || (t === 'sig' && ult)) { try { speechSynthesis.cancel(); } catch (e) { } c.remove(); R.ajustes.tutorialVisto = true; await guardar(); }
  };
}

/* ======================= NOTAS DE VOZ ======================= */
function puedeGrabar() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); }
async function grabar(id, boton) {
  if (UI.grabando) { UI.grabando.stop(); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { toast('No se pudo usar el micrófono.'); return; }
  const rec = new MediaRecorder(stream), partesA = []; UI.grabando = rec;
  const inicio = Date.now();
  rec.ondataavailable = e => { if (e.data && e.data.size) partesA.push(e.data); };
  rec.onstop = async () => {
    stream.getTracks().forEach(t => t.stop()); UI.grabando = null;
    const blob = new Blob(partesA, { type: rec.mimeType || 'audio/webm' });
    const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
    const aid = nid(); await Almacen.guardar('audio:' + aid, url);
    agregarEvento(id, hoyISO(), 'audio', '', { audioId: aid, seg: Math.round((Date.now() - inicio) / 1000) });
    await guardar(); celebrar('Nota guardada'); render();
  };
  rec.start();
  boton.classList.add('alerta'); boton.innerHTML = ico('alto') + 'Parar y guardar';
  setTimeout(() => { if (UI.grabando === rec) rec.stop(); }, 120000);
}

/* ======================= ACCIONES (clics) ======================= */
const ACT = {
  atras: () => atras(),
  filtro: el => { UI.filtro = el.dataset.f; document.querySelectorAll('.filtro').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === UI.filtro)); pintarListaAnimales(); },
  fotoAnimal: el => elegirFoto(async file => {
    const url = await procesarFoto(file, null), a = animal(el.dataset.id);
    a.fotoId = await guardarFoto(url); agregarEvento(a.id, hoyISO(), 'foto', 'Foto nueva');
    await guardar(); celebrar('Foto guardada'); render();
  }),
  cargada: el => { const a = animal(el.dataset.id); conDeshacer(laEl(a) + ' quedó como preñada.', () => { a.repro = 'prenada'; agregarEvento(a.id, hoyISO(), 'prenada', 'Se confirmó: preñada'); if (!R.empadres.some(e => e.borregaId === a.id)) { } }); },
  grabar: el => grabar(el.dataset.id, el),
  compartirFicha: el => { const a = animal(el.dataset.id); compartirTexto('Ficha ' + a.arete, textoFicha(a)); },
  resumenMes: () => compartirTexto('Resumen del mes', textoResumenMes()),
  descargarQR: el => { const a = animal(el.dataset.id), cv = $('#lienzoQR'); const l = document.createElement('a'); l.href = cv.toDataURL('image/png'); l.download = 'QR_arete_' + a.arete + '.png'; document.body.appendChild(l); l.click(); l.remove(); celebrar('QR guardado'); },
  compartirQR: el => { const a = animal(el.dataset.id); compartirTexto('Ficha ' + a.arete, 'Ficha del arete ' + a.arete + ' (' + R.nombre + '):\n' + enlaceQR(a)); },
  salirCompartida: () => { try { history.replaceState({ r: 'inicio', p: {} }, '', urlBase()); } catch (e) { } UI.prof = 0; ir('inicio', {}, true); },
  sabana: () => descargarSabana(false),
  sabanaCompartir: () => descargarSabana(true),
  sol: async () => { R.ajustes.sol = !R.ajustes.sol; aplicarSol(); await guardar(); render(); },
  tutorial: () => tutorial(0),
  volverEjemplo: async () => {
    const antes = JSON.stringify(R);
    R = construirRanchoEjemplo(hoyISO()); R.ajustes.tutorialVisto = true; R.ajustes.sol = JSON.parse(antes).ajustes.sol;
    await fotosDeEjemplo(); await guardar(); celebrar('Ejemplo listo'); UI.filtro = 'todos'; UI.q = ''; ir('inicio', {}, true);
    setTimeout(() => toast('Se cargó el Rancho La Esperanza.', async () => { R = JSON.parse(antes); await guardar(); render(); }), 700);
  },
  desdeCero: () => conDeshacer('Su rancho quedó vacío.', () => { const sol = R.ajustes.sol; const c = R.conf; R = ranchoVacio(); R.ajustes.sol = sol; R.conf = c; }, () => { UI.filtro = 'todos'; UI.q = ''; ir('inicio', {}, true); }),
  aj: el => { const d = UI.aj, k = el.dataset.k, dl = parseFloat(el.dataset.d); if (k === 'precio') d.precio = Math.max(0.1, Math.round((d.precio + dl) * 100) / 100); if (k === 'dd') d.dd = Math.min(120, Math.max(45, d.dd + dl)); const n = $('#nombreR'); if (n) d.nombre = n.value; render(); },
  guardarAjustes: async () => { const d = UI.aj, n = $('#nombreR'); R.conf.precioKg = d.precio; R.conf.diasDestete = d.dd; R.nombre = (n && n.value.trim()) || R.nombre; UI.aj = null; await guardar(); celebrar(); atras(); }
};
function elegirFoto(cb) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture', 'environment');
  inp.style.display = 'none'; document.body.appendChild(inp);
  inp.onchange = async () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) return; try { await cb(f); } catch (e) { toast('No se pudo guardar la foto.'); } };
  inp.click();
}
function aplicarSol() {
  document.body.classList.toggle('sol', !!R.ajustes.sol);
  const b = $('#btnSol'); b.setAttribute('aria-pressed', !!R.ajustes.sol); b.innerHTML = ico('sol');
  try { document.querySelector('meta[name=theme-color]').content = R.ajustes.sol ? '#000000' : '#8F3A16'; } catch (e) { }
}

/* ======================= RENDER ======================= */
function render() {
  UI.despues = null; UI.voz = '';
  try { if (speechSynthesis.speaking) { speechSynthesis.cancel(); pintarVoz(false); } } catch (e) { }
  const r = UI.ruta;
  document.body.classList.toggle('asis', r === 'asis');
  const tab = { inicio: 'inicio', animales: 'animales', ficha: 'animales', anotar: 'anotar', asis: 'anotar', mas: 'mas', indicadores: 'inicio', nodejan: 'inicio', proximos: 'inicio', qr: 'animales', qrapp: 'mas', ajustes: 'mas', proximamente: 'mas' }[r];
  document.querySelectorAll('.nav button').forEach(b => { if (b.dataset.ir === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('#nombreRancho').textContent = R.nombre;
  let html;
  try { html = r === 'asis' ? renderAsis() : (P[r] || P.inicio)(); }
  catch (e) { console.error(e); html = '<div class="tarjeta vacio">' + ico('alerta') + '<p>Algo salió mal en esta pantalla.</p><button class="btn pri" type="button" data-ir="inicio">' + ico('casa') + 'Ir a Mi rancho</button></div>'; }
  $('#pantalla').innerHTML = html;
  if (UI.despues) UI.despues();
  pintarFotos();
}

document.addEventListener('click', ev => {
  const t = ev.target.closest('[data-ir],[data-act]');
  if (!t || t.disabled) return;
  if (t.dataset.act) { const f = ACT[t.dataset.act] || (window.ACT_ASIS && ACT_ASIS[t.dataset.act]); if (f) { ev.preventDefault(); f(t, ev); } return; }
  const ruta = t.dataset.ir, p = {};
  ['id', 'tipo', 'sub', 'filtro'].forEach(k => { if (t.dataset[k]) p[k] = t.dataset[k]; });
  if (ruta === 'asis') { iniciarAsis(p.tipo, p); return; }
  if (t.closest('.nav')) { if (ruta === 'animales') { UI.filtro = 'todos'; } ir(ruta, p, UI.ruta === ruta); return; }
  ir(ruta, p);
});
document.addEventListener('input', ev => {
  if (ev.target.id === 'buscar') { UI.q = ev.target.value; pintarListaAnimales(); }
  if (ev.target.dataset && ev.target.dataset.pick !== undefined && window.pintarPick) { UI.pickQ = ev.target.value; pintarPick(); }
  if (ev.target.dataset && ev.target.dataset.campo && window.campoAsis) campoAsis(ev.target);
});
window.addEventListener('hashchange', () => { const h = location.hash; if (h.startsWith('#qr=') && R) { UI.ruta = 'compartida'; UI.p = { datos: h.slice(4) }; render(); window.scrollTo(0, 0); } });
window.addEventListener('online', () => pintarGuardado(true));
window.addEventListener('offline', () => pintarGuardado(true));

/* ======================= INICIO DE LA APP ======================= */
async function arrancar() {
  $('#logoBarra').innerHTML = LOGO_SVG;
  $('#btnSol').innerHTML = ico('sol');
  pintarVoz(false);
  [['inicio', 'casa', 'Mi rancho'], ['animales', 'lista', 'Animales'], ['anotar', 'mas', 'Anotar'], ['mas', 'menu', 'Más']].forEach(([k, i, t]) => { $('#nav-' + k).innerHTML = ico(i) + '<span>' + t + '</span>'; });
  $('#btnVoz').onclick = () => hablar(textoPantalla());
  $('#btnSol').onclick = () => ACT.sol();
  prepararVoz();
  await Almacen.abrir();
  let guardado = null;
  try { guardado = await Almacen.leer('rancho'); } catch (e) { }
  let primeraVez = false;
  if (guardado && guardado.animales) R = guardado;
  else {
    primeraVez = true;
    try { R = construirRanchoEjemplo(hoyISO()); await fotosDeEjemplo(); }
    catch (e) { console.error(e); R = ranchoVacio(); }
    await guardar();
  }
  R.conf = Object.assign({ precioKg: 1.8, consumo: 1.2, ms: 0.9, diasDestete: 75, diasGest: 150 }, R.conf || {});
  R.ajustes = Object.assign({ sol: false, tutorialVisto: false }, R.ajustes || {});
  aplicarSol(); pintarGuardado(true);
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) { try { navigator.serviceWorker.register('sw-respaldo.js').catch(() => { }); } catch (e) { } }
  const h = location.hash;
  if (h.startsWith('#qr=')) { UI.ruta = 'compartida'; UI.p = { datos: h.slice(4) }; history.replaceState({ r: 'compartida', p: UI.p }, ''); render(); return; }
  history.replaceState({ r: 'inicio', p: {} }, '');
  render();
  if (primeraVez || !R.ajustes.tutorialVisto) tutorial(0);
}
arrancar();
