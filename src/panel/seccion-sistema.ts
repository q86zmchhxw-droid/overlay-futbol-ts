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
  CXACK.at = Date.now();
}
// (indicador de la cabecera y Sistema → Conexión con OBS: src/ui/panel/conexion.svelte.ts y src/ui/secciones/Conexion.svelte)
function obsMed() { const o = Object.values(MST || {}).filter(x => x.st && x.st.med).sort((a, b) => b.at - a.at)[0]; return o && Date.now() - o.at < 15000 ? o : null; }
// aviso preventivo (no bloquea): lo que se pone al aire y OBS todavía no tiene descargado
function obsWarn(track, blocks?) {
  const o = obsMed(), md = o && o.st.med; if (!md) return;
  const miss: string[] = [];
  if (track && !(md.musOk || []).includes(track)) miss.push('este tema de música');
  if (blocks && blocks.some(b => b && TND_VTYPES.includes(b.type) && (md.vidMiss || []).includes((TND_clipSrc(b).split('/').pop() || '').replace('.mp4', '')))) miss.push('un video de la tanda');
  if (miss.length) toast('⚠ OBS aún descarga ' + miss.join(' y ') + ': puede tardar en verse/sonar');
}
function resendAll() {
  if (!conn) return;
  conn.publishState(S); conn.publishLogos(L); conn.publishRosters(LIB); if (TT) conn.publishTanda(TT);
  toast('Todo reenviado a OBS');
}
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
