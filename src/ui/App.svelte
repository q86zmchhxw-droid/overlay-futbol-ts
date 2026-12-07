<!-- Panel de control completo. Cada sección es un componente (src/ui/secciones/);
     las pestañas y su contenido se definen en datos.ts.
     Diseños (Sistema → Diseño del panel): Clásico, Consola, Táctil y Compacto. Todos usan las MISMAS secciones
     (siempre montadas, así la música, la tanda y el código del panel siguen funcionando); los diseños nuevos
     agregan su pantalla "en vivo" (src/ui/disenos/) y cambian la navegación. -->
<script lang="ts">
  import Cabecera from './componentes/Cabecera.svelte';
  import Pestanas from './componentes/Pestanas.svelte';
  import Seccion from './componentes/Seccion.svelte';
  import AvisoBloqueo from './componentes/AvisoBloqueo.svelte';
  import VistasPrevias from './componentes/VistasPrevias.svelte';
  import VivoConsola from './disenos/VivoConsola.svelte';
  import VivoTactil from './disenos/VivoTactil.svelte';
  import VivoCompacto from './disenos/VivoCompacto.svelte';
  import NavLateral from './disenos/NavLateral.svelte';
  import NavInferior from './disenos/NavInferior.svelte';
  import AyudaAtajos from './disenos/AyudaAtajos.svelte';
  import { tecla } from './disenos/atajos.svelte';
  import { PESTANAS } from './datos';
  import { ui, guardarUI, apariencia, aplicarTema, disenoActivo } from './estado.svelte';

  $effect(() => aplicarTema(apariencia.tema));
  const activo = $derived(disenoActivo());
  $effect(() => { document.documentElement.dataset.diseno = activo; });
  /** "Todos los controles del partido" (diseños nuevos): abierto o cerrado, se recuerda. */
  function alternarMas(e: Event): void { const o = (e.currentTarget as HTMLDetailsElement).open; if (!!ui.dzMas !== o) { ui.dzMas = o; guardarUI(); } }
</script>

<svelte:document onkeydown={e => { if (activo === 'compacto') tecla(e); }} />

<Cabecera />
<main class="dz-modo-{activo}">
  <div class="layout">
    {#if activo === 'compacto'}<NavLateral />{/if}
    <div class="colmain">
      <Pestanas />
      {#each PESTANAS as p (p.clave)}
        <div class="tabpanel" class:on={ui.tab === 'all' || ui.tab === p.clave} data-panel={p.clave} role="tabpanel">
          {#if p.clave === 'pre'}<AvisoBloqueo />{/if}
          {#if p.clave === 'live' && activo !== 'clasico'}
            <div class="wide dz-vivo">
              {#if activo === 'consola'}<VivoConsola />{:else if activo === 'tactil'}<VivoTactil />{:else}<VivoCompacto />{/if}
            </div>
            <details class="wide dz-mas" open={!!ui.dzMas} ontoggle={alternarMas}>
              <summary>🎛 Todos los controles del partido <span>(goleadores, tarjetas, penales, campeón, tamaño del marcador, tiempo agregado…)</span></summary>
              <div class="dz-masgrid">
                {#each p.secciones as s (s.clave)}
                  <Seccion clave={s.clave} titulo={s.titulo} clase={s.clase}><s.componente /></Seccion>
                {/each}
              </div>
            </details>
          {:else}
            {#each p.secciones as s (s.clave)}
              <Seccion clave={s.clave} titulo={s.titulo} clase={s.clase}><s.componente /></Seccion>
            {/each}
          {/if}
        </div>
      {/each}
    </div>
    <VistasPrevias />
  </div>
  {#if activo === 'tactil'}<NavInferior />{/if}
</main>
{#if activo === 'compacto'}<AyudaAtajos />{/if}
