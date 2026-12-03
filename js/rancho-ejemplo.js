/* Corralito respaldo · rancho-ejemplo.js
   "Rancho La Esperanza": datos de ejemplo basados en la SABANA OCT 2026 (aretes, padres, raza, pesos).
   Las fechas se calculan a partir de HOY para que siempre haya avisos en la demostración.
   La app funciona sin este archivo (rancho vacío). */
'use strict';
function construirRanchoEjemplo(hoy) {
  hoy = hoy || hoyISO();
  const hace = n => sumarDias(hoy, -n);
  const A = [], E = [], P = [], EMP = [];
  let seq = 0;
  const id = p => p + '-' + (++seq);
  const ev = (animalId, fecha, tipo, txt, datos) => E.push({ id: id('e'), animalId, fecha, tipo, txt: txt || '', datos: datos || {} });
  const animal = o => {
    const a = Object.assign({ id: id('a'), raza: 'Dorper', color: 'CARACTERÍSTICO', concepcion: 'MN', estado: 'activo', corral: 'Corral 1', motivo: 'Nacimiento' }, o);
    A.push(a); return a;
  };

  /* ---- Sementales ---- */
  const s8950 = animal({ arete: '8950', folio: 'DPS-8950-M', registro: '268309MM-RP', siniiga: '1400290011', cat: 'semental', sexo: 'M', nac: hace(1290), llego: hace(900), motivo: 'Compra', circ: 36, corral: 'Corral 2' });
  const s2219 = animal({ arete: '2219', folio: 'DPS-2219-L', registro: '261036ML-RP', siniiga: '1400290012', cat: 'semental', sexo: 'M', nac: hace(1550), llego: hace(1100), motivo: 'Compra', circ: 35, corral: 'Corral 2' });
  [s8950, s2219].forEach(s => { ev(s.id, s.llego, 'llego', 'Llegó al rancho (compra)'); ev(s.id, hace(40), 'peso', '', { kg: s === s8950 ? 98 : 104 }); });

  /* ---- Borregas ---- */
  const b = {};
  const borrega = (arete, o) => { b[arete] = animal(Object.assign({ arete, cat: 'borrega', sexo: 'H', motivo: 'Compra', siniiga: '14002' + String(9000 + Number(arete)).padStart(5, '0') }, o)); return b[arete]; };
  // Madres de las crías de la Sábana (parieron en mayo) — hoy preñadas otra vez
  borrega('57', { folio: 'LCD-2893-H', registro: '233210HH-RP', nac: hace(1400), llego: hace(1000), repro: 'prenada' });
  borrega('60', { folio: 'HMH-6089-M', registro: '266951HM-RP', nac: hace(1200), llego: hace(950), repro: 'prenada' });
  borrega('63', { folio: 'DPS-3644-M', registro: '266694-HM-RP', nac: hace(1150), llego: hace(950), repro: 'prenada' });
  borrega('71', { folio: 'DUM-1925-L', registro: '261790HL-RP', nac: hace(1500), llego: hace(1000), repro: 'prenada' });
  borrega('75', { folio: 'THC-1925-M', registro: '266494HM-RP', nac: hace(1250), llego: hace(950), repro: 'prenada' });
  borrega('31', { folio: 'DPS-2852-M', registro: '264261HM-RP', nac: hace(1300), llego: hace(1000), repro: 'descanso' });
  // Con cría: toca destetar hoy
  borrega('30', { nac: hace(1100), llego: hace(800), repro: 'concria' });
  borrega('36', { nac: hace(1000), llego: hace(800), repro: 'concria' });
  borrega('40', { nac: hace(1050), llego: hace(800), repro: 'concria' });
  // Con cría reciente
  borrega('45', { nac: hace(980), llego: hace(700), repro: 'concria' });
  borrega('52', { nac: hace(1020), llego: hace(700), repro: 'concria' });
  // Descanso
  borrega('78', { nac: hace(1200), llego: hace(800), repro: 'descanso' });
  // Las que no le están dejando
  borrega('24', { nac: hace(1700), llego: hace(1200), repro: 'vacia', corral: 'Corral 3' });
  borrega('33', { nac: hace(900), llego: hace(300), repro: 'vacia', corral: 'Corral 3' });
  borrega('50', { nac: hace(1000), llego: hace(430), repro: 'vacia', corral: 'Corral 3' });
  // Se murió
  borrega('66', { nac: hace(1600), llego: hace(1100), repro: 'vacia', estado: 'muerto', corral: 'Cuarentena', baja: { fecha: hace(25), causa: 'Enfermedad (neumonía)' } });
  Object.values(b).forEach(x => ev(x.id, x.llego, 'llego', 'Llegó al rancho (compra)'));

  /* ---- Crías de la Sábana (mayo 2026) ---- */
  const sab = [
    ['79', '1400293142', '2026-05-04', 'M', 3.0, 38, 49, 'GEMELAR', s8950, '57'],
    ['81', '1400293149', '2026-05-04', 'H', 4.0, 50, 60, 'GEMELAR', s8950, '57'],
    ['82', '1400293143', '2026-05-04', 'M', 3.2, 40, 52, 'GEMELAR', s8950, '60'],
    ['84', '1400293146', '2026-05-04', 'H', 3.6, 45, 56, 'GEMELAR', s8950, '60'],
    ['83', '1400293144', '2026-05-04', 'M', 3.5, 42, 51, 'SIMPLE', s2219, '63'],
    ['80', '1400293145', '2026-05-18', 'H', 3.0, 37, 50, 'SIMPLE', s8950, '71'],
    ['70', '1400293148', '2026-05-04', 'H', 3.8, 47, 56, 'SIMPLE', s8950, '75'],
    ['482', '1400293147', '2026-02-15', 'H', 3.8, 43, 53, 'SIMPLE', s2219, '31']
  ];
  const partoDe = {};
  sab.forEach(r => {
    const [arete, chip, nac, sexo, pn, p120, p150, tipo, padre, madreArete] = r;
    const madre = b[madreArete];
    const c = animal({ arete, siniiga: chip, cat: 'cria', sexo, nac, llego: nac, madreId: madre.id, padreId: padre.id, tipoParto: tipo, destetado: true, fechaDestete: sumarDias(nac, 65), pesoDestete: Math.round((pn + (p120 - pn) * 0.52) * 10) / 10, destino: sexo === 'H' ? 'Se queda' : 'Engorda', corral: 'Corral 4' });
    ev(c.id, nac, 'nacio', 'Nació en el rancho');
    ev(c.id, nac, 'peso', 'Al nacer', { kg: pn });
    ev(c.id, sumarDias(nac, 2), 'selenio', 'Selenio al nacer', { producto: 'Selenio con vitamina E' });
    ev(c.id, c.fechaDestete, 'destete', 'Destete', { kg: c.pesoDestete, destino: c.destino });
    ev(c.id, sumarDias(nac, 120), 'peso', 'A los 120 días', { kg: p120 });
    ev(c.id, sumarDias(nac, 150), 'peso', 'A los 150 días', { kg: p150 });
    const k = madreArete + nac;
    if (!partoDe[k]) { partoDe[k] = { id: id('p'), madreId: madre.id, padreId: padre.id, fecha: nac, vivas: [], muertas: 0, creado: nac + 'T08:00:00' }; P.push(partoDe[k]); }
    partoDe[k].vivas.push(c.id);
  });
  P.forEach(p => { const m = A.find(x => x.id === p.madreId); ev(m.id, p.fecha, 'parto', '', { parto: p.id }); });
  // pesos recientes de las crías de la Sábana
  const cria = ar => A.find(x => x.arete === ar);
  [['79', 64], ['81', 66], ['82', 67], ['84', 63], ['80', 61], ['70', 65], ['482', 58]].forEach(([ar, k]) => ev(cria(ar).id, hace(14), 'peso', '', { kg: k }));

  /* ---- Crías recientes ---- */
  const nuevas = (madreArete, dias, padre, lista, muertas, fotoEjemplo) => {
    const madre = b[madreArete], fecha = hace(dias), tipo = ['SIMPLE', 'SIMPLE', 'GEMELAR', 'TRIPLE', 'CUÁDRUPLE'][lista.length + muertas] || 'SIMPLE';
    const p = { id: id('p'), madreId: madre.id, padreId: padre.id, fecha, vivas: [], muertas, creado: fecha + 'T07:30:00', fotoEjemplo };
    lista.forEach(([arete, sexo, pn, extra]) => {
      const c = animal({ arete, siniiga: '', cat: 'cria', sexo, nac: fecha, llego: fecha, madreId: madre.id, padreId: padre.id, tipoParto: tipo, corral: 'Corral 1' });
      Object.assign(c, extra || {});
      ev(c.id, fecha, 'nacio', 'Nació en el rancho');
      ev(c.id, fecha, 'peso', 'Al nacer', { kg: pn });
      ev(c.id, sumarDias(fecha, 2), 'selenio', 'Selenio al nacer', { producto: 'Selenio con vitamina E' });
      if (dias > 32) ev(c.id, sumarDias(fecha, 30), 'peso', 'Al mes', { kg: Math.round((pn + 30 * 0.22) * 10) / 10 });
      if (dias > 62) ev(c.id, sumarDias(fecha, 60), 'peso', 'A los 2 meses', { kg: Math.round((pn + 60 * 0.23) * 10) / 10 });
      p.vivas.push(c.id);
    });
    P.push(p); ev(madre.id, fecha, 'parto', '', { parto: p.id });
    return p;
  };
  nuevas('30', 76, s2219, [['101', 'H', 3.4], ['102', 'M', 3.7]], 0);
  nuevas('36', 75, s2219, [['103', 'M', 4.1]], 0);
  nuevas('40', 77, s2219, [['104', 'H', 3.2], ['105', 'H', 3.0]], 0);
  nuevas('45', 20, s8950, [['106', 'M', 3.9], ['107', 'H', 3.6]], 0, 'ok');
  nuevas('52', 40, s8950, [['108', 'H', 2.9], ['109', 'M', 3.1]], 1, 'cambiada');
  const p78 = nuevas('78', 125, s2219, [['110', 'H', 3.5, { destetado: true, fechaDestete: hace(50), pesoDestete: 19.5, destino: 'Se queda', corral: 'Corral 4' }]], 0);
  ev(cria('110').id, hace(50), 'destete', 'Destete', { kg: 19.5, destino: 'Se queda' });
  ev(b['78'].id, hace(50), 'destete', 'Destetó a sus crías', {});
  // Borrega 24: parió hace 11 meses y la cría se murió al nacer
  const p24 = { id: id('p'), madreId: b['24'].id, padreId: s2219.id, fecha: hace(335), vivas: [], muertas: 1, creado: hace(335) + 'T06:00:00' };
  P.push(p24); ev(b['24'].id, p24.fecha, 'parto', '', { parto: p24.id });
  // Destetes de las madres de mayo
  ['57', '60', '63', '71', '75'].forEach(ar => ev(b[ar].id, '2026-07-08', 'destete', 'Destetó a sus crías', {}));
  ev(b['31'].id, '2026-04-21', 'destete', 'Destetó a sus crías', {});

  /* ---- Empadres ---- */
  ['57', '60', '63', '71', '75'].forEach(ar => {
    EMP.push({ id: id('m'), borregaId: b[ar].id, sementalId: s8950.id, fecha: hace(140) });
    ev(b[ar].id, hace(140), 'empadre', 'Empadre con el semental 8950', { semental: s8950.id });
    ev(b[ar].id, hace(95), 'prenada', 'Se confirmó: preñada');
  });
  ['24', '33', '50'].forEach(ar => {
    EMP.push({ id: id('m'), borregaId: b[ar].id, sementalId: s2219.id, fecha: hace(200) });
    ev(b[ar].id, hace(200), 'empadre', 'Empadre con el semental 2219', { semental: s2219.id });
  });

  /* ---- Sanidad ---- */
  A.filter(a => a.nac && diasEntre(a.nac, hace(60)) > 0 && a.id !== b['66'].id).forEach(a => ev(a.id, hace(60), 'vacuna', 'Vacuna para todo el rancho', { producto: 'Bacterina clostridial', grupo: 'Todo el rancho' }));
  A.filter(a => a.cat === 'borrega' && a.estado === 'activo').forEach(a => ev(a.id, hace(45), 'vitamina', '', { producto: 'Vitaminas A, D y E', grupo: 'Todas las borregas' }));
  ev(b['66'].id, hace(30), 'vacuna', 'Tratamiento en cuarentena', { producto: 'Antibiótico (oxitetraciclina)' });
  // Medicina reciente: no vender
  const c79 = cria('79');
  c79.retiroHasta = sumarDias(hace(3), 28); c79.retiroProducto = 'Ivermectina';
  ev(c79.id, hace(3), 'desparasitar', '', { producto: 'Ivermectina', retiro: 28 });
  A.filter(a => a.cat === 'cria' && a.destetado && a.estado === 'activo' && a.id !== c79.id).forEach(a => ev(a.id, hace(3), 'desparasitar', '', { producto: 'Albendazol', retiro: 0, grupo: 'Crías destetadas' }));

  /* ---- Bajas ---- */
  ev(b['66'].id, hace(25), 'murio', 'Se murió', { causa: 'Enfermedad (neumonía)' });
  const c83 = cria('83'); c83.estado = 'vendido'; c83.baja = { fecha: hace(10), causa: 'Venta para carne', precio: 2850 };
  ev(c83.id, hace(14), 'peso', '', { kg: 57 });
  ev(c83.id, hace(10), 'vendida', 'Vendida', { precio: 2850 });

  return {
    v: 2, nombre: 'Rancho La Esperanza', ejemplo: true,
    animales: A, eventos: E, partos: P, empadres: EMP,
    conf: { precioKg: 1.8, consumo: 1.2, ms: 0.9, diasDestete: 75, diasGest: 150 },
    ajustes: { sol: false, tutorialVisto: false }
  };
}
