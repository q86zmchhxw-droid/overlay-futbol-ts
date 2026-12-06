// @ts-nocheck — código heredado; se tipa por etapas (ver PLAN.md)
// Sincronización en tiempo real entre el panel (control.html) y el overlay (overlay.html)
// a través de un servidor MQTT público. Funciona entre navegadores y dispositivos distintos:
// todos los que usan el mismo código de "sala" ven y controlan el mismo marcador.

const STATE_VERSION = '20261206-01';   // debe coincidir con ?v= en control.html y overlay.html
// Tres servidores públicos a la vez: cada mensaje sale por todos y se usa la primera copia que llega.
// Si uno se cae, los otros siguen. ?broker=URL usa uno solo; ?brokers=URL1,URL2 permite elegirlos.
const BROKERS = (() => {
  const q = new URLSearchParams(location.search);
  if (q.get('brokers')) return q.get('brokers').split(',').map(x => x.trim()).filter(Boolean);
  if (q.get('broker')) return [q.get('broker')];
  return ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
})();
const BROKER_URL = BROKERS[0];
const BROKER_NAMES = BROKERS.map(u => { try { return new URL(u).hostname.replace(/^(broker|test)\./, '').replace(/\.(io|com|org)$/, ''); } catch (e) { return u; } });
const TOPIC_BASE = 'overlayfutbol/v1/';

const DEFAULT_STATE = {
  team1: { logo: 'team1', kit: 'qui', formation: '4-3-3', name: 'ANFA QUILLOTA', abbr: 'QUI', score: 0, yellow: 0, red: 0, goals: [], roster: '', holo: { path: [{ round: 'OCTAVOS', rival: '', gf: '', gc: '', pen: '' }, { round: 'CUARTOS', rival: '', gf: '', gc: '', pen: '' }, { round: 'SEMIFINAL', rival: '', gf: '', gc: '', pen: '' }], scorers: [], staff: [] } },
  team2: { logo: 'team2', kit: 'aflp', formation: '4-3-3', name: 'AFLP', abbr: 'AFLP', score: 0, yellow: 0, red: 0, goals: [], roster: '', holo: { path: [{ round: 'OCTAVOS', rival: '', gf: '', gc: '', pen: '' }, { round: 'CUARTOS', rival: '', gf: '', gc: '', pen: '' }, { round: 'SEMIFINAL', rival: '', gf: '', gc: '', pen: '' }], scorers: [], staff: [] } },
  subtitle: 'FINAL REGIONAL DE SELECCIONES · SUB 17',
  introTitle: 'FINAL REGIONAL DE SELECCIONES',
  introSub: 'SUB 17',
  resultTitle: 'RESULTADO FINAL',
  halfTitle: 'ENTRETIEMPO',
  stadium: '',
  champTitle: 'CAMPEÓN',          // banner de campeón
  champSub: 'SUB 17 · 2026',
  added: 0,
  period: '1T',
  colors: { main: '#0E4F22', dark: '#082812', accent: '#F9DF19' },
  palette: 'ARFA', palettes: [],   // paleta activa y paletas guardadas por el usuario ({ n, main, dark, accent })
  sys: { purge: 0 },   // orden "borrar archivos guardados en OBS" (marca de tiempo)
  clock: { running: false, startedAt: 0, baseMs: 0 },
  show: { bug: true, intro: false, result: false, half: false, pens: false, lineup: 0, holo: 0, champ: 0 },
  lite: false,          // modo liviano: sin efectos continuos en holograma e hinchas
  lineupFans: true,     // hinchas animados junto a la formación
  lineupMode: 'list',   // 'list' = lista con posición · 'pitch' = cancha con esquema
  holoPos: 'left',      // 'left' | 'center' | 'right' (deja espacio para una persona al costado)
  holoStyle: 'glass',
  holoRows: [{ k: 'path', on: true }, { k: 'scorers', on: true }, { k: 'staff', on: true }],   // filas del holograma: orden y cuáles se muestran
  holoPlayer: true,     // jugador 3D (Mixamo) a un costado del holograma, con los colores del equipo   // 'glass' = translúcido (OBS) · 'solid' = sólido (chroma key)
  goal: { team: 0, id: 0 },
  cardEv: { team: 0, type: '', id: 0 },
  bugSize: 'm',         // tamaño del marcador: 's' chico · 'm' mediano · 'l' grande
  bugShape: 'classic',  // forma: 'classic' redondeado · 'pill' cápsula · 'angular' cortes diagonales
  music: { on: false, track: 'ini1', mode: 'loop', seq: 0, at: 0, pos: 0, duck: false, vol: 0.8, np: true, auto: true, fade: 4, ptrack: { ini: 'ini1', ent: 'ent1', fin: 'fin1' }, byTanda: 0 },   // música de fondo: tema, modo (loop/full), desde cuándo (at/pos), bajar para hablar, volumen, aviso "Ahora suena"
  tanda: { on: false, mode: 'manual', cur: '', at: 0, run: 0, prof: 'ent' },   // prof: perfil al aire (ini = Comienzo, ent = Entretiempo, fin = Final)   // tanda comercial: encendida, modo, bloque (id) y hora de inicio
  pensStyle: 'duel',     // diseño del cuadro de penales: 'duel' (duelo central) | 'bar' (barra inferior TV)
  pens: { t1: [], t2: [], slots: 5 }
};
const DEFAULT_LOGOS = { team1: 'logos/quillota.png', team2: 'logos/aflp.png', league: 'logos/arfa.png' };

function randomRoom() {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = '';
  for (const b of crypto.getRandomValues(new Uint8Array(8))) s += a[b % a.length];
  return s;
}
function roomFromUrl() {
  const r = new URLSearchParams(location.search).get('sala');
  return r && /^[a-z0-9-]{4,40}$/i.test(r) ? r.toLowerCase() : null;
}
function fmtClock(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
}
function deepMerge(a, b) {
  for (const k in b) {
    if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') deepMerge(a[k], b[k]);
    else a[k] = b[k];
  }
  return a;
}
// Lista de jugadores: una línea por jugador "10 Nombre"; la línea SUPLENTES separa titulares de suplentes
// ---- cuerpo técnico ----
const STAFF_ROLES = ['DIRECTOR TÉCNICO', 'AYUDANTE TÉCNICO', 'PREPARADOR FÍSICO', 'PREPARADOR DE ARQUEROS', 'KINESIÓLOGO', 'COORDINADOR', 'ASISTENTE TÉCNICO'];
const STAFF_RX = [   // se revisan en este orden (lo más específico primero), sobre texto en mayúscula y sin tildes
  ['PREPARADOR DE ARQUEROS', /PREPARADOR(?:A)? DE ARQUEROS|ENTRENADOR(?:A)? DE ARQUEROS|(^|[^A-Z])P\.?A\.?(?=[^A-Z]|$)/],
  ['PREPARADOR FÍSICO', /PREPARADOR(?:A)? FISIC[OA]|(^|[^A-Z])P\.?F\.?(?=[^A-Z]|$)/],
  ['ASISTENTE TÉCNICO', /ASISTENTE(?: TECNICO)?/],
  ['AYUDANTE TÉCNICO', /AYUDANTE(?: TECNICO)?|(^|[^A-Z])A\.?T\.?(?=[^A-Z]|$)/],
  ['DIRECTOR TÉCNICO', /DIRECTOR(?:A)? TECNIC[OA]|ENTRENADOR(?:A)?|(^|[^A-Z])D\.?T\.?(?=[^A-Z]|$)/],
  ['KINESIÓLOGO', /KINESIOLOG[OA]|(^|[^A-Z])KINE(?=[^A-Z]|$)/],
  ['COORDINADOR', /COORDINADOR(?:A)?/],
];
function parseStaff(text) {
  const out = [];
  (text || '').split(/\r?\n/).forEach(line => {
    const l = line.trim(); if (!l) return;
    const norm = [...l.toLocaleUpperCase('es-CL')].map(c => c.normalize('NFD')[0]).join('');   // mismo largo que l
    let role = '', name = l;
    for (const [r, rx] of STAFF_RX) {
      const m = norm.match(rx);
      if (m) { const lead = m[1] ? m[1].length : 0; role = r; name = l.slice(0, m.index + lead) + ' ' + l.slice(m.index + m[0].length); break; }
    }
    name = name.replace(/^[\s:\-–|,.·()]+|[\s:\-–|,.·()]+$/g, '').replace(/\s+/g, ' ').toLocaleUpperCase('es-CL');
    if (name || role) out.push({ role, name });
  });
  return out;
}
function staffText(list) { return (list || []).map(x => (x.role ? x.role + ': ' : '') + (x.name || '')).join('\n'); }

// ---- posiciones ----
const POSITIONS = ['ARQUERO', 'DEFENSA', 'MEDIOCAMPO', 'DELANTERO'];
// Palabras que identifican una posición (texto en mayúscula y sin tildes) y palabras que solo la complementan.
const POS_WORDS = {
  ARQUERO: 'ARQUERO ARQUERA ARQUEROS PORTERO PORTERA GUARDAMETA GUARDAVALLAS GK ARQ POR',
  DEFENSA: 'DEFENSA DEFENSAS DEFENSOR DEFENSORA DEFENSORES DEF DF LATERAL LATERALES CENTRAL CENTRALES ZAGUERO ZAGUERA STOPPER LIBERO CARRILERO CARRILERA LD LI DFC',
  MEDIOCAMPO: 'MEDIOCAMPO MEDIOCAMPISTA MEDIOCAMPISTAS MEDIOCENTRO VOLANTE VOLANTES MEDIO MEDIOS MED MC MCD MCO MCI PIVOTE ENGANCHE INTERIOR',
  DELANTERO: 'DELANTERO DELANTERA DELANTEROS DEL DC PUNTA PUNTERO PUNTERA ATACANTE EXTREMO EXTREMA CENTRODELANTERO ARIETE'
};
const POS_QUAL = new Set('DE LA Y POR CENTRO CAMPO DERECHO DERECHA IZQUIERDO IZQUIERDA DER IZQ DCHO IZDO OFENSIVO OFENSIVA DEFENSIVO DEFENSIVA MIXTO MIXTA CREATIVO CREACION CONTENCION'.split(' '));
const POS_MAP = {}; Object.keys(POS_WORDS).forEach(p => POS_WORDS[p].split(' ').forEach(w => POS_MAP[w] = p));
// Palabras que también pueden ser parte de un nombre: solo cuentan como posición si hay un separador (" - ", ",", "(", tab).
const POS_WEAK = new Set('DEL DE POR DC LD LI DF MC MED PUNTA MEDIO CENTRAL INTERIOR LATERAL'.split(' '));
// Busca una frase de posición al final (o al inicio) de la línea. Devuelve { pos, rest } con el resto sin la frase.
function splitPos(line) {
  const norm = [...line.toLocaleUpperCase('es-CL')].map(c => c.normalize('NFD')[0]).join('');   // mismo largo que line
  const toks = [...norm.matchAll(/[A-Z0-9]+/g)].map(m => ({ w: m[0], i: m.index, e: m.index + m[0].length }));
  const isPos = w => !!POS_MAP[w], isAny = w => isPos(w) || POS_QUAL.has(w);
  const SEP = /[-–,|/(:\t]|\s{2,}/;
  // al final: se consumen palabras de posición o complemento mientras quede un nombre delante
  let k = toks.length; while (k > 1 && isAny(toks[k - 1].w)) k--;
  while (k < toks.length && !isPos(toks[k].w)) k++;   // la frase empieza en una palabra de posición o en "centro"…
  if (k > 0 && k < toks.length && k - 1 >= 0 && toks[k - 1] && POS_QUAL.has(toks[k - 1].w) && toks[k - 1].w === 'CENTRO') k--;
  // la frase no cruza un separador: se toma el último tramo (desde un separador) que contenga una palabra de posición
  for (let m = toks.length - 1; m > k; m--) if (SEP.test(line.slice(toks[m - 1].e, toks[m].i)) && toks.slice(m).some(t => isPos(t.w))) { k = m; break; }
  const tail = toks.slice(k);
  if (tail.length && k > 0) {
    const sep = SEP.test(line.slice(toks[k - 1].e, tail[0].i));
    const weakOnly = tail.every(t => POS_WEAK.has(t.w) || POS_QUAL.has(t.w));
    if (sep || !weakOnly) {
      const key = tail.find(t => isPos(t.w));
      if (key) return { pos: POS_MAP[key.w], rest: line.slice(0, tail[0].i).replace(/[\s\-–,|/(:·]+$/, '').trim() };
    }
  }
  // al inicio: "Delantero - 9 Juan Pérez"
  let h = 0; while (h < toks.length - 1 && isAny(toks[h].w)) h++;
  const head = toks.slice(0, h), hk = head.find(t => isPos(t.w));
  if (hk && h > 0) {
    const gap = line.slice(head[h - 1].e, toks[h].i);
    if (SEP.test(gap) || /^\d/.test(toks[h].w)) return { pos: POS_MAP[hk.w], rest: line.slice(toks[h].i).trim() };
  }
  return { pos: '', rest: line };
}
function parseRoster(text) {
  const out = { starters: [], subs: [] }; let target = out.starters;
  (text || '').split(/\r?\n/).forEach(line => {
    let l = line.trim(); if (!l) return;
    if (/^(suplentes|banca|reservas|---+)/i.test(l)) { target = out.subs; return; }
    const up = x => x.toLocaleUpperCase('es-CL');   // nombres siempre en mayúscula
    // posición al final de la línea (DELANTERO, Del, Arquero, - DEF, (MC)…)
    const sp = splitPos(l), pos = sp.pos; l = sp.rest;
    if (pos) { const sp2 = splitPos(l); if (sp2.pos) l = sp2.rest; }   // "Defensa | Lateral derecho": se quitan ambas
    let m = l.match(/^(?:(?:n[°ºo]?|nro\.?|#)\s*)?(\d{1,3})(?:\s*[-–.)·:]+\s*|\s+)(.+)$/i);
    if (m) { target.push({ num: m[1], name: up(m[2].trim()), pos }); return; }
    m = l.match(/^(.+?)\s*(?:[-–,]\s*)?(?:\(\s*|#\s*|n[°º]\s*)?(\d{1,3})\s*\)?$/i);
    if (m && /\D/.test(m[1])) { target.push({ num: m[2], name: up(m[1].trim()), pos }); return; }
    target.push({ num: '', name: up(l), pos });
  });
  return out;
}
// ---- once titular (se arma a mano en el panel; la lista de texto es solo el plantel) ----
const FORMATIONS = { '4-3-3': [1, 4, 3, 3], '4-4-2': [1, 4, 4, 2] };   // arquero, defensas, medios, delanteros
const XI_KEYS = ['gk', 'def', 'mid', 'fwd'];
const XI_POS = { gk: 'ARQUERO', def: 'DEFENSA', mid: 'MEDIOCAMPO', fwd: 'DELANTERO' };
const XI_MAX = { gk: 1, def: 4, mid: 4, fwd: 3 };
const emptySlot = () => ({ num: '', name: '' });
function ensureXI(t) {   // completa la estructura (datos antiguos o incompletos)
  t.xi = t.xi && typeof t.xi === 'object' ? t.xi : {};
  const fix = (a, i) => { const x = a[i]; if (!x || typeof x !== 'object') a[i] = emptySlot(); else { if (typeof x.num !== 'string') x.num = x.num == null ? '' : String(x.num); if (typeof x.name !== 'string') x.name = x.name == null ? '' : String(x.name); } };
  XI_KEYS.forEach(k => { if (!Array.isArray(t.xi[k])) t.xi[k] = []; const a = t.xi[k]; a.length = Math.min(a.length, XI_MAX[k]); while (a.length < XI_MAX[k]) a.push(emptySlot()); a.forEach((_, i) => fix(a, i)); });
  if (!Array.isArray(t.subs)) t.subs = []; t.subs.forEach((_, i) => fix(t.subs, i));   // se corrige en el lugar: no se reemplazan objetos
  if (!FORMATIONS[t.formation]) t.formation = '4-3-3';
  return t;
}
// Puestos visibles según el esquema: { gk:[...], def:[...], mid:[...], fwd:[...] }
function xiLines(t) {
  ensureXI(t); const c = FORMATIONS[t.formation], out = {};
  XI_KEYS.forEach((k, i) => out[k] = t.xi[k].slice(0, c[i]));
  return out;
}
// Cambio de esquema sin perder jugadores: 4-3-3 → 4-4-2 el 3.er delantero pasa a 4.º medio, y al revés.
function setFormation(t, f) {
  ensureXI(t); if (!FORMATIONS[f] || t.formation === f) return;
  if (f === '4-4-2') { if (!t.xi.mid[3].name) { t.xi.mid[3] = t.xi.fwd[2]; t.xi.fwd[2] = emptySlot(); } }
  else { if (!t.xi.fwd[2].name) { t.xi.fwd[2] = t.xi.mid[3]; t.xi.mid[3] = emptySlot(); } }
  t.formation = f;
}
// Resumen del camino a la final (se calcula solo a partir de los resultados cargados)
function holoStats(path) {
  const played = (path || []).filter(r => r.gf !== '' && r.gc !== '' && !isNaN(+r.gf) && !isNaN(+r.gc));
  const gf = played.reduce((a, r) => a + +r.gf, 0), gc = played.reduce((a, r) => a + +r.gc, 0);
  return { pj: played.length, gf, gc, dif: (gf - gc > 0 ? '+' : '') + (gf - gc), vallas: played.filter(r => +r.gc === 0).length };
}
// Cada equipo lleva la referencia a su logo (team.logo = 'team1' | 'team2'), así al intercambiar
// local/visita el nombre y el logo viajan juntos en un solo mensaje y nunca quedan desfasados.
function logoKey(S, n) { const k = S && S['team' + n] && S['team' + n].logo; return (k === 'team1' || k === 'team2') ? k : 'team' + n; }
function teamLogo(S, L, n) { return L[logoKey(S, n)] || L['team' + n]; }
// filas del holograma en orden (completa las que falten, sin repetir)
const HOLO_ROWS = [['path', 'Rondas y rivales'], ['scorers', 'Goleadores'], ['staff', 'Cuerpo técnico']];
function holoRows(S) {
  const out = [], seen = new Set();
  for (const r of (S && Array.isArray(S.holoRows) ? S.holoRows : [])) if (r && HOLO_ROWS.some(h => h[0] === r.k) && !seen.has(r.k)) { seen.add(r.k); out.push({ k: r.k, on: r.on !== false }); }
  for (const [k] of HOLO_ROWS) if (!seen.has(k)) out.push({ k, on: true });
  return out;
}
function withDefaults(s) { const o = deepMerge(structuredClone(DEFAULT_STATE), s || {}); ensureXI(o.team1); ensureXI(o.team2); return o; }

// Diferencia de reloj entre este equipo y el que envía los datos, para que el cronómetro
// coincida aunque los relojes de los dispositivos no estén exactamente iguales.
let clockSkew = 0;
function noteSkew(sentAt) {
  if (!sentAt) return;
  const d = Date.now() - sentAt;
  if (Math.abs(d) < 10 * 60 * 1000) clockSkew = d;
}
function clockMs(c) {
  return c.baseMs + (c.running ? (Date.now() - clockSkew) - c.startedAt : 0);
}

// Conecta a la sala. Callbacks: onState(state, retained), onLogos(logos), onRosters, onTanda(contenido de la tanda),
// onMusicSt(estado del audio en el overlay de OBS), onStatus(texto, ok)
function connectRoom(room, cb) {
  const base = TOPIC_BASE + room;
  const status = (t, ok) => cb.onStatus && cb.onStatus(t, ok);
  if (typeof mqtt === 'undefined') { status('No se pudo cargar la librería MQTT', false); return null; }
  const me = 'ofb_' + Math.random().toString(16).slice(2, 10);
  const TOPICS = ['/state', '/logos', '/tick', '/rosters', '/tanda', '/musicst', '/ack'];
  const RET = ['/state', '/logos', '/rosters', '/tanda'];   // temas que el servidor guarda (retenidos)
  let n = 0;
  const seen = new Map();           // mensajes ya procesados (id → hora): la segunda copia se descarta
  const newest = {};                // por tema retenido: { sentAt, raw } del más nuevo conocido
  const onCon = [];   // funciones a llamar cada vez que se conecta (o reconecta) algún servidor
  const B = BROKERS.map((url, i) => ({ i, url, name: BROKER_NAMES[i], client: null, connected: false, lastPong: Date.now(), rtt: -1, got: {} }));
  const any = () => B.some(b => b.connected);
  let lastSt = '';
  const report = () => {
    const ok = any();
    const t = ok ? (B.length > 1 && !B.every(b => b.connected) ? 'Conectado (' + B.filter(b => b.connected).length + ' de ' + B.length + ' servidores)' : 'Conectado') : (B.some(b => b.client && b.client.reconnecting) ? 'Reconectando…' : 'Sin conexión');
    if (t !== lastSt) { lastSt = t; status(t, ok); }   // solo avisa cuando cambia
    cb.onBrokers && cb.onBrokers(B.map(b => ({ name: b.name, url: b.url, connected: b.connected, rtt: b.rtt })));
  };
  function remember(id) {
    seen.set(id, Date.now());
    if (seen.size > 600) { const cut = Date.now() - 120000; for (const [k, t] of seen) { if (t < cut || seen.size > 600) seen.delete(k); else break; } }
  }
  const held = new Map();   // copias del servidor de respaldo esperando a la del principal (id → temporizador)
  function handle(b, topic, payload, packet) {
    let data, raw = payload.toString();
    try { data = JSON.parse(raw); } catch (e) { return; }
    const sub = topic.slice(base.length);
    if (sub === '/ping/' + me) { b.lastPong = Date.now(); b.rtt = Math.max(0, Date.now() - (data.t || Date.now())); cb.onRtt && cb.onRtt(b.rtt, b.i); cb.onBrokers && report(); return; }
    const retained = !!(packet && packet.retain);
    if (RET.includes(sub)) b.got[sub] = Math.max(b.got[sub] || 0, data.sentAt || 0);   // lo más nuevo que tiene este servidor
    const id = data.mid || (data.from + ':' + data.sentAt + ':' + sub);
    if (seen.has(id)) return;          // misma orden llegando por el otro servidor
    // Orden único para todos: los datos guardados (marcador, logos, planteles, tanda) siguen el orden del servidor
    // principal. La copia del respaldo solo se usa si el principal está caído o no la entrega en 1,5 s.
    if (RET.includes(sub) && b.i > 0 && B[0].connected) {
      if (!held.has(id)) held.set(id, setTimeout(() => { held.delete(id); if (!seen.has(id)) process(b, sub, data, raw, retained, id); }, 1500));
      return;
    }
    if (held.has(id)) { clearTimeout(held.get(id)); held.delete(id); }
    process(b, sub, data, raw, retained, id);
  }
  function process(b, sub, data, raw, retained, id) {
    if (RET.includes(sub)) {
      // lo guardado en un servidor que estuvo caído puede ser antiguo: si es más viejo que lo ya conocido, se ignora
      if (retained && newest[sub] && (data.sentAt || 0) < newest[sub].sentAt) return;
      newest[sub] = { sentAt: data.sentAt || 0, raw };
    }
    remember(id);
    if (data.from && data.from === me) return;   // eco de un mensaje propio: lo local ya está más nuevo
    if (!retained) noteSkew(data.sentAt);
    if (sub === '/state') cb.onState && cb.onState(withDefaults(data.state), retained, data.sentAt || 0);
    else if (sub === '/logos') cb.onLogos && cb.onLogos(Object.assign({}, DEFAULT_LOGOS, data.logos), data.sentAt || 0);
    else if (sub === '/rosters') cb.onRosters && cb.onRosters(data.rosters || {}, data.sentAt || 0);
    else if (sub === '/tanda') cb.onTanda && cb.onTanda(data.tanda || null, data.sentAt || 0);
    else if (sub === '/musicst') cb.onMusicSt && cb.onMusicSt(data.st || null, data.from || '', data.sentAt || 0);
    else if (sub === '/ack') cb.onAck && cb.onAck(data.ack || null, data.from || '', data.sentAt || 0);
    if (RET.includes(sub)) cb.onApplied && cb.onApplied(sub.slice(1), data.sentAt || 0, retained);
  }
  // Un servidor que vuelve puede tener datos viejos guardados: se le reenvía la versión más nueva conocida.
  function catchUp(b) {
    setTimeout(() => {
      if (!b.connected) return;
      for (const sub of RET) {
        const nw = newest[sub];
        if (nw && (b.got[sub] || 0) < nw.sentAt) { try { b.client.publish(base + sub, nw.raw, { qos: 1, retain: true }); } catch (e) {} }
      }
    }, 2500);
  }
  function subscribeAll(b) { b.got = {}; b.client.subscribe(TOPICS.map(t => base + t).concat(base + '/ping/' + me), { qos: 1 }); }
  B.forEach(b => {
    const c = b.client = mqtt.connect(b.url, {
      clientId: me + '_' + b.i,
      keepalive: 10, reconnectPeriod: 1000, connectTimeout: 6000, clean: true   // detecta cortes en ~10 s y reintenta cada 1 s
    });
    c.on('connect', () => { b.connected = true; b.lastPong = Date.now(); subscribeAll(b); report(); catchUp(b); onCon.forEach(f => { try { f(b.i); } catch (e) { console.error(e); } }); });
    c.on('reconnect', () => { b.connected = false; report(); });
    c.on('offline', () => { b.connected = false; report(); });
    c.on('close', () => { b.connected = false; report(); });
    c.on('error', () => { if (!any()) status('Error de conexión', false); });
    c.on('message', (topic, payload, packet) => handle(b, topic, payload, packet));
  });
  // Vigilancia propia: cada 4 s un "ping" a sí mismo por cada servidor. Si no vuelve en 12 s,
  // esa conexión quedó colgada (pasa con servidores públicos) y se fuerza su reconexión.
  setInterval(() => {
    B.forEach(b => {
      const c = b.client;
      if (!c.connected) { b.lastPong = Date.now(); return; }
      if (Date.now() - b.lastPong > 12000) {
        b.lastPong = Date.now(); b.connected = false; b.rtt = -1; report();
        try { c.end(true, () => { try { c.reconnect(); } catch (e) {} }); } catch (e) {}
        return;
      }
      try { c.publish(base + '/ping/' + me, JSON.stringify({ t: Date.now() }), { qos: 0 }); } catch (e) {}
    });
  }, 4000);
  status('Conectando…', false);
  // Publica por todos los servidores. done(err) se llama con la primera confirmación (o si todos fallan).
  const pub = (sub, obj, retain, done) => {
    const raw = JSON.stringify(Object.assign({ sentAt: Date.now(), from: me, mid: me + ':' + (++n) }, obj));
    if (retain) { const d = JSON.parse(raw); newest[sub] = { sentAt: d.sentAt, raw }; }
    let fin = false, errs = 0;
    B.forEach(b => {
      try {
        b.client.publish(base + sub, raw, { qos: 1, retain }, err => {
          if (fin) return;
          if (!err) { fin = true; done && done(); } else if (++errs === B.length) { fin = true; done && done(err); }
        });
      } catch (e) { if (++errs === B.length && !fin) { fin = true; done && done(e); } }
    });
  };
  return {
    client: B[0].client, me,
    onConnect: f => onCon.push(f),
    brokers: () => B.map(b => ({ name: b.name, url: b.url, connected: b.connected, rtt: b.rtt })),
    rtt: () => { const r = B.filter(b => b.connected && b.rtt >= 0).map(b => b.rtt); return r.length ? Math.min(...r) : -1; },   // el servidor más rápido (ms), -1 si aún no se mide
    // vuelve a pedir a los servidores todo lo guardado (corrige cualquier cambio que se haya perdido)
    resync: () => B.forEach(b => { if (b.connected) { try { b.client.subscribe(RET.map(t => base + t), { qos: 1 }); } catch (e) {} } }),
    publishState: (s, done) => pub('/state', { state: s }, true, done),
    publishLogos: (l, done) => pub('/logos', { logos: l }, true, done),
    publishRosters: (r, done) => pub('/rosters', { rosters: r }, true, done),
    publishTanda: (t, done) => pub('/tanda', { tanda: t }, true, done),
    publishMusicSt: st => pub('/musicst', { st }, false),   // el overlay de OBS informa si está sonando (no se guarda)
    publishAck: ack => pub('/ack', { ack }, false),          // el overlay de OBS confirma que aplicó un cambio
    tick: () => pub('/tick', {}, false)
  };
}
