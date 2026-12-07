<!-- Botón "Deshacer" de la última acción en vivo (10 s). -->
<script lang="ts">
  import { deshacer, deshacerUltima, olvidar } from '../panel/deshacer.svelte';
</script>

{#if deshacer.txt}
  <div class="deshacer" role="status">
    <span>{deshacer.txt}</span>
    <button id="btnDeshacer" class="yel" onclick={deshacerUltima}>↶ Deshacer ({deshacer.quedan} s)</button>
    <button class="dsx" aria-label="Cerrar" onclick={olvidar}>✕</button>
  </div>
{/if}
