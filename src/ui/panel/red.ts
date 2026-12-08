// Servidores: públicos, privado (EMQX) o ambos. Se elige en Sistema → Conexión con OBS y se guarda en este navegador
// (src/comun/constantes.ts lo lee al cargar: RED, CREDENCIALES_PRIVADO). El link de OBS lo lleva (Sala y links).
export interface Credencial { u: string; p: string }
function leer(k: string): Credencial | null {
  try { const c = JSON.parse(localStorage.getItem(k) || 'null'); return c && typeof c.u === 'string' && c.u ? { u: c.u, p: String(c.p || '') } : null; } catch { return null; }
}
/** Usuario y clave que el link de OBS lleva para el servidor privado. */
export const credencialesObs = (): Credencial | null => leer('pva2_priv_obs');
export const credencialesPanel = (): Credencial | null => leer('pva2_priv_panel');
/** Guarda la elección y recarga el panel sin ?red= en la dirección (manda lo guardado). */
export function aplicarRed(red: Red, panelCred: Credencial | null, obsCred: Credencial | null): void {
  try {
    localStorage.setItem('pva2_red', red);
    for (const [k, c] of [['pva2_priv_panel', panelCred], ['pva2_priv_obs', obsCred]] as const)
      if (c && c.u) localStorage.setItem(k, JSON.stringify(c)); else localStorage.removeItem(k);
  } catch { /* sin acceso: queda como estaba */ }
  const q = new URLSearchParams(location.search); q.delete('red');
  location.href = location.pathname + '?' + q.toString();
}
