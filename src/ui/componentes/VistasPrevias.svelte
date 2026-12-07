<!-- Columna derecha: vista previa en vivo (lo que está al aire) y pre-visualización.
     Ocultar una vista le quita la dirección al iframe, así no consume recursos. -->
<script lang="ts">
  import { ui, guardarUI, vistas } from '../estado.svelte';

  const oculta1 = $derived(ui.pv === false);
  const oculta2 = $derived(ui.pv2 === false);

  function alternar(k: 'pv' | 'pv2'): void { ui[k] = ui[k] === false; guardarUI(); }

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
    <div class="pvoff hint" id="pvOff">Vista previa oculta (ahorra recursos en este equipo).</div>
    <div class="pvgrip" data-grip="1" title="Arrastra para cambiar el tamaño" role="separator" aria-orientation="vertical" onpointerdown={e => arrastrar(e, 1)}>⋮</div>
  </div>
  <div class="pvbox pvw" id="pvBox2" class:off={oculta2} style:width={ancho(ui.pvw2)}>
    <div class="pvhead"><b><i class="pvdot pre"></i>Pre-visualización</b><button id="pvTg2" onclick={() => alternar('pv2')}>{oculta2 ? 'Mostrar' : 'Ocultar'}</button></div>
    <div class="preview" id="pv2"><iframe id="pvf2" title="pre-visualización" src={!oculta2 && vistas[2] ? vistas[2] : undefined}></iframe><div class="pvwtag" id="pvwTag"></div></div>
    <div class="pvoff hint" id="pvOff2">Pre-visualización oculta.</div>
    <div class="hint pvwhelp">Botones de <b>Mostrar en pantalla</b>: 1er toque = se ve aquí (botón amarillo). 2º toque antes de 10 s = sale al aire. Ocultar: un toque.</div>
    <div class="pvgrip" data-grip="2" title="Arrastra para cambiar el tamaño" role="separator" aria-orientation="vertical" onpointerdown={e => arrastrar(e, 2)}>⋮</div>
  </div>
</aside>
