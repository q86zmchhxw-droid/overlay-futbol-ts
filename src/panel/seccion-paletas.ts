// @ts-nocheck — código heredado; se tipa por etapas (ver PLAN.md)
// Paletas de colores (lógica en comun/paletas.ts).
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- paletas de colores: ARFA (la original) + 20 más + las que guarde el usuario ----
// (las paletas incluidas y la lógica para aplicarlas están en comun/paletas.ts: clase Paletas)
const palAll = () => Paletas.todas(S);
const palIsCur = p => Paletas.esActual(S, p);
function applyPalette(p) {
  if (Paletas.aplicar(S, TT, p)) tdPublish();   // la tanda también cambia (colores generales y de bloque)
  commit();
}
function paintPalettes() {
  const g = $('palGrid'); if (!g) return;
  const all = palAll(), key = JSON.stringify([all, S.colors]);
  if (g.dataset.k === key) return; g.dataset.k = key;
  g.innerHTML = all.map((p, i) => `<button class="pal${palIsCur(p) ? ' on' : ''}" data-pal="${i}" title="Usar la paleta ${TND_esc(p.n)}"><div class="sw"><i style="background:${p.main}"></i><i style="background:${p.dark}"></i><i style="background:${p.accent}"></i></div>${TND_esc(p.n)}${p.pre ? '' : '<small>propia</small>'}${p.pre ? '' : `<span class="x" data-paldel="${i}" role="button" title="Borrar paleta">✕</span>`}</button>`).join('');
  g._all = all;
  const cur = all.find(palIsCur); const sm = $('sum-colores'); if (sm) sm.textContent = cur ? 'Paleta: ' + cur.n : 'Colores personalizados';
}
$('palGrid').addEventListener('click', e => {
  const g = $('palGrid'), d = e.target.closest('[data-paldel]');
  if (d) { e.stopPropagation(); const p = g._all[+d.dataset.paldel]; Paletas.borrar(S, p.n); commit(); return; }
  const b = e.target.closest('[data-pal]'); if (!b) return;
  const p = g._all[+b.dataset.pal]; if (p && !palIsCur(p)) applyPalette(p);
});
$('palSave').onclick = () => {
  const r = Paletas.guardarActual(S, $('palName').value);
  if (!r.ok) { if (!$('palName').value.trim()) $('palName').focus(); return toast(r.msg); }
  $('palName').value = ''; commit(); toast('Paleta guardada: ' + r.n, true);
};
paintLogoGal(); paintPalettes();
