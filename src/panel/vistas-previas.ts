// Mostrar en pantalla con pre-visualización (primer toque) y al aire (segundo toque).
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- Mostrar en pantalla con pre-visualización ----
// 1er toque: el cambio se ve solo en la ventana "Pre-visualización" y el botón queda amarillo (no sale al aire).
// 2º toque antes de 10 s: sale al aire. Si no se vuelve a tocar, se cancela solo.
// (botones, 1er/2º toque y aviso con cuenta regresiva: src/ui/panel/previsualizacion.svelte.ts)
// Aquí queda el canal hacia la ventana de pre-visualización (también lo usa la revisión de bloques de la tanda).
let PVW_SHOW: Record<string, unknown> | null = null, PVW_TANDA: TandaAlAire | null = null;   // lo que la pre-visualización muestra además de lo que está al aire
function pvSend(show: Partial<EnPantalla> | null) {
  PVW_SHOW = null;
  if (show) { PVW_SHOW = {}; for (const [k, val] of Object.entries(show)) if (val !== S.show[k as keyof EnPantalla]) PVW_SHOW![k] = val; }
  pvwPush();
}
function pvwPush() {
  const w = $('pvf2').contentWindow; if (!w) return;
  try { w.postMessage({ type: 'pvw', show: PVW_SHOW, tanda: PVW_TANDA }, '*'); } catch (e) {}
}
$('pvf2').addEventListener('load', () => setTimeout(pvwPush, 1500));   // si la pre-visualización se recarga, recupera lo que estaba mostrando
