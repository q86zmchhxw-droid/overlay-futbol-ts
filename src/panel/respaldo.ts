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
  if (data.tanda) TT = TND_useProf(TND_fix(JSON.parse(JSON.stringify(data.tanda))), tdProf);
  if (conn) { conn.publishState(S); conn.publishLogos(L); conn.publishRosters(LIB); if (TT) conn.publishTanda(TT); }
  saveLocal(); paint(); tdPaintAll();
}
$('bkDown').onclick = () => {
  const d = new Date(), pad = n => String(n).padStart(2, '0');
  const name = `respaldo-marcador-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}.json`;
  const blob = new Blob([JSON.stringify(makeBackup(), null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('Respaldo descargado: ' + name, true);
};
let pendingBk: { state: Estado; logos?: Logos; rosters?: Planteles; tanda?: Tanda; savedAt?: number; [k: string]: unknown } | null = null;
$('bkFile').onchange = () => {
  const f = $('bkFile').files![0]; pendingBk = null; $('bkRestore').disabled = true;
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const data = JSON.parse(String(rd.result));
      if (data.app !== 'overlay-futbol' || !data.state) throw new Error('formato');
      pendingBk = data; $('bkRestore').disabled = false;
      const when = data.savedAt ? new Date(data.savedAt).toLocaleString('es-CL') : 'fecha desconocida';
      const st = withDefaults(data.state);
      $('bkInfo').textContent = `Respaldo del ${when}: ${st.team1.name} ${st.team1.score} - ${st.team2.score} ${st.team2.name}. Presiona "Restaurar respaldo" para aplicarlo.`;
    } catch (e) { toast('Ese archivo no es un respaldo válido del marcador'); }
  };
  rd.readAsText(f);
};
$('bkRestore').onclick = e => confirmClick((e.currentTarget as ElementoUI), () => {
  if (!pendingBk) return;
  applyBackup(pendingBk, true);
  pendingBk = null; $('bkRestore').disabled = true; $('bkFile').value = '';
  toast('Respaldo restaurado', true);
});

// ---- importar datos de la versión original (solo lee sus datos "ofb_…": nunca los modifica ni borra) ----
function impFind() {
  const out: { k: string; sala: string; d: any; at: number }[] = [];
  for (const k of Almacen.clavesOriginales()) {
    if (!/^ofb_bk_/.test(k)) continue;
    const d = Almacen.leerOriginal<{ state?: Estado; savedAt?: number; [k: string]: any }>(k);
    if (!d || !d.state) continue;
    out.push({ k, sala: k.slice(7), d, at: d.savedAt || 0 });
  }
  return out.sort((a, b) => b.at - a.at);
}
function impPaint() {
  const box = $('impList'); if (!box) return;
  const list = impFind();
  box._list = list;
  if (!list.length) { box.innerHTML = '<div class="hint">No se encontraron datos de la versión original en este navegador. Abre este panel en el mismo navegador (y computador) donde usas la versión actual.</div>'; return; }
  const f = t => t ? new Date(t).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : 'fecha desconocida';
  box.innerHTML = list.map((x, i) => {
    const st = x.d.state || {}, t1 = (st.team1 || {}).name || '—', t2 = (st.team2 || {}).name || '—';
    const nT = x.d.tanda ? ['ini', 'ent', 'fin'].reduce((a, p) => a + (((x.d.tanda.profiles || {})[p] || {}).blocks || []).length, 0) : 0;
    const nL = Object.keys(x.d.rosters || {}).length;
    return `<div class="it"><span><b>${TND_esc(t1)} vs ${TND_esc(t2)}</b><small>Sala ${TND_esc(x.sala)} · guardado ${f(x.at)} · ${nL} listas guardadas · ${nT} bloques de tanda</small></span><button data-imp="${i}" class="go">📥 Importar</button></div>`;
  }).join('');
}
$('impScan').onclick = () => { impPaint(); const n = ($('impList')._list || []).length; toast(n ? `Se encontraron ${n} respaldo(s) de la versión actual` : 'No se encontraron datos de la versión actual', !!n); };
$('impList').addEventListener('click', e => {
  const b = (e.target as ElementoUI).closest<ElementoUI>('[data-imp]'); if (!b) return;
  const x = ($('impList')._list || [])[+b.dataset.imp!]; if (!x) return;
  confirmClick(b, () => {
    // se copia todo y se mezclan las listas de jugadores guardadas; la versión original queda igual
    const keep = { palettes: S.palettes, bib: S.bib };
    applyBackup(JSON.parse(JSON.stringify(x.d)), true);
    if (!(x.d.state && x.d.state.palettes && x.d.state.palettes.length) && keep.palettes) S.palettes = keep.palettes;
    if (keep.bib && !(x.d.state && x.d.state.bib)) S.bib = keep.bib;
    S.lock = { on: false }; lockSync(); commit();
    toast('Datos importados: ' + ((x.d.state.team1 || {}).name || '') + ' vs ' + ((x.d.state.team2 || {}).name || ''), true);
  });
});
