// Servidores: públicos, privado (EMQX) o ambos. Se elige en Sistema → Conexión con OBS y se guarda en este navegador
// (src/comun/constantes.ts lo lee al cargar: RED, CREDENCIALES_PRIVADO). El link de OBS lo lleva (Sala y links).
export interface Credencial { u: string; p: string }
/** Usuario y clave que el link de OBS lleva para el servidor privado. */
export const credencialesObs = (): Credencial | null => Almacen.credencial('priv_obs');
export const credencialesPanel = (): Credencial | null => Almacen.credencial('priv_panel');
/** Guarda la elección y recarga el panel sin ?red= en la dirección (manda lo guardado). */
export function aplicarRed(red: Red, panelCred: Credencial | null, obsCred: Credencial | null): void {
  Almacen.guardar('red', red);   // (sin acceso: queda como estaba)
  for (const [k, c] of [['priv_panel', panelCred], ['priv_obs', obsCred]] as const)
    if (c && c.u) Almacen.guardar(k, c); else Almacen.borrar(k);
  const q = new URLSearchParams(location.search); q.delete('red');
  location.href = location.pathname + '?' + q.toString();
}
