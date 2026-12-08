<!-- Aviso: un dispositivo que este panel no conoce cambió la sala (src/ui/panel/intrusos.svelte.ts). -->
<script lang="ts">
  import { intrusos, esMio, cerrarAlerta, nombreDispositivo } from '../panel/intrusos.svelte';
  import { moverSala } from '../panel/sala';
  const hora = (t: number) => new Date(t).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  function noEsMio(): void { cerrarAlerta(); moverSala(); }
</script>

{#if intrusos.alerta}
  {@const a = intrusos.alerta}
  <div class="intruso" role="alert" id="avisoIntruso">
    <span>⚠ Otro dispositivo (<b>{nombreDispositivo(a.dev)}</b>) cambió {a.tema} a las {hora(a.at)}. ¿Es tuyo?</span>
    <button id="intrusoSi" onclick={esMio}>Sí, es mío</button>
    <button id="intrusoNo" class="warn" onclick={noEsMio}>No: mover a sala nueva</button>
    <button class="dsx" aria-label="Cerrar" onclick={cerrarAlerta}>✕</button>
  </div>
{/if}
