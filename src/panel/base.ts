// @ts-nocheck — código heredado; se tipa por etapas (ver PLAN.md)
// Base del panel: utilidades, aviso de versión y avisos (toast).
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
const PRESETS = [
  ['ANFA Quillota', 'logos/quillota.png'],
  ['AFLP', 'logos/aflp.png'],
  ['ARFA V Región', 'logos/arfa.png']
];
const $ = id => document.getElementById(id);
if (typeof STATE_VERSION === 'undefined' || STATE_VERSION !== '20261206-01') {
  const w = document.createElement('div');
  w.style.cssText = 'position:sticky;top:0;z-index:20;background:#c0392b;color:#fff;font-weight:700;padding:10px 16px;text-align:center';
  w.textContent = '⚠ Versión antigua en caché. Recarga la página con Ctrl+F5 (o Cmd+Shift+R en Mac).';
  document.body.prepend(w);
}
const get = (o, p) => p.split('.').reduce((x, k) => x && x[k], o);
const set = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((x, k) => x[k], o)[last] = v; };

function toast(msg, good) {
  let t = $('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#c0392b;color:#fff;padding:10px 16px;border-radius:8px;font-weight:700;z-index:9;transition:opacity .3s;pointer-events:none'; document.body.appendChild(t); }
  t.style.background = good ? '#1f8f45' : '#c0392b';
  t.textContent = msg; t.style.opacity = 1; clearTimeout(t._h); t._h = setTimeout(() => t.style.opacity = 0, 2500);
}
function confirmClick(btn, action) {
  if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = btn.dataset.label; action(); return; }
  btn.dataset.label = btn.textContent; btn.dataset.armed = 1; btn.textContent = '¿Seguro? Clic de nuevo';
  setTimeout(() => { if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = btn.dataset.label; } }, 3000);
}
