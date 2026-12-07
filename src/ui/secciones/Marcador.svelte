<!-- Sección "Marcador": goles, tarjetas, tamaño y forma del marcador. -->
<script lang="ts">
  import { estado, seguir, cambiar } from '../panel/contexto.svelte';
  import { equipo, LADOS } from '../panel/util';
  const S = $derived(estado());
  const logo = (n: Lado) => seguir(c => teamLogo(c.S, c.L, n)) ?? undefined;

  function sumar(n: Lado, d: number): void { cambiar(S => { const t = equipo(S, n); t.score = Math.max(0, t.score + d); }); }
  function gol(n: Lado): void {
    cambiar(S => {
      const t = equipo(S, n); t.score++; S.goal = { team: n, id: Date.now() };
      // el minuto que muestra el cronómetro (12:30 → 12')
      (t.goals = t.goals || []).push({ min: String(Math.max(1, Math.floor(clockMs(S.clock) / 60000))), name: '' });
    });
  }
  function tarjeta(n: Lado, tipo: 'yellow' | 'red', d: number): void {
    cambiar(S => {
      const t = equipo(S, n); t[tipo] = Math.max(0, (t[tipo] || 0) + d);
      if (d > 0) S.cardEv = { team: n, type: tipo, id: Date.now() };   // aviso flotante en el overlay
    });
  }
  const TAMANOS = [['s', 'Chico'], ['m', 'Mediano'], ['l', 'Grande']] as const;
  const FORMAS = [['classic', '▭ Clásica'], ['pill', '⬭ Cápsula'], ['angular', '▱ Angular']] as const;
</script>

<div class="score">
  {#each LADOS as n, i (n)}
    {#if i === 1}<div class="vs">–</div>{/if}
    <div class="team">
      <img id="l{n}" alt="" src={logo(n)}><div class="n" id="n{n}">{S ? equipo(S, n).name : ''}</div>
      <div class="big" id="s{n}">{S ? equipo(S, n).score : 0}</div>
      <div class="row" style="justify-content:center"><button data-sc="{n},-1" onclick={() => sumar(n, -1)}>−</button><button data-sc="{n},1" onclick={() => sumar(n, 1)}>+</button></div>
      <button class="yel" style="width:100%" data-goal={n} onclick={() => gol(n)}>⚽ ¡GOL!</button>
      {#each [['yellow', 'y'], ['red', 'r']] as const as [tipo, c] (tipo)}
        <div class="cardrow"><span class="ci {c}"></span><button data-card="{n},{tipo},-1" onclick={() => tarjeta(n, tipo, -1)}>−</button><b id="{c}{n}">{S ? equipo(S, n)[tipo] : 0}</b><button data-card="{n},{tipo},1" onclick={() => tarjeta(n, tipo, 1)}>+</button></div>
      {/each}
    </div>
  {/each}
</div>
<div class="row"><span>Tamaño:</span>{#each TAMANOS as [k, txt] (k)}<button data-bsize={k} class={(S?.bugSize || 'm') === k ? 'on' : ''} onclick={() => cambiar(S => { S.bugSize = k; })}>{txt}</button>{/each}</div>
<div class="row"><span>Forma:</span>{#each FORMAS as [k, txt] (k)}<button data-bshape={k} class={(S?.bugShape || 'classic') === k ? 'on' : ''} onclick={() => cambiar(S => { S.bugShape = k; })}>{txt}</button>{/each}</div>
<div class="hint">"¡GOL!" suma 1 y lanza la animación. Con + y − corriges sin animación. Las tarjetas aparecen junto a la abreviatura del equipo.</div>
