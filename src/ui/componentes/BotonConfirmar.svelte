<!-- Botón con confirmación: el 1er clic pide "¿Seguro? Clic de nuevo" (3 s); el 2º ejecuta. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  let { accion, children, detener = false, ...resto }: { accion: () => void; children: Snippet; detener?: boolean; [k: string]: unknown } = $props();
  let armado = $state(false);
  let t: ReturnType<typeof setTimeout> | undefined;
  function clic(e: MouseEvent): void {
    if (detener) e.stopPropagation();   // dentro de algo que también responde al clic
    if (armado) { armado = false; clearTimeout(t); accion(); return; }
    armado = true; t = setTimeout(() => (armado = false), 3000);
  }
</script>

<button {...resto} data-armed={armado ? 1 : undefined} onclick={clic}>{#if armado}¿Seguro? Clic de nuevo{:else}{@render children()}{/if}</button>
