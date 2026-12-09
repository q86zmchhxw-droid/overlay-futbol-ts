<!-- Sección "Partidos" (Pre-partido): los partidos de la jornada. Solo uno activo: sus datos son los que usan el panel,
     OBS y las tandas. Cada partido define tipo de torneo, torneo (asociación), local, visita, minutos por tiempo,
     Extra Tiempo y Penales. "Editar" elige el partido que editan Equipos, Formaciones, Holograma, Textos y Colores.
     El partido DEFAULT no se borra. Modelo: partidos, datosDe, activarPartido, elegirEquipo… en src/comun/modelo.ts. -->
<script lang="ts">
  import { estado, seguir, cambiar, panel, partidoEditado } from '../panel/contexto.svelte';
  import { ui, guardarUI } from '../estado.svelte';
  import { confirmar } from '../panel/confirmacion.svelte';
  import { conDeshacer } from '../panel/deshacer.svelte';
  import BotonConfirmar from '../componentes/BotonConfirmar.svelte';
  import { LADOS } from '../panel/util';
  const S = $derived(estado());
  const libs = $derived(seguir(c => ({ tor: bibTorneos(c.L), aso: asociacionesEquipo(c.L), sin: equiposDe(c.L, ''), L: c.L })));
  const editado = $derived(S ? partidoEditado(S) : '');
  const ARFA = LOGOS_INCLUIDOS[2].id;
  /** Asociaciones con sus equipos; la del torneo primero. */
  const grupos = (d: DatosPartido) => libs ? libs.tor.filter(x => x.id !== ARFA).sort((a, b) => +(b.id === d.leagueLogoId) - +(a.id === d.leagueLogoId))
    .map(a => ({ a, eq: equiposDe(libs.L, a.id) })).filter(g => g.eq.length) : [];
  const lado = (d: DatosPartido, n: Lado) => (n === 1 ? d.team1 : d.team2);
  const ligaSrc = (d: DatosPartido) => libs ? leagueLogo(d as Estado, libs.L) : '';
  const equipoSrc = (d: DatosPartido, n: Lado) => libs ? teamLogo(d as Estado, libs.L, n) : '';

  /** Cambia algo de un partido (el activo está en el estado; los demás, en su copia). */
  function editar(id: string, f: (d: DatosPartido) => void, alTiro = true): void { cambiar(S => { const d = datosDe(S, id); if (d) f(d); }, alTiro); }
  function ajustes(id: string, f: (p: Partido) => void): void { cambiar(S => { const p = S.partidos.find(x => x.id === id); if (p) f(p); }); }

  async function activar(p: Partido): Promise<void> {
    const c = panel(); if (!c) return;
    if (c.bloqueado()) { c.toast('🔒 Partido en curso: quita el candado para cambiar de partido'); return; }
    if (c.S.clock.running && !await confirmar('El reloj está corriendo. ¿Cambiar de partido igual?\n\nEl partido actual guarda su marcador y su reloj tal como están.', { si: 'Cambiar' })) return;
    const antes = c.S.colors;
    conDeshacer('Partido activo', () => cambiar(S => { if (!activarPartido(S, p.id)) return false; }));
    // los colores del partido llegan también a la tanda (como al elegir una paleta)
    const nuevos = c.S.colors;
    if (!Paletas.esActual(c.S, { n: '', ...antes })) { c.S.colors = antes; c.aplicarPaleta({ n: c.S.palette, ...nuevos }); }
  }
  function editarPartido(id: string): void { ui.partidoEdit = id; guardarUI(); }
  /** Tipo de torneo: en uno de asociaciones el torneo es ARFA. */
  function tipo(id: string, v: string): void {
    cambiar(S => { const p = S.partidos.find(x => x.id === id), d = datosDe(S, id); if (!p || !d) return false; if (v === 'asoc') { p.tipo = 'asoc'; d.leagueLogoId = ARFA; } else { delete p.tipo; if (d.leagueLogoId === ARFA) d.leagueLogoId = ''; } });
  }
  function elegir(id: string, n: Lado, v: string): void {
    const x = libs && (libs.aso.concat(bibEquipos(libs.L))).find(y => y.id === v);
    editar(id, d => { if (x) elegirEquipo(lado(d, n), x); else lado(d, n).logoId = ''; });
  }
  /** Partido nuevo (con los mismos minutos, Extra Tiempo y Penales que el activo) o copia de uno, con marcador en cero. */
  function nuevo(base?: Partido): void {
    cambiar(S => {
      const ref = base || partidoActivo(S), p = Object.assign(nuevoPartido(), { min: ref.min, et: ref.et, etMin: ref.etMin, pen: ref.pen }, ref.tipo ? { tipo: ref.tipo } : {});
      const d = base ? structuredClone(datosDe(S, base.id)!) : datosNuevos(), limpio = datosNuevos();
      if (!base) {   // partido nuevo: equipos en blanco; colores, holograma y formación como el activo
        for (const n of [1, 2] as const) Object.assign(lado(d, n), { name: '', abbr: '', logoId: '' });
        for (const k of ['colors', 'palette', 'holoPos', 'holoStyle', 'holoRows', 'holoPlayer', 'lineupMode', 'lineupFans'] as const) (d as unknown as Record<string, unknown>)[k] = structuredClone(S[k]);
        if (ref.tipo) d.leagueLogoId = S.leagueLogoId;
      }
      for (const n of [1, 2] as const) Object.assign(lado(d, n), { score: 0, yellow: 0, red: 0, goals: [] });
      Object.assign(d, { clock: limpio.clock, period: limpio.period, added: 0, pens: limpio.pens });
      p.datos = d; S.partidos.push(p);
    });
  }
  function borrar(p: Partido): void { cambiar(S => { if (p.id === S.partidoActivo || p.def) return false; S.partidos = S.partidos.filter(x => x.id !== p.id); }); }
  function minutosExtra(id: string, v: string): void { const m = Math.round(Number(v)); if (m >= 1 && m <= 30) ajustes(id, p => { p.etMin = m; }); }
</script>

{#snippet selEquipo(p: Partido, i: number, d: DatosPartido, n: Lado)}
  <select data-ptequipo="{i}|{n}" value={lado(d, n).logoId || ''} onchange={e => elegir(p.id, n, e.currentTarget.value)}>
    <option value="">✍ Escribir el nombre</option>
    {#if p.tipo === 'asoc'}
      {#each libs?.aso ?? [] as x (x.id)}<option value={x.id}>{x.n}</option>{/each}
    {:else}
      {#each grupos(d) as g (g.a.id)}<optgroup label={g.a.n}>{#each g.eq as x (x.id)}<option value={x.id}>{x.n}</option>{/each}</optgroup>{/each}
      {#if libs?.sin.length}<optgroup label="Sin asociación">{#each libs.sin as x (x.id)}<option value={x.id}>{x.n}</option>{/each}</optgroup>{/if}
    {/if}
  </select>
{/snippet}

<div class="ptlist" id="ptList">
  {#each S?.partidos ?? [] as p, i (p.id)}
    {@const d = datosDe(S!, p.id)!}
    {@const activo = p.id === S!.partidoActivo}
    <div class="ptcard" class:activo class:editando={p.id === editado} data-partido={i}>
      <div class="pthead">
        <img class="ptliga" alt="" src={ligaSrc(d)}>
        <b class="ptnom">{#if p.def}<span class="ptdef">DEFAULT</span> {/if}{nombrePartido(d)}</b>
        {#if p.id === editado}<span class="ptbadge ed">✏️ Editando</span>{:else}<button class="mini" data-pteditar={i} onclick={() => editarPartido(p.id)}>✏️ Editar</button>{/if}
        {#if activo}<span class="ptbadge">● Activo</span>{:else}<button class="go" data-ptactivar={i} onclick={() => activar(p)}>Activar</button>{/if}
      </div>
      <div class="ptgrid">
        <label class="fld">Tipo de torneo
          <select data-pttipo={i} value={p.tipo || 'eq'} onchange={e => tipo(p.id, e.currentTarget.value)}>
            <option value="eq">De equipos (de una asociación)</option>
            <option value="asoc">De asociaciones (organiza ARFA)</option>
          </select>
        </label>
        {#if p.tipo !== 'asoc'}<label class="fld">Asociación / torneo
          <select data-ptliga={i} value={d.leagueLogoId || ''} onchange={e => { const v = e.currentTarget.value; editar(p.id, d => { d.leagueLogoId = v; }); }}>
            <option value="">Por omisión ({LOGOS_INCLUIDOS[2].n})</option>
            {#each libs?.tor ?? [] as x (x.id)}<option value={x.id}>{x.n}</option>{/each}
          </select>
        </label>{/if}
        {#each LADOS as n (n)}
          <div class="fld ptequipo"><span>{n === 1 ? 'Local' : 'Visita'}</span>
            <div class="ptlogo"><img alt="" src={equipoSrc(d, n)}>
              <input data-ptnom="{i}|{n}" placeholder={n === 1 ? 'Equipo local' : 'Equipo visita'} value={lado(d, n).name}
                oninput={e => { const v = e.currentTarget.value; editar(p.id, d => { lado(d, n).name = v; }, false); }}></div>
            {@render selEquipo(p, i, d, n)}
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
        {#if !activo && !p.def}<BotonConfirmar class="mini warn" data-ptdel={i} accion={() => borrar(p)}>Borrar</BotonConfirmar>{/if}
      </div>
    </div>
  {/each}
</div>
<div class="row"><button id="ptNuevo" onclick={() => nuevo()}>＋ Nuevo partido</button></div>
<div class="hint">Solo un partido está activo: sus equipos, logos, torneo, textos, colores, marcador y reloj son los que usan el panel, OBS y las tandas. Al activar otro, el actual guarda todo como quedó. <b>✏️ Editar</b> elige qué partido cambian Equipos, Formaciones, Holograma, Textos y Colores (puedes preparar el siguiente mientras uno está al aire). Al elegir un equipo se cargan solos su nombre, su abreviatura y su logo (de la Biblioteca → Logos). El partido DEFAULT no se puede borrar. Los minutos por tiempo solo marcan cuándo se congela el reloj y empieza a correr el descuento.</div>
