<!-- Sección "Equipos": nombre, abreviatura y logo de cada equipo (heredado de la biblioteca de equipos); intercambiar local / visita. -->
<script lang="ts">
  import { edicion as estado, seguir, cambiarEdicion as cambiar, panel, vistaPartido } from '../panel/contexto.svelte';
  import { LADOS, reducirImagen } from '../panel/util';
  import Campo from '../componentes/Campo.svelte';
  const S = $derived(estado());
  const logo = (n: Lado) => seguir(c => teamLogo(vistaPartido(c.S), c.L, n)) ?? undefined;
  /** Logos que puede usar un equipo (los de equipos y las asociaciones que también son equipo) y de dónde sale el de cada uno. */
  const bib = $derived(seguir(c => ({
    grupos: bibTorneos(c.L).map(a => ({ a, eq: equiposDe(c.L, a.id) })).filter(g => g.eq.length), sin: equiposDe(c.L, ''), asociaciones: asociacionesEquipo(c.L),
    de: { 1: logoDeEquipo(vistaPartido(c.S), c.L, 1), 2: logoDeEquipo(vistaPartido(c.S), c.L, 2) },
    auto: { 1: buscarLogoPorNombre(candidatosEquipo(c.L), vistaPartido(c.S).team1.name), 2: buscarLogoPorNombre(candidatosEquipo(c.L), vistaPartido(c.S).team2.name) },
  })));
  const origen = (n: Lado) => {
    const d = bib?.de[n]; if (!d) return '';
    return d.modo === 'elegido' ? `📚 De la biblioteca: ${d.logo.n}` : d.modo === 'nombre' ? `🔗 Por su nombre: ${d.logo.n}` : d.modo === 'antiguo' ? 'Logo anterior (se pasará a la biblioteca)' : '⚠ Sin logo con este nombre en la biblioteca: súbelo o elige uno';
  };

  function ponerLogo(n: Lado, id: string): void { cambiar(S => { (n === 1 ? S.team1 : S.team2).logoId = id; }); }
  /** "Subir": el logo queda en la biblioteca de equipos con el nombre del equipo, y el equipo lo hereda. */
  async function subir(n: Lado, e: Event): Promise<void> {
    const inp = e.currentTarget as HTMLInputElement, f = inp.files![0]; if (!f) return;
    try {
      const u = await reducirImagen(f, 300, 'webp'), c = panel();
      if (c) {
        const t = n === 1 ? vistaPartido(c.S).team1 : vistaPartido(c.S).team2, L = (c.L.eq = c.L.eq || []);
        const nombre = t.name || (n === 1 ? 'Equipo local' : 'Equipo visita'), ya = L.find(x => normNombre(x.n) === normNombre(nombre));
        let id: string;
        if (ya) { ya.src = u; id = ya.id; } else { id = idLogoNuevo('eq'); L.push({ id, n: nombre, src: u }); }   // mismo nombre: se reemplaza su imagen
        c.commitLogosEq(); cambiar(S => { (n === 1 ? S.team1 : S.team2).logoId = id; });
        c.toast(`Logo de ${nombre} guardado en la biblioteca de equipos`, true);
      }
    } catch { panel()?.toast('No se pudo leer esa imagen'); }
    inp.value = '';
  }
  function intercambiar(): void {
    if (document.activeElement && document.activeElement !== document.body) (document.activeElement as HTMLElement).blur();
    cambiar(S => {
      S.team1.logo = logoKey(S, 1); S.team2.logo = logoKey(S, 2);   // (formato antiguo) cada equipo se lleva su logo
      [S.team1, S.team2] = [S.team2, S.team1]; [S.pens.t1, S.pens.t2] = [S.pens.t2, S.pens.t1];   // el logoId viaja con su equipo
    });   // un solo mensaje: nombre y logo no pueden quedar desfasados
  }
</script>

{#snippet tarjeta(n: Lado)}
  <div class="eqcard">
    <div class="eqlogo"><img id="eqL{n}" alt="" src={logo(n)}><span>{n === 1 ? 'LOCAL' : 'VISITA'}</span></div>
    <div class="eqf">
      <div class="fld"><label>Nombre</label><Campo ed ruta="team{n}.name" /></div>
      <div class="fld ab"><label>Abreviatura</label><Campo ed ruta="team{n}.abbr" maxlength="12" /></div>
      <div class="fld"><label>Logo</label><select data-logo="team{n}" value={S ? (n === 1 ? S.team1 : S.team2).logoId || '' : ''} onchange={e => ponerLogo(n, e.currentTarget.value)}>
        <option value="">🔗 Automático por nombre{bib?.auto[n] ? ' → ' + bib.auto[n]!.n : ''}</option>
        {#each bib?.grupos ?? [] as g (g.a.id)}<optgroup label={g.a.n}>{#each g.eq as x (x.id)}<option value={x.id}>{x.n}</option>{/each}</optgroup>{/each}
        {#if bib?.sin.length}<optgroup label="Equipos sin asociación">{#each bib.sin as x (x.id)}<option value={x.id}>{x.n}</option>{/each}</optgroup>{/if}
        {#if bib?.asociaciones.length}<optgroup label="Asociaciones (también equipos)">{#each bib.asociaciones as x (x.id)}<option value={x.id}>{x.n}</option>{/each}</optgroup>{/if}
      </select><small class="lgorg" data-lgorg={n}>{origen(n)}</small></div>
      <div class="fld ab"><label>Otro logo</label><label class="upbtn" title="Guarda el logo en la biblioteca de equipos con el nombre del equipo">📁 Subir<input type="file" accept="image/*" data-up="team{n}" onchange={e => subir(n, e)}></label></div>
    </div>
  </div>
{/snippet}

<div class="eqgrid">
  {@render tarjeta(1)}
  <button id="swap" class="eqswap" title="Intercambiar local / visita" onclick={intercambiar}>⇄<span>Intercambiar</span></button>
  {@render tarjeta(2)}
</div>
