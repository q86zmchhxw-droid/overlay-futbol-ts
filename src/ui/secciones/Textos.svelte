<!-- Sección "Textos": textos del partido y galería de logos del torneo (hasta 15 propios). -->
<script lang="ts">
  import { seguir, panel } from '../panel/contexto.svelte';
  import { PRESETS, reducirImagen } from '../panel/util';
  import Campo from '../componentes/Campo.svelte';
  import BotonConfirmar from '../componentes/BotonConfirmar.svelte';
  const MAX = 15;
  interface Item { n: string; src: Url; id?: string; pre?: boolean }
  const lib = (L: Logos): LogoGaleria[] => (Array.isArray(L.lib) ? L.lib : (L.lib = []));
  const gal = $derived(seguir(c => {
    const propios = lib(c.L), actual = c.L.league || '';
    const items: Item[] = PRESETS.map(([n, src]) => ({ n, src, pre: true }) as Item).concat(propios);
    if (actual && !items.some(x => x.src === actual)) items.unshift({ n: 'Logo actual', src: actual });
    return { items, actual, propios: propios.length };
  }) ?? { items: [] as Item[], actual: '', propios: 0 });

  function usar(x: Item): void { const c = panel(); if (c && c.L.league !== x.src) { c.L.league = x.src; c.commitLogos(); } }
  function quitar(x: Item): void {
    const c = panel(); if (!c) return;
    if (x.id) c.L.lib = lib(c.L).filter(y => y.id !== x.id);
    if (c.L.league === x.src) c.L.league = DEFAULT_LOGOS.league;
    c.commitLogos();
  }
  async function subir(e: Event): Promise<void> {
    const inp = e.currentTarget as HTMLInputElement, f = inp.files![0]; inp.value = ''; if (!f) return;
    const c = panel(); if (!c) return;
    if (lib(c.L).length >= MAX) { c.toast('Ya tienes 15 logos: borra uno para subir otro'); return; }
    try {   // 240 px en WebP (liviano para los servidores; mantiene la transparencia)
      const u = await reducirImagen(f, 240, 'webp');
      lib(c.L).push({ id: 'lg' + Date.now().toString(36), n: (f.name || 'Logo').replace(/\.[^.]+$/, '').slice(0, 30), src: u });
      c.L.league = u; c.commitLogos();
    } catch { c.toast('No se pudo leer esa imagen'); }
  }
  const CAMPOS = [['subtitle', 'Franja bajo el marcador', ''], ['introTitle', 'Presentación – título', ''], ['introSub', 'Presentación – subtítulo (categoría)', ''],
    ['resultTitle', 'Título del resultado', ''], ['halfTitle', 'Título del entretiempo', ''], ['stadium', 'Estadio (aparece abajo en el entretiempo)', 'Ej: Estadio Municipal de Quillota']] as const;
</script>

<div class="fgrid">
  {#each CAMPOS as [ruta, etiqueta, ej] (ruta)}
    <div class="fld"><label>{etiqueta}</label><Campo {ruta} placeholder={ej || undefined} /></div>
  {/each}
</div>
<div class="sep"></div>
<div class="lghead"><span class="ol">Logo del torneo / asociación</span><span class="lgcnt" id="lgCnt">{gal.items.length ? `${gal.propios} / ${MAX} propios` : ''}</span></div>
<div class="lggal" id="lgGal">
  {#each gal.items as x, i (x.id || x.n + x.src.length)}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="lg{x.src === gal.actual ? ' on' : ''}" data-lgi={i} title={x.n} onclick={() => usar(x)}><img alt="" src={x.src}>{#if x.pre}<small>{x.n}</small>{:else}<BotonConfirmar class="x" data-lgdel={i} title="Quitar" detener accion={() => quitar(x)}>✕</BotonConfirmar>{/if}</div>
  {/each}
  {#if gal.items.length}
    <label class="lg lgadd{gal.propios >= MAX ? ' dis' : ''}"><b>＋</b>Subir logo<input type="file" accept="image/*" data-up="league" disabled={gal.propios >= MAX} onchange={subir}></label>
  {/if}
</div>
<div class="hint">Toca un logo para usarlo (borde verde = el que está en pantalla). Puedes subir hasta 15 logos propios; quedan guardados para los próximos partidos.</div>
