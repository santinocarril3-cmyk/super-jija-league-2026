import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, set, update, onValue } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const firebaseConfig = {
  apiKey:            "AIzaSyAfFOesu6vXGTcATvtBH8IdAbgm6AqfJBY",
  authDomain:        "superjije.firebaseapp.com",
  databaseURL:       "https://superjije-default-rtdb.firebaseio.com",
  projectId:         "superjije",
  storageBucket:     "superjije.firebasestorage.app",
  messagingSenderId: "428893538374",
  appId:             "1:428893538374:web:2ad3d312c409f6e775e247"
};

const COMMISSIONER_EMAIL = "santinocarril3@gmail.com";

const app      = initializeApp(firebaseConfig);
const database = getDatabase(app);
const auth     = getAuth(app);

const TEAMS = ["All Stars", "Real Envido", "4to Régimen", "Dou FC"];

const DEFAULT_PLAYERS_SEED = {
  "All Stars": [
    { nombre: "Lautaro Iansen",   numero: 1,  posicion: "Arquero" },
    { nombre: "Santino Carril",   numero: 8,  posicion: "Defensor" },
    { nombre: "Nahuel Coronel",   numero: null, posicion: "Defensor" },
    { nombre: "Facundo Rodolao",  numero: 67, posicion: "Mediocampista" },
    { nombre: "Gonzalo Zaldivar", numero: 10, posicion: "Delantero" },
    { nombre: "Tomás Sequeira",   numero: 7,  posicion: "Delantero" }
  ],
  "4to Régimen": [
    { nombre: "Ian Lisniksuk",   numero: 1,  posicion: "Arquero" },
    { nombre: "Ulises",          numero: null, posicion: "Defensor" },
    { nombre: "Lautaro Galgo",   numero: 8,  posicion: "Mediocampista" },
    { nombre: "Osiris",          numero: 10, posicion: "Mediocampista" },
    { nombre: "Bautista Bruno",  numero: 4,  posicion: "Mediocampista" },
    { nombre: "Leron Galli",     numero: 9,  posicion: "Delantero" }
  ],
  "Real Envido": [
    { nombre: "Martín",            numero: 1, posicion: "Arquero" },
    { nombre: "Pablo",             numero: 4, posicion: "Defensor" },
    { nombre: "Joaquín \"Porky\"", numero: 6, posicion: "Defensor" },
    { nombre: "Yair",              numero: 7, posicion: "Mediocampista" },
    { nombre: "Fran",              numero: 10, posicion: "Mediocampista" },
    { nombre: "Iván",              numero: 9, posicion: "Delantero" }
  ],
  "Dou FC": [
    { nombre: "Quichu",    numero: 1,  posicion: "Arquero" },
    { nombre: "Facundo 2", numero: 6,  posicion: "Defensor" },
    { nombre: "Puma",      numero: 14, posicion: "Mediocampista" },
    { nombre: "Veizaga",   numero: 10, posicion: "Delantero" }
  ]
};

const FIXTURE_APERTURA = [
  { fecha: "Fecha 1", home: "All Stars",   away: "Real Envido" },
  { fecha: "Fecha 1", home: "4to Régimen", away: "Dou FC" },
  { fecha: "Fecha 2", home: "4to Régimen", away: "Real Envido" },
  { fecha: "Fecha 2", home: "Dou FC",      away: "All Stars" },
  { fecha: "Fecha 3", home: "Dou FC",      away: "Real Envido" },
  { fecha: "Fecha 3", home: "All Stars",   away: "4to Régimen" },
  { fecha: "Fecha 4", home: "Real Envido", away: "All Stars" },
  { fecha: "Fecha 4", home: "Dou FC",      away: "4to Régimen" },
  { fecha: "Fecha 5", home: "Real Envido", away: "4to Régimen" },
  { fecha: "Fecha 5", home: "All Stars",   away: "Dou FC" },
  { fecha: "Fecha 6", home: "Real Envido", away: "Dou FC" },
  { fecha: "Fecha 6", home: "4to Régimen", away: "All Stars" }
];

const FIXTURE_CLAUSURA = [
  { fecha: "Fecha 1", home: "Real Envido", away: "All Stars" },
  { fecha: "Fecha 1", home: "Dou FC",      away: "4to Régimen" },
  { fecha: "Fecha 2", home: "4to Régimen", away: "Real Envido" },
  { fecha: "Fecha 2", home: "All Stars",   away: "Dou FC" },
  { fecha: "Fecha 3", home: "Real Envido", away: "Dou FC" },
  { fecha: "Fecha 3", home: "All Stars",   away: "4to Régimen" },
  { fecha: "Fecha 4", home: "All Stars",   away: "Real Envido" },
  { fecha: "Fecha 4", home: "4to Régimen", away: "Dou FC" },
  { fecha: "Fecha 5", home: "4to Régimen", away: "Real Envido" },
  { fecha: "Fecha 5", home: "Dou FC",      away: "All Stars" },
  { fecha: "Fecha 6", home: "Dou FC",      away: "Real Envido" },
  { fecha: "Fecha 6", home: "All Stars",   away: "4to Régimen" }
];

let state = { apertura: [], clausura: [], copas: [], goles: [], tarjetas: [], jugadores: {}, premiosManual: {} };
let isCommissioner = false;

async function saveKey(key) {
  setStatus('syncing');
  try {
    await set(ref(database, `jija2026/${key}`), state[key]);
    setStatus('online');
  } catch (e) {
    console.error('saveKey', key, e);
    setStatus('offline');
    showToast('❌ No se pudo guardar. Revisá conexión o permisos.');
  }
}

const ORDEN_POS = { "Arquero": 0, "Defensor": 1, "Mediocampista": 2, "Delantero": 3 };
const claveJ    = id => `p${id}`;
const esClaveId = k  => /^p\d+$/.test(String(k));
const norm      = t  => String(t ?? '').trim().toLowerCase();

function todosLosJugadores() {
  const out = [];
  Object.keys(state.jugadores || {}).forEach(team => {
    (state.jugadores[team] || []).forEach(j => out.push({ ...j, team }));
  });
  return out;
}

function jugadorPorId(id, pistaEquipo, pistaNombre) {
  const c = todosLosJugadores().filter(j => j.id === Number(id));
  if (c.length <= 1) return c[0] || null;
  return c.find(j => j.team === pistaEquipo && pistaNombre && norm(j.nombre) === norm(pistaNombre))
      || c.find(j => pistaNombre && norm(j.nombre) === norm(pistaNombre))
      || c.find(j => j.team === pistaEquipo)
      || null;
}

function hayIdsDuplicados() {
  const vistos = new Set();
  return todosLosJugadores().some(j => {
    if (vistos.has(j.id)) return true;
    vistos.add(j.id);
    return false;
  });
}

function siguienteIdLibre() {
  const max = todosLosJugadores().reduce((m, j) => Math.max(m, Number(j.id) || 0), 0);
  return Math.max(Date.now(), max + 1);
}

function resolverClave(key, pistaEquipo, pistaNombre) {
  if (esClaveId(key)) return jugadorPorId(String(key).slice(1), pistaEquipo, pistaNombre);
  const [team, nombre] = String(key).split('|');
  const enEquipo = (state.jugadores[team] || []).find(j => norm(j.nombre) === norm(nombre));
  if (enEquipo) return { ...enEquipo, team };
  const mismos = todosLosJugadores().filter(j => norm(j.nombre) === norm(nombre));
  return mismos.length === 1 ? mismos[0] : null;
}

function datosJugadorRegistro(r) {
  const j = r.playerId != null ? jugadorPorId(r.playerId, r.team, r.jugador) : resolverClave(`${r.team}|${r.jugador}`);
  return j ? { nombre: j.nombre, team: j.team } : { nombre: r.jugador, team: r.team };
}

function esMismoJugador(reg, j) {
  const r = reg.playerId != null
    ? jugadorPorId(reg.playerId, reg.team, reg.jugador)
    : resolverClave(`${reg.team}|${reg.jugador}`);
  return !!r && r.id === j.id;
}

function normalizarFicha(m) {
  let cambio = false;
  const equipos = { ...(m.equipos || {}) };

  function convertir(mapa) {
    const nuevo = {};
    Object.entries(mapa || {}).forEach(([key, valor]) => {
      if (esClaveId(key)) { nuevo[key] = valor; return; }
      const j = resolverClave(key);
      if (!j) { nuevo[key] = valor; return; }
      const nk = claveJ(j.id);
      nuevo[nk] = valor;
      if (!equipos[nk]) equipos[nk] = String(key).split('|')[0];
      cambio = true;
    });
    return nuevo;
  }

  const valoraciones = convertir(m.valoraciones);
  const golesPartido = convertir(m.golesPartido);

  let mvp = m.mvp || '';
  if (mvp && !esClaveId(mvp)) {
    const j = resolverClave(mvp);
    if (j) {
      const nk = claveJ(j.id);
      if (!equipos[nk]) equipos[nk] = mvp.split('|')[0];
      mvp = nk;
      cambio = true;
    }
  }
  return { cambio, valoraciones, golesPartido, mvp, equipos };
}

function jugadoresDelLado(f, team) {
  const out = [];
  const vistos = new Set();
  Object.entries(f.equipos).forEach(([k, t]) => {
    vistos.add(k);
    if (t !== team) return;
    const j = jugadorPorId(k.slice(1), t);
    if (j) out.push({ ...j, team });
  });
  (state.jugadores[team] || []).forEach(j => {
    if (!vistos.has(claveJ(j.id))) out.push({ ...j, team });
  });
  return out.sort((a, b) =>
    (ORDEN_POS[a.posicion] ?? 9) - (ORDEN_POS[b.posicion] ?? 9) || a.nombre.localeCompare(b.nombre));
}

let primerSnapshot  = false;
let ocupadoMigrando = false;

async function tareasDeComisionado() {
  if (!isCommissioner || !primerSnapshot || ocupadoMigrando) return;
  ocupadoMigrando = true;
  try {
    for (let vuelta = 0; vuelta < 3; vuelta++) {
      const a = await migrarJugadoresSiHaceFalta();
      const b = await repararIdsDuplicados();
      const c = await migrarClavesAIds();
      if (!a && !b && !c) break;
      await new Promise(r => setTimeout(r, 700));
    }
  } catch (e) {
    console.error('Error en tareas de comisionado', e);
  } finally {
    ocupadoMigrando = false;
  }
}

function calcularReparacionIds() {
  const todos = todosLosJugadores();
  const cuenta = {};
  todos.forEach(j => { cuenta[j.id] = (cuenta[j.id] || 0) + 1; });
  const repetidos = new Set(Object.keys(cuenta).filter(k => cuenta[k] > 1).map(Number));
  if (repetidos.size === 0) return null;

  let maxId = todos.reduce((m, j) => Math.max(m, Number(j.id) || 0), 0);
  const usados = new Set();
  const mapa = {};
  const jugadores = {};
  Object.keys(state.jugadores).forEach(team => {
    jugadores[team] = (state.jugadores[team] || []).map(j => {
      let id = j.id;
      if (usados.has(id)) id = ++maxId;
      usados.add(id);
      mapa[`${team}|${j.id}`] = id;
      return { ...j, id };
    });
  });

  const nuevaClave = (key, team) => {
    if (!esClaveId(key) || !team) return key;
    const nuevo = mapa[`${team}|${String(key).slice(1)}`];
    return nuevo != null ? claveJ(nuevo) : key;
  };

  const paraGuardar = { jugadores };

  ['apertura', 'clausura', 'copas'].forEach(torneo => {
    paraGuardar[torneo] = state[torneo].map(m => {
      const f = normalizarFicha(m);
      const tieneDatos = Object.keys(f.valoraciones).length || Object.keys(f.golesPartido).length || f.mvp;
      if (!tieneDatos) return m;

      const equiposViejos = f.equipos;
      const equipos = {};
      Object.entries(equiposViejos).forEach(([k, t]) => { equipos[nuevaClave(k, t)] = t; });
      const reclave = obj => {
        const o = {};
        Object.entries(obj).forEach(([k, v]) => { o[nuevaClave(k, equiposViejos[k])] = v; });
        return o;
      };

      const claves = [...Object.keys(f.valoraciones), ...Object.keys(f.golesPartido), f.mvp];
      const sospechoso = claves.some(k => {
        if (!k || !esClaveId(k)) return false;
        const id = Number(k.slice(1));
        return repetidos.has(id) && [m.home, m.away].every(t => (state.jugadores[t] || []).some(j => j.id === id));
      });

      return {
        ...m,
        valoraciones: reclave(f.valoraciones),
        golesPartido: reclave(f.golesPartido),
        mvp: f.mvp ? nuevaClave(f.mvp, equiposViejos[f.mvp]) : '',
        equipos,
        ...(sospechoso ? { revisar: true } : {})
      };
    });
  });

  ['goles', 'tarjetas'].forEach(key => {
    paraGuardar[key] = state[key].map(r => {
      if (r.playerId == null) return r;
      const nuevo = mapa[`${r.team}|${r.playerId}`];
      return nuevo != null ? { ...r, playerId: nuevo } : r;
    });
  });

  const premios = JSON.parse(JSON.stringify(state.premiosManual || {}));
  Object.values(premios).forEach(comp => {
    Object.keys(comp || {}).forEach(slot => {
      const x = comp[slot];
      if (!x || x.playerId == null) return;
      const nuevo = mapa[`${x.team}|${x.playerId}`];
      if (nuevo != null) x.playerId = nuevo;
    });
  });
  paraGuardar.premiosManual = premios;

  return { paraGuardar };
}

async function repararIdsDuplicados() {
  const r = calcularReparacionIds();
  if (!r) return false;
  setStatus('syncing');
  await update(ref(database, 'jija2026'), r.paraGuardar);
  setStatus('online');
  showToast('🔧 IDs de jugadores reparados. Revisá los partidos marcados con ⚠️');
  return true;
}

async function migrarClavesAIds() {
  if (Object.keys(state.jugadores || {}).length === 0) return false;
  if (hayIdsDuplicados()) return false;
  const paraGuardar = {};

  ['apertura', 'clausura', 'copas'].forEach(torneo => {
    let hubo = false;
    const nuevo = state[torneo].map(m => {
      const f = normalizarFicha(m);
      if (!f.cambio) return m;
      hubo = true;
      return { ...m, valoraciones: f.valoraciones, golesPartido: f.golesPartido, mvp: f.mvp, equipos: f.equipos };
    });
    if (hubo) paraGuardar[torneo] = nuevo;
  });

  ['goles', 'tarjetas'].forEach(key => {
    let hubo = false;
    const nuevo = state[key].map(r => {
      if (r.playerId != null) return r;
      const j = resolverClave(`${r.team}|${r.jugador}`);
      if (!j) return r;
      hubo = true;
      return { ...r, playerId: j.id, team: j.team, jugador: j.nombre };
    });
    if (hubo) paraGuardar[key] = nuevo;
  });

  let huboPremios = false;
  const premios = JSON.parse(JSON.stringify(state.premiosManual || {}));
  Object.keys(premios).forEach(comp => {
    Object.keys(premios[comp] || {}).forEach(slot => {
      const x = premios[comp][slot];
      if (!x || x.playerId != null) return;
      const j = resolverClave(`${x.team}|${x.jugador}`);
      if (!j) return;
      premios[comp][slot] = { ...x, playerId: j.id, team: j.team, jugador: j.nombre };
      huboPremios = true;
    });
  });
  if (huboPremios) paraGuardar.premiosManual = premios;

  if (Object.keys(paraGuardar).length === 0) return false;
  setStatus('syncing');
  await update(ref(database, 'jija2026'), paraGuardar);
  setStatus('online');
  showToast('✓ Datos actualizados: los jugadores ahora se identifican por ID');
  return true;
}

function subscribeRealtime() {
  onValue(ref(database, 'jija2026'), (snapshot) => {
    const data = snapshot.val() || {};
    state.apertura  = data.apertura  ? Object.values(data.apertura)  : [];
    state.clausura  = data.clausura  ? Object.values(data.clausura)  : [];
    state.copas     = data.copas     ? Object.values(data.copas)     : [];
    state.goles     = data.goles     ? Object.values(data.goles)     : [];
    state.tarjetas  = data.tarjetas  ? Object.values(data.tarjetas)  : [];
    state.jugadores     = data.jugadores     || {};
    state.premiosManual = data.premiosManual || {};
    renderAll();
    setStatus('online');
    primerSnapshot = true;
    tareasDeComisionado();
  }, (error) => {
    console.error(error);
    setStatus('offline');
  });
}

function setStatus(s) {
  const el = document.getElementById('firebase-status');
  el.className = `${s}`;
  el.textContent = s === 'online'  ? '🟢 Firebase Online'
                 : s === 'offline' ? '🔴 Sin conexión'
                 :                   '⏳ Sincronizando...';
}

async function init() {
  document.getElementById('loading-bar').style.display = 'none';
  populateSelects();
  subscribeRealtime();

  onAuthStateChanged(auth, (user) => {
    const isComm = !!user && user.email === COMMISSIONER_EMAIL;
    setCommissionerMode(isComm);
    if (isComm) tareasDeComisionado();
  });

  document.getElementById('lock-overlay').classList.remove('hidden');
  document.getElementById('btn-spectator').classList.remove('hidden');
}

async function tryUnlock() {
  const pwd = document.getElementById('lock-pwd').value.trim();
  const err = document.getElementById('lock-error');

  if (!pwd) { err.textContent = '❌ Ingresá la contraseña'; return; }

  try {
    await signInWithEmailAndPassword(auth, COMMISSIONER_EMAIL, pwd);
    document.getElementById('lock-overlay').classList.add('hidden');
    document.getElementById('lock-pwd').value = '';
    showToast('✓ Bienvenido, Comisionado');
  } catch (e) {
    err.textContent = '❌ Contraseña incorrecta';
    document.getElementById('lock-pwd').value = '';
    document.getElementById('lock-pwd').focus();
  }
}

function enterSpectator() {
  document.getElementById('lock-overlay').classList.add('hidden');
  showToast('👁️ Modo Espectador Activo');
}

async function promptLogin() {
  if (isCommissioner) {
    await signOut(auth);
    showToast('🔒 Cerraste sesión');
  } else {
    document.getElementById('lock-overlay').classList.remove('hidden');
    document.getElementById('lock-error').textContent = '';
    document.getElementById('lock-pwd').value = '';
    document.getElementById('lock-pwd').focus();
    document.getElementById('btn-spectator').classList.remove('hidden');
  }
}

function setCommissionerMode(bool) {
  isCommissioner = bool;
  const badge     = document.getElementById('mode-pill');
  const toggleBtn = document.getElementById('btn-toggle-mode');
  if (bool) {
    document.body.classList.remove('spectator-mode');
    badge.textContent = "COMISIONADO";
    badge.className   = "mode-pill commissioner";
    toggleBtn.textContent = "🔒 Salir";
  } else {
    document.body.classList.add('spectator-mode');
    badge.textContent = "ESPECTADOR";
    badge.className   = "mode-pill spectator";
    toggleBtn.textContent = "🔑 Comisionado";
  }
}

function showToast(text) {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

function renderAll() {
  populateJugadorSelect('gol-team',  'gol-jugador');
  populateJugadorSelect('disc-team', 'disc-jugador');
  renderStandings('apertura', 'table-apertura');
  renderStandings('clausura', 'table-clausura');
  renderTablaAnual();
  renderFixture('apertura', FIXTURE_APERTURA, 'fixture-apertura');
  renderFixture('clausura', FIXTURE_CLAUSURA, 'fixture-clausura');
  renderMatchesList('apertura', 'matches-apertura');
  renderMatchesList('clausura', 'matches-clausura');
  renderMatchesCopas();
  renderPichichi();
  renderDisciplina();
  renderNoticias();
  renderPlantillas();
  renderPremios();
}

function calculateTable(torneo) {
  let data = {};
  TEAMS.forEach(t => { data[t] = { p:0, pj:0, pg:0, pe:0, pp:0, gf:0, gc:0, dg:0 }; });

  state[torneo].forEach(m => {
    if (!data[m.home] || !data[m.away]) return;
    data[m.home].pj++; data[m.away].pj++;
    data[m.home].gf += m.ghome; data[m.home].gc += m.gaway;
    data[m.away].gf += m.gaway; data[m.away].gc += m.ghome;

    if (m.ghome > m.gaway) {
      data[m.home].pg++; data[m.home].p += 3; data[m.away].pp++;
    } else if (m.ghome < m.gaway) {
      data[m.away].pg++; data[m.away].p += 3; data[m.home].pp++;
    } else {
      data[m.home].pe++; data[m.away].pe++;
      data[m.home].p += 1; data[m.away].p += 1;
    }
  });

  TEAMS.forEach(t => { data[t].dg = data[t].gf - data[t].gc; });

  let arr = Object.keys(data).map(name => ({ name, ...data[name] }));
  arr.sort((a,b) => b.p - a.p || b.dg - a.dg || b.gf - a.gf || a.name.localeCompare(b.name));
  return arr;
}

function renderStandings(torneo, tableId) {
  const list  = calculateTable(torneo);
  const table = document.getElementById(tableId);
  let html = `
    <thead><tr>
      <th style="width:40px;">Pos</th><th>Equipo</th>
      <th>PJ</th><th>G</th><th>E</th><th>P</th><th>GF</th><th>GC</th><th>DG</th>
      <th style="width:60px;">Pts</th>
    </tr></thead><tbody>`;
  list.forEach((t, i) => {
    const dgClass = t.dg > 0 ? 'dg-pos' : (t.dg < 0 ? 'dg-neg' : '');
    const dgSign  = t.dg > 0 ? `+${t.dg}` : t.dg;
    html += `
      <tr class="pos-${i+1}">
        <td><span class="pos-badge">${i+1}</span></td>
        <td>${t.name}</td>
        <td>${t.pj}</td><td>${t.pg}</td><td>${t.pe}</td><td>${t.pp}</td>
        <td>${t.gf}</td><td>${t.gc}</td><td class="${dgClass}">${dgSign}</td>
        <td class="pts-cell">${t.p}</td>
      </tr>`;
  });
  html += '</tbody>';
  table.innerHTML = html;
}

function renderTablaAnual() {
  let annual = {};
  TEAMS.forEach(t => { annual[t] = { p:0, pj:0, pg:0, pe:0, pp:0, gf:0, gc:0, dg:0 }; });
  ['apertura', 'clausura'].forEach(torneo => {
    calculateTable(torneo).forEach(t => {
      annual[t.name].p  += t.p;  annual[t.name].pj += t.pj;
      annual[t.name].pg += t.pg; annual[t.name].pe += t.pe;
      annual[t.name].pp += t.pp; annual[t.name].gf += t.gf;
      annual[t.name].gc += t.gc; annual[t.name].dg += t.dg;
    });
  });
  let arr = Object.keys(annual).map(name => ({ name, ...annual[name] }));
  arr.sort((a,b) => b.p - a.p || b.dg - a.dg || b.gf - a.gf || a.name.localeCompare(b.name));

  const table = document.getElementById('table-anual');
  let html = `
    <thead><tr>
      <th style="width:40px;">Pos</th><th>Equipo</th>
      <th>PJ</th><th>G</th><th>E</th><th>P</th><th>GF</th><th>GC</th><th>DG</th>
      <th style="width:60px;">Pts Totales</th>
    </tr></thead><tbody>`;
  arr.forEach((t, i) => {
    const dgClass = t.dg > 0 ? 'dg-pos' : (t.dg < 0 ? 'dg-neg' : '');
    const dgSign  = t.dg > 0 ? `+${t.dg}` : t.dg;
    html += `
      <tr class="pos-${i+1}">
        <td><span class="pos-badge">${i+1}</span></td>
        <td><strong>${t.name}</strong></td>
        <td>${t.pj}</td><td>${t.pg}</td><td>${t.pe}</td><td>${t.pp}</td>
        <td>${t.gf}</td><td>${t.gc}</td><td class="${dgClass}">${dgSign}</td>
        <td class="pts-cell" style="color:var(--oro);">${t.p}</td>
      </tr>`;
  });
  html += '</tbody>';
  table.innerHTML = html;
}

function renderFixture(torneo, fixtureArr, gridId) {
  const grid = document.getElementById(gridId);
  let html = '';
  fixtureArr.forEach((f, idx) => {
    const played = state[torneo].find(m =>
      m.fecha.trim().toLowerCase() === f.fecha.trim().toLowerCase() &&
      m.home.trim().toLowerCase()  === f.home.trim().toLowerCase()  &&
      m.away.trim().toLowerCase()  === f.away.trim().toLowerCase()
    );
    const statusHtml = played
      ? `<div class="fixture-status played">JUGADO (${played.ghome} - ${played.gaway})</div>`
      : `<div class="fixture-status">PENDIENTE</div>`;
    html += `
      <div class="fixture-item" onclick="window.selectFixture('${torneo}', ${idx})">
        <div class="fixture-date">${f.fecha}</div>
        <div class="fixture-teams">
          <span>${f.home}</span>
          <span style="color:var(--verde);font-weight:700;">vs</span>
          <span>${f.away}</span>
        </div>
        ${statusHtml}
      </div>`;
  });
  grid.innerHTML = html;
}

window.selectFixture = function(torneo, idx) {
  if (!isCommissioner) { showToast('🔒 Debes ingresar como Comisionado'); return; }
  const fix = torneo === 'apertura' ? FIXTURE_APERTURA[idx] : FIXTURE_CLAUSURA[idx];
  if (torneo === 'apertura') {
    document.getElementById('ap-home').value  = fix.home;
    document.getElementById('ap-away').value  = fix.away;
    document.getElementById('ap-fecha').value = fix.fecha;
    document.getElementById('ap-ghome').focus();
  } else {
    document.getElementById('cl-home').value  = fix.home;
    document.getElementById('cl-away').value  = fix.away;
    document.getElementById('cl-fecha').value = fix.fecha;
    document.getElementById('cl-ghome').focus();
  }
  showToast(`✓ Cargado: ${fix.home} vs ${fix.away}`);
};

async function addMatch(torneo) {
  if (!isCommissioner) { showToast('🔒 Solo el Comisionado puede cargar partidos'); return; }
  const pfx   = torneo === 'apertura' ? 'ap' : 'cl';
  const home  = document.getElementById(`${pfx}-home`).value;
  const away  = document.getElementById(`${pfx}-away`).value;
  const ghRaw = parseInt(document.getElementById(`${pfx}-ghome`).value, 10);
  const gaRaw = parseInt(document.getElementById(`${pfx}-gaway`).value, 10);
  const ghome = Number.isFinite(ghRaw) && ghRaw >= 0 ? ghRaw : 0;
  const gaway = Number.isFinite(gaRaw) && gaRaw >= 0 ? gaRaw : 0;
  let fecha   = document.getElementById(`${pfx}-fecha`).value.trim();

  if (home === away) { showToast('❌ Un equipo no puede jugar contra sí mismo'); return; }
  if (!fecha) fecha = "Manual";

  const dupIdx = state[torneo].findIndex(m => m.fecha === fecha && m.home === home && m.away === away);
  if (dupIdx !== -1) {
    state[torneo][dupIdx] = { ...state[torneo][dupIdx], ghome, gaway };
    showToast('✓ Partido actualizado');
  } else {
    state[torneo].push({ id: Date.now() + Math.random(), fecha, home, away, ghome, gaway });
    showToast('✓ Partido guardado');
  }

  await saveKey(torneo);
  triggerFlash(torneo === 'apertura' ? 'table-apertura' : 'table-clausura');
  document.getElementById(`${pfx}-ghome`).value = 0;
  document.getElementById(`${pfx}-gaway`).value = 0;
}

async function removeMatch(torneo, id) {
  if (!isCommissioner) return;
  state[torneo] = state[torneo].filter(m => m.id !== id);
  await saveKey(torneo);
  showToast('✓ Partido eliminado');
}

function renderMatchesList(torneo, containerId) {
  const container = document.getElementById(containerId);
  if (state[torneo].length === 0) {
    container.innerHTML = '<div class="empty-state">No hay partidos cargados</div>';
    return;
  }
  let html = '';
  state[torneo].forEach(m => {
    html += `
      <div class="match-item" onclick="window.abrirFicha('${torneo}', ${m.id})">
        <div class="teams"><strong>${m.home}</strong> vs <strong>${m.away}</strong>${m.revisar ? ' <span class="aviso-revisar" title="Revisar notas y goles de este partido">⚠️</span>' : ''}</div>
        <div class="score-display">${m.ghome} — ${m.gaway}</div>
        <div class="round-label">${m.fecha}</div>
        <button class="btn-danger" onclick="event.stopPropagation(); window.removeMatch('${torneo}', ${m.id})">Borrar</button>
      </div>`;
  });
  container.innerHTML = html;
}

async function addCopasMatch() {
  if (!isCommissioner) { showToast('🔒 Solo el Comisionado puede cargar partidos'); return; }
  const torneo = document.getElementById('copa-torneo').value;
  const home   = document.getElementById('copa-home').value;
  const away   = document.getElementById('copa-away').value;
  const ghRaw  = parseInt(document.getElementById('copa-ghome').value, 10);
  const gaRaw  = parseInt(document.getElementById('copa-gaway').value, 10);
  const ghome  = Number.isFinite(ghRaw) && ghRaw >= 0 ? ghRaw : 0;
  const gaway  = Number.isFinite(gaRaw) && gaRaw >= 0 ? gaRaw : 0;
  const nota   = document.getElementById('copa-nota').value.trim();

  if (home === away) { showToast('❌ Cruce inválido'); return; }

  state.copas.push({ id: Date.now(), torneo, home, away, ghome, gaway, nota });
  await saveKey('copas');
  document.getElementById('copa-ghome').value = 0;
  document.getElementById('copa-gaway').value = 0;
  document.getElementById('copa-nota').value  = '';
  showToast('✓ Copa Actualizada');
}

async function removeCopa(id) {
  if (!isCommissioner) return;
  state.copas = state.copas.filter(c => c.id !== id);
  await saveKey('copas');
  showToast('✓ Registro eliminado');
}

function renderMatchesCopas() {
  const container = document.getElementById('matches-copas');
  if (state.copas.length === 0) {
    container.innerHTML = '<div class="empty-state">No hay cruces de copa cargados</div>';
    return;
  }
  let html = '';
  state.copas.forEach(c => {
    html += `
      <div class="match-item" style="border-left: 3px solid var(--azul);" onclick="window.abrirFicha('copas', ${c.id})">
        <div class="teams">
          <span style="font-size:11px;display:block;color:var(--azul);width:100%;font-weight:700;">${c.torneo}</span>
          <strong>${c.home}</strong> vs <strong>${c.away}</strong>${c.revisar ? ' <span class="aviso-revisar" title="Revisar notas y goles de este partido">⚠️</span>' : ''}
          ${c.nota ? `<span style="color:#666;font-size:12px;">(${c.nota})</span>` : ''}
        </div>
        <div class="score-display" style="color:var(--azul);">${c.ghome} — ${c.gaway}</div>
        <button class="btn-danger" onclick="event.stopPropagation(); window.removeCopa(${c.id})">Borrar</button>
      </div>`;
  });
  container.innerHTML = html;
}

async function addGol() {
  if (!isCommissioner) { showToast('🔒 Solo el Comisionado puede registrar goles'); return; }
  const equipoElegido = document.getElementById('gol-team').value;
  const playerId      = Number(document.getElementById('gol-jugador').value);
  const cantRaw       = parseInt(document.getElementById('gol-cantidad').value, 10);
  const cantidad      = Number.isFinite(cantRaw) && cantRaw > 0 ? cantRaw : 1;
  const j = jugadorPorId(playerId, equipoElegido);

  if (!j) { showToast('❌ Elegí un jugador de la lista'); return; }

  const existente = state.goles.find(g => esMismoJugador(g, j));

  if (existente) {
    existente.goles   += cantidad;
    existente.playerId = j.id;
    existente.team     = j.team;
    existente.jugador  = j.nombre;
  } else {
    state.goles.push({ id: Date.now(), playerId: j.id, team: j.team, jugador: j.nombre, goles: cantidad });
  }

  await saveKey('goles');
  document.getElementById('gol-cantidad').value = 1;
  showToast(`✓ ${cantidad} ${cantidad === 1 ? 'gol' : 'goles'} para ${j.nombre} (${j.team})`);
}

async function removeGol(id) {
  if (!isCommissioner) return;
  state.goles = state.goles.filter(g => g.id !== id);
  await saveKey('goles');
  showToast('✓ Registro eliminado');
}

function renderPichichi() {
  const table = document.getElementById('table-pichichi');
  const arr   = calcularGoleadores().sort((a,b) => b.goles - a.goles);
  if (arr.length === 0) {
    table.innerHTML = '<tr><td class="empty-state">No hay goles registrados</td></tr>';
    return;
  }
  const maxGoles = arr[0].goles || 1;
  let html = '';
  arr.forEach((g, idx) => {
    const pct = (g.goles / maxGoles) * 100;
    const btnBorrar = g.manualId != null
      ? `<button class="btn-danger" style="margin-left:8px;" onclick="window.removeGol(${g.manualId})">X</button>`
      : '';
    html += `
      <tr>
        <td>#${idx+1}</td>
        <td>
          <div style="font-weight:600;font-size:16px;">${g.jugador}</div>
          <div class="bar-wrap">
            <span style="color:#666;font-size:12px;min-width:80px;">${g.team}</span>
            <div class="bar" style="width:${pct}%;min-width:4px;"></div>
          </div>
        </td>
        <td style="width:120px;text-align:right;">
          <span>${g.goles} ${g.goles === 1 ? 'Gol' : 'Goles'}</span>
          ${btnBorrar}
        </td>
      </tr>`;
  });
  table.innerHTML = html;
}

async function addTarjeta() {
  if (!isCommissioner) { showToast('🔒 Solo el Comisionado puede registrar tarjetas'); return; }
  const equipoElegido = document.getElementById('disc-team').value;
  const playerId      = Number(document.getElementById('disc-jugador').value);
  const tipo          = document.getElementById('disc-tipo').value;
  const j = jugadorPorId(playerId, equipoElegido);

  if (!j) { showToast('❌ Elegí un jugador de la lista'); return; }

  state.tarjetas.push({ id: Date.now(), playerId: j.id, team: j.team, jugador: j.nombre, tipo });
  await saveKey('tarjetas');
  showToast('✓ Tarjeta Registrada');
}

async function removeTarjeta(id) {
  if (!isCommissioner) return;
  state.tarjetas = state.tarjetas.filter(t => t.id !== id);
  await saveKey('tarjetas');
  showToast('✓ Tarjeta Removida');
}

function renderDisciplina() {
  const tbody = document.getElementById('table-disciplina');
  if (state.tarjetas.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-state">Limpio · Sin amonestaciones</td></tr>';
    return;
  }
  let html = '';
  state.tarjetas.forEach(t => {
    const d = datosJugadorRegistro(t);
    const badge = t.tipo === 'AMARILLA'
      ? '<span class="card-amarilla">🟨 AMARILLA</span>'
      : '<span class="card-roja">🟥 ROJA DIRECTA</span>';
    html += `
      <tr>
        <td style="font-weight:600;">${d.team}</td>
        <td>${d.nombre}</td>
        <td>${badge}</td>
        <td><button class="btn-danger" onclick="window.removeTarjeta(${t.id})">Quitar</button></td>
      </tr>`;
  });
  tbody.innerHTML = html;
}

function triggerFlash(id) {
  const el = document.getElementById(id);
  if (el) { el.classList.add('flash-updated'); setTimeout(() => el.classList.remove('flash-updated'), 1500); }
}

function populateSelects() {
  ['ap-home','ap-away','cl-home','cl-away','copa-home','copa-away','gol-team','disc-team','nuevo-jugador-team'].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    sel.innerHTML = '';
    TEAMS.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t; opt.textContent = t;
      sel.appendChild(opt);
    });
  });
  if (document.getElementById('ap-away'))   document.getElementById('ap-away').selectedIndex   = 1;
  if (document.getElementById('cl-away'))   document.getElementById('cl-away').selectedIndex   = 1;
  if (document.getElementById('copa-away')) document.getElementById('copa-away').selectedIndex = 1;

  populateJugadorSelect('gol-team',  'gol-jugador');
  populateJugadorSelect('disc-team', 'disc-jugador');
}

function populateJugadorSelect(teamSelectId, jugadorSelectId) {
  const teamSel    = document.getElementById(teamSelectId);
  const jugadorSel = document.getElementById(jugadorSelectId);
  if (!teamSel || !jugadorSel) return;

  const equipo    = teamSel.value;
  const plantilla = state.jugadores[equipo] || [];
  const previo    = jugadorSel.value;

  jugadorSel.innerHTML = '';
  plantilla.forEach(j => {
    const opt = document.createElement('option');
    opt.value = j.id;
    opt.textContent = j.numero ? `#${j.numero} ${j.nombre}` : j.nombre;
    jugadorSel.appendChild(opt);
  });
  if (plantilla.some(j => String(j.id) === previo)) jugadorSel.value = previo;
}

async function migrarJugadoresSiHaceFalta() {
  const yaHayDatos = Object.keys(state.jugadores || {}).length > 0;
  if (yaHayDatos) return false;

  let siguiente = Date.now();
  const conIds = {};
  Object.keys(DEFAULT_PLAYERS_SEED).forEach(team => {
    conIds[team] = DEFAULT_PLAYERS_SEED[team].map(j => ({ id: siguiente++, ...j }));
  });
  state.jugadores = conIds;
  await saveKey('jugadores');
  showToast('✓ Plantillas migradas a Firebase');
  return true;
}

function renderPlantillas() {
  const container = document.getElementById('plantillas-grid');
  if (!container) return;
  const ordenPos = { "Arquero": 0, "Defensor": 1, "Mediocampista": 2, "Delantero": 3 };

  let html = '';
  TEAMS.forEach(team => {
    const plantilla = [...(state.jugadores[team] || [])]
      .sort((a, b) => (ordenPos[a.posicion] ?? 9) - (ordenPos[b.posicion] ?? 9));

    html += `<div class="plantilla-card" data-team="${team}">
      <h3>${team}</h3>
      <div class="plantilla-list">`;
    if (plantilla.length === 0) {
      html += `<div class="empty-state" style="padding:10px 0;">Sin jugadores cargados</div>`;
    }
    plantilla.forEach(j => {
      html += `
        <div class="plantilla-jugador">
          <span class="plantilla-grip" data-team="${team}" data-id="${j.id}" title="Arrastrar a otro equipo">⠿</span>
          <span class="plantilla-num">${j.numero ?? '–'}</span>
          <span class="plantilla-nombre">${j.nombre}</span>
          <span class="plantilla-pos">${j.posicion}</span>
          <button class="btn-danger btn-del-jugador" data-team="${team}" data-id="${j.id}">✕</button>
        </div>`;
    });
    html += `</div></div>`;
  });
  container.innerHTML = html;

  container.querySelectorAll('.btn-del-jugador').forEach(btn => {
    btn.addEventListener('click', () => eliminarJugador(btn.dataset.team, Number(btn.dataset.id)));
  });

  container.querySelectorAll('.plantilla-grip').forEach(grip => {
    grip.addEventListener('pointerdown', e =>
      iniciarArrastre(e, grip.dataset.team, Number(grip.dataset.id), grip.closest('.plantilla-jugador')));
  });
}

function iniciarArrastre(e, teamOrigen, id, fila) {
  if (!isCommissioner) return;
  e.preventDefault();

  const rect  = fila.getBoundingClientRect();
  const dx    = e.clientX - rect.left;
  const dy    = e.clientY - rect.top;
  const ghost = fila.cloneNode(true);
  ghost.classList.add('plantilla-ghost');
  ghost.style.width = rect.width + 'px';
  document.body.appendChild(ghost);
  document.body.classList.add('dragging-jugador');
  fila.classList.add('arrastrando');

  function cardBajo(ev) {
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    return el ? el.closest('.plantilla-card') : null;
  }

  function mover(ev) {
    ghost.style.left = (ev.clientX - dx) + 'px';
    ghost.style.top  = (ev.clientY - dy) + 'px';

    document.querySelectorAll('.plantilla-card.drop-target').forEach(c => c.classList.remove('drop-target'));
    const card = cardBajo(ev);
    if (card && card.dataset.team !== teamOrigen) card.classList.add('drop-target');

    if (ev.clientY < 70) window.scrollBy(0, -12);
    else if (ev.clientY > window.innerHeight - 70) window.scrollBy(0, 12);
  }

  async function soltar(ev) {
    window.removeEventListener('pointermove', mover);
    window.removeEventListener('pointerup', soltar);
    window.removeEventListener('pointercancel', cancelar);
    const card = cardBajo(ev);
    limpiar();
    if (card && card.dataset.team !== teamOrigen) {
      await moverJugador(teamOrigen, card.dataset.team, id);
    }
  }

  function cancelar() {
    window.removeEventListener('pointermove', mover);
    window.removeEventListener('pointerup', soltar);
    window.removeEventListener('pointercancel', cancelar);
    limpiar();
  }

  function limpiar() {
    ghost.remove();
    fila.classList.remove('arrastrando');
    document.body.classList.remove('dragging-jugador');
    document.querySelectorAll('.plantilla-card.drop-target').forEach(c => c.classList.remove('drop-target'));
  }

  window.addEventListener('pointermove', mover);
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', cancelar);
  mover(e);
}

async function moverJugador(origen, destino, id) {
  if (!isCommissioner) return;
  const listaOrigen  = state.jugadores[origen]  || [];
  const listaDestino = state.jugadores[destino] || [];
  const jugador = listaOrigen.find(j => j.id === id);
  if (!jugador) return;

  if (listaDestino.length >= 7) {
    showToast(`❌ ${destino} ya tiene el máximo de 7 jugadores`);
    return;
  }

  state.jugadores[origen]  = listaOrigen.filter(j => j.id !== id);
  state.jugadores[destino] = [...listaDestino, jugador];
  renderPlantillas();
  await saveKey('jugadores');

  const numeroRepetido = jugador.numero != null && listaDestino.some(j => j.numero === jugador.numero);
  showToast(numeroRepetido
    ? `✓ ${jugador.nombre} pasó a ${destino} (ojo: ya hay un #${jugador.numero} ahí)`
    : `✓ ${jugador.nombre} pasó a ${destino}`);
}

async function agregarJugador() {
  if (!isCommissioner) { showToast('🔒 Solo el Comisionado puede editar plantillas'); return; }

  const team     = document.getElementById('nuevo-jugador-team').value;
  const nombre   = document.getElementById('nuevo-jugador-nombre').value.trim();
  const numeroEl = document.getElementById('nuevo-jugador-numero').value;
  const numero   = numeroEl ? Number(numeroEl) : null;
  const posicion = document.getElementById('nuevo-jugador-posicion').value;

  if (!nombre) { showToast('❌ Ingresá el nombre del jugador'); return; }

  const plantillaActual = state.jugadores[team] || [];
  if (plantillaActual.length >= 7) {
    showToast('❌ Ese equipo ya tiene el máximo de 7 jugadores');
    return;
  }

  if (!state.jugadores[team]) state.jugadores[team] = [];
  state.jugadores[team].push({ id: siguienteIdLibre(), nombre, numero, posicion });

  await saveKey('jugadores');
  document.getElementById('nuevo-jugador-nombre').value = '';
  document.getElementById('nuevo-jugador-numero').value = '';
  showToast(`✓ ${nombre} agregado a ${team}`);
}

async function eliminarJugador(team, id) {
  if (!isCommissioner) return;
  if (!confirm('¿Seguro que querés dar de baja a este jugador? Sus notas y goles en los partidos dejarán de contarse.')) return;

  state.jugadores[team] = (state.jugadores[team] || []).filter(j => j.id !== id);
  await saveKey('jugadores');
  showToast('🗑️ Jugador eliminado');
}

function recolectarPartidosJugados() {
  const apertura = state.apertura.map(m => ({ ...m, competencia: 'Apertura', _torneoKey: 'apertura' }));
  const clausura = state.clausura.map(m => ({ ...m, competencia: 'Clausura', _torneoKey: 'clausura' }));
  const copas    = state.copas.map(c => ({ ...c, competencia: c.torneo, fecha: c.torneo, _torneoKey: 'copas' }));
  return [...apertura, ...clausura, ...copas];
}

function generarTitular(m) {
  const dif = Math.abs(m.ghome - m.gaway);
  const [ganador, perdedor, gGanador, gPerdedor] = m.ghome > m.gaway
    ? [m.home, m.away, m.ghome, m.gaway]
    : [m.away, m.home, m.gaway, m.ghome];

  if (m.ghome === m.gaway) {
    return {
      tipo: 'empate',
      titular: `🤝 Empate entre ${m.home} y ${m.away}`,
      sub: `${m.ghome} - ${m.gaway} · ${m.competencia}${m.fecha && m.fecha !== m.competencia ? ' · ' + m.fecha : ''}`
    };
  }
  if (dif >= 3) {
    return {
      tipo: 'gol',
      titular: `🔥 Goleada de ${ganador} ante ${perdedor}`,
      sub: `${gGanador} - ${gPerdedor} · ${m.competencia}${m.fecha && m.fecha !== m.competencia ? ' · ' + m.fecha : ''}`
    };
  }
  if (dif === 1) {
    return {
      tipo: 'normal',
      titular: `😅 ${ganador} se impuso sobre la hora ante ${perdedor}`,
      sub: `${gGanador} - ${gPerdedor} · ${m.competencia}${m.fecha && m.fecha !== m.competencia ? ' · ' + m.fecha : ''}`
    };
  }
  return {
    tipo: 'normal',
    titular: `⚽ ${ganador} venció a ${perdedor}`,
    sub: `${gGanador} - ${gPerdedor} · ${m.competencia}${m.fecha && m.fecha !== m.competencia ? ' · ' + m.fecha : ''}`
  };
}

function renderNoticias() {
  const feed = document.getElementById('noticias-feed');
  if (!feed) return;

  const partidos = recolectarPartidosJugados()
    .sort((a, b) => b.id - a.id)
    .slice(0, 10);

  const goleadores = calcularGoleadores();

  if (partidos.length === 0 && goleadores.length === 0 && state.tarjetas.length === 0) {
    feed.innerHTML = '<div class="empty-state">Todavía no hay resultados para generar noticias</div>';
    return;
  }

  let html = '';

  if (goleadores.length > 0) {
    const puntero = [...goleadores].sort((a, b) => b.goles - a.goles)[0];
    html += `
      <div class="noticia-card gol">
        <span class="noticia-tag">Goleadores</span>
        <div class="noticia-titular">🥇 ${puntero.jugador} lidera la tabla de goleadores</div>
        <div class="noticia-sub">${puntero.goles} ${puntero.goles === 1 ? 'gol' : 'goles'} con ${puntero.team}</div>
      </div>`;
  }

  const ultimaRoja = [...state.tarjetas].filter(t => t.tipo === 'ROJA').sort((a,b) => b.id - a.id)[0];
  if (ultimaRoja) {
    const dRoja = datosJugadorRegistro(ultimaRoja);
    html += `
      <div class="noticia-card tarjeta">
        <span class="noticia-tag">Disciplina</span>
        <div class="noticia-titular">🟥 Expulsión para ${dRoja.nombre}</div>
        <div class="noticia-sub">${dRoja.team} jugará su próximo partido con una baja sensible</div>
      </div>`;
  }

  partidos.forEach(m => {
    const noticia = generarTitular(m);
    html += `
      <div class="noticia-card ${noticia.tipo} clickeable" onclick="window.abrirFicha('${m._torneoKey}', ${m.id})">
        <span class="noticia-tag">${m.competencia}</span>
        <div class="noticia-titular">${noticia.titular}</div>
        <div class="noticia-sub">${noticia.sub}</div>
      </div>`;
  });

  feed.innerHTML = html;
}

const MIN_PARTIDOS_PREMIO = 2;

function partidosDeCompetencia(nombre) {
  if (nombre === 'Apertura') return state.apertura;
  if (nombre === 'Clausura') return state.clausura;
  return state.copas.filter(c => (c.torneo || '').startsWith(nombre));
}

function calcularPromedios(partidos, filtroPosicion) {
  const acumulado = {};
  partidos.forEach(m => {
    const f = normalizarFicha(m);
    Object.entries(f.valoraciones).forEach(([key, nota]) => {
      if (nota == null) return;
      const j = resolverClave(key, f.equipos[key]);
      if (!j) return;
      if (filtroPosicion && j.posicion !== filtroPosicion) return;
      const k = claveJ(j.id) + '@' + j.team;
      if (!acumulado[k]) acumulado[k] = { id: j.id, team: j.team, jugador: j.nombre, suma: 0, partidos: 0 };
      acumulado[k].suma += nota;
      acumulado[k].partidos += 1;
    });
  });
  return Object.values(acumulado).map(x => ({ ...x, promedio: x.suma / x.partidos }));
}

function mejorDe(partidos, filtroPosicion) {
  const lista = calcularPromedios(partidos, filtroPosicion).filter(x => x.partidos >= MIN_PARTIDOS_PREMIO);
  if (lista.length === 0) return null;
  return lista.sort((a, b) => b.promedio - a.promedio)[0];
}

function goleadorDe(partidos) {
  const acumulado = {};
  partidos.forEach(m => {
    const f = normalizarFicha(m);
    Object.entries(f.golesPartido).forEach(([key, cantidad]) => {
      if (!cantidad) return;
      const j = resolverClave(key, f.equipos[key]);
      if (!j) return;
      const k = claveJ(j.id) + '@' + j.team;
      if (!acumulado[k]) acumulado[k] = { id: j.id, team: j.team, jugador: j.nombre, goles: 0 };
      acumulado[k].goles += cantidad;
    });
  });
  const lista = Object.values(acumulado);
  if (lista.length === 0) return null;
  return lista.sort((a, b) => b.goles - a.goles)[0];
}

function campeonLiga(torneo) {
  const total = torneo === 'apertura' ? FIXTURE_APERTURA.length : FIXTURE_CLAUSURA.length;
  if (state[torneo].length < total) return null;
  return calculateTable(torneo)[0]?.name || null;
}

function campeonCopa(nombreCopa) {
  const final = state.copas.find(c => c.torneo === `${nombreCopa} · FINAL`);
  if (!final || final.ghome === final.gaway) return null;
  return final.ghome > final.gaway ? final.home : final.away;
}

function renderPremios() {
  const cont = document.getElementById('premios-content');
  if (!cont) return;

  const titulos = [
    { nombre: 'Apertura',          campeon: campeonLiga('apertura') },
    { nombre: 'Clausura',          campeon: campeonLiga('clausura') },
    { nombre: 'Coca Champions',    campeon: campeonCopa('Coca Champions') },
    { nombre: 'Super Jija Cup',    campeon: campeonCopa('Super Jija Cup') },
    { nombre: 'Jija RoosterFight', campeon: campeonCopa('Jija RoosterFight') }
  ];
  let html = '<div class="premios-titulos">';
  titulos.forEach(t => {
    html += `
      <div class="titulo-card ${t.campeon ? '' : 'pendiente'}">
        <div class="titulo-trofeo">🏆</div>
        <div class="titulo-nombre">${t.nombre}</div>
        <div class="titulo-campeon">${t.campeon || 'Torneo en curso'}</div>
      </div>`;
  });
  html += '</div>';

  html += '<div class="premios-competencias">';
  ['Clausura', 'Coca Champions'].forEach(nombre => {
    const partidos = partidosDeCompetencia(nombre);
    html += `
      <div class="premio-competencia-card">
        <h3>${nombre}</h3>
        ${filaPremio(nombre, 'jugador',  '🥇 Mejor Jugador', mejorDe(partidos, null),      'promedio')}
        ${filaPremio(nombre, 'arquero',  '🧤 Mejor Arquero', mejorDe(partidos, 'Arquero'), 'promedio')}
        ${filaPremio(nombre, 'goleador', '⚽ Goleador',      goleadorDe(partidos),         'goles')}
      </div>`;
  });
  html += '</div>';

  const partidosAnuales = [...state.apertura, ...state.clausura, ...state.copas];
  html += `
    <div class="premios-jija">
      <h3>⭐ Premios de la Jija — Temporada 2026</h3>
      <div class="premios-jija-grid">
        ${tarjetaJija('jugador',  "Jijero d'Or", 'Mejor jugador del año', mejorDe(partidosAnuales, null),      'promedio')}
        ${tarjetaJija('arquero',  "Japi d'Or",   'Arquero del año',       mejorDe(partidosAnuales, 'Arquero'), 'promedio')}
        ${tarjetaJija('goleador', 'Pichichi',    'Goleador del año',      goleadorDe(partidosAnuales),         'goles')}
      </div>
    </div>`;

  cont.innerHTML = html;
}

function ganadorFinal(competencia, slot, ganadorAutomatico) {
  const manual = (state.premiosManual[competencia] || {})[slot];
  if (manual) {
    const j = manual.playerId != null ? jugadorPorId(manual.playerId, manual.team, manual.jugador) : resolverClave(`${manual.team}|${manual.jugador}`);
    return { ...manual, ...(j ? { jugador: j.nombre, team: j.team } : {}), esManual: true };
  }
  return ganadorAutomatico;
}

function botonEditar(competencia, slot, tipo) {
  return `<button class="btn-editar-premio" onclick="window.abrirEditorPremio('${competencia}', '${slot}', '${tipo}')">✏️</button>`;
}

function valorTexto(ganador, campo) {
  if (campo === 'promedio') return Number(ganador.valor ?? ganador.promedio).toFixed(1);
  const g = ganador.valor ?? ganador.goles;
  return `${g} ${g === 1 ? 'gol' : 'goles'}`;
}

function filaPremio(competencia, slot, titulo, ganadorAuto, campo) {
  const ganador = ganadorFinal(competencia, slot, ganadorAuto);
  const editar  = botonEditar(competencia, slot, campo === 'promedio' ? 'nota' : 'goles');

  if (!ganador) {
    return `<div class="premio-row"><span class="premio-row-titulo">${titulo}</span><span class="premio-row-vacio">Aún sin definir</span>${editar}</div>`;
  }
  return `
    <div class="premio-row">
      <span class="premio-row-titulo">${titulo}</span>
      <span class="premio-row-ganador">${ganador.jugador} <small>(${ganador.team})</small> ${ganador.esManual ? '<span class="tag-manual">manual</span>' : ''}</span>
      <span class="premio-row-valor">${valorTexto(ganador, campo)}</span>
      ${editar}
    </div>`;
}

function tarjetaJija(slot, nombrePremio, subtitulo, ganadorAuto, campo) {
  const ganador = ganadorFinal('Jija', slot, ganadorAuto);
  const editar  = botonEditar('Jija', slot, campo === 'promedio' ? 'nota' : 'goles');
  const valor   = ganador ? valorTexto(ganador, campo) : '—';
  const nombreGanador = ganador
    ? `${ganador.jugador} <small>(${ganador.team})</small> ${ganador.esManual ? '<span class="tag-manual">manual</span>' : ''}`
    : 'Aún sin definir';
  return `
    <div class="premio-jija-card">
      ${editar}
      <div class="premio-jija-nombre">${nombrePremio}</div>
      <div class="premio-jija-sub">${subtitulo}</div>
      <div class="premio-jija-ganador">${nombreGanador}</div>
      <div class="premio-jija-valor">${valor}</div>
    </div>`;
}

let premioEditActual = null;

function abrirEditorPremio(competencia, slot, tipo) {
  if (!isCommissioner) { showToast('🔒 Solo el Comisionado puede editar premios'); return; }
  premioEditActual = { competencia, slot, tipo };

  const nombresSlot = { jugador: 'Mejor Jugador', arquero: 'Mejor Arquero', goleador: 'Goleador' };
  document.getElementById('premio-edit-title').textContent = `${competencia} · ${nombresSlot[slot] || slot}`;
  document.getElementById('premio-edit-label').textContent = tipo === 'nota' ? 'Nota (1-10)' : 'Goles';
  document.getElementById('premio-edit-valor').step = tipo === 'nota' ? '0.1' : '1';

  const manual  = (state.premiosManual[competencia] || {})[slot];
  const teamSel = document.getElementById('premio-edit-team');
  teamSel.innerHTML = '';
  TEAMS.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t; opt.textContent = t;
    teamSel.appendChild(opt);
  });
  const jManual = manual
    ? (manual.playerId != null ? jugadorPorId(manual.playerId, manual.team, manual.jugador) : resolverClave(`${manual.team}|${manual.jugador}`))
    : null;
  teamSel.value = jManual ? jManual.team : (manual && TEAMS.includes(manual.team) ? manual.team : TEAMS[0]);
  actualizarJugadorEditorPremio();
  if (manual) {
    if (jManual) document.getElementById('premio-edit-jugador').value = String(jManual.id);
    document.getElementById('premio-edit-valor').value   = manual.valor;
  } else {
    document.getElementById('premio-edit-valor').value = '';
  }
  document.getElementById('premio-edit-overlay').classList.remove('hidden');
}

function actualizarJugadorEditorPremio() {
  const team = document.getElementById('premio-edit-team').value;
  const sel  = document.getElementById('premio-edit-jugador');
  sel.innerHTML = '';
  (state.jugadores[team] || []).forEach(j => {
    const opt = document.createElement('option');
    opt.value = j.id; opt.textContent = j.nombre;
    sel.appendChild(opt);
  });
}

function cerrarEditorPremio() {
  document.getElementById('premio-edit-overlay').classList.add('hidden');
  premioEditActual = null;
}

async function guardarPremioManual() {
  if (!isCommissioner || !premioEditActual) return;
  const { competencia, slot } = premioEditActual;
  const playerId = Number(document.getElementById('premio-edit-jugador').value);
  const rawValor = document.getElementById('premio-edit-valor').value.trim();
  const valor    = Number(rawValor);
  const j        = jugadorPorId(playerId, document.getElementById('premio-edit-team').value);

  if (!j || rawValor === '' || Number.isNaN(valor)) { showToast('❌ Completá jugador y valor'); return; }

  if (!state.premiosManual[competencia]) state.premiosManual[competencia] = {};
  state.premiosManual[competencia][slot] = { playerId, team: j.team, jugador: j.nombre, valor };

  await saveKey('premiosManual');
  renderPremios();
  cerrarEditorPremio();
  showToast('✓ Premio actualizado a mano');
}

async function quitarPremioManual() {
  if (!isCommissioner || !premioEditActual) return;
  const { competencia, slot } = premioEditActual;
  if (state.premiosManual[competencia]) delete state.premiosManual[competencia][slot];

  await saveKey('premiosManual');
  renderPremios();
  cerrarEditorPremio();
  showToast('✓ Vuelve a calcularse automático');
}

let fichaActual = null;

function abrirFicha(torneo, id) {
  fichaActual = { torneo, id };
  renderFicha();
  document.getElementById('ficha-overlay').classList.remove('hidden');
}

function cerrarFicha() {
  document.getElementById('ficha-overlay').classList.add('hidden');
  fichaActual = null;
}

function renderFicha() {
  if (!fichaActual) return;
  const { torneo, id } = fichaActual;
  const m = (state[torneo] || []).find(x => x.id === id);
  if (!m) { cerrarFicha(); return; }

  const competencia = torneo === 'copas' ? m.torneo
                     : torneo === 'apertura' ? 'Torneo Apertura' : 'Torneo Clausura';
  const fechaLabel = torneo === 'copas' ? '' : m.fecha;
  const f = normalizarFicha(m);
  const valoraciones = f.valoraciones;
  const golesPartido = f.golesPartido;

  function listaValoraciones(team) {
    const plantilla = jugadoresDelLado(f, team);
    if (plantilla.length === 0) return '<div class="empty-state" style="padding:6px 0;">Sin plantel cargado</div>';
    return plantilla.map(j => {
      const key   = claveJ(j.id);
      const val   = valoraciones[key];
      const goles = golesPartido[key];
      const esMvp = f.mvp === key;
      return `
        <div class="ficha-jugador-row">
          <span class="ficha-jugador-nombre">${esMvp ? '⭐ ' : ''}${j.nombre}</span>
          <span>
            ${goles ? `<span class="ficha-gol-badge">⚽ ${goles}</span>` : ''}
            ${val != null ? `<span class="ficha-rating-badge">${val}</span>` : ''}
          </span>
        </div>`;
    }).join('');
  }

  const jMvp = f.mvp ? resolverClave(f.mvp, f.equipos[f.mvp]) : null;

  document.getElementById('ficha-view').innerHTML = `
    <div class="ficha-competencia">${competencia}</div>
    ${m.revisar ? '<div class="ficha-aviso">⚠️ Revisá las notas y goles de este partido: pudieron mezclarse por un error de IDs ya corregido. Al guardar la ficha, el aviso desaparece.</div>' : ''}
    <div class="ficha-scoreboard">
      <div class="ficha-team">${m.home}</div>
      <div class="ficha-score">${m.ghome} - ${m.gaway}</div>
      <div class="ficha-team">${m.away}</div>
    </div>
    <div class="ficha-meta">
      ${fechaLabel ? `<span>📅 ${fechaLabel}</span>` : ''}
      ${m.estadio ? `<span>📍 ${m.estadio}</span>` : ''}
      ${m.clima   ? `<span>${m.clima}</span>`       : ''}
    </div>
    ${jMvp ? `<div class="ficha-mvp">⭐ Jugador del partido: <strong>${jMvp.nombre}</strong> · ${f.equipos[f.mvp] || jMvp.team}</div>` : ''}
    <div class="ficha-plantillas">
      <div class="ficha-plantilla-col"><h4>${m.home}</h4>${listaValoraciones(m.home)}</div>
      <div class="ficha-plantilla-col"><h4>${m.away}</h4>${listaValoraciones(m.away)}</div>
    </div>
  `;

  document.getElementById('ficha-estadio').value = m.estadio || '';
  document.getElementById('ficha-clima').value   = m.clima   || '';

  const mvpSel = document.getElementById('ficha-mvp');
  mvpSel.innerHTML = '<option value="">— Sin jugador del partido —</option>';
  [m.home, m.away].forEach(team => {
    jugadoresDelLado(f, team).forEach(j => {
      const opt = document.createElement('option');
      opt.value = claveJ(j.id);
      opt.dataset.team = team;
      opt.textContent = `${j.nombre} (${team})`;
      mvpSel.appendChild(opt);
    });
  });
  const opcionMvp = [...mvpSel.options].find(o => o.value === f.mvp && (!f.equipos[f.mvp] || o.dataset.team === f.equipos[f.mvp]));
  if (opcionMvp) opcionMvp.selected = true; else mvpSel.value = '';

  function inputsDeEquipo(team) {
    const plantilla = jugadoresDelLado(f, team);
    if (plantilla.length === 0) return '';
    let h = `<div class="ficha-rating-team-title">${team}</div>`;
    plantilla.forEach(j => {
      const key      = claveJ(j.id);
      const val      = valoraciones[key] ?? '';
      const golesVal = golesPartido[key] ?? '';
      h += `
        <div class="ficha-rating-input-row">
          <span>${j.nombre}</span>
          <span class="ficha-input-pair">
            <input type="number" min="0" step="1" class="gol-input input-inline small"
                   data-id="${j.id}" data-team="${team}" value="${golesVal}" title="Goles" placeholder="⚽">
            <input type="number" min="1" max="10" step="0.1" class="rating-input input-inline small"
                   data-id="${j.id}" data-team="${team}" value="${val}" title="Nota (1-10)" placeholder="Nota">
          </span>
        </div>`;
    });
    return h;
  }
  document.getElementById('ficha-ratings').innerHTML = inputsDeEquipo(m.home) + inputsDeEquipo(m.away);
}

async function guardarFicha() {
  if (!isCommissioner || !fichaActual) return;
  const { torneo, id } = fichaActual;
  const idx = state[torneo].findIndex(x => x.id === id);
  if (idx === -1) return;

  if (hayIdsDuplicados()) {
    showToast('⏳ Se están reparando los datos de jugadores. Probá de nuevo en unos segundos.');
    return;
  }

  const estadio = document.getElementById('ficha-estadio').value.trim();
  const clima   = document.getElementById('ficha-clima').value.trim();
  const mvpSel  = document.getElementById('ficha-mvp');
  const mvp     = mvpSel.value;

  const f0 = normalizarFicha(state[torneo][idx]);
  const valoraciones = { ...f0.valoraciones };
  const golesPartido = { ...f0.golesPartido };
  const equipos      = { ...f0.equipos };

  document.querySelectorAll('#ficha-ratings .rating-input').forEach(inp => {
    const key = claveJ(inp.dataset.id);
    const v = inp.value.trim();
    if (v === '') { delete valoraciones[key]; return; }
    const n = Number(v);
    if (!Number.isFinite(n) || n < 1 || n > 10) { return; }
    valoraciones[key] = n;
    equipos[key] = inp.dataset.team;
  });

  document.querySelectorAll('#ficha-ratings .gol-input').forEach(inp => {
    const key = claveJ(inp.dataset.id);
    const v = Number(inp.value.trim() || 0);
    if (!Number.isFinite(v) || v <= 0) { delete golesPartido[key]; return; }
    golesPartido[key] = v;
    equipos[key] = inp.dataset.team;
  });

  if (mvp && mvpSel.selectedOptions[0]?.dataset.team && !equipos[mvp]) {
    equipos[mvp] = mvpSel.selectedOptions[0].dataset.team;
  }

  state[torneo][idx] = { ...state[torneo][idx], estadio, clima, mvp, valoraciones, golesPartido, equipos, revisar: false };
  await saveKey(torneo);
  renderFicha();
  renderPichichi();
  renderPremios();
  showToast('✓ Ficha guardada — Goleadores actualizado');
}

function calcularGoleadores() {
  const mapa = {};

  state.goles.forEach(g => {
    const j = g.playerId != null ? jugadorPorId(g.playerId, g.team, g.jugador) : resolverClave(`${g.team}|${g.jugador}`);
    const k = j ? `${claveJ(j.id)}@${j.team}` : `x|${g.team}|${g.jugador}`;
    if (!mapa[k]) {
      mapa[k] = j
        ? { team: j.team, jugador: j.nombre, goles: 0, manualId: g.id }
        : { team: g.team, jugador: g.jugador, goles: 0, manualId: g.id };
    }
    mapa[k].goles += g.goles;
  });

  ['apertura', 'clausura', 'copas'].forEach(torneo => {
    (state[torneo] || []).forEach(m => {
      const f = normalizarFicha(m);
      Object.entries(f.golesPartido).forEach(([key, cantidad]) => {
        if (!cantidad) return;
        const j = resolverClave(key, f.equipos[key]);
        if (!j) return;
        const k = `${claveJ(j.id)}@${j.team}`;
        if (!mapa[k]) mapa[k] = { team: j.team, jugador: j.nombre, goles: 0, manualId: null };
        mapa[k].goles += cantidad;
      });
    });
  });

  return Object.values(mapa).filter(g => g.goles > 0);
}

function showTab(tabName, btnEl) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(el => el.classList.remove('active'));
  document.getElementById(`tab-${tabName}`).classList.add('active');
  if (btnEl) btnEl.classList.add('active');
}

window.showTab        = showTab;
window.removeMatch    = removeMatch;
window.removeCopa     = removeCopa;
window.removeGol      = removeGol;
window.removeTarjeta  = removeTarjeta;
window.abrirFicha     = abrirFicha;
window.abrirEditorPremio = abrirEditorPremio;
window.tryUnlock      = tryUnlock;
window.enterSpectator = enterSpectator;
window.promptLogin    = promptLogin;

document.getElementById('btn-tab-apertura').addEventListener('click',  e => showTab('apertura',  e.target));
document.getElementById('btn-tab-clausura').addEventListener('click',  e => showTab('clausura',  e.target));
document.getElementById('btn-tab-anual').addEventListener('click',     e => showTab('anual',     e.target));
document.getElementById('btn-tab-copas').addEventListener('click',     e => showTab('copas',     e.target));
document.getElementById('btn-tab-pichichi').addEventListener('click',  e => showTab('pichichi',  e.target));
document.getElementById('btn-tab-disciplina').addEventListener('click',e => showTab('disciplina',e.target));
document.getElementById('btn-tab-noticias').addEventListener('click',  e => showTab('noticias',  e.target));
document.getElementById('btn-tab-plantillas').addEventListener('click',e => showTab('plantillas',e.target));
document.getElementById('btn-tab-premios').addEventListener('click',   e => showTab('premios',   e.target));

document.getElementById('gol-team').addEventListener('change',  () => populateJugadorSelect('gol-team',  'gol-jugador'));
document.getElementById('disc-team').addEventListener('change', () => populateJugadorSelect('disc-team', 'disc-jugador'));

document.getElementById('btn-toggle-mode').addEventListener('click',  promptLogin);
document.getElementById('btn-add-apertura').addEventListener('click', () => addMatch('apertura'));
document.getElementById('btn-add-clausura').addEventListener('click', () => addMatch('clausura'));
document.getElementById('btn-add-copa').addEventListener('click',     addCopasMatch);
document.getElementById('btn-add-gol').addEventListener('click',      addGol);
document.getElementById('btn-add-tarjeta').addEventListener('click',  addTarjeta);
document.getElementById('btn-add-jugador').addEventListener('click',  agregarJugador);
document.getElementById('btn-ficha-close').addEventListener('click',   cerrarFicha);
document.getElementById('btn-ficha-guardar').addEventListener('click', guardarFicha);
document.getElementById('premio-edit-close').addEventListener('click',   cerrarEditorPremio);
document.getElementById('premio-edit-guardar').addEventListener('click', guardarPremioManual);
document.getElementById('premio-edit-quitar').addEventListener('click',  quitarPremioManual);
document.getElementById('premio-edit-team').addEventListener('change',   actualizarJugadorEditorPremio);
document.getElementById('btn-unlock').addEventListener('click',       tryUnlock);
document.getElementById('btn-spectator').addEventListener('click',    enterSpectator);
document.getElementById('lock-pwd').addEventListener('keydown',  e => { if (e.key === 'Enter') tryUnlock(); });

init();