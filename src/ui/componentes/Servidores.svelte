<!-- Servidores: públicos y/o privado (EMQX con usuario y clave). Se aplica recargando el panel (src/ui/panel/red.ts). -->
<script lang="ts">
  import { aplicarRed, credencialesPanel, credencialesObs } from '../panel/red';
  import { confirmar } from '../panel/confirmacion.svelte';
  const cp = credencialesPanel(), co = credencialesObs();
  let pub = $state(RED !== 'privado'), priv = $state(RED !== 'publico');
  let usu = $state(cp?.u ?? 'panel'), clave = $state(cp?.p ?? ''), usuObs = $state(co?.u ?? 'obs'), claveObs = $state(co?.p ?? '');
  const red = $derived<Red | null>(pub && priv ? 'ambos' : priv ? 'privado' : pub ? 'publico' : null);
  const faltaClave = $derived(priv && (!usu.trim() || !clave || !usuObs.trim() || !claveObs));
  const cambio = $derived(red !== RED || (priv && (usu !== (cp?.u ?? '') || clave !== (cp?.p ?? '') || usuObs !== (co?.u ?? '') || claveObs !== (co?.p ?? ''))));
  async function aplicar(): Promise<void> {
    if (!red || faltaClave) return;
    if (!await confirmar('¿Cambiar los servidores?\n\nEl panel se recargará. Después copia de nuevo el link del overlay (Sistema → Sala y links) y pégalo en OBS: el link lleva los servidores elegidos. Mejor hacerlo fuera de un partido.', { si: 'Aplicar' })) return;
    aplicarRed(red, priv ? { u: usu.trim(), p: clave } : null, priv ? { u: usuObs.trim(), p: claveObs } : null);
  }
</script>

<div class="srvsel" id="cxRed">
  <b>Servidores en uso</b>
  <label class="chk"><input type="checkbox" id="redPub" bind:checked={pub}> Públicos <span class="hint">(gratis y abiertos: cualquiera que sepa la sala puede escuchar o escribir)</span></label>
  <label class="chk"><input type="checkbox" id="redPriv" bind:checked={priv}> Privado <span class="hint">(EMQX: pide usuario y clave)</span></label>
  {#if priv}
    <div class="srvcred">
      <label>Usuario del panel<input id="privUsu" autocomplete="username" bind:value={usu}></label>
      <label>Clave del panel<input id="privClave" type="password" autocomplete="current-password" bind:value={clave}></label>
      <label>Usuario de OBS<input id="obsUsu" autocomplete="off" bind:value={usuObs}></label>
      <label>Clave de OBS<input id="obsClave" type="password" autocomplete="new-password" bind:value={claveObs}></label>
    </div>
    <div class="hint">Las claves quedan guardadas solo en este navegador. La de OBS va dentro del link del overlay.</div>
  {/if}
  {#if !red}<div class="hint warnbox">Elige al menos uno.</div>{:else if faltaClave}<div class="hint warnbox">Completa usuario y clave del panel y de OBS.</div>{/if}
  <button id="redAplicar" disabled={!red || faltaClave || !cambio} onclick={aplicar}>Aplicar (recarga el panel)</button>
</div>
