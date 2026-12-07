<!-- Sección plegable del panel. El resumen (#sum-clave) lo escribe el código de cada sección. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ui, guardarUI } from '../estado.svelte';

  let { clave, titulo, clase = '', children }: { clave: string; titulo: string; clase?: string; children: Snippet } = $props();
  const abierta = $derived(ui.secs[clave] !== false);

  function alternar(): void { ui.secs[clave] = !abierta; guardarUI(); }
  function tecla(e: KeyboardEvent): void { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(); } }
</script>

<section class={clase} class:collapsed={!abierta} data-sec={clave}>
  <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
  <h2 class="sh" tabindex="0" role="button" aria-expanded={abierta} onclick={alternar} onkeydown={tecla}><span class="chev">{abierta ? '▾' : '▸'}</span><span class="stt">{titulo}</span><span class="sum" id="sum-{clave}"></span></h2>
  <div class="sbody">{@render children()}</div>
</section>
