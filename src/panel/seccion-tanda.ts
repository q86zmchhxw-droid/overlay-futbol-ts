// Tanda comercial: contenido y su envío a OBS (lo usan también la sincronización, el respaldo y las paletas),
// revisión de un bloque en la pre-visualización, y el redibujo general del panel (paint).
// La sección Tanda (perfiles, control, lista, editor, reparto del tiempo y General) está en src/ui/secciones/Tanda.svelte
// y su lógica en src/ui/panel/tanda.svelte.ts. Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// TT = contenido (bloques, textos, imágenes) → canal propio "/tanda".  S.tanda = encendido, modo, bloque e inicio → estado general.
let TT: Tanda | null = null, tdPubT = 0, tdWarn = false;
/** Perfil que se está viendo en el panel (lo elige la sección Tanda; queda guardado en este dispositivo). */
const tdProfActual = (): PerfilTanda => (['ini', 'ent', 'fin'].includes(UI.tdProf) ? UI.tdProf : 'ent');
const tdName = (b: BloqueTanda) => b.label || TND_TYPES[b.type].name;
function tdOnRemote(t: Tanda) { TT = TND_useProf(TND_fix(t), tdProfActual()); tdPaintAll(); }
/** Avisa a la sección Tanda (Svelte) que el contenido cambió. */
function tdPaintAll() { PVA_UI.avisarTanda(); }
function tdPublish(now_?: boolean) {   // contenido de la tanda → overlay (con pausa corta para no saturar al escribir)
  clearTimeout(tdPubT);
  const go = () => {
    if (!conn || !TT) return;
    const size = JSON.stringify(TT).length;
    if (size > 900000 && !tdWarn) { tdWarn = true; toast('⚠ La tanda pesa ' + Math.round(size / 1024) + ' KB: usa imágenes más livianas o quita algunas para que llegue bien a OBS.'); }
    if (size <= 900000) tdWarn = false;
    tdPubT = 0; conn.publishTanda(TT); saveLocal();
  };
  if (now_) go(); else { if (TT) { markDirty('tanda'); saveLocal(); } tdPubT = setTimeout(go, 350); }
  tdPaintAll();
}
// ── revisión: con la tanda APAGADA (o al aire otro perfil), tocar un bloque lo muestra solo en la Pre-visualización ──
let TD_REV: { i: number; id: string } | null = null;   // bloque en revisión
function tdReview(i: number) {
  const b = TT!.blocks![i]; if (!b) return;
  TD_REV = { i, id: b.id };
  const t = now(); PVW_TANDA = { on: true, mode: 'manual', cur: b.id, at: t, run: t, prof: tdProfActual() };
  pvwPush(); tdPaintAll();
}
function tdReviewEnd() { if (!TD_REV && !PVW_TANDA) return; TD_REV = null; PVW_TANDA = null; pvwPush(); tdPaintAll(); }
document.addEventListener('click', e => { if ((e.target as ElementoUI).id === 'tdRevX') tdReviewEnd(); });
function paint() {
  try { BibliotecaRecursos.sincronizarVideos(S); } catch (e) {}   // videos de la Biblioteca para la tanda
  try { lockPaint(); } catch (e) {}   // candado "Partido en curso"
  try { paintSummaries(); } catch (e) { console.error('resumen:', e); }
  PVA_UI.avisar();   // las secciones en Svelte se actualizan solas
}
