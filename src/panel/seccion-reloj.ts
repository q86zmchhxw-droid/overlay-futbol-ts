// @ts-nocheck — código heredado; se tipa por etapas (ver PLAN.md)
// Cronómetro y bloqueo "Partido en curso" (se activa al iniciar el reloj).
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- cronómetro ----
const now = () => Date.now() - clockSkew;
function startStop() {
  const c = S.clock;
  if (c.running) { c.baseMs = clockMs(c); c.running = false; } else { c.startedAt = now(); c.running = true; }
  // al iniciar el reloj se bloquea la configuración del partido (se puede desbloquear con el candado)
  if (c.running && !lockOn() && !NOLOCK) { lockSet(true, '🔒 Partido en curso: Pre-partido bloqueado para evitar cambios por error'); return; }
  commit();
}
// ---- bloqueo "Partido en curso" ----
// Con el bloqueo puesto, la configuración del partido (equipos, formaciones, holograma, textos, logos, colores)
// no cambia: Pre-partido queda deshabilitado y, por seguridad, cualquier cambio que igual se intente se deshace.
var NOLOCK = new URLSearchParams(location.search).has('nolock');   // solo para pruebas antiguas: no bloquea al iniciar el reloj
var LOCK_PERMISO = false, CFG_OK, CFG_SNAP;   // var: se usan antes de llegar aquí (el estado se publica al cargar)
function lockOn() { return !!(S.lock && S.lock.on); }
/** Toma la configuración actual como la vigente (después de un cambio aceptado o de recibir datos de otro equipo). */
function lockSync() { CFG_OK = Store.firma(S); CFG_SNAP = structuredClone(S); }
/** Antes de enviar el estado: si cambió la configuración con el bloqueo puesto, se deshace. */
function lockGuard() {
  if (CFG_OK === undefined) lockSync();
  if (Store.firma(S) !== CFG_OK && lockOn() && !LOCK_PERMISO) {
    Store.restaurarConfig(S, CFG_SNAP);
    toast('🔒 Partido en curso: la configuración está bloqueada. Toca el candado para cambiarla.');
  }
  lockSync();
}
function lockSet(on, msg) {
  S.lock = { on: !!on, at: Date.now() };
  LOCK_PERMISO = true; try { commit(); } finally { LOCK_PERMISO = false; }
  if (msg) toast(msg, true);
}
function lockAsk() {
  if (!lockOn()) return lockSet(true, '🔒 Configuración del partido bloqueada');
  if (confirm('¿Desbloquear la configuración del partido?\n\nPodrás cambiar equipos, formaciones, holograma, textos, logos y colores durante el partido. Vuelve a bloquear con el candado cuando termines.')) lockSet(false, '🔓 Pre-partido editable');
}
function lockPaint() {
  const on = lockOn();
  document.body.classList.toggle('locked', on);
  const b = $('lockBtn'), t = on ? '🔒 Partido en curso' : '🔓 Pre-partido editable';
  if (b && b.textContent !== t) b.textContent = t;
}
$('lockBtn').onclick = lockAsk;
$('lockOpen').onclick = lockAsk;
$('startStop').onclick = startStop;
$('resetClk').onclick = e => confirmClick(e.currentTarget, () => { S.clock = { running: false, startedAt: 0, baseMs: 0 }; commit(); });
document.querySelectorAll('[data-adj]').forEach(b => b.onclick = () => {
  const c = S.clock; c.baseMs = Math.max(0, clockMs(c) + Number(b.dataset.adj) * 1000); c.startedAt = now(); commit();
});
$('setBtn').onclick = () => {
  const m = $('setTime').value.trim().match(/^(\d{1,3})(?::(\d{1,2}))?$/);
  if (!m) return toast('Escribe el tiempo como mm:ss, por ejemplo 40:00');
  S.clock.baseMs = (Number(m[1]) * 60 + Number(m[2] || 0)) * 1000; S.clock.startedAt = now(); $('setTime').value = ''; commit();
};
document.querySelectorAll('[data-per]').forEach(b => b.onclick = () => { S.period = b.dataset.per; commit(); });
$('period').oninput = e => { S.period = e.target.value; publish(); };
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && !['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(document.activeElement.tagName)) { e.preventDefault(); startStop(); }
});
setInterval(() => { $('clk').textContent = fmtClock(clockMs(S.clock)); paintClockSummary(); }, 200);
