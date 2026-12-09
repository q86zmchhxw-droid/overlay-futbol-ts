<!-- Fila plegable (Partidos, Tandas): cabecera que abre/cierra con clic, Enter o Espacio, y el cuerpo solo si está abierta.
     `fila` y `cab` llevan los atributos data-* de cada lista (los usan las pruebas). -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  let { abierta, activo = false, clase = '', fila, cab, alternar, cabecera, children }: {
    abierta: boolean; activo?: boolean; clase?: string; fila: Record<string, unknown>; cab: Record<string, unknown>;
    alternar: () => void; cabecera: Snippet; children: Snippet;
  } = $props();
</script>

<div class="ptfila {clase}" class:activo class:abierta {...fila}>
  <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
  <h2 class="pthead" tabindex="0" role="button" aria-expanded={abierta} {...cab} onclick={alternar}
    onkeydown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(); } }}>
    <span class="chev">{abierta ? '▾' : '▸'}</span>{@render cabecera()}
  </h2>
  {#if abierta}<div class="ptbody">{@render children()}</div>{/if}
</div>
