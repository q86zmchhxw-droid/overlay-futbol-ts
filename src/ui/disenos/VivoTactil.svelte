<!-- Diseño Táctil (opción B): para el celular, una columna con botones grandes para el pulgar. -->
<script lang="ts">
  import { estado } from '../panel/contexto.svelte';
  import { gol, relojIniciarPausar } from '../panel/acciones';
  import { equipo, LADOS } from '../panel/util';
  import { tandaFoto, planCualquiera, perfil, perfilAlAire, encenderApagar } from '../panel/tanda.svelte';
  import TeclasAire from './TeclasAire.svelte';
  import { relojTexto, ahoraVivo } from './vivo.svelte';
  const S = $derived(estado());
  const reloj = $derived(relojTexto());
  const Tt = $derived(tandaFoto());
  const enc = $derived.by(() => { const p = planCualquiera(Tt, S, ahoraVivo()); return !!S?.tanda?.on && !p.ended; });
  const prof = $derived(S && enc ? perfilAlAire(S) : perfil());

  // deslizar para encender/apagar la tanda (evita lanzarla por un toque sin querer)
  let x = $state(0), arrastrando = $state(false);
  let riel: HTMLElement;
  function bajar(e: PointerEvent): void { arrastrando = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
  function mover(e: PointerEvent): void {
    if (!arrastrando) return;
    const r = riel.getBoundingClientRect(), max = r.width - 60;
    x = Math.max(0, Math.min(max, e.clientX - r.left - 30));
  }
  function soltar(): void {
    if (!arrastrando) return; arrastrando = false;
    const max = riel.getBoundingClientRect().width - 60;
    if (x >= max * 0.85) encenderApagar();
    x = 0;
  }
  function teclaRiel(e: KeyboardEvent): void { if (e.key === 'Enter') encenderApagar(); }
</script>

<div class="dz-tactil" data-vivo="tactil">
  <div class="dz-tmarc">
    {#each LADOS as n, i (n)}
      {#if i === 1}<div class="dz-treloj"><b>{reloj}</b><span>{S?.period || ''}</span></div>{/if}
      <div class="dz-teq"><div class="dz-nom">{S ? equipo(S, n).abbr || equipo(S, n).name : ''}</div><div class="dz-goles" data-dz="g{n}">{S ? equipo(S, n).score : 0}</div></div>
    {/each}
  </div>
  <div class="dz-dos">
    {#each LADOS as n (n)}<button class="dz-gol" data-dz="gol{n}" onclick={() => gol(n)}>¡GOL!<small>{S ? equipo(S, n).abbr : ''}</small></button>{/each}
  </div>
  <button class="dz-reloj-b {S?.clock.running ? 'warn' : 'go'}" data-dz="reloj" onclick={relojIniciarPausar}>{S?.clock.running ? '❚❚ Pausar reloj' : '▶ Iniciar reloj'}</button>
  <div class="dz-tit">Mostrar en pantalla</div>
  <TeclasAire clase="c2" ids={['tBug', 'tResult', 'tLu1', 'tLu2', 'tHalf', 'tIntro']} />
  <p class="dz-ayuda">1er toque = previo (amarillo) · 2º toque = al aire (verde) · al aire: un toque lo saca.</p>
  <div class="dz-desliza" class:on={enc} bind:this={riel}>
    <span class="dz-dtx">{enc ? `Desliza para apagar ${TND_PNAME[prof]}` : `Desliza para lanzar ${TND_PNAME[prof]}`}</span>
    <span class="dz-pomo" data-dz="desliza" role="slider" tabindex="0" aria-label={enc ? 'Desliza para apagar la tanda (o Enter)' : 'Desliza para lanzar la tanda (o Enter)'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} style:transform="translateX({x}px)" class:suelto={!arrastrando} onpointerdown={bajar} onpointermove={mover} onpointerup={soltar} onpointercancel={soltar} onkeydown={teclaRiel}>›</span>
  </div>
</div>
