<!-- Columna derecha: vista previa en vivo (lo que está al aire) y pre-visualización.
     Ocultar una vista le quita la dirección al iframe, así no consume recursos. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { ui, guardarUI, vistas } from '../estado.svelte';
  import { panel } from '../panel/contexto.svelte';
  import { pre, etiqueta, ESPERA_MS } from '../panel/previsualizacion.svelte';
  import { EQUIPO_LIVIANO } from '../panel/motor-musica';

  // aviso sobre la pre-visualización: botón preparado (con cuenta regresiva) o revisión de un bloque de la tanda
  let ahora = $state(Date.now());
  onMount(() => { const t = setInterval(() => (ahora = Date.now()), 250); return () => clearInterval(t); });
  const aviso = $derived.by(() => {
    void ahora; const c = panel(); if (!c) return { txt: '', cerrar: false };
    if (pre.id) return { txt: `👁 ${etiqueta(c.S, pre.id)} · toca el botón otra vez para enviarlo (${Math.max(0, Math.ceil((pre.at + ESPERA_MS - Date.now()) / 1000))} s)`, cerrar: false };
    const r = c.revisionTanda(); return { txt: r || '', cerrar: !!r };
  });

  // En celulares y tablets parten ocultas (cada una es un overlay completo: videos, 3D…, y con la tanda al aire
  // el teléfono se quedaba sin memoria). Si las muestras, se recuerda.
  const oculta = (v: boolean | undefined) => v === false || (v === undefined && EQUIPO_LIVIANO);
  const oculta1 = $derived(oculta(ui.pv));
  const oculta2 = $derived(oculta(ui.pv2));

  function alternar(k: 'pv' | 'pv2'): void { ui[k] = oculta(ui[k]); guardarUI(); }

  /** Cambiar el ancho arrastrando la esquina izquierda (cada ventana por separado). */
  function arrastrar(e: PointerEvent, n: 1 | 2): void {
    const g = e.currentTarget as HTMLElement, caja = g.parentElement!, k = n === 1 ? 'pvw1' : 'pvw2';
    const x0 = e.clientX, w0 = caja.offsetWidth;
    g.setPointerCapture(e.pointerId); e.preventDefault();
    const mover = (ev: PointerEvent) => { ui[k] = Math.round(Math.min(Math.min(960, innerWidth * .6), Math.max(260, w0 + (x0 - ev.clientX)))); };
    const soltar = () => { g.removeEventListener('pointermove', mover); g.removeEventListener('pointerup', soltar); g.removeEventListener('pointercancel', soltar); guardarUI(); };
    g.addEventListener('pointermove', mover); g.addEventListener('pointerup', soltar); g.addEventListener('pointercancel', soltar);
  }
  const ancho = (w: number | undefined) => (w ? w + 'px' : null);
</script>

<aside class="colpv">
  <div class="pvbox" id="pvBox1" class:off={oculta1} style:width={ancho(ui.pvw1)}>
    <div class="pvhead"><b><i class="pvdot live"></i>Vista previa en vivo</b><button id="pvTg" onclick={() => alternar('pv')}>{oculta1 ? 'Mostrar' : 'Ocultar'}</button></div>
    <div class="preview" id="pv"><iframe id="pvf" title="preview" src={!oculta1 && vistas[1] ? vistas[1] : undefined}></iframe></div>
    <div class="pvoff hint" id="pvOff">Vista previa oculta (ahorra recursos en este equipo{EQUIPO_LIVIANO ? '; en el celular parte oculta para no agotar la memoria' : ''}).</div>
    <div class="pvgrip" data-grip="1" title="Arrastra para cambiar el tamaño" role="separator" aria-orientation="vertical" onpointerdown={e => arrastrar(e, 1)}>⋮</div>
  </div>
  <div class="pvbox pvw" id="pvBox2" class:off={oculta2} style:width={ancho(ui.pvw2)}>
    <div class="pvhead"><b><i class="pvdot pre"></i>Pre-visualización</b><button id="pvTg2" onclick={() => alternar('pv2')}>{oculta2 ? 'Mostrar' : 'Ocultar'}</button></div>
    <div class="preview" id="pv2"><iframe id="pvf2" title="pre-visualización" src={!oculta2 && vistas[2] ? vistas[2] : undefined}></iframe><div class="pvwtag" id="pvwTag" class:on={!!aviso.txt}>{aviso.txt}{#if aviso.cerrar} <button id="tdRevX">✕ Cerrar revisión</button>{/if}</div></div>
    <div class="pvoff hint" id="pvOff2">Pre-visualización oculta.</div>
    <div class="hint pvwhelp">Botones de <b>Mostrar en pantalla</b>: 1er toque = se ve aquí (botón amarillo). 2º toque antes de 10 s = sale al aire. Ocultar: un toque.</div>
    <div class="pvgrip" data-grip="2" title="Arrastra para cambiar el tamaño" role="separator" aria-orientation="vertical" onpointerdown={e => arrastrar(e, 2)}>⋮</div>
  </div>
</aside>
