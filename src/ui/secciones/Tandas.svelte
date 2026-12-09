<!-- Pestaña Tanda: una fila por partido con SU tanda (la del DEFAULT primero). No se crean ni se borran aquí: nacen
     y se van con su partido (Pre-partido). Una fila abierta a la vez; solo la del partido activo sale al aire.
     Arriba, la fila Global: lo que usan todas las tandas. El contenido de la tanda está en Tanda.svelte. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { estado, panel } from '../panel/contexto.svelte';
  import { ui, guardarUI } from '../estado.svelte';
  import { iniciarSeguimiento } from '../panel/tanda.svelte';
  import Seccion from '../componentes/Seccion.svelte';
  import FilaPlegable from '../componentes/FilaPlegable.svelte';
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
</script>

<section class="wide ptsec" data-sec="tandas">
  <FilaPlegable abierta={abierta === 'global'} clase="tdglobal" fila={{ 'data-tdfila': 'global' }} cab={{ 'data-tdabrir': 'global' }} alternar={() => abrir(abierta === 'global' ? '' : 'global')}>
    {#snippet cabecera()}<span class="ptnom">🌐 Global · imágenes, videos y datos para todas las tandas</span>{/snippet}
    <TandaGlobal />
  </FilaPlegable>
  {#each S?.partidos ?? [] as p, i (p.id)}
    {@const activa = p.id === S!.partidoActivo}
    {@const es = abierta === p.id}
    <FilaPlegable abierta={es} activo={activa} fila={{ 'data-tdfila': i }} cab={{ 'data-tdabrir': i }} alternar={() => abrir(es ? '' : p.id)}>
      {#snippet cabecera()}<span class="ptnom">📺 Tanda · {#if p.def}<span class="ptdef">DEFAULT</span> {/if}{nombrePartido(datosDe(S!, p.id)!)}</span>
        {#if activa}<span class="ptbadge">● Activa</span>{:else}<span class="ptbadge off">sin activar</span>{/if}{/snippet}
      <Seccion clave="tanda" titulo="Tanda comercial" clase="wide"><Tanda /></Seccion>
    </FilaPlegable>
  {/each}
  <div class="hint">Cada partido tiene su tanda (se crea y se borra con el partido, en Pre-partido; un partido nuevo parte con una copia de la tanda DEFAULT). Solo la tanda del partido activo sale al aire; las demás se pueden preparar y revisar en la Pre-visualización.</div>
</section>
