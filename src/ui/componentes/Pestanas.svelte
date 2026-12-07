<!-- Pestañas y barra con "Al aire", "Expandir todo" y "Contraer todo". -->
<script lang="ts">
  import { ui, guardarUI, disenoActivo } from '../estado.svelte';
  import { PESTANAS } from '../datos';

  function abrir(clave: string): void { ui.tab = clave; guardarUI(); window.scrollTo({ top: 0 }); }
  /** Secciones de la pestaña abierta (o todas, en la vista 'all'). */
  function clavesVisibles(): string[] {
    return PESTANAS.filter(p => ui.tab === 'all' || p.clave === ui.tab).flatMap(p => p.secciones.map(s => s.clave));
  }
  /** En los diseños nuevos, la pestaña del partido es su pantalla "en vivo". */
  const etiqueta = (clave: string, txt: string) => (clave === 'live' && disenoActivo() === 'consola' ? '🎛 Consola' : clave === 'live' && disenoActivo() !== 'clasico' ? '🔴 En vivo' : txt);
  function todas(abiertas: boolean): void { for (const k of clavesVisibles()) ui.secs[k] = abiertas; guardarUI(); }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
<nav class="tabs" role="tablist">
  {#each PESTANAS as p (p.clave)}
    <button role="tab" data-tab={p.clave} class:on={ui.tab === p.clave} aria-selected={ui.tab === p.clave} onclick={() => abrir(p.clave)}>{etiqueta(p.clave, p.etiqueta)}{#if p.aire}<span class="airdot" title={p.aire}></span>{/if}</button>
  {/each}
</nav>
<div class="uibar"><span class="onair" id="onair"></span><button id="expandAll" onclick={() => todas(true)}>▾ Expandir todo</button><button id="collapseAll" onclick={() => todas(false)}>▸ Contraer todo</button></div>
