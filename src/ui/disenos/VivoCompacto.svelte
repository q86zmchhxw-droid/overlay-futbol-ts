<!-- Diseño Compacto (opción C): todo a la vista, denso, con atajos de teclado (ver Atajos.svelte). -->
<script lang="ts">
  import { estado } from '../panel/contexto.svelte';
  import { alAire } from '../panel/previsualizacion.svelte';
  import { gol, sumar, relojIniciarPausar, TECLAS } from '../panel/acciones';
  import { equipo, LADOS } from '../panel/util';
  import { vistaConexion } from '../panel/conexion.svelte';
  import { irA } from '../estado.svelte';
  import TeclasAire from './TeclasAire.svelte';
  import TandaMini from './TandaMini.svelte';
  import MusicaMini from './MusicaMini.svelte';
  import { relojTexto } from './vivo.svelte';
  const S = $derived(estado());
  const reloj = $derived(relojTexto());
  const cx = $derived(vistaConexion());
  const goles = $derived.by(() => {
    if (!S) return [];
    return LADOS.flatMap(n => (equipo(S, n).goals || []).map(g => ({ min: parseInt(String(g.min ?? 0), 10) || 0, txt: (g.name || 'sin nombre') + ' (' + equipo(S, n).abbr + ')' }))).sort((a, b) => a.min - b.min);
  });
  const alAireTxt = $derived(S ? TECLAS.filter(t => alAire(S, t.id)).map(t => t.txt.replace('🏆 ', '') + (t.equipo ? ' ' + equipo(S, t.equipo).abbr : '')).join(' · ') || 'nada' : '—');
</script>

<div class="dz-compacto" data-vivo="compacto">
  <section class="dz-cc dz-span2">
    <div class="dz-cmarc">
      <div class="dz-nom">{S ? equipo(S, 1).name : ''}</div>
      <div class="dz-goles" data-dz="g1">{S ? equipo(S, 1).score : 0}</div>
      <div class="dz-pm"><button onclick={() => gol(1)} title="¡GOL! local (G)" data-dz="gol1">+</button><button onclick={() => sumar(1, -1)} title="Quitar gol local" data-dz="menos1">−</button></div>
      <div class="dz-cr"><b class="dz-reloj">{reloj}</b><button class="dz-mini {S?.clock.running ? 'warn' : 'go'}" data-dz="reloj" onclick={relojIniciarPausar}>{S?.clock.running ? '❚❚ Pausar' : '▶ Iniciar'} <kbd class="dz-kbd">Espacio</kbd></button><span>{S?.period || ''}</span></div>
      <div class="dz-pm"><button onclick={() => gol(2)} title="¡GOL! visita (H)" data-dz="gol2">+</button><button onclick={() => sumar(2, -1)} title="Quitar gol visita" data-dz="menos2">−</button></div>
      <div class="dz-goles" data-dz="g2">{S ? equipo(S, 2).score : 0}</div>
      <div class="dz-nom">{S ? equipo(S, 2).name : ''}</div>
    </div>
  </section>
  <section class="dz-cc">
    <div class="dz-tit">Estado</div>
    <div class="dz-linea">OBS: <b>{cx?.boton.txt ?? '—'}</b></div>
    <div class="dz-linea">Al aire: <b>{alAireTxt}</b></div>
    <button class="dz-mini" onclick={() => irA('sys', 'conexion')}>Ver conexión</button>
  </section>
  <section class="dz-cc">
    <div class="dz-tit">Gráficos</div>
    <TeclasAire clase="c2 chico" atajos />
  </section>
  <section class="dz-cc">
    <div class="dz-tit">Goleadores</div>
    {#each goles as g, i (i)}<div class="dz-linea"><b>{g.min}'</b> {g.txt}</div>{:else}<div class="dz-linea dz-mute">Sin goles todavía</div>{/each}
    <button class="dz-mini" onclick={() => irA('live', 'goles')}>Editar goleadores</button>
  </section>
  <section class="dz-cc">
    <div class="dz-tit">Tanda</div>
    <TandaMini atajo />
  </section>
  <section class="dz-cc dz-span3">
    <div class="dz-tit">Música</div>
    <MusicaMini atajo fila />
  </section>
</div>
