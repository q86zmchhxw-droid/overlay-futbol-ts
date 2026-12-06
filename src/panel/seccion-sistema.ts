// @ts-nocheck — código heredado; se tipa por etapas (ver PLAN.md)
// Conexión con OBS: indicador, confirmaciones, medidor de red y reenvío.
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ======================= CONEXIÓN CON OBS: indicador, confirmaciones y reenvío =======================
var CXRED = new MonitorRed();   // retardo de ida de los avisos a OBS (últimos 20)
var CXACK = { s: {}, at: 0 };   // lo último que OBS confirmó haber aplicado (por tipo de dato) y cuándo
const CX_T0 = Date.now();   // solo se esperan confirmaciones de cambios hechos desde que se abrió este panel
function cxOnAck(a, from) {
  if (!a) return;
  for (const k in a) CXACK.s[k] = Math.max(CXACK.s[k] || 0, a[k] || 0);
  // retardo de ida = (ida y vuelta − 120 ms que OBS agrupa confirmaciones) ÷ 2. Solo con el reloj de este panel.
  for (const k in a) {
    const t0 = SY[k] && SY[k].t;
    if (t0 && t0 >= CX_T0 && a[k] === t0) CXRED.confirmacion(k, t0);
  }
  CXACK.at = Date.now(); cxPaint();
}
function cxState() {
  const all = Object.values(MST || {}), last = all.length ? Math.max(...all.map(x => x.at)) : 0, age = last ? (Date.now() - last) / 1000 : Infinity;
  const obs = !isFinite(age) ? 'none' : age < 6 ? 'on' : age < 10 ? 'slow' : 'off';
  // cambios propios que OBS aún no confirma
  let wait = 0;
  for (const k of SYNC_KEYS) { const t = SY[k] && SY[k].t; if (t && t >= CX_T0 && !((CXACK.s[k] || 0) >= t)) wait = Math.max(wait, (Date.now() - t) / 1000); }
  return { obs, age, wait, br: conn ? conn.brokers() : [] };
}
function cxPaint() {
  const c = cxState(), btn = $('obsSt'); if (!btn) return;
  const brOk = c.br.filter(b => b.connected).length, dots = c.br.map(b => b.connected ? '●' : '○').join('');
  let txt, cls;
  if (c.obs === 'none') { txt = '⚪ OBS sin datos'; cls = ''; }
  else if (c.obs === 'off') { txt = '🔴 OBS desconectado'; cls = 'e'; }
  else if (c.wait > 3) { txt = `⚠ OBS no confirma (${Math.round(c.wait)} s)`; cls = 'e'; }
  else if (c.wait > 0) { txt = '⏳ OBS aplicando…'; cls = 'w'; }
  else { txt = c.obs === 'slow' ? '🟡 OBS lento' : '🟢 OBS al día'; cls = c.obs === 'slow' ? 'w' : 'ok'; }
  txt += ' ' + dots;
  if (btn.textContent !== txt) btn.textContent = txt;
  btn.className = 'obs ' + cls;
  btn.title = `Overlay de OBS: ${c.obs === 'on' ? 'en línea' : c.obs === 'off' ? 'sin conexión' : c.obs === 'slow' ? 'responde lento' : 'sin datos'} · servidores conectados: ${brOk} de ${c.br.length} (clic para ver detalles)`;
  // detalle en Sistema → Conexión con OBS
  const brt = c.br.map((b, i) => `${b.connected ? '🟢' : '🔴'} Servidor ${i + 1} (${b.name})${b.connected && b.rtt >= 0 ? ' · ' + b.rtt + ' ms' : b.connected ? '' : ' · caído'}`).join('   ') + (brOk >= 1 && brOk < c.br.length ? '   → respaldo activo' : '');
  if ($('cxBr').textContent !== brt) $('cxBr').textContent = brt;
  const obsT = c.obs === 'none' ? '⚪ Sin datos todavía (ábrelo en OBS)' : c.obs === 'off' ? `🔴 Sin conexión desde hace ${Math.round(c.age)} s` : c.obs === 'slow' ? `🟡 Sin noticias hace ${Math.round(c.age)} s` : '🟢 En línea';
  if ($('cxObs').textContent !== obsT) $('cxObs').textContent = obsT;
  const ackT = c.wait > 3 ? `⚠ OBS no ha confirmado el último cambio (hace ${Math.round(c.wait)} s). Prueba "Reenviar todo a OBS".` : c.wait > 0 ? '⏳ Enviado, esperando confirmación de OBS…' : CXACK.at ? `✔ OBS al día · última confirmación hace ${Math.max(0, Math.round((Date.now() - CXACK.at) / 1000))} s` : '—';
  if ($('cxAck').textContent !== ackT) $('cxAck').textContent = ackT;
  $('cxAck').className = c.wait > 3 ? 'e' : '';
  const se = $('sum-conexion'), sm = txt; if (se && se.textContent !== sm) se.textContent = sm;
  cxPaintMed();
}
// ---- medidor: retardo, música/videos listos en OBS, cortes y disco ----
const cxMs = v => v >= 1000 ? (v / 1000).toFixed(1).replace('.', ',') + ' s' : v + ' ms';
const cxDot = v => v < 500 ? '🟢' : v < 1500 ? '🟡' : '🔴';
const cxSet = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; };
function obsMed() { const o = Object.values(MST || {}).filter(x => x.st && x.st.med).sort((a, b) => b.at - a.at)[0]; return o && Date.now() - o.at < 15000 ? o : null; }
function cxPaintMed() {
  const rz = CXRED.resumen;
  if (rz) cxSet('cxLat', `${cxDot(rz.promedio)} Último ${cxMs(rz.ultimo)} · promedio ${cxMs(rz.promedio)} · peor ${cxMs(rz.peor)} (últimos ${rz.n})`);
  const o = obsMed(), md = o && o.st.med;
  if (!md) { ['cxMus', 'cxVid', 'cxPrep', 'cxCut', 'cxDisk'].forEach(id => cxSet(id, '— (sin datos de OBS)')); return; }
  const nT = MUS_TRACKS.length, nOk = (md.musOk || []).length, nDec = (md.musDec || []).length;
  cxSet('cxMus', `${nOk >= nT ? '🟢' : '⏳'} ${nOk}/${nT} descargados · ${nDec} ${nDec === 1 ? "listo" : "listos"} para sonar`);
  cxSet('cxVid', md.vidOk >= md.vidTot ? `🟢 ${md.vidOk}/${md.vidTot} listos` : `⏳ ${md.vidOk}/${md.vidTot} · descargando: ${(md.vidMiss || []).join(', ')}`);
  cxSet('cxPrep', (md.lastVid ? `Último video: ${cxMs(md.lastVid.ms)}` : 'Último video: —') + (o.st.loadMs != null ? ` · última música: ${cxMs(o.st.loadMs)}` : ''));
  cxSet('cxCut', md.cuts ? `🟡 ${md.cuts} en la última hora (el más largo ${md.cutMax} s)` : '🟢 Sin cortes en la última hora');
  cxSet('cxDisk', md.disk != null ? `${String(md.disk).replace('.', ',')} MB guardados (versión ${md.ver})` : md.sw === false ? '— (no disponible en este OBS)' : '⏳ activándose…');
}
// aviso preventivo (no bloquea): lo que se pone al aire y OBS todavía no tiene descargado
function obsWarn(track, blocks) {
  const o = obsMed(), md = o && o.st.med; if (!md) return;
  const miss = [];
  if (track && !(md.musOk || []).includes(track)) miss.push('este tema de música');
  if (blocks && blocks.some(b => b && TND_VTYPES.includes(b.type) && (md.vidMiss || []).includes(TND_clipSrc(b).split('/').pop().replace('.mp4', '')))) miss.push('un video de la tanda');
  if (miss.length) toast('⚠ OBS aún descarga ' + miss.join(' y ') + ': puede tardar en verse/sonar');
}
$('cxPurge').onclick = () => {
  if (!confirm('¿Borrar los archivos guardados en el computador de OBS y volver a descargarlos?\n\nEl overlay de OBS se recargará (tarda unos segundos). Tus datos del panel NO se borran.')) return;
  S.sys = Object.assign({}, S.sys, { purge: Date.now() }); commit(); toast('Orden enviada a OBS');
};
$('obsSt').onclick = () => { const b = document.querySelector('.tabs [data-tab="sys"]'); if (b) b.click(); setTimeout(() => { const x = document.querySelector('[data-sec="conexion"]'); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80); };
$('cxResend').onclick = () => {
  if (!conn) return;
  conn.publishState(S); conn.publishLogos(L); conn.publishRosters(LIB); if (TT) conn.publishTanda(TT);
  toast('Todo reenviado a OBS'); cxPaint();
};
setInterval(() => { try { cxPaint(); } catch (e) {} }, 500);
if (new URLSearchParams(location.search).has('debug')) { window.__S = () => S; window.__commit = commit; window.__TT = () => TT; window.__L = () => L; window.__LIB = () => LIB; }   // solo para pruebas
setInterval(() => {
  if (!S) return;
  const m = muM();
  if (m.on && musPos(m, now()).ended) { m.on = false; commit(); return; }   // modo completo: terminó el tema
  // música de la tanda: el medidor del panel baja igual que OBS, y al terminar el desvanecido se apaga
  const tl = musTandaLevel(m, S.tanda, TT, now()), F = Math.max(1, +m.fade || 4);
  try { MUE.setTandaLevel(tl, tl === 0 && S.tanda && !S.tanda.on ? F : 0); } catch (e) {}
  if (m.on && m.byTanda && tl === 0) {
    if (!muOffAt) muOffAt = Date.now() + (S.tanda && !S.tanda.on && muPrevTl > 0.05 ? F * 1000 + 600 : 600);   // si ya venía desvanecida (fin de la tanda), se apaga enseguida
    else if (Date.now() > muOffAt) { muOffAt = 0; m.on = false; m.byTanda = 0; commit(); return; }
  } else muOffAt = 0;
  muPrevTl = tl;
  try { muPaintProg(); muPaintSt(); } catch (e) {}
}, 250);

[['pv', 'pvf'], ['pv2', 'pvf2']].forEach(([a, b]) => { const pv = $(a), fr = $(b); new ResizeObserver(() => fr.style.transform = `scale(${pv.clientWidth / 1920})`).observe(pv); });
paint();
