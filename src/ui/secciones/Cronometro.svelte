<!-- Sección "Cronómetro": reloj, tiempo agregado y periodo. Al iniciar el reloj se activa el
     bloqueo "Partido en curso" (lo maneja el panel: bloqueado/bloquear del contexto). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { estado, cambiar, panel } from '../panel/contexto.svelte';
  import BotonConfirmar from '../componentes/BotonConfirmar.svelte';
  const S = $derived(estado());

  // el reloj se redibuja solo, 5 veces por segundo
  let reloj = $state('00:00');
  onMount(() => {
    const t = setInterval(() => { const c = panel(); if (c) reloj = fmtClock(clockMs(c.S.clock)); }, 200);
    return () => clearInterval(t);
  });

  function iniciarPausar(): void {
    cambiar((S, c) => {
      const r = S.clock;
      if (r.running) { r.baseMs = clockMs(r); r.running = false; } else { r.startedAt = c.ahora(); r.running = true; }
      // al iniciar el reloj se bloquea la configuración del partido (se puede desbloquear con el candado)
      if (r.running && !c.bloqueado() && !c.sinBloqueo) { c.bloquear(true, '🔒 Partido en curso: Pre-partido bloqueado para evitar cambios por error'); return false; }
    });
  }
  function ajustar(seg: number): void { cambiar((S, c) => { const r = S.clock; r.baseMs = Math.max(0, clockMs(r) + seg * 1000); r.startedAt = c.ahora(); }); }

  let tiempo = $state('');
  function fijar(): void {
    cambiar((S, c) => {
      const m = tiempo.trim().match(/^(\d{1,3})(?::(\d{1,2}))?$/);
      if (!m) { c.toast('Escribe el tiempo como mm:ss, por ejemplo 40:00'); return false; }
      S.clock.baseMs = (Number(m[1]) * 60 + Number(m[2] || 0)) * 1000; S.clock.startedAt = c.ahora(); tiempo = '';
    });
  }
  let agregado = $state('');
  function agregar(): void {
    cambiar((S, c) => {
      const v = parseInt(agregado, 10);
      if (!(v >= 0 && v <= 30)) { c.toast('Escribe los minutos agregados (0 a 30)'); return false; }
      S.added = v; agregado = '';
    });
  }
  /** Atajo: barra espaciadora = iniciar/pausar (cuando no se está escribiendo). */
  function tecla(e: KeyboardEvent): void {
    if (e.code === 'Space' && !['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(document.activeElement!.tagName)) { e.preventDefault(); iniciarPausar(); }
  }
  const AJUSTES = [[-60, '−1 min'], [60, '+1 min'], [-1, '−1 s'], [1, '+1 s']] as const;
  const PERIODOS = [['1T', '1T'], ['ET', 'ENTRETIEMPO'], ['2T', '2T'], ['FINAL', 'FINAL']] as const;
</script>

<svelte:document onkeydown={tecla} />

<div class="clock" id="clk">{reloj}</div>
<div class="row">
  <button class="{S?.clock.running ? 'warn' : 'go'} grow" id="startStop" onclick={iniciarPausar}>{S?.clock.running ? '⏸ Pausar' : '▶ Iniciar'}</button>
  <BotonConfirmar class="warn" id="resetClk" accion={() => cambiar(S => { S.clock = { running: false, startedAt: 0, baseMs: 0 }; })}>Reiniciar</BotonConfirmar>
</div>
<div class="row">
  {#each AJUSTES as [s, txt] (s)}<button data-adj={s} onclick={() => ajustar(s)}>{txt}</button>{/each}
</div>
<div class="row">
  <input type="text" id="setTime" placeholder="mm:ss (ej. 40:00)" style="flex:1" bind:value={tiempo}>
  <button id="setBtn" onclick={fijar}>Fijar</button>
</div>
<label>Tiempo agregado (cuadro bajo el reloj)</label>
<div class="row">
  {#each [1, 2, 3, 4, 5] as m (m)}<button data-add={m} class={S?.added === m ? 'on' : ''} onclick={() => cambiar(S => { S.added = m; })}>+{m}</button>{/each}
  <input type="text" id="addIn" placeholder="min" style="width:64px" bind:value={agregado}><button id="addBtn" onclick={agregar}>OK</button>
  <button id="addOff" class={S && S.added > 0 ? 'on' : 'off'} onclick={() => cambiar(S => { S.added = 0; })}>Quitar</button>
</div>
<label>Periodo</label>
<div class="row">
  {#each PERIODOS as [k, txt] (k)}<button data-per={k} onclick={() => cambiar(S => { S.period = k; })}>{txt}</button>{/each}
  <input type="text" id="period" style="width:110px" value={S?.period ?? ''} oninput={e => cambiar(S => { S.period = e.currentTarget.value; }, false)}>
</div>
<div class="hint">Atajo: barra espaciadora = iniciar/pausar (cuando no estás escribiendo).</div>
