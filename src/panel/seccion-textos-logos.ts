// Textos del partido y logos (galería del torneo).
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- textos, logos, colores ----
document.querySelectorAll<ElementoUI>('[data-f]').forEach(i => i.oninput = () => { set(S, i.dataset.f, i.value); paint(); publish(); });
document.querySelectorAll<ElementoUI>('[data-c]').forEach(i => i.oninput = () => { S.colors[i.dataset.c!] = i.value; publish(); paintPalettes(); });
document.querySelectorAll<ElementoUI>('[data-logo]').forEach(sel => sel.onchange = () => { if (sel.value !== '__custom') { L[lkey(sel.dataset.logo)] = sel.value; commitLogos(); } });
function lkey(k) { return k === 'team1' ? logoKey(S, 1) : k === 'team2' ? logoKey(S, 2) : k; }
document.querySelectorAll<ElementoUI>('[data-up]').forEach(inp => inp.onchange = () => {
  const f = inp.files![0]; if (!f) return;
  if (inp.dataset.up === 'league') { lgUpload(f); inp.value = ''; return; }
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 300 / Math.max(img.width, img.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
    L[lkey(inp.dataset.up)] = cv.toDataURL('image/png'); commitLogos(); inp.value = '';
  };
  img.src = URL.createObjectURL(f);
});
$('swap').onclick = () => {
  if (document.activeElement && document.activeElement !== document.body) (document.activeElement as HTMLElement).blur();
  S.team1.logo = logoKey(S, 1); S.team2.logo = logoKey(S, 2);   // cada equipo se lleva su logo
  [S.team1, S.team2] = [S.team2, S.team1]; [S.pens.t1, S.pens.t2] = [S.pens.t2, S.pens.t1];
  commit();   // un solo mensaje: nombre y logo no pueden quedar desfasados
};
$('resetAll').onclick = e => confirmClick((e.currentTarget as ElementoUI), () => {   // los logos subidos y las paletas propias se conservan
  const lib = L.lib, pals = S.palettes; S = withDefaults(); if (pals) S.palettes = pals; L = Object.assign({}, DEFAULT_LOGOS); if (lib) L.lib = lib; commit(); commitLogos();
});

// ---- logos del torneo: galería (hasta 15 propios + los de fábrica); borde verde = el que está en pantalla ----
const LG_MAX = 15;
const lgLib = (): LogoGaleria[] => Array.isArray(L.lib) ? L.lib : (L.lib = []);
function lgUpload(f) {
  if (lgLib().length >= LG_MAX) return toast('Ya tienes 15 logos: borra uno para subir otro');
  const img = new Image();
  img.onload = () => {   // 240 px en WebP (liviano para los servidores; mantiene la transparencia)
    const k = Math.min(1, 240 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
    cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
    let u = cv.toDataURL('image/webp', .9); if (!u.startsWith('data:image/webp')) u = cv.toDataURL('image/png');
    lgLib().push({ id: 'lg' + Date.now().toString(36), n: (f.name || 'Logo').replace(/\.[^.]+$/, '').slice(0, 30), src: u });
    L.league = u; commitLogos(); URL.revokeObjectURL(img.src);
  };
  img.onerror = () => toast('No se pudo leer esa imagen');
  img.src = URL.createObjectURL(f);
}
function paintLogoGal() {
  const g = $('lgGal'); if (!g) return;
  const lib = lgLib(), cur = L.league || '', items: { n: string; src: Url; id?: string; pre?: boolean; cur?: boolean }[] = PRESETS.map(([n, p]) => ({ n, src: p, pre: true }) as { n: string; src: Url; pre?: boolean }).concat(lib);
  if (cur && !items.some(x => x.src === cur)) items.unshift({ n: 'Logo actual', src: cur, cur: true });
  const key = items.map(x => (x.id || x.n) + (x.src === cur ? '*' : '') + x.src.length).join('|') + lib.length;
  if (g.dataset.k === key) return; g.dataset.k = key;
  g.innerHTML = items.map((x, i) => `<div class="lg${x.src === cur ? ' on' : ''}" data-lgi="${i}" title="${TND_esc(x.n)}"><img alt="" src="${TND_esc(x.src)}">${x.pre ? `<small>${TND_esc(x.n)}</small>` : `<button class="x" data-lgdel="${i}" title="Quitar">✕</button>`}</div>`).join('')
    + `<label class="lg lgadd${lib.length >= LG_MAX ? ' dis' : ''}"><b>＋</b>Subir logo<input type="file" accept="image/*" data-up="league" ${lib.length >= LG_MAX ? 'disabled' : ''}></label>`;
  g._items = items;
  $('lgCnt').textContent = `${lib.length} / ${LG_MAX} propios`;
  const up = g.querySelector<ElementoUI>('[data-up="league"]'); up!.onchange = () => { const f = up!.files![0]; if (f) lgUpload(f); up!.value = ''; };
}
$('lgGal').addEventListener('click', e => {
  const g = $('lgGal'), d = (e.target as ElementoUI).closest<ElementoUI>('[data-lgdel]');
  if (d) {
    e.stopPropagation(); const x = g._items![+d.dataset.lgdel!]; if (!x) return;
    return confirmClick(d, () => {
      if (x.id) L.lib = lgLib().filter(y => y.id !== x.id);
      if (L.league === x.src) L.league = DEFAULT_LOGOS.league;
      commitLogos();
    });
  }
  const t = (e.target as ElementoUI).closest<ElementoUI>('[data-lgi]'); if (!t) return;
  const x = g._items![+t.dataset.lgi!]; if (x && L.league !== x.src) { L.league = x.src; commitLogos(); }
});
