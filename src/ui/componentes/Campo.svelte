<!-- Campo de texto unido a un dato del estado por su ruta (data-f="team1.name"). Se envía tecla a tecla. -->
<script lang="ts">
  import { estado, cambiar } from '../panel/contexto.svelte';
  import { leerRuta, escribirRuta } from '../panel/util';
  let { ruta, ...resto }: { ruta: string; [k: string]: unknown } = $props();
  const S = $derived(estado());
  const valor = $derived(S ? String(leerRuta(S, ruta) ?? '') : '');
</script>

<input type="text" data-f={ruta} {...resto} value={valor} oninput={e => { const v = e.currentTarget.value; cambiar(S => escribirRuta(S, ruta, v), false); }}>
