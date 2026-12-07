<!-- Diseño Compacto: menú lateral con el número de cada pestaña y la lista de atajos. -->
<script lang="ts">
  import { ui, irA } from '../estado.svelte';
  import { NAV } from './navegacion';
  import { atajos } from './atajos.svelte';
</script>

<nav class="dz-lateral" aria-label="Secciones del panel">
  {#each NAV as it (it.tab)}
    <button class:on={ui.tab === it.tab} data-nav={it.tab} aria-current={ui.tab === it.tab ? 'page' : undefined} onclick={() => irA(it.tab)}>{it.txt}<kbd class="dz-kbd">{it.n}</kbd></button>
  {/each}
  <div class="dz-atajos">
    <b>Atajos</b>
    <span>G / H · gol local / visita</span>
    <span>Espacio · reloj</span>
    <span>M R E P F O · gráficos (2 veces = al aire)</span>
    <span>Enter · tomar · Esc Esc · sacar todo</span>
    <span>T · tanda · B · hablar</span>
    <button class="dz-mini" onclick={() => (atajos.ayuda = true)}>? Ver todos</button>
  </div>
</nav>
