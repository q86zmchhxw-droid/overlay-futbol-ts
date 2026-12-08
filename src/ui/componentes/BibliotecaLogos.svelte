<!-- Biblioteca de logos: equipos (tipo "eq") o asociaciones y torneos (tipo "tor"). Cada una se guarda aparte.
     Los equipos y el torneo HEREDAN de aquí: cambiar la imagen de un logo lo cambia en todas partes. -->
<script lang="ts">
  import { confirmar } from '../panel/confirmacion.svelte';
  import { estado, panel, cadaSegundo, seguir, cambiar } from '../panel/contexto.svelte';
  import { reducirImagen } from '../panel/util';
  import { nombreArchivo, usoTxt } from '../panel/biblioteca';
  let { tipo }: { tipo: 'eq' | 'tor' } = $props();
  const MAX = $derived(tipo === 'eq' ? 40 : 15), ID = $derived(tipo === 'eq' ? 'bibLogos' : 'bibLogosTor'), SUBIR = $derived(tipo === 'eq' ? 'bibLogoUp' : 'bibLogoTorUp');
  const S = $derived(estado());
  const lista = (L: Logos): LogoBib[] => { if (!Array.isArray(L[tipo])) L[tipo] = []; return L[tipo] as LogoBib[]; };
  const vista = $derived.by(() => {
    cadaSegundo(); void S;
    return seguir(c => {
      const enUso = (x: LogoBib) => usoTxt(BibliotecaRecursos.usosDeLogo(x.src, c.S, c.L, c.TT));
      return { propios: lista(c.L).map(x => ({ x, uso: enUso(x) })), incluidos: tipo === 'tor' ? LOGOS_INCLUIDOS.map(x => ({ x, uso: enUso(x) })) : [] };   // los incluidos son asociaciones
    }) ?? { propios: [], incluidos: [] };
  });
  $effect(() => { if (!S) return; const e = document.getElementById(tipo === 'eq' ? 'sum-biblogos' : 'sum-biblogostor'); if (e) e.textContent = vista.propios.length + ' logos'; });

  const publicar = (c: ContextoPanel) => (tipo === 'eq' ? c.commitLogosEq() : c.commitLogosTor());
  function renombrar(x: LogoBib, v: string): void { const c = panel(); if (!c) return; const y = lista(c.L).find(z => z.id === x.id); if (y && v.trim()) { y.n = v.trim().slice(0, 40); publicar(c); } }
  /** Asociación "solo campeonato": no se ofrece como logo de equipo (como ARFA). */
  function soloCampeonato(x: LogoBib, si: boolean): void {
    const c = panel(); if (!c) return;
    const y = lista(c.L).find(z => z.id === x.id); if (!y) return;
    if (si) y.solo = 'torneo'; else delete y.solo;
    publicar(c);
    if (si) cambiar(S => { let hubo = false; for (const t of [S.team1, S.team2]) if (t.logoId === x.id) { t.logoId = ''; hubo = true; } if (!hubo) return false; });
    c.toast(si ? `${y.n}: solo campeonato (ya no se ofrece para equipos)` : `${y.n}: también puede ser logo de equipo`, true);
  }
  async function reemplazar(x: LogoBib, e: Event): Promise<void> {
    const inp = e.currentTarget as HTMLInputElement, f = inp.files?.[0]; inp.value = ''; if (!f) return;
    const c = panel(); if (!c) return;
    try { const u = await reducirImagen(f, tipo === 'eq' ? 300 : 240, 'webp'); const y = lista(c.L).find(z => z.id === x.id); if (y) { y.src = u; publicar(c); c.toast(`Imagen de "${y.n}" cambiada: se actualiza donde se usa`, true); } }
    catch { c.toast('No se pudo leer esa imagen'); }
  }
  async function borrar(x: LogoBib): Promise<void> {
    const c = panel(); if (!c) return;
    const us = BibliotecaRecursos.usosDeLogo(x.src, c.S, c.L, c.TT);
    if (us.length && !await confirmar(`El logo "${x.n}" está en uso:\n· ${us.join('\n· ')}\n\nSi lo borras, ${tipo === 'eq' ? 'ese equipo vuelve a buscar su logo por nombre' : 'el torneo vuelve al logo de omisión'}. ¿Borrarlo de la Biblioteca?`, { si: 'Borrar' })) return;
    const L = lista(c.L), i = L.findIndex(z => z.id === x.id); if (i < 0) return;
    L.splice(i, 1); publicar(c);
    cambiar(S => {
      let hubo = false;
      for (const t of [S.team1, S.team2]) if (t.logoId === x.id) { t.logoId = ''; hubo = true; }
      if (S.leagueLogoId === x.id) { S.leagueLogoId = ''; hubo = true; }
      if (!hubo) return false;
    });
  }
  async function subir(e: Event): Promise<void> {
    const inp = e.currentTarget as HTMLInputElement, fs = [...(inp.files || [])]; inp.value = '';
    const c = panel(); if (!c) return;
    if (lista(c.L).length + fs.length > MAX) { c.toast(`Máximo ${MAX} logos en esta biblioteca`); return; }
    for (const f of fs) {
      try { const u = await reducirImagen(f, tipo === 'eq' ? 300 : 240, 'webp'); lista(c.L).push({ id: idLogoNuevo(tipo), n: nombreArchivo(f), src: u }); publicar(c); }
      catch { c.toast('No se pudo leer esa imagen'); }
    }
  }
  // ---- logos antiguos sin clasificar (solo en la biblioteca de equipos) ----
  const sinClasificar = $derived(tipo === 'eq' ? (seguir(c => (Array.isArray(c.L.lib) ? c.L.lib.slice() : [])) ?? []) : []);
  function clasificar(i: number, a: 'eq' | 'tor' | null): void {
    const c = panel(); if (!c || !Array.isArray(c.L.lib)) return;
    const [x] = c.L.lib.splice(i, 1); if (!x) return;
    if (a) { const L = (c.L[a] = Array.isArray(c.L[a]) ? c.L[a] : []) as LogoBib[]; L.push({ id: idLogoNuevo(a), n: x.n, src: x.src }); if (a === 'eq') c.commitLogosEq(); else c.commitLogosTor(); }
    c.commitLogos();
  }
</script>

{#snippet tarjeta(x: LogoBib, uso: string, i: number, propio: boolean)}
  <div class="it{propio ? '' : ' pre'}"><img src={x.src} alt="">
    {#if propio}<input class="nm" data-bibname={i} value={x.n} maxlength="40" title="Nombre (los equipos con este nombre toman este logo solos)" onchange={e => renombrar(x, e.currentTarget.value)}>{:else}<div class="nm">{x.n}<small> · incluido{x.solo === 'torneo' ? ' · solo campeonato' : ''}</small></div>{/if}
    {#if tipo === 'tor' && propio}<label class="solo" title="Logo que representa solo un campeonato: no se ofrece para equipos"><input type="checkbox" data-bibsolo={i} checked={x.solo === 'torneo'} onchange={e => soloCampeonato(x, e.currentTarget.checked)}> Solo campeonato</label>{/if}
    <div class="us">{uso}</div>
    <div class="bt">
      {#if propio}<label class="mini filebtn" title="Cambiar la imagen (se actualiza donde se usa)">🔄<input type="file" accept="image/*" hidden data-bibrep={i} onchange={e => reemplazar(x, e)}></label><button data-biblogodel={i} class="warn" onclick={() => borrar(x)}>✕</button>{/if}
    </div></div>
{/snippet}

{#if tipo === 'eq'}
  <div class="hint" style="margin-top:0">Escudos de los equipos (solo equipos: nunca sirven como logo del torneo). Cada equipo <b>hereda su logo de aquí</b>: si el nombre del logo es igual al del equipo se asigna solo, o lo eliges en Pre-partido → Partidos. Las asociaciones que también son equipo (como ANFA Quillota o AFLP) están en la biblioteca de asociaciones y también se pueden usar para un equipo. Si cambias la imagen (🔄), se actualiza en el marcador, la formación, el holograma, el campeón y la tanda.</div>
{:else}
  <div class="hint" style="margin-top:0">Logos de asociaciones, ligas y torneos. El partido <b>hereda el logo del torneo de aquí</b> (lo eliges en cada partido: Pre-partido → Partidos). Una asociación también puede ser el logo de un equipo, salvo las marcadas <b>Solo campeonato</b> (como ARFA). Si cambias la imagen (🔄), se actualiza en todas partes.</div>
{/if}
{#if sinClasificar.length}
  <div class="bibclas"><b>Logos por clasificar</b><span class="hint" style="margin:0"> · vienen de la biblioteca anterior: indica si cada uno es de un equipo o de una asociación/torneo.</span>
    {#each sinClasificar as x, i (x.id || i)}<div class="it"><img src={x.src} alt=""><span>{x.n}</span><button data-clas="{i}|eq" onclick={() => clasificar(i, 'eq')}>→ Equipos</button><button data-clas="{i}|tor" onclick={() => clasificar(i, 'tor')}>→ Asociaciones</button><button class="warn mini" title="Quitar" onclick={() => clasificar(i, null)}>✕</button></div>{/each}
  </div>
{/if}
<div id={ID} class="bibgrid">
  {#each vista.propios as { x, uso }, i (x.id)}{@render tarjeta(x, uso, i, true)}{:else}{#if S}<div class="hint">Aún no hay logos propios en esta biblioteca.</div>{/if}{/each}
  {#each vista.incluidos as { x, uso }, i (x.id)}{@render tarjeta(x, uso, i, false)}{/each}
</div>
<div class="row"><label class="filebtn">＋ Subir logos<input type="file" id={SUBIR} accept="image/*" multiple hidden onchange={subir}></label><span class="hint" style="margin:0">Se reducen a {tipo === 'eq' ? 300 : 240} px en WebP (mantienen la transparencia). Hasta {MAX}. El nombre sale del archivo: cámbialo al del {tipo === 'eq' ? 'equipo' : 'torneo'}.</span></div>
