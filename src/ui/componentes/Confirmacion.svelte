<!-- Ventana de confirmación del panel (ver src/ui/panel/confirmacion.svelte.ts). -->
<script lang="ts">
  import { dialogo, responder } from '../panel/confirmacion.svelte';
  let si = $state<HTMLButtonElement>();
  $effect(() => { if (dialogo.p) setTimeout(() => si?.focus(), 0); });
  function tecla(e: KeyboardEvent): void { if (dialogo.p && e.key === 'Escape') { e.preventDefault(); responder(false); } }
</script>

<svelte:document onkeydown={tecla} />
{#if dialogo.p}
  <div class="dlgvelo" role="presentation" onclick={() => responder(false)}>
    <div class="dlgbox" role="alertdialog" aria-modal="true" aria-labelledby="dlgTxt" tabindex="-1" onclick={e => e.stopPropagation()} onkeydown={() => {}}>
      <p id="dlgTxt">{dialogo.p.texto}</p>
      <div class="dlgbtns">
        <button id="dlgNo" onclick={() => responder(false)}>{dialogo.p.no}</button>
        <button id="dlgSi" class={dialogo.p.peligro ? 'warn' : 'go'} bind:this={si} onclick={() => responder(true)}>{dialogo.p.si}</button>
      </div>
    </div>
  </div>
{/if}
