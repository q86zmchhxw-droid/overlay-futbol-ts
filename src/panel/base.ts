// Base del panel: utilidades, aviso de versión y avisos (toast).
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
const PRESETS = [
  ['ANFA Quillota', 'logos/quillota.png'],
  ['AFLP', 'logos/aflp.png'],
  ['ARFA V Región', 'logos/arfa.png']
];
/** Elemento de la página por id (existe en el HTML). Tipo amplio: campos, imágenes, videos e iframes. */
const $ = (id: string): ElementoUI => document.getElementById(id) as ElementoUI;
if (typeof STATE_VERSION === 'undefined' || STATE_VERSION !== '20261206-01') {
  const w = document.createElement('div');
  w.style.cssText = 'position:sticky;top:0;z-index:20;background:#c0392b;color:#fff;font-weight:700;padding:10px 16px;text-align:center';
  w.textContent = '⚠ Versión antigua en caché. Recarga la página con Ctrl+F5 (o Cmd+Shift+R en Mac).';
  document.body.prepend(w);
}
const get = (o, p) => p.split('.').reduce((x, k) => x && x[k], o);
const set = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((x, k) => x[k], o)[last] = v; };

function toast(msg: string, good?: boolean) {
  let t = $('toast');
  if (!t) { t = document.createElement('div') as unknown as ElementoUI; t.id = 'toast'; t.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#c0392b;color:#fff;padding:10px 16px;border-radius:8px;font-weight:700;z-index:9;transition:opacity .3s;pointer-events:none'; document.body.appendChild(t); }
  t.style.background = good ? '#1f8f45' : '#c0392b';
  t.textContent = msg; t.style.opacity = '1'; clearTimeout(t._h); t._h = setTimeout(() => t.style.opacity = '0', 2500);
}
function confirmClick(btn, action) {
  if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = btn.dataset.label; action(); return; }
  btn.dataset.label = btn.textContent; btn.dataset.armed = 1; btn.textContent = '¿Seguro? Clic de nuevo';
  setTimeout(() => { if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = btn.dataset.label; } }, 3000);
}

// ---- modo noche / día (solo el panel; se recuerda en este navegador) ----
function temaPaint(): void {
  const dia = document.documentElement.dataset.tema === 'dia', b = document.getElementById('temaBtn');
  if (b) { b.textContent = dia ? '☀️' : '🌙'; b.title = dia ? 'Modo día · cambiar a modo noche' : 'Modo noche · cambiar a modo día'; }
}
document.getElementById('temaBtn')!.onclick = () => {
  const dia = document.documentElement.dataset.tema !== 'dia';
  if (dia) document.documentElement.dataset.tema = 'dia'; else delete document.documentElement.dataset.tema;
  Almacen.guardar('tema', dia ? 'dia' : 'noche'); temaPaint();
};
temaPaint();
