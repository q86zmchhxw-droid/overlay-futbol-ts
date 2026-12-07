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
  b = TND_seguro(BibliotecaRecursos.expandirBloque(b, S));   // {llaves} de la Biblioteca → sus valores; colores validados
  const e = TND_esc, br = TND_br, img = TND_img, m: DatosEquipoTanda[] = S ? TND_match(S, L) : [{} as DatosEquipoTanda, {} as DatosEquipoTanda];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const S1: Record<string, any> = S || { team1: {}, team2: {} };   // equipos (vacíos si aún no llega el estado)
  switch (b.type) {
    case 'match': return `<div class="comp">${e(b.comp)}</div><div class="ph">${e(b.phase)}</div>
      <div class="vsrow"><div class="tm l">${img(m[0].logo)}<b>${e(m[0].name)}</b></div><div class="vs">VS</div><div class="tm r">${img(m[1].logo)}<b>${e(m[1].name)}</b></div></div>
      <div class="info"><span>🏟️ ${e(b.venue)}</span><span>📅 ${e(b.date)}</span><span>🕒 ${e(b.time)}</span></div>`;
    case 'path': {
      const col = (n: Lado) => { const t = S1['team' + n] || {}, rows: RondaCamino[] = ((t.holo || {}).path || []).filter((r: RondaCamino) => (r.rival || '').trim() || r.gf !== '' && r.gf != null && r.gf !== '');
        const st = typeof holoStats === 'function' ? holoStats(rows) : null;
        const res = (r: RondaCamino): [string, string] => { const a = +r.gf, c = +r.gc; if (r.gf === '' || r.gc === '') return ['', '']; if (a > c) return ['G', 'w']; if (a < c) return ['P', 'l']; return r.pen ? ['PEN', 'p'] : ['E', 'd']; };
        return `<div class="pc${rows.length > 4 ? ' many' : ''}"><div class="ph2">${img(m[n - 1].logo)}<b>${e(m[n - 1].name)}</b></div>
          ${rows.length ? rows.map((r: RondaCamino, i: number) => { const [tx, cl] = res(r); return `<div class="pr" style="animation-delay:${.6 + i * .15 + (n - 1) * .1}s"><span class="rd">${e(r.round)}</span><span class="rv">${e(r.rival)}</span><span class="sc">${e(r.gf)} - ${e(r.gc)}${r.pen ? ` <small>(${e(r.pen)})</small>` : ''}</span><span class="rs ${cl}">${tx}</span></div>`; }).join('') : '<div class="pr none">Sin resultados cargados</div>'}
          ${st && rows.length ? `<div class="pst"><span><b>${st.gf}</b> goles a favor</span><span><b>${st.gc}</b> en contra</span><span><b>${st.vallas}</b> vallas invictas</span></div>` : ''}</div>`; };
      return `<div class="lead">${e(b.title)}</div><div class="pcs">${col(1)}${col(2)}</div>`;
    }
    case 'xi': {
      const n = b.team === '2' ? 2 : 1, t = S1['team' + n] || {}, X: Partial<OnceTitular> = typeof xiLines === 'function' && t.xi ? xiLines(t) : {}, rows: [string, string, string][] = [];
      (typeof XI_KEYS !== 'undefined' ? XI_KEYS : []).forEach(k => (X[k] || []).forEach((p: Puesto) => { if (p.name) rows.push([p.num, p.name, XI_POS[k]]); }));
      const dt = TND_dt(t), K = TND_KIT[m[n - 1].kit] || TND_KIT.qui;
      return `<div class="side" style="--k1:${K[0]};--k2:${K[1]}">${img(m[n - 1].logo)}<b>${e(m[n - 1].name)}</b><div class="fm">${e(t.formation || '')}</div>${dt ? `<div class="dt"><small>DIRECTOR TÉCNICO</small>${e(dt)}</div>` : ''}</div>
        <div class="lst"><div class="lead">${e(b.title)}</div>${rows.length ? `<div class="pls">${rows.map((r, i) => `<div class="pl" style="animation-delay:${.5 + i * .07}s"><i style="background:${K[0]};color:${K[1]}">${e(r[0])}</i><span>${e(r[1])}</span><small>${e(r[2])}</small></div>`).join('')}</div>` : '<div class="none">Formación por confirmar</div>'}</div>`;
    }
    case 'refs': {
      const R = [['ÁRBITRO CENTRAL', b.ref], ['ASISTENTE 1', b.a1], ['ASISTENTE 2', b.a2], ['CUARTO ÁRBITRO', b.fourth]];
      return `<div class="lead">${e(b.title)}</div><div class="terna">${R.map(([r, n], i) => `<div class="rf" style="animation-delay:${.4 + i * .12}s"><span>🧑‍⚖️</span><small>${r}</small><b>${e(n || '—')}</b></div>`).join('')}</div>
        <div class="dts">${[1, 2].map(n => `<div class="dtc">${img(m[n - 1].logo)}<div><small>DIRECTOR TÉCNICO · ${e(m[n - 1].name)}</small><b>${e(TND_dt(S1['team' + n] || {}) || '—')}</b></div></div>`).join('')}</div>`;
    }
    case 'count': return `<div class="ttl2">${e(b.title)}</div><div class="clk">${String(Math.max(1, +b.mins || 5)).padStart(2, '0')}:00</div>
      <div class="vsm"><div class="tmc">${img(m[0].logo)}<span>${e(m[0].name)}</span></div><i>VS</i><div class="tmc">${img(m[1].logo)}<span>${e(m[1].name)}</span></div></div><div class="sub">${e(b.sub)}</div>`;
    case 'kickoff': return `<div class="flash"></div>${img(m[0].logo, 'k1')}${img(m[1].logo, 'k2')}<div class="ttl2">${e(b.title)}</div><div class="sub">${e(b.sub)}</div>`;
    case 'fulltime': {
      const F = TND_final(S1 as Estado, L), w = F.w - 1;
      return `<div class="ttl2">${e(b.title)}</div>
        <div class="row3"><div class="tm${w === 0 ? ' win' : ''}">${img(m[0].logo)}<b>${e(m[0].name)}</b></div><div class="num">${e(m[0].score)}<span>-</span>${e(m[1].score)}</div><div class="tm${w === 1 ? ' win' : ''}">${img(m[1].logo)}<b>${e(m[1].name)}</b></div></div>
        ${F.pen ? `<div class="pens">Penales: ${m[0].pens} - ${m[1].pens}</div>` : ''}<div class="sub">${e(b.sub)}</div>`;
    }
    case 'mvp': {
      const n = b.team === '2' ? 2 : 1, K = TND_KIT[m[n - 1].kit] || TND_KIT.qui;
      return `<div class="stars">${'★'.repeat(5).split('').map((x, i) => `<i style="animation-delay:${.8 + i * .12}s">★</i>`).join('')}</div><div class="ttl2">${e(b.title)}</div>
        <div class="card2"><div class="ph3">${b.photo ? img(b.photo) : `<svg viewBox="0 0 200 200"><path d="M50 30 L80 18 Q100 34 120 18 L150 30 L182 62 L158 86 L148 76 L148 186 L52 186 L52 76 L42 86 L18 62 Z" fill="${K[0]}" stroke="${K[2]}" stroke-width="5"/><text x="100" y="140" text-anchor="middle" font-family="Poppins,Arial" font-weight="800" font-size="72" fill="${K[1]}">${e(b.num)}</text></svg>`}</div>
        <div class="who">${img(m[n - 1].logo)}<b>${e(b.player)}</b><small>${b.num ? '#' + e(b.num) + ' · ' : ''}${e(m[n - 1].name)}</small>${b.note ? `<em>${e(b.note)}</em>` : ''}</div></div>`;
    }
    case 'champ': return '';   // el overlay muestra su banner de campeón mientras este bloque está al aire
    case 'credits': {
      const ls = TND_lines(b.lines).map(l => l.split('|').map(x => x.trim()));
      const R = TND_roll(b);
      return `${img(b.logo, 'clogo')}<div class="roll" style="--rd:-${R.dist}px;animation-duration:${R.secs}s"><div class="ct2">${e(b.title)}</div>${ls.map(l => `<div class="cr"><small>${e(l[0] || '')}</small><b>${e(l[1] || '')}</b></div>`).join('')}</div>`;
    }
    case 'bye': return `${img(b.logo, 'blogo')}<div class="ttl2">${e(b.title)}</div><div class="sub">${e(b.sub)}</div>
      <div class="ct">${b.ig ? `<div><img class="ic" src="icons/instagram.png" alt="Instagram">${e(b.ig)}</div>` : ''}${b.wa ? `<div><img class="ic" src="icons/whatsapp.png" alt="WhatsApp">${e(b.wa)}</div>` : ''}</div>`;
    case 'open': return `<div class="bar b1" style="background:${b.c1}"></div><div class="bar b2" style="background:${b.c2}"></div>${b.logo2 ? `<div class="logos2">${img(b.logo || (leagueLogo(S, L)))}${img(b.logo2)}</div>` : img(b.logo || (leagueLogo(S, L)), 'logo')}
      <div class="ttl">${[...(b.title || '')].map((c, i) => `<span style="animation-delay:${.6 + i * .05}s">${c === ' ' ? '&nbsp;' : e(c)}</span>`).join('')}</div>
      <div class="sub">${e(b.sub)}</div><div class="shine"></div>`;
    case 'res': {
      const col = (x: DatosEquipoTanda, k?: number) => `<div class="col"><small>${e(b.gl)}</small>${x.goals.length ? x.goals.slice(0, 5).map(g => `<div class="gl">⚽ ${e(g)}</div>`).join('') + (x.goals.length > 5 ? `<div class="gl">+${x.goals.length - 5} más</div>` : '') : '<div class="gl none">Sin goles</div>'}
        <small>${e(b.cl)}</small><div class="crd"><span><i class="y"></i><b>${x.yellow}</b> ${x.yellow === 1 ? 'amarilla' : 'amarillas'}</span><span><i class="r"></i><b>${x.red}</b> ${x.red === 1 ? 'roja' : 'rojas'}</span></div></div>`;
      return `<div class="card"><div class="hd">${e(b.head)}</div>
        <div class="sc"><div class="tm">${img(m[0].logo)}<b>${e(m[0].name)}</b></div><div class="num"><i>${e(m[0].score)}</i><span> - </span><i>${e(m[1].score)}</i>${S && TND_final(S, L).pen ? `<div class="pn">Penales ${m[0].pens} - ${m[1].pens}</div>` : ''}</div><div class="tm">${img(m[1].logo)}<b>${e(m[1].name)}</b></div></div>
        <div class="det">${col(m[0])}${col(m[1])}</div></div>`;
    }
    case 'pres': return `<div class="lead">${e(b.lead)}</div>
      <div class="spn" style="background:${b.card}"><div class="ico${b.logo ? ' img' : ''}" style="${b.logo ? '' : `background:linear-gradient(135deg,${b.icol},#00000088)`}">${b.logo ? img(b.logo) : e(b.icon)}</div><div class="nm" style="color:${b.col}">${br(b.name)}<small>${e(b.slogan)}</small></div></div>
      <div class="info">${e(b.info)}</div>${TND_soc(b)}`;
    case 'avA': return `<div class="pic" style="background:radial-gradient(circle at 40% 35%,#ffffff55,${b.circ} 70%)">${b.img ? img(b.img) : `<span>${e(b.icon)}</span>`}</div>
      <div class="brand">${e(b.brand)}</div><div class="h">${br(b.head)}</div><div class="d">${e(b.desc)}</div>
      ${b.price ? `<div class="tag" style="background:${b.tag}"><small>${e(b.pTop)}</small><b>${e(b.price)}</b><small>${e(b.pBot)}</small></div>` : ''}
      <div class="bot" style="background:${b.bar}">${b.phone ? `<span>${e(b.phone)}</span>` : ''}${b.addr ? `<span>${e(b.addr)}</span>` : ''}${b.ig ? `<span><img class="ic" src="icons/instagram.png" alt="Instagram">${e(b.ig)}</span>` : ''}${b.wa ? `<span><img class="ic" src="icons/whatsapp.png" alt="WhatsApp">${e(b.wa)}</span>` : ''}</div>`;
    case 'avB': {
      const of = TND_lines(b.offers).map(l => l.split('|').map(x => x.trim())), n = Math.max(1, of.length), k = TND_rotKF(n);
      const parts = String(b.ticker || '').split('·').map(x => x.trim()).filter(Boolean);
      return `<div class="lft" style="background:linear-gradient(180deg,${b.col},${b.col2})"><div class="ico">${b.logo ? img(b.logo) : e(b.icon)}</div><div class="nm">${br(b.name)}<small>${e(b.slogan)}</small></div>
        <div class="rot">${of.map((o, i) => `<div style="animation:${k} ${n * 3}s ${i * 3}s infinite">${e(o[0] || '')}<b>${e(o[1] || '')}</b>${e(o[2] || '')}</div>`).join('')}</div></div>
        <div class="btm" style="background:linear-gradient(180deg,${b.col2},#00000099)"><div class="tk" style="animation-duration:${Math.max(12, (b.ticker || '').length * .22)}s">${parts.map(e).join(' <span>★</span> ')}</div><div class="ph">${b.contact ? `<span>${e(b.contact)}</span>` : ''}${b.ig ? `<span><img class="ic" src="icons/instagram.png" alt="Instagram">${e(b.ig)}</span>` : ''}${b.wa ? `<span><img class="ic" src="icons/whatsapp.png" alt="WhatsApp">${e(b.wa)}</span>` : ''}</div></div>
        <div class="live">● EN VIVO</div>`;
    }
    case 'avC': {
      const it = (b.items || []).slice(0, 9);
      return `<div class="lead"><small>${e(b.small)}</small>${e(b.title)}</div>
        <div class="grid${it.length > 6 ? ' small' : ''}" style="grid-template-columns:repeat(${Math.min(3, Math.max(1, it.length))},1fr)">${it.map((w: Record<string, string>, i: number) => `<div class="lg" style="animation-delay:${.3 + i * .15}s, ${1.2 + i * .2}s">${w.img ? img(w.img) : `<span>${e(w.icon)}</span>`}<b>${e(w.name)}</b><small>${e(w.cat)}</small>${TND_soc(w, 'soc2')}</div>`).join('')}</div>`;
    }
    case 'vArfa': case 'vPva': case 'vUser': { const u = TND_clipSrc(b); if (!u) return `<div class="novid">📚 Elige un video de la Biblioteca para este bloque</div>`; return `<video class="clipv" muted playsinline preload="auto" data-src="${e(u)}" src="${e(urlSegura(TND_src(u)))}"></video>`; }
    case 'promo': return `<div class="q">${e(b.q1)} <em>${e(b.q2)}</em></div>
      <ul>${TND_lines(b.items).map((l, i) => `<li style="animation-delay:${.8 + i * .2}s">${e(l)}</li>`).join('')}</ul>
      ${TND_media(b) === 'video' ? `<div class="mock vid"><video muted playsinline preload="auto"></video><video muted playsinline preload="auto"></video><div class="rec">● EN VIVO</div></div>`
        : TND_media(b) === 'photo' && b.img ? `<div class="mock photo">${img(b.img)}</div>` : `<div class="mock"><div class="pitch"></div><div class="mb"><i class="y">${leagueLogo(S, L) ? `<img src="${e(leagueLogo(S, L))}" alt="" style="height:30px">` : 'LIGA'}</i><i>${e(m[0].abbr)}</i><i class="y">${e(m[0].score)} - ${e(m[1].score)}</i><i>${e(m[1].abbr)}</i><i class="d">45:00</i></div><div class="rec">● EN VIVO</div><div class="pl">⚽</div></div>`}
      <div class="ct">${b.ig ? `<div><img class="ic" src="icons/instagram.png" alt="Instagram">${e(b.ig)}</div>` : ''}${b.wa ? `<div><img class="ic" src="icons/whatsapp.png" alt="WhatsApp">${e(b.wa)}</div>` : ''}</div>`;
    case 'tor': return `<div class="lead"><small>${e(b.small)}</small>${e(b.title)}</div>
      <div class="fxs">${(b.items || []).slice(0, 4).map((f: Record<string, string>, i: number) => `<div class="fx" style="animation-delay:${.3 + i * .2}s"><div class="dt">${e(f.date)}<small>${e(f.time)}</small></div><div class="t">${e(f.home)}</div><div class="vs">VS</div><div class="t r">${e(f.away)}</div></div>`).join('')}</div>
      <div class="msg">${e(b.msg)}</div>`;
    case 'close': return `${img(m[0].logo, 'lg l1')}${img(m[1].logo, 'lg l2')}
      <div class="ring"><svg viewBox="0 0 420 420"><circle cx="210" cy="210" r="190" fill="rgba(4,22,10,.85)" stroke="rgba(255,255,255,.15)" stroke-width="20"/><circle class="arc" cx="210" cy="210" r="190" fill="none" stroke="var(--acc)" stroke-width="20" stroke-linecap="round" stroke-dasharray="1193.8" stroke-dashoffset="0"/></svg><div class="n">${Math.max(1, +b.secs || 10)}</div></div>
      <div class="ttl"><small>${e(b.small)}</small>${e(b.title)}</div>`;
  }
  return '';
}
// Franja inferior: escudos y nombres completos con el marcador del momento
function TND_strip(T: Tanda, S: Estado, L: Logos | null): string {
  const m = TND_match(S, L), P: Partial<PerfilTandaDatos> = T.profiles[T._prof!] || {}, mid = T._prof === 'ini' ? 'vs' : `${TND_esc(m[0].score)} – ${TND_esc(m[1].score)}`;
  const tm = (x: DatosEquipoTanda) => `<span class="tmc">${TND_img(x.logo)}<span>${TND_esc(x.name)}</span></span>`;   // escudo arriba, nombre abajo
  return `<div class="t">${TND_esc(P.stripT || '')}</div><div class="s">${tm(m[0])}<b>${mid}</b>${tm(m[1])}</div>`;
}

// Textos largos: se achican solos hasta caber (mide el texto real, sin afectar las animaciones)
const TND_FIT: Record<string, [string, number, number?][]> = { open: [['.ttl', 1780], ['.sub', 1780]], res: [['.hd', 1260], ['.num', 470], ['.tm b', 400], ['.gl', 560], ['.crd', 560]], pres: [['.lead', 1800], ['.spn .nm', 560], ['.spn .nm small', 560], ['.info', 1800], ['.soc', 1700]],
  avA: [['.brand', 900], ['.h', 920], ['.d', 900], ['.tag b', 280], ['.bot', 1840]], avB: [['.lft .nm', 390], ['.lft .nm small', 390], ['.rot div', 360], ['.btm .ph', 1440]],
  avC: [['.lead', 1700], ['.lg b', 400], ['.lg small', 400], ['.lg .soc2', 400]], promo: [['.q', 1000, 330], ['li', 960], ['.ct div', 560]], tor: [['.lead', 1700], ['.fx .t', 500], ['.fx .dt', 220], ['.msg', 1800]], close: [['.ttl', 1800]], strip: [['.s .tmc > span', 420]],
  match: [['.comp', 1700], ['.ph', 1700], ['.tm b', 600], ['.info', 1700]], path: [['.lead', 1700], ['.ph2 b', 620], ['.pr .rv', 300]], xi: [['.side b', 520], ['.dt', 520], ['.lst .lead', 1000]],
  refs: [['.lead', 1700], ['.rf b', 360], ['.dtc b', 600], ['.dtc small', 600]], count: [['.ttl2', 1700], ['.vsm .tmc span', 640], ['.sub', 1700]], kickoff: [['.ttl2', 1780], ['.sub', 1700]],
  fulltime: [['.ttl2', 1700], ['.tm b', 520], ['.num', 520], ['.sub', 1700]], mvp: [['.ttl2', 1700], ['.who b', 760], ['.who small', 760], ['.who em', 760]], bye: [['.ttl2', 1760], ['.sub', 1700], ['.ct div', 560]] };
function TND_fit(e: HTMLElement, tipo?: string): void {
  const ty = tipo || (e.className.match(/k-(\w+)/) || [])[1]; if (!ty || !TND_FIT[ty]) return;
  for (const [sel, max, maxH] of TND_FIT[ty]) e.querySelectorAll<HTMLElement>(sel).forEach(x => {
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

