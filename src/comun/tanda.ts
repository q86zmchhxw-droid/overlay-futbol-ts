// Vista de la tanda: dibujo de cada bloque (HTML) y ajuste de textos (TypeScript estricto).
// ── Dibujo de cada bloque ──
// Colores de la tanda: además de principal/oscuro/acento se derivan las transparencias y los tonos del fondo,
// así una paleta nueva cambia toda la tanda (no quedan restos del verde/amarillo original)
function TND_hex(x: unknown): number[] { let h = String(x || '').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return isNaN(n) ? [0, 0, 0] : [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function TND_vars(g: Tanda['g']): [string, string][] {
  const A = TND_hex(g.acc), M = TND_hex(g.main), D = TND_hex(g.dark);
  const mix = (c: number[], k: number, t = [0, 0, 0]) => c.map((v, i) => Math.round(v * (1 - k) + t[i] * k));
  const rgba = (c: number[], a: number | string) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, hex = (c: number[]) => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  const deep = mix(D, .5), lite = mix(M, .25, [255, 255, 255]);
  const out: [string, string][] = [['--main', g.main], ['--dark', g.dark], ['--acc', g.acc], ['--tb1', hex(mix(M, .3))], ['--tb2', hex(mix(D, .35))], ['--mA45', rgba(lite, .45)], ['--dd92', rgba(D, .92)]];
  for (const a of ['16', '25', '3', '35', '4', '5', '8', '9']) out.push(['--a' + a, rgba(A, '.' + a)]);
  for (const a of ['75', '85', '88', '95']) out.push(['--dp' + a, rgba(deep, '.' + a)]);
  return out;
}
// Instagram y WhatsApp con su ícono real (auspiciadores)
const TND_soc = (b: BloqueTanda | Record<string, any>, cls = 'soc'): string => (b.ig || b.wa) ? `<div class="${cls}">${b.ig ? `<span><img class="ic" src="icons/instagram.png" alt="Instagram">${TND_esc(b.ig)}</span>` : ''}${b.wa ? `<span><img class="ic" src="icons/whatsapp.png" alt="WhatsApp">${TND_esc(b.wa)}</span>` : ''}</div>` : '';
const TND_img = (src: unknown, cls = ''): string => { const u = urlSegura(src); return u ? `<img class="${TND_esc(cls)}" src="${TND_esc(u)}" alt="">` : ''; };
/** Colores de un bloque que se usan dentro de style="…": solo se aceptan colores #hex (seguridad). */
const TND_COLORES = ['c1', 'c2', 'card', 'icol', 'circ', 'tag', 'bar', 'col', 'col2'];
function TND_seguro(b: BloqueTanda): BloqueTanda {
  const o: BloqueTanda = { ...b };
  for (const k of TND_COLORES) if (o[k]) o[k] = colorSeguro(o[k], 'transparent');
  return o;
}
const TND_kf = new Set<string>();
function TND_rotKF(n: number): string {   // animación de rotación para n ofertas
  const k = 'tnrot' + n; if (TND_kf.has(k)) return k; TND_kf.add(k);
  const p = 100 / n, st = document.createElement('style');
  st.textContent = `@keyframes ${k} { 0% { opacity:0; transform:translateY(40px); } ${(p * .12).toFixed(2)}%,${(p * .9).toFixed(2)}% { opacity:1; transform:none; } ${p.toFixed(2)}%,100% { opacity:0; transform:translateY(-40px); } }`;
  document.head.appendChild(st); return k;
}
function TND_render(b: BloqueTanda, S: Estado | null, L: Logos | null): string {
  b = TND_seguro(BibliotecaRecursos.resolverBloque(BibliotecaRecursos.expandirBloque(b, S), L));   // {llaves} → sus valores; imágenes nombradas (lib:id) → su imagen; colores validados
  const e = TND_esc, br = TND_br, img = TND_img, m: DatosEquipoTanda[] = S ? TND_match(S, L) : [{} as DatosEquipoTanda, {} as DatosEquipoTanda];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const S1: Record<string, any> = S || { team1: {}, team2: {} };   // equipos (vacíos si aún no llega el estado)
  return TND_def(b.type)?.html(b, e, img, br, m, S1, S, L) ?? '';
}
// Franja inferior: escudos y nombres completos con el marcador del momento
function TND_strip(T: Tanda, S: Estado, L: Logos | null): string {
  const m = TND_match(S, L), P: Partial<PerfilTandaDatos> = T.profiles[T._prof!] || {}, mid = T._prof === 'ini' ? 'vs' : `${TND_esc(m[0].score)} – ${TND_esc(m[1].score)}`;
  const tm = (x: DatosEquipoTanda) => `<span class="tmc">${TND_img(x.logo)}<span>${TND_esc(x.name)}</span></span>`;   // escudo arriba, nombre abajo
  return `<div class="t">${TND_esc(P.stripT || '')}</div><div class="s">${tm(m[0])}<b>${mid}</b>${tm(m[1])}</div>`;
}

// Textos largos: se achican solos hasta caber (mide el texto real, sin afectar las animaciones)
const TND_FIT_FRANJA: [string, number, number?][] = [['.s .tmc > span', 420]];
function TND_fit(e: HTMLElement, tipo?: string): void {
  const ty = tipo || (e.className.match(/k-(\w+)/) || [])[1], fit = ty === 'strip' ? TND_FIT_FRANJA : ty && TND_def(ty)?.fit; if (!fit) return;
  for (const [sel, max, maxH] of fit) e.querySelectorAll<HTMLElement>(sel).forEach(x => {
    if (maxH) {   // texto que se corta en varias líneas: se achica solo si pasa del alto disponible
      x.style.fontSize = ''; let fs = parseFloat(getComputedStyle(x).fontSize); const min = fs * .4;
      while (x.offsetHeight > maxH && fs > min) { fs *= .94; x.style.fontSize = fs + 'px'; }
      return;
    }
    x.style.fontSize = ''; x.style.whiteSpace = 'nowrap'; x.style.width = 'max-content';
    let fs = parseFloat(getComputedStyle(x).fontSize); const min = fs * .4;
    while (x.offsetWidth > max && fs > min) { fs *= .94; x.style.fontSize = fs + 'px'; }
    x.style.whiteSpace = ''; x.style.width = '';
  });
}

