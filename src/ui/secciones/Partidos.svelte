<!-- Sección "Partidos" (Pre-partido): los partidos de la jornada. Solo uno activo: sus datos son los que usan el panel,
     OBS y las tandas. Cada partido define torneo, local, visita, minutos por tiempo, Extra Tiempo y Penales.
     Modelo: partidos, partidoActivo, datosDe, activarPartido… en src/comun/modelo.ts. -->
<script lang="ts">
  import { estado, seguir, cambiar, panel } from '../panel/contexto.svelte';
  import { confirmar } from '../panel/confirmacion.svelte';
  import { conDeshacer } from '../panel/deshacer.svelte';
  import BotonConfirmar from '../componentes/BotonConfirmar.svelte';
  import { LADOS } from '../panel/util';
  const S = $derived(estado());
  const libs = $derived(seguir(c => ({ tor: bibTorneos(c.L), eq: bibEquipos(c.L), aso: asociacionesEquipo(c.L), cand: candidatosEquipo(c.L), L: c.L })));
  const lado = (d: DatosPartido, n: Lado) => (n === 1 ? d.team1 : d.team2);
  const ligaSrc = (d: DatosPartido) => libs ? urlSegura(logoDelTorneo(d as Estado, libs.L).logo.src) : '';
  const equipoSrc = (d: DatosPartido, n: Lado) => libs ? urlSegura(logoDeEquipo(d as Estado, libs.L, n).logo.src) : '';
  const autoDe = (d: DatosPartido, n: Lado) => libs ? buscarLogoPorNombre(libs.cand, lado(d, n).name) : null;

  /** Cambia algo de un partido (el activo está en el estado; los demás, en su copia). */
  function editar(id: string, f: (d: DatosPartido) => void, alTiro = true): void { cambiar(S => { const d = datosDe(S, id); if (d) f(d); }, alTiro); }
  function ajustes(id: string, f: (p: Partido) => void): void { cambiar(S => { const p = S.partidos.find(x => x.id === id); if (p) f(p); }); }

  async function activar(p: Partido): Promise<void> {
    const c = panel(); if (!c) return;
    if (c.bloqueado()) { c.toast('🔒 Partido en curso: quita el candado para cambiar de partido'); return; }
    if (c.S.clock.running && !await confirmar('El reloj está corriendo. ¿Cambiar de partido igual?\n\nEl partido actual guarda su marcador y su reloj tal como están.', { si: 'Cambiar' })) return;
    conDeshacer('Partido activo', () => cambiar(S => { if (!activarPartido(S, p.id)) return false; }));
  }
  /** Partido nuevo (con los mismos minutos, Extra Tiempo y Penales que el activo) o copia de uno, con marcador en cero. */
  function nuevo(base?: Partido): void {
    cambiar(S => {
      const ref = base || partidoActivo(S), p = Object.assign(nuevoPartido(), { min: ref.min, et: ref.et, etMin: ref.etMin, pen: ref.pen });
      const d = base ? structuredClone(datosDe(S, base.id)!) : datosNuevos(), limpio = datosNuevos();
      if (!base) for (const n of [1, 2] as const) Object.assign(lado(d, n), { name: '', abbr: '', logoId: '' });
      for (const n of [1, 2] as const) Object.assign(lado(d, n), { score: 0, yellow: 0, red: 0, goals: [] });
      Object.assign(d, { clock: limpio.clock, period: limpio.period, added: 0, pens: limpio.pens });
      p.datos = d; S.partidos.push(p);
    });
  }
  function borrar(p: Partido): void { cambiar(S => { if (p.id === S.partidoActivo) return false; S.partidos = S.partidos.filter(x => x.id !== p.id); }); }
  function minutosExtra(id: string, v: string): void { const m = Math.round(Number(v)); if (m >= 1 && m <= 30) ajustes(id, p => { p.etMin = m; }); }
</script>

{#snippet selLogoEquipo(p: Partido, i: number, d: DatosPartido, n: Lado)}
  <select data-ptlogo="{i}|{n}" value={lado(d, n).logoId || ''} onchange={e => { const v = e.currentTarget.value; editar(p.id, d => { lado(d, n).logoId = v; }); }}>
    <option value="">🔗 Automático por nombre{autoDe(d, n) ? ' → ' + autoDe(d, n)!.n : ''}</option>
    {#if libs?.eq.length}<optgroup label="Equipos">{#each libs.eq as x (x.id)}<option value={x.id}>{x.n}</option>{/each}</optgroup>{/if}
    {#if libs?.aso.length}<optgroup label="Asociaciones (también equipos)">{#each libs.aso as x (x.id)}<option value={x.id}>{x.n}</option>{/each}</optgroup>{/if}
  </select>
{/snippet}

<div class="ptlist" id="ptList">
  {#each S?.partidos ?? [] as p, i (p.id)}
    {@const d = datosDe(S!, p.id)!}
    {@const activo = p.id === S!.partidoActivo}
    <div class="ptcard" class:activo data-partido={i}>
      <div class="pthead">
        <img class="ptliga" alt="" src={ligaSrc(d)}>
        <b class="ptnom">{nombrePartido(d)}</b>
        {#if activo}<span class="ptbadge">● Activo</span>{:else}<button class="go" data-ptactivar={i} onclick={() => activar(p)}>Activar</button>{/if}
      </div>
      <div class="ptgrid">
        <label class="fld">Torneo / asociación
          <select data-ptliga={i} value={d.leagueLogoId || ''} onchange={e => { const v = e.currentTarget.value; editar(p.id, d => { d.leagueLogoId = v; }); }}>
            <option value="">Por omisión ({LOGOS_INCLUIDOS[2].n})</option>
            {#each libs?.tor ?? [] as x (x.id)}<option value={x.id}>{x.n}</option>{/each}
          </select>
        </label>
        {#each LADOS as n (n)}
          <div class="fld ptequipo"><span>{n === 1 ? 'Local' : 'Visita'}</span>
            <div class="ptlogo"><img alt="" src={equipoSrc(d, n)}>
              <input data-ptnom="{i}|{n}" placeholder={n === 1 ? 'Equipo local' : 'Equipo visita'} value={lado(d, n).name}
                oninput={e => { const v = e.currentTarget.value; editar(p.id, d => { lado(d, n).name = v; }, false); }}></div>
            {@render selLogoEquipo(p, i, d, n)}
          </div>
        {/each}
        <label class="fld">Minutos por tiempo
          <select data-ptmin={i} value={String(p.min)} onchange={e => { const v = Number(e.currentTarget.value); ajustes(p.id, p => { p.min = v; }); }}>
            {#each MINUTOS_TIEMPO as m (m)}<option value={String(m)}>{m} min (total {2 * m})</option>{/each}
          </select>
        </label>
        <div class="fld"><label class="chk"><input type="checkbox" data-ptet={i} checked={p.et} onchange={e => { const v = e.currentTarget.checked; ajustes(p.id, p => { p.et = v; }); }}> Extra Tiempo</label>
          {#if p.et}<div class="row ptet">
            {#each MINUTOS_EXTRA as m (m)}<button class="mini" class:on={p.etMin === m} data-ptetmin="{i}|{m}" onclick={() => ajustes(p.id, p => { p.etMin = m; })}>{m}</button>{/each}
            <input type="number" min="1" max="30" data-ptetman={i} title="Otra duración (minutos por tiempo)" value={MINUTOS_EXTRA.includes(p.etMin) ? '' : p.etMin} placeholder="otro" onchange={e => minutosExtra(p.id, e.currentTarget.value)}><small>min × 2</small>
          </div>{/if}
        </div>
        <label class="fld chk"><input type="checkbox" data-ptpen={i} checked={p.pen} onchange={e => { const v = e.currentTarget.checked; ajustes(p.id, p => { p.pen = v; }); }}> Penales</label>
      </div>
      <div class="row ptacc">
        <button class="mini" data-ptdup={i} onclick={() => nuevo(p)}>Duplicar</button>
        {#if !activo}<BotonConfirmar class="mini warn" data-ptdel={i} accion={() => borrar(p)}>Borrar</BotonConfirmar>{/if}
      </div>
    </div>
  {/each}
</div>
<div class="row"><button id="ptNuevo" onclick={() => nuevo()}>＋ Nuevo partido</button></div>
<div class="hint">Solo un partido está activo: sus equipos, logos, torneo, textos, marcador y reloj son los que usan el panel, OBS y las tandas. Al activar otro, el actual guarda todo como quedó. Los minutos por tiempo solo marcan cuándo se congela el reloj y empieza a correr el descuento.</div>
