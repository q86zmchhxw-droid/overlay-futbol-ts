// Respaldo: guardado en el navegador, descarga y carga de archivos.
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- respaldo ----
const LKEY = () => 'pva2_bk_' + room;
let saveT;
function saveLocal() {
  clearTimeout(saveT);
  saveT = setTimeout(saveLocalNow, 400);
}
function saveLocalNow() { clearTimeout(saveT); try { localStorage.setItem(LKEY(), JSON.stringify(makeBackup())); } catch (e) {} }
// al refrescar, cerrar o cambiar de pestaña: se envía y se guarda todo al instante
function flushAll() {
  if (pubTimer) { clearTimeout(pubTimer); pubTimer = 0; if (conn) conn.publishState(S); }
  if (conn) conn.flush();   // el estado completo pendiente queda guardado en el servidor antes de cerrar
  if (tdPubT) { tdPublish(true); tdPubT = 0; }
  saveLocalNow(); saveSY();
}
addEventListener('pagehide', flushAll);
addEventListener('beforeunload', flushAll);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushAll(); });
function loadLocal() { try { return JSON.parse(localStorage.getItem(LKEY())!); } catch (e) { return null; } }
function makeBackup() {
  return { app: 'overlay-futbol', version: STATE_VERSION, savedAt: Date.now(), room, state: S, logos: L, rosters: LIB, tanda: TT };
}
function applyBackup(data, mergeLib) {
  const st = withDefaults(JSON.parse(JSON.stringify(data.state)));
  // el cronómetro se restaura detenido en el tiempo que marcaba al respaldar
  if (st.clock.running) st.clock = { running: false, startedAt: 0, baseMs: st.clock.baseMs + Math.max(0, (data.savedAt || Date.now()) - st.clock.startedAt) };
  // no repetir animaciones de gol / tarjeta al restaurar
  st.goal = S.goal; st.cardEv = S.cardEv;
  S = st; lockSync();   // un respaldo cargado a propósito pasa a ser la configuración vigente
  L = Object.assign({}, DEFAULT_LOGOS, data.logos || {});
  LIB = mergeLib ? Object.assign({}, LIB, data.rosters || {}) : Object.assign({}, data.rosters || {}, LIB);
  if (data.tanda) TT = TND_useProf(TND_fix(JSON.parse(JSON.stringify(data.tanda))), tdProfActual());
  if (conn) { conn.publishState(S); conn.publishLogos(L); conn.publishRosters(LIB); if (TT) conn.publishTanda(TT); }
  saveLocal(); paint(); tdPaintAll();
}
// (descargar, restaurar e importar: src/ui/secciones/Respaldo.svelte)
