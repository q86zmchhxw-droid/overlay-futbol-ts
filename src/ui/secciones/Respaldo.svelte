<!-- Sección "Respaldo": descargar, restaurar e importar los datos de la versión original. -->
<script lang="ts">
  import { panel } from '../panel/contexto.svelte';
  import BotonConfirmar from '../componentes/BotonConfirmar.svelte';

  function descargar(): void {
    const c = panel(); if (!c) return;
    const d = new Date(), pad = (n: number) => String(n).padStart(2, '0');
    const nombre = `respaldo-marcador-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}.json`;
    const blob = new Blob([JSON.stringify(c.respaldoDatos(), null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    c.toast('Respaldo descargado: ' + nombre, true);
  }

  let pendiente: RespaldoPanel | null = $state.raw(null);
  let info = $state('El respaldo guarda marcador, cronómetro, textos, colores, logos (incluidos los subidos), goleadores, penales y la biblioteca de formaciones. Además, cada cambio queda copiado en este navegador y se recupera solo si el servidor pierde los datos de la sala.');
  let archivo: HTMLInputElement;
  function elegir(): void {
    const f = archivo.files![0]; pendiente = null;
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const data = JSON.parse(String(rd.result));
        if (data.app !== 'overlay-futbol' || !data.state) throw new Error('formato');
        pendiente = data;
        const cuando = data.savedAt ? new Date(data.savedAt).toLocaleString('es-CL') : 'fecha desconocida';
        const st = withDefaults(data.state);
        info = `Respaldo del ${cuando}: ${st.team1.name} ${st.team1.score} - ${st.team2.score} ${st.team2.name}. Presiona "Restaurar respaldo" para aplicarlo.`;
      } catch (e) { panel()?.toast('Ese archivo no es un respaldo válido del marcador'); }
    };
    rd.readAsText(f);
  }
  function restaurar(): void {
    const c = panel(); if (!c || !pendiente) return;
    c.respaldoAplicar(pendiente, true);
    pendiente = null; archivo.value = '';
    c.toast('Respaldo restaurado', true);
  }

  // ---- importar datos de la versión original (solo lee sus datos "ofb_…": nunca los modifica ni borra) ----
  interface Encontrado { k: string; sala: string; d: RespaldoPanel; at: number }
  let encontrados: Encontrado[] | null = $state.raw(null);
  function buscar(): void {
    const out: Encontrado[] = [];
    for (const k of Almacen.clavesOriginales()) {
      if (!/^ofb_bk_/.test(k)) continue;
      const d = Almacen.leerOriginal<RespaldoPanel>(k);
      if (!d || !d.state) continue;
      out.push({ k, sala: k.slice(7), d, at: d.savedAt || 0 });
    }
    encontrados = out.sort((a, b) => b.at - a.at);
    const n = encontrados.length;
    panel()?.toast(n ? `Se encontraron ${n} respaldo(s) de la versión actual` : 'No se encontraron datos de la versión actual', !!n);
  }
  const fecha = (t: number) => t ? new Date(t).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : 'fecha desconocida';
  function resumen(x: Encontrado): { t1: string; t2: string; listas: number; bloques: number } {
    const st: Partial<Estado> = x.d.state || {}, td = x.d.tanda as { profiles?: Record<string, { blocks?: unknown[] }> } | null | undefined;
    return {
      t1: st.team1?.name || '—', t2: st.team2?.name || '—', listas: Object.keys(x.d.rosters || {}).length,
      bloques: td ? ['ini', 'ent', 'fin'].reduce((a, p) => a + ((td.profiles || {})[p]?.blocks || []).length, 0) : 0,
    };
  }
  function importar(x: Encontrado): void {
    const c = panel(); if (!c) return;
    // se copia todo y se mezclan las listas de jugadores guardadas; la versión original queda igual
    const S0 = c.S, keep = { palettes: S0.palettes, bib: S0.bib };
    c.respaldoAplicar(JSON.parse(JSON.stringify(x.d)), true);
    const S = c.S;   // (el estado cambió: respaldoAplicar lo reemplaza)
    if (!(x.d.state && x.d.state.palettes && x.d.state.palettes.length) && keep.palettes) S.palettes = keep.palettes;
    if (keep.bib && !(x.d.state && x.d.state.bib)) S.bib = keep.bib;
    S.lock = { on: false }; c.fijarConfig(); c.commit();
    c.toast('Datos importados: ' + (x.d.state.team1?.name || '') + ' vs ' + (x.d.state.team2?.name || ''), true);
  }
</script>

<div class="row"><button id="bkDown" class="go grow" onclick={descargar}>⬇ Descargar respaldo</button></div>
<label>Restaurar desde un archivo de respaldo</label>
<input type="file" id="bkFile" accept=".json,application/json" bind:this={archivo} onchange={elegir}>
<div class="row" style="margin-top:8px"><BotonConfirmar id="bkRestore" class="warn grow" disabled={!pendiente} accion={restaurar}>Restaurar respaldo</BotonConfirmar></div>
<div class="impbox">
  <label>📥 Importar datos de la versión actual (la de tus transmisiones)</label>
  <div class="hint" style="margin-top:0">Busca en este navegador lo que guardó la versión original del marcador y lo <b>copia</b> aquí: equipos, planteles, formaciones, holograma, textos, logos, paletas y tandas. La versión original no se modifica.</div>
  <div id="impList" class="implist">
    {#if encontrados && !encontrados.length}
      <div class="hint">No se encontraron datos de la versión original en este navegador. Abre este panel en el mismo navegador (y computador) donde usas la versión actual.</div>
    {:else if encontrados}
      {#each encontrados as x, i (x.k)}
        {@const r = resumen(x)}
        <div class="it"><span><b>{r.t1} vs {r.t2}</b><small>Sala {x.sala} · guardado {fecha(x.at)} · {r.listas} listas guardadas · {r.bloques} bloques de tanda</small></span><BotonConfirmar data-imp={i} class="go" accion={() => importar(x)}>📥 Importar</BotonConfirmar></div>
      {/each}
    {/if}
  </div>
  <div class="row" style="margin-top:6px"><button id="impScan" onclick={buscar}>🔍 Buscar datos de la versión actual</button></div>
</div>
<div class="hint" id="bkInfo">{info}</div>
