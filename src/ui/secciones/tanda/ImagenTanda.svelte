<!-- Campo de imagen de la tanda: miniatura, subir, elegir de la Biblioteca (📚) y quitar.
     Las acciones las atiende el contenedor (por data-tdp y las clases .up / .bibpk / .rm). -->
<script lang="ts">
  import { seguir } from '../../panel/contexto.svelte';
  let { valor, ruta }: { valor: string | undefined; ruta: string } = $props();
  const src = $derived(seguir(c => BibliotecaRecursos.resolver(valor, c.L) as string) ?? '');   // (lib:id → la imagen de la Biblioteca)
</script>

<div class="imgf" data-tdp={ruta}><div class="th" style={src ? `background-image:url('${src}')` : ''}>{valor ? (src ? '' : '⚠ no está en la Biblioteca') : 'sin imagen'}</div><label class="up">📁 Subir<input type="file" accept="image/*"></label><button class="mini bibpk" title="Elegir de la Biblioteca">📚 Biblioteca</button>{#if valor}<button class="mini rm">Quitar</button>{/if}</div>
