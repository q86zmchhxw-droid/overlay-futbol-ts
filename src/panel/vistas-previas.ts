// Mostrar en pantalla con pre-visualización (primer toque) y al aire (segundo toque).
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- Mostrar en pantalla con pre-visualización ----
// 1er toque: el cambio se ve solo en la ventana "Pre-visualización" y el botón queda amarillo (no sale al aire).
// 2º toque antes de 10 s: sale al aire. Si no se vuelve a tocar, se cancela solo.
const PV_BTN = { tBug: 'bug', tIntro: 'intro', tHalf: 'half', tResult: 'result', tPens: 'pens', tLu1: ['lineup', 1], tLu2: ['lineup', 2], tHg1: ['holo', 1], tHg2: ['holo', 2], tChM1: ['champ', 1], tChM2: ['champ', 2] };
const PV_NAME = { bug: 'Marcador', intro: 'Presentación', half: 'Entretiempo', result: 'Resultado', pens: 'Penales', lineup: 'Formación', holo: 'Holograma', champ: 'Campeón' };
const PV_MS = 10000;
let PV: { id: string; at: number; t: ReturnType<typeof setTimeout> } | null = null;
function pvNext(id, cur) {   // cómo quedaría "show" después de tocar ese botón
  const sh = Object.assign({}, cur), d = PV_BTN[id];
  if (Array.isArray(d)) { const [k, n] = d; sh[k] = sh[k] === n ? 0 : n; return sh; }
  sh[d] = !sh[d];
  if (sh[d] && d === 'half') sh.result = false;   // entretiempo y resultado usan la misma tarjeta
  if (sh[d] && d === 'result') sh.half = false;
  return sh;
}
let PVW_SHOW: Record<string, unknown> | null = null, PVW_TANDA: TandaAlAire | null = null;   // lo que la pre-visualización muestra además de lo que está al aire
function pvSend(show) {
  PVW_SHOW = null;
  if (show) { PVW_SHOW = {}; for (const k in show) if (show[k] !== S.show[k]) PVW_SHOW![k] = show[k]; }
  pvwPush();
}
function pvwPush() {
  const w = $('pvf2').contentWindow; if (!w) return;
  try { w.postMessage({ type: 'pvw', show: PVW_SHOW, tanda: PVW_TANDA }, '*'); } catch (e) {}
}
$('pvf2').addEventListener('load', () => setTimeout(pvwPush, 1500));   // si la pre-visualización se recarga, recupera lo que estaba mostrando
function pvLabel(id) {
  const d = PV_BTN[id], k = Array.isArray(d) ? d[0] : d, n = Array.isArray(d) ? d[1] : 0, nx = pvNext(id, S.show);
  const on = Array.isArray(d) ? nx[k] === n : nx[k];
  return (on ? 'Mostrar ' : 'Ocultar ') + PV_NAME[k] + (n ? ' · ' + S['team' + n].name : '');
}
function pvClear() { if (!PV) return; clearTimeout(PV.t); PV = null; pvSend(null); paint(); }
let PV_HID: { id: string; t: number } | null = null;
const pvIsOn = id => { const d = PV_BTN[id]; return Array.isArray(d) ? S.show[d[0]] === d[1] : !!S.show[d]; };
function pvPress(id) {
  const t = Date.now();
  if (PV_HID && PV_HID.id === id && t - PV_HID.t < 400) return;   // doble clic al ocultar: el 2º clic no lo vuelve a preparar
  if (pvIsOn(id)) {   // ya está al aire: un solo toque lo oculta de inmediato (sin pre-visualización)
    PV_HID = { id, t };
    if (PV && PV.id === id) { clearTimeout(PV.t); PV = null; }
    S.show = pvNext(id, S.show); commit();
    pvSend(PV ? pvNext(PV.id, S.show) : null); return;
  }
  if (PV && PV.id === id) {
    if (/^tChM/.test(id) && t - PV.at < 500) return;   // campeón: un doble clic muy rápido no lo saca al aire
    clearTimeout(PV.t); PV = null; S.show = pvNext(id, S.show); CH_ARM = null; pvSend(null); commit(); return;
  }
  if (PV) clearTimeout(PV.t);
  PV = { id, at: t, t: setTimeout(() => { PV = null; pvSend(null); paint(); }, PV_MS) };
  pvSend(pvNext(id, S.show)); paint();
}
Object.keys(PV_BTN).forEach(id => $(id).onclick = () => pvPress(id));
setInterval(() => {   // cuenta regresiva en la pre-visualización
  const tg = $('pvwTag'); if (!tg) return;
  let v = PV ? `👁 ${pvLabel(PV.id)} · toca el botón otra vez para enviarlo (${Math.max(0, Math.ceil((PV.at + PV_MS - Date.now()) / 1000))} s)` : '';
  if (!v && TD_REV && TT) { const b = TT!.blocks!.find(x => x.id === TD_REV!.id); v = b ? `👁 Revisión de tanda: ${TD_REV.i + 1} · ${tdName(b)} — no sale al aire. Para emitir, enciende la tanda.` : ''; }
  if (tg.dataset.v !== v) { tg.dataset.v = v; tg.innerHTML = TND_esc(v) + (v && !PV && TD_REV ? ' <button id="tdRevX">✕ Cerrar revisión</button>' : ''); }
  tg.classList.toggle('on', !!v);
}, 250);
document.querySelectorAll<ElementoUI>('[data-card]').forEach(b => b.onclick = () => {
  const [n, c, d] = b.dataset.card!.split(','); const t = S['team' + n];
  t[c] = Math.max(0, (t[c] || 0) + Number(d));
  if (Number(d) > 0) S.cardEv = { team: Number(n), type: c, id: Date.now() };   // aviso flotante en el overlay
  commit();
});
