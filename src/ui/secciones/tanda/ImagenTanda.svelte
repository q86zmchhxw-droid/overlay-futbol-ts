<!-- Campo de imagen de la tanda: miniatura, subir, elegir de la Biblioteca (📚) y quitar.
     Las acciones las atiende el contenedor (por data-tdp y las clases .up / .bibpk / .rm). -->
<script lang="ts">
  let { valor, ruta }: { valor: string | undefined; ruta: string } = $props();
</script>

<div class="imgf" data-tdp={ruta}><div class="th" style={valor ? `background-image:url('${valor}')` : ''}>{valor ? '' : 'sin imagen'}</div><label class="up">📁 Subir<input type="file" accept="image/*"></label><button class="mini bibpk" title="Elegir de la Biblioteca">📚 Biblioteca</button>{#if valor}<button class="mini rm">Quitar</button>{/if}</div>
