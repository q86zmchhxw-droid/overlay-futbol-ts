<!-- Música en pequeño: tema, avance, reproducir/detener y "bajar para hablar". -->
<script lang="ts">
  import { estado } from '../panel/contexto.svelte';
  import { musicaReproducirDetener, musicaHablar } from '../panel/acciones';
  import { ahoraVivo } from './vivo.svelte';
  let { atajo = false, fila = false }: { atajo?: boolean; fila?: boolean } = $props();
  const S = $derived(estado());
  const t = $derived(ahoraVivo());
  const P = $derived(S?.music ? musPos(S.music, t) : null);
  const sonando = $derived(!!(S?.music?.on && P && !P.ended));
  const nombreTema = $derived(S?.music ? musTrack(S.music.track).name : '—');
  const avance = $derived(P && P.t.dur ? Math.min(100, P.p / P.t.dur * 100) : 0);
</script>

<div class="dz-musica" class:fila>
  <div class="dz-mn"><b>{sonando ? '🔊' : '🔈'} {nombreTema}</b>{#if P}<span>{fmtClock(P.p * 1000)} / {fmtClock(P.t.dur * 1000)}</span>{/if}</div>
  <div class="dz-barra" role="progressbar" aria-label="Avance del tema" aria-valuenow={Math.round(avance)} aria-valuemin={0} aria-valuemax={100}><i style:width="{sonando ? avance : 0}%"></i></div>
  <div class="dz-mb">
    <button class={sonando ? 'warn' : 'go'} data-dz="musica" onclick={musicaReproducirDetener}>{sonando ? '■ Detener' : '▶ Reproducir'}</button>
    <button class="dz-hablar" class:on={!!S?.music?.duck} data-dz="hablar" onclick={musicaHablar}>🎙 Hablar{#if atajo}<kbd class="dz-kbd">B</kbd>{/if}</button>
  </div>
</div>
