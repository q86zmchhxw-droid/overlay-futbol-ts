<!-- Sección "Equipos": nombre, abreviatura y logo de cada equipo; intercambiar local / visita. -->
<script lang="ts">
  import { estado, seguir, cambiar, panel } from '../panel/contexto.svelte';
  import { LADOS, PRESETS, reducirImagen } from '../panel/util';
  import Campo from '../componentes/Campo.svelte';
  const S = $derived(estado());
  const logo = (n: Lado) => seguir(c => teamLogo(c.S, c.L, n)) ?? undefined;
  /** Logo actual del equipo: si no es uno de los incluidos, es uno subido. */
  const elegido = (n: Lado) => seguir(c => { const u = c.L[logoKey(c.S, n)] as string; return PRESETS.some(p => p[1] === u) ? u : '__custom'; }) ?? '';

  function ponerLogo(n: Lado, u: string): void {
    const c = panel(); if (!c || u === '__custom') return;
    c.L[logoKey(c.S, n)] = u; c.commitLogos();
  }
  async function subir(n: Lado, e: Event): Promise<void> {
    const inp = e.currentTarget as HTMLInputElement, f = inp.files![0]; if (!f) return;
    try { const u = await reducirImagen(f, 300, 'png'); const c = panel(); if (c) { c.L[logoKey(c.S, n)] = u; c.commitLogos(); } }
    catch { panel()?.toast('No se pudo leer esa imagen'); }
    inp.value = '';
  }
  function intercambiar(): void {
    if (document.activeElement && document.activeElement !== document.body) (document.activeElement as HTMLElement).blur();
    cambiar(S => {
      S.team1.logo = logoKey(S, 1); S.team2.logo = logoKey(S, 2);   // cada equipo se lleva su logo
      [S.team1, S.team2] = [S.team2, S.team1]; [S.pens.t1, S.pens.t2] = [S.pens.t2, S.pens.t1];
    });   // un solo mensaje: nombre y logo no pueden quedar desfasados
  }
</script>

{#snippet tarjeta(n: Lado)}
  <div class="eqcard">
    <div class="eqlogo"><img id="eqL{n}" alt="" src={logo(n)}><span>{n === 1 ? 'LOCAL' : 'VISITA'}</span></div>
    <div class="eqf">
      <div class="fld"><label>Nombre</label><Campo ruta="team{n}.name" /></div>
      <div class="fld ab"><label>Abreviatura</label><Campo ruta="team{n}.abbr" maxlength="5" /></div>
      <div class="fld"><label>Logo</label><select data-logo="team{n}" value={elegido(n)} onchange={e => ponerLogo(n, e.currentTarget.value)}>
        {#each PRESETS as [nombre, u] (u)}<option value={u}>{nombre}</option>{/each}
        {#if S && elegido(n) === '__custom'}<option value="__custom">Logo subido</option>{/if}
      </select></div>
      <div class="fld ab"><label>Otro logo</label><label class="upbtn">📁 Subir<input type="file" accept="image/*" data-up="team{n}" onchange={e => subir(n, e)}></label></div>
    </div>
  </div>
{/snippet}

<div class="eqgrid">
  {@render tarjeta(1)}
  <button id="swap" class="eqswap" title="Intercambiar local / visita" onclick={intercambiar}>⇄<span>Intercambiar</span></button>
  {@render tarjeta(2)}
</div>
