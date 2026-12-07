<!-- Biblioteca → Logos: usar como Local / Visita / Torneo, ver dónde se usan, subir y borrar. -->
<script lang="ts">
  import { estado, panel, cadaSegundo, seguir } from '../panel/contexto.svelte';
  import { reducirImagen } from '../panel/util';
  import { logosBib, LOGOS_MAX, nombreArchivo, idNuevo, usoTxt } from '../panel/biblioteca';
  const S = $derived(estado());
  const items = $derived.by(() => {
    cadaSegundo(); void S;
    return seguir(c => {
      const L = c.L, k1 = logoKey(c.S, 1), k2 = logoKey(c.S, 2);
      return logosBib(L).map(x => ({ x, uso: usoTxt(BibliotecaRecursos.usosDeLogo(x.src, c.S, L, c.TT)), en: { 1: L[k1] === x.src, 2: L[k2] === x.src, league: L.league === x.src } }));
    }) ?? [];
  });
  $effect(() => { if (!S) return; const e = document.getElementById('sum-biblogos'); if (e) e.textContent = items.length + ' logos'; });

  const BLOQUEADO = '🔒 Partido en curso: toca el candado para cambiar los logos en pantalla';
  function usar(i: number, d: '1' | '2' | 'league'): void {
    const c = panel(); if (!c) return;
    const x = logosBib(c.L)[i]; if (!x) return;
    const k: ClaveEquipo | 'league' = d === 'league' ? 'league' : logoKey(c.S, d === '2' ? 2 : 1);
    if (c.L[k] === x.src) return;
    if (c.bloqueado()) { c.toast(BLOQUEADO); return; }
    c.L[k] = x.src; c.commitLogos();
    c.toast(`${x.n}: ${d === 'league' ? 'logo del torneo' : d === '2' ? 'logo de la visita' : 'logo del local'}`, true);
  }
  function borrar(i: number): void {
    const c = panel(); if (!c) return;
    const x = logosBib(c.L)[i]; if (!x) return;
    const us = BibliotecaRecursos.usosDeLogo(x.src, c.S, c.L, c.TT);
    if (us.length && !confirm(`El logo "${x.n}" está en uso:\n· ${us.join('\n· ')}\n\nSi lo borras de la Biblioteca, donde ya está puesto se mantiene. ¿Borrarlo de la Biblioteca?`)) return;
    logosBib(c.L).splice(i, 1); c.commitLogos();
  }
  async function subir(e: Event): Promise<void> {
    const inp = e.currentTarget as HTMLInputElement, fs = [...(inp.files || [])]; inp.value = '';
    const c = panel(); if (!c) return;
    if (logosBib(c.L).length + fs.length > LOGOS_MAX) { c.toast(`Máximo ${LOGOS_MAX} logos en la Biblioteca`); return; }
    for (const f of fs) { try { const u = await reducirImagen(f, 240, 'webp'); logosBib(c.L).push({ id: idNuevo('lg'), n: nombreArchivo(f), src: u }); c.commitLogos(); } catch { c.toast('No se pudo leer esa imagen'); } }
  }
</script>

<div class="hint" style="margin-top:0">Logos de equipos, torneos y auspiciadores. Úsalos con un toque como logo local, visita o del torneo. Antes de borrar uno, el panel te dice dónde se está usando.</div>
<div id="bibLogos" class="bibgrid">
  {#each items as { x, uso, en }, i (x.id)}
    <div class="it"><img src={x.src} alt=""><div class="nm">{x.n}</div><div class="us">{uso}</div>
      <div class="bt"><button data-bibuse="{i}|1" class={en[1] ? 'on' : ''} onclick={() => usar(i, '1')}>Local</button><button data-bibuse="{i}|2" class={en[2] ? 'on' : ''} onclick={() => usar(i, '2')}>Visita</button><button data-bibuse="{i}|league" class={en.league ? 'on' : ''} onclick={() => usar(i, 'league')}>Torneo</button><button data-biblogodel={i} class="warn" onclick={() => borrar(i)}>✕</button></div></div>
  {:else}
    {#if S}<div class="hint">Aún no hay logos en la Biblioteca.</div>{/if}
  {/each}
</div>
<div class="row"><label class="filebtn">＋ Subir logos<input type="file" id="bibLogoUp" accept="image/*" multiple hidden onchange={subir}></label><span class="hint" style="margin:0">Se reducen a 240 px en WebP (mantienen la transparencia). Hasta 30.</span></div>
