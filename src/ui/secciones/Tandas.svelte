<!-- Pestaña Tanda: una fila por partido con SU tanda (la del DEFAULT primero). No se crean ni se borran aquí: nacen
     y se van con su partido (Pre-partido). Una fila abierta a la vez; solo la del partido activo sale al aire.
     Arriba, la fila Global: lo que usan todas las tandas. El contenido de la tanda está en Tanda.svelte. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { estado, panel } from '../panel/contexto.svelte';
  import { ui, guardarUI } from '../estado.svelte';
  import { iniciarSeguimiento } from '../panel/tanda.svelte';
  import Seccion from '../componentes/Seccion.svelte';
  import Tanda from './Tanda.svelte';
  import TandaGlobal from './tanda/TandaGlobal.svelte';
  onMount(iniciarSeguimiento);   // (sigue la tanda al aire aunque no haya ninguna fila abierta)
  const S = $derived(estado());
  /** Fila abierta: 'global', el id de un partido, o '' (ninguna). La primera vez, la tanda del partido activo. */
  const abierta = $derived(ui.tdPartido === undefined ? S?.partidoActivo ?? '' : (ui.tdPartido as string) || '');
  function abrir(k: string): void {
    ui.tdPartido = k; guardarUI();
    if (k && k !== 'global') panel()?.elegirTanda(k);
  }
  const tecla = (e: KeyboardEvent, k: string) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(k); } };
</script>

{#snippet cabecera(k: string, abiertaK: boolean)}
  <span class="chev">{abiertaK ? '▾' : '▸'}</span>{#if k === 'global'}<span class="ptnom">🌐 Global · imágenes, videos y datos para todas las tandas</span>{/if}
{/snippet}

<section class="wide ptsec" data-sec="tandas">
  <div class="ptfila tdglobal" class:abierta={abierta === 'global'} data-tdfila="global">
    <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
    <h2 class="pthead" tabindex="0" role="button" aria-expanded={abierta === 'global'} data-tdabrir="global" onclick={() => abrir(abierta === 'global' ? '' : 'global')} onkeydown={e => tecla(e, abierta === 'global' ? '' : 'global')}>{@render cabecera('global', abierta === 'global')}</h2>
    {#if abierta === 'global'}<div class="ptbody"><TandaGlobal /></div>{/if}
  </div>
  {#each S?.partidos ?? [] as p, i (p.id)}
    {@const d = datosDe(S!, p.id)!}
    {@const activa = p.id === S!.partidoActivo}
    {@const es = abierta === p.id}
    <div class="ptfila" class:activo={activa} class:abierta={es} data-tdfila={i}>
      <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
      <h2 class="pthead" tabindex="0" role="button" aria-expanded={es} data-tdabrir={i} onclick={() => abrir(es ? '' : p.id)} onkeydown={e => tecla(e, es ? '' : p.id)}>
        {@render cabecera(p.id, es)}<span class="ptnom">📺 Tanda · {#if p.def}<span class="ptdef">DEFAULT</span> {/if}{nombrePartido(d)}</span>
        {#if activa}<span class="ptbadge">● Activa</span>{:else}<span class="ptbadge off">sin activar</span>{/if}
      </h2>
      {#if es}<div class="ptbody"><Seccion clave="tanda" titulo="Tanda comercial" clase="wide"><Tanda /></Seccion></div>{/if}
    </div>
  {/each}
  <div class="hint">Cada partido tiene su tanda (se crea y se borra con el partido, en Pre-partido; un partido nuevo parte con una copia de la tanda DEFAULT). Solo la tanda del partido activo sale al aire; las demás se pueden preparar y revisar en la Pre-visualización.</div>
</section>
