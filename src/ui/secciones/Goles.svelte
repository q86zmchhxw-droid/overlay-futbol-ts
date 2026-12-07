<!-- Sección "Goleadores": minuto y jugador de cada gol (se muestran en Resultado y Entretiempo). -->
<script lang="ts">
  import { estado, cambiar } from '../panel/contexto.svelte';
  import { equipo, LADOS } from '../panel/util';
  const S = $derived(estado());
  /** Jugadores del plantel (para elegir con la lista). */
  const jugadores = (n: Lado) => { if (!S) return []; const r = parseRoster(equipo(S, n).roster); return r.starters.concat(r.subs).map(p => (p.num ? p.num + ' ' : '') + p.name.replace(/"/g, '')); };
  function poner(n: Lado, i: number, k: 'min' | 'name', v: string): void { cambiar(S => { const g = equipo(S, n).goals[i]; if (!g) return false; g[k] = v; }, false); }
</script>

<div class="two">
  {#each LADOS as n (n)}
    {@const goles = S ? equipo(S, n).goals || [] : []}
    <div><b id="gn{n}">{S ? equipo(S, n).name : ''}</b><div class="ghead"><span class="gmin">Minuto</span><span class="gname">Jugador</span><span class="gdel"></span></div>
      <div id="gList{n}" class="glist">
        {#each goles as g, i (i)}
          <div class="gr"><input type="text" placeholder="min" value={g.min ?? ''} oninput={e => poner(n, i, 'min', e.currentTarget.value)}><input type="text" list="dl{n}" placeholder="Jugador" value={g.name ?? ''} style="flex:1" oninput={e => poner(n, i, 'name', e.currentTarget.value)} onchange={e => { e.currentTarget.value = e.currentTarget.value.toLocaleUpperCase('es-CL'); poner(n, i, 'name', e.currentTarget.value); }}><button class="warn" onclick={() => cambiar(S => { equipo(S, n).goals.splice(i, 1); })}>✕</button></div>
        {/each}
      </div>
      <button data-gadd={n} onclick={() => cambiar(S => { const t = equipo(S, n); (t.goals = t.goals || []).push({ min: '', name: '' }); })}>+ Agregar gol</button></div>
  {/each}
</div>
<div class="hint">Al presionar "¡GOL!" se agrega solo con el minuto del cronómetro; después elige o escribe el jugador. La lista de jugadores sale de la formación cargada.</div>
{#each LADOS as n (n)}<datalist id="dl{n}">{#each jugadores(n) as j, k (k)}<option value={j}></option>{/each}</datalist>{/each}
