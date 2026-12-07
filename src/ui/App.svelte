<!-- Panel de control completo. Cada sección es un componente (src/ui/secciones/);
     las pestañas y su contenido se definen en datos.ts. -->
<script lang="ts">
  import Cabecera from './componentes/Cabecera.svelte';
  import Pestanas from './componentes/Pestanas.svelte';
  import Seccion from './componentes/Seccion.svelte';
  import AvisoBloqueo from './componentes/AvisoBloqueo.svelte';
  import VistasPrevias from './componentes/VistasPrevias.svelte';
  import { PESTANAS } from './datos';
  import { ui, apariencia, aplicarTema } from './estado.svelte';

  $effect(() => aplicarTema(apariencia.tema));
</script>

<Cabecera />
<main>
  <div class="layout">
    <div class="colmain">
      <Pestanas />
      {#each PESTANAS as p (p.clave)}
        <div class="tabpanel" class:on={ui.tab === 'all' || ui.tab === p.clave} data-panel={p.clave} role="tabpanel">
          {#if p.clave === 'pre'}<AvisoBloqueo />{/if}
          {#each p.secciones as s (s.clave)}
            <Seccion clave={s.clave} titulo={s.titulo} clase={s.clase}><s.componente /></Seccion>
          {/each}
        </div>
      {/each}
    </div>
    <VistasPrevias />
  </div>
</main>
