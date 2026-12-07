<!-- Lista completa de atajos (tecla ?). -->
<script lang="ts">
  import { atajos } from './atajos.svelte';
  const LISTA = [
    ['G / H', '¡GOL! local / visita'], ['Espacio', 'Iniciar / pausar el reloj'],
    ['M', 'Marcador'], ['I', 'Presentación'], ['R', 'Resultado'], ['E', 'Entretiempo'], ['P', 'Penales'],
    ['F / ⇧F', 'Formación local / visita'], ['O / ⇧O', 'Holograma local / visita'],
    ['Enter', 'TOMAR: manda al aire lo que está en previo'], ['Esc Esc', 'Sacar todo del aire (queda el marcador)'],
    ['T', 'Encender / apagar la tanda'], ['B', 'Bajar la música para hablar'], ['1 … 6', 'Cambiar de pestaña'], ['?', 'Mostrar / ocultar esta ayuda'],
  ];
</script>

{#if atajos.ayuda}
  <div class="dz-velo" role="presentation" onclick={() => (atajos.ayuda = false)}>
    <div class="dz-ayudabox" role="dialog" aria-label="Atajos de teclado" tabindex="-1" onclick={e => e.stopPropagation()} onkeydown={() => {}}>
      <h3>Atajos de teclado</h3>
      <p>Los gráficos funcionan igual que los botones: 1ª vez = previo (amarillo), 2ª vez = al aire. No actúan mientras escribes en un campo.</p>
      <dl>{#each LISTA as [k, v] (k)}<dt><kbd class="dz-kbd">{k}</kbd></dt><dd>{v}</dd>{/each}</dl>
      <button class="go" onclick={() => (atajos.ayuda = false)}>Cerrar</button>
    </div>
  </div>
{/if}
