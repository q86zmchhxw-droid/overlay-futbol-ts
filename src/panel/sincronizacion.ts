// @ts-nocheck — código heredado; se tipa por etapas (ver PLAN.md)
// Estado, conexión y guardado seguro (cada cambio queda pendiente hasta que el servidor lo confirma).
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- estado y conexión ----
let S = withDefaults(), L = Object.assign({}, DEFAULT_LOGOS), ready = false, online = false, LIB = {};
// ---- guardado seguro: cada cambio queda "pendiente" en este equipo hasta que el servidor confirma que lo recibió ----
// Si se corta internet o se refresca la página, al volver gana la versión más nueva y lo pendiente se reenvía solo.
const SYNC_KEYS = ['state', 'logos', 'rosters', 'tanda'], SYK = 'pva2_sync_' + room;
let SY = (() => { try { return JSON.parse(localStorage.getItem(SYK)) || {}; } catch (e) { return {}; } })();
SYNC_KEYS.forEach(k => { if (!SY[k] || typeof SY[k].t !== 'number') SY[k] = { t: 0, ok: true }; });
const saveSY = () => { try { localStorage.setItem(SYK, JSON.stringify(SY)); } catch (e) {} };
const pendingKeys = () => SYNC_KEYS.filter(k => !SY[k].ok);
const markDirty = k => { SY[k] = { t: Date.now(), ok: false }; saveSY(); paintSync(); };
const remoteWins = (k, sentAt) => SY[k].ok || !(SY[k].t > (sentAt || 0));   // lo del servidor solo gana si es más nuevo que lo pendiente
function paintSync() {
  const e = document.getElementById('syncSt'); if (!e) return;
  const n = pendingKeys().length;
  const [txt, cls] = !n ? ['✓ Guardado', 'sy'] : online ? ['⏳ Guardando…', 'sy wait'] : ['⚠ Sin conexión · cambios guardados en este equipo, se enviarán al reconectar', 'sy off'];
  if (e.textContent !== txt) e.textContent = txt; if (e.className !== cls) e.className = cls;
}
// al abrir, se muestra al tiro lo último guardado en este equipo (después llega lo del servidor)
let tdSeen = false;
const LOCAL0 = (() => { try { return JSON.parse(localStorage.getItem('pva2_bk_' + room)); } catch (e) { return null; } })();
if (LOCAL0 && LOCAL0.state) {
  S = withDefaults(JSON.parse(JSON.stringify(LOCAL0.state))); L = Object.assign({}, DEFAULT_LOGOS, LOCAL0.logos || {}); LIB = LOCAL0.rosters || {};
}
const conn = connectRoom(room, {
  onState: (s, retained, at) => { ready = true; if (!remoteWins('state', at)) { resend('state'); paint(); return; } S = s; lockSync(); paint(); },
  onLogos: (l, at) => { if (!remoteWins('logos', at)) { resend('logos'); return; } L = l; paint(); },
  onRosters: (r, at) => { if (!remoteWins('rosters', at)) { resend('rosters'); return; } LIB = r || {}; paint(); },
  onTanda: (t, at) => {
    if (!t) return; tdSeen = true;
    if (!remoteWins('tanda', at)) {   // lo de este equipo es más nuevo: se conserva y se reenvía
      if (!TT) { const l = loadLocal(); TT = TND_useProf(TND_fix(l && l.tanda ? l.tanda : t), tdProf); tdPaintAll(); }
      resend('tanda'); return;
    }
    tdOnRemote(t);
  },
  onMusicSt: (st, from) => muOnSt(st, from),
  onAck: (a, from) => cxOnAck(a, from),
  onBrokers: () => { try { cxPaint(); } catch (e) {} },
  onStatus: (t, ok) => { online = ok; $('status').textContent = t; $('status').className = 'st' + (ok ? ' ok' : ''); paintSync(); }
});
if (conn) for (const [k, fn] of [['state', 'publishState'], ['logos', 'publishLogos'], ['rosters', 'publishRosters'], ['tanda', 'publishTanda']]) {
  const orig = conn[fn];
  conn[fn] = v => { const t = Date.now(); SY[k] = { t, ok: false }; saveSY(); paintSync(); orig(v, err => { if (!err && SY[k].t === t) { SY[k].ok = true; saveSY(); } paintSync(); }); };
}
function resend(k) {
  if (!conn) return;
  if (k === 'state') conn.publishState(S); else if (k === 'logos') conn.publishLogos(L); else if (k === 'rosters') conn.publishRosters(LIB); else if (k === 'tanda' && TT) conn.publishTanda(TT);
}
if (conn) conn.onConnect(() => { pendingKeys().forEach(resend); });   // al reconectar: reenvía lo pendiente
paintSync();
if (conn) conn.onConnect(() => setTimeout(() => {
  if (!ready) {
    ready = true;
    const local = loadLocal();
    if (local && local.state) {   // el servidor no tiene datos de esta sala: se recupera la copia de este navegador
      applyBackup(local, false);
      toast('Se recuperaron los datos guardados en este navegador', true);
    } else { conn.publishState(S); conn.publishLogos(L); }   // sala nueva: valores iniciales
  }
  if (!TT) { const local = loadLocal(); TT = TND_useProf(TND_fix(local && local.tanda ? local.tanda : TND_EX()), tdProf); tdPublish(true); tdPaintAll(); }   // tanda: copia local o ejemplo
  else if (!tdSeen) tdPublish(true);   // el servidor no tenía la tanda: se envía la de este equipo
}, 1500));

let pubTimer;
function publish(now) {
  lockGuard();   // bloqueo "Partido en curso": la configuración no cambia sin quitar el candado
  if (!conn) return;
  if (!online) toast('Sin conexión: el cambio se enviará al reconectar');
  clearTimeout(pubTimer);
  if (now) conn.publishState(S); else { markDirty('state'); pubTimer = setTimeout(() => { pubTimer = 0; conn.publishState(S); }, 250); }
  saveLocal();
}
// primero se envía al overlay y después se dibuja el panel: un error de dibujo nunca bloquea el envío
function commit() { publish(true); paint(); }
function commitLogos() { if (conn) conn.publishLogos(L); saveLocal(); paint(); }
setInterval(() => { if (conn && online && S.clock.running) conn.tick(); }, 10000);
