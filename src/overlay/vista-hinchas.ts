// Vista de los hinchas animados junto a la formación.
// Todos los archivos del overlay comparten el mismo ámbito global (se cargan en orden en overlay.html).
// ---- hinchas: 6 del equipo cuya formación se muestra (3 a cada lado de la tarjeta) ----
/** Colores de los hinchas por camiseta. */
interface KitHincha { base: string[]; trim: string; cross: boolean; chant: string }
const FAN_KIT: Record<string, KitHincha> = {
qui:  { base: ['#3468D6', '#1E4FB8', '#123784'], trim: '#F2DA45', cross: true, chant: '¡AGUANTE QUILLOTA!' },
aflp: { base: ['#FFE45C', '#FFD21F', '#D9A800'], trim: '#1E8E3E', cross: false, chant: 'LEPELEPELE!' }
};
// Seis hinchas distintos (sexo, edad, rasgos): tres a la izquierda y tres a la derecha
/** Un hincha: rasgos y posición. */
interface Hincha { id: string; skin: string; hair: string; hairC: string; male: number; age: string; beard?: string; glasses?: number; earring?: number; paint?: number; prop: string; s: number; x: number; jump: number }
const FANS: Hincha[] = [
{ id: 'abuelo',  skin: '#E8B98F', hair: 'bald',  hairC: '#d9d9d9', male: 1, age: 'senior', beard: 'mustache', glasses: 1, prop: 'clap',  s: 1.0,  x: 20,  jump: 0 },
{ id: 'nina',    skin: '#8D5A3B', hair: 'pony',  hairC: '#1c1410', male: 0, age: 'kid',    paint: 1, prop: 'wave',  s: .74, x: 235, jump: 1 },
{ id: 'joven',   skin: '#C68A5E', hair: 'cap',   hairC: '#2a1a10', male: 1, age: 'adult',  beard: 'stubble', prop: 'flag', s: 1.04, x: 395, jump: 0 },
{ id: 'senora',  skin: '#F1C7A3', hair: 'bun',   hairC: '#9aa0a6', male: 0, age: 'senior', glasses: 1, earring: 1, prop: 'scarf', s: .97, x: 20,  jump: 0 },
{ id: 'chica',   skin: '#B9784F', hair: 'curly', hairC: '#3a2216', male: 0, age: 'teen',   earring: 1, paint: 1, prop: 'pump', s: .9, x: 255, jump: 1 },
{ id: 'papa',    skin: '#6E4129', hair: 'short', hairC: '#0f0b08', male: 1, age: 'adult',  beard: 'full', prop: 'wave', s: 1.06, x: 420, jump: 0 }
];
const fanShade = (c: string, f: number): string => { const n = parseInt(c.slice(1), 16); const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))); return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join(''); };
let fanUid = 0;
function fanSVG(f: Hincha, k: KitHincha, crest: string) {
const u = 'f' + (++fanUid), sk = f.skin, skD = fanShade(sk, .82), hc = f.hairC;
// brazos: hombros en (92,318) y (238,318); manos según el gesto
const P = ({
  wave:  { L: [[70, 250], [62, 165]], R: [[262, 250], [270, 165]], cl: ['waveL', 'waveR'] },
  clap:  { L: [[96, 238], [150, 182]], R: [[234, 238], [180, 182]], cl: ['clapL', 'clapR'] },
  flag:  { L: [[80, 380], [96, 440]], R: [[268, 245], [262, 150]], cl: ['', ''] },
  pole:  { L: [[70, 250], [62, 165]], R: [[268, 245], [262, 150]], cl: ['waveL', ''] },
  cheer: { L: [[70, 250], [62, 165]], R: [[270, 248], [255, 150]], cl: ['waveL', 'pump'] },
  scarf: { L: [[60, 250], [70, 160]], R: [[270, 250], [260, 160]], cl: ['', ''] },
  hold:  { L: [[60, 250], [70, 160]], R: [[270, 250], [260, 160]], cl: ['', ''] },
  pump:  { L: [[78, 380], [100, 450]], R: [[270, 248], [255, 150]], cl: ['', 'pump'] }
} as Record<string, { L: number[][]; R: number[][]; cl: string[] }>)[f.prop];
const arm = (side: 'L' | 'R', pts: number[][], cl: string) => {
  const [sx, sy] = side === 'L' ? [92, 318] : [238, 318], [e, h] = pts;
  const mx = sx + (e[0] - sx) * .45, my = sy + (e[1] - sy) * .45;
  return `<g class="arm${side} ${cl}">
    <path d="M${sx} ${sy} L${e[0]} ${e[1]} L${h[0]} ${h[1]}" fill="none" stroke="${skD}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M${sx} ${sy} L${e[0]} ${e[1]} L${h[0]} ${h[1]}" fill="none" stroke="${sk}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M${sx} ${sy} L${mx} ${my}" stroke="url(#${u}s)" stroke-width="42" stroke-linecap="round"/>
    ${!k.cross ? `<path d="M${mx - (e[0] - sx) * .07} ${my - (e[1] - sy) * .07} L${mx} ${my}" stroke="${k.trim}" stroke-width="43" stroke-linecap="butt"/>` : ''}
    <circle cx="${h[0]}" cy="${h[1]}" r="17" fill="${sk}" stroke="${skD}" stroke-width="3"/>
    ${f.prop === 'flag' && side === 'R' ? `<rect x="${h[0] - 4}" y="${h[1] - 150}" width="8" height="190" rx="3" fill="#7a5a3a"/>
      <path class="flag" d="M${h[0] + 4} ${h[1] - 148} h120 v78 h-120 z" fill="${k.base[1]}" stroke="${k.trim}" stroke-width="10"/>
      <image href="${escHtml(crest)}" x="${h[0] + 40}" y="${h[1] - 140}" width="52" height="62"/>` : ''}
  </g>`;
};
const scarf = f.prop === 'scarf' ? `<g class="scarf"><rect x="58" y="138" width="214" height="34" rx="5" fill="${k.base[1]}"/>
    ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${70 + i * 34}" y="138" width="17" height="34" fill="${k.trim}"/>`).join('')}
    <path d="M62 140 l-14 40 M72 140 l-8 44 M268 140 l14 40 M258 140 l8 44" stroke="${k.trim}" stroke-width="5"/></g>` : '';
// cara
const eyes = f.age === 'senior' && f.male
  ? `<path d="M140 238 q9 -9 18 0 M172 238 q9 -9 18 0" stroke="#2b1b12" stroke-width="5" fill="none" stroke-linecap="round"/>`
  : `<ellipse cx="148" cy="238" rx="6.5" ry="8" fill="#1d130d"/><ellipse cx="182" cy="238" rx="6.5" ry="8" fill="#1d130d"/>
     <circle cx="150" cy="235" r="2.3" fill="#fff"/><circle cx="184" cy="235" r="2.3" fill="#fff"/>
     ${!f.male ? '<path d="M138 231 l-6 -4 M141 228 l-4 -6 M192 231 l6 -4 M189 228 l4 -6" stroke="#1d130d" stroke-width="2.5" stroke-linecap="round"/>' : ''}`;
const brows = `<path d="M136 ${f.age === 'kid' ? 220 : 222} q12 -9 24 -2 M170 ${f.age === 'kid' ? 218 : 220} q12 -7 24 2" stroke="${f.age === 'senior' ? '#bdbdbd' : fanShade(hc, 1.1)}" stroke-width="${f.male ? 6 : 4}" fill="none" stroke-linecap="round"/>`;
const mouth = `<path d="M146 266 Q165 300 184 266 Z" fill="#5b1a1a"/><path d="M152 282 Q165 296 178 282 Q165 286 152 282" fill="#e0707a"/>
  <path d="M147 266 L183 266 L181 272 L149 272 Z" fill="#fff"/>${!f.male ? '<path d="M144 265 Q165 262 186 265" stroke="#b5485a" stroke-width="4" fill="none"/>' : ''}`;
const cheeks = `<circle cx="132" cy="258" r="9" fill="#e86b6b" opacity=".28"/><circle cx="198" cy="258" r="9" fill="#e86b6b" opacity=".28"/>`;
const paint = f.paint ? `<rect x="118" y="252" width="9" height="16" fill="${k.base[1]}" transform="rotate(-12 122 260)"/><rect x="128" y="250" width="9" height="16" fill="${k.trim}" transform="rotate(-12 132 258)"/>` : '';
const wrinkles = f.age === 'senior' ? `<path d="M145 205 q20 -5 40 0 M149 213 q16 -4 32 0" stroke="${skD}" stroke-width="2.5" fill="none"/><path d="M128 262 q-4 10 2 18 M202 262 q4 10 -2 18" stroke="${skD}" stroke-width="2.5" fill="none"/>` : '';
const glasses = f.glasses ? `<g fill="none" stroke="#3a3a3a" stroke-width="4"><circle cx="148" cy="238" r="15"/><circle cx="182" cy="238" r="15"/><path d="M163 237 h4 M133 236 l-12 -4 M197 236 l12 -4"/></g>` : '';
const beard = f.beard === 'mustache' ? `<path d="M142 262 Q165 248 188 262 Q176 258 165 262 Q154 258 142 262" fill="#d0d0d0"/>`
  : f.beard === 'full' ? `<path d="M112 240 Q114 300 165 318 Q216 300 218 240 Q208 280 190 266 Q165 258 140 266 Q122 280 112 240" fill="${hc}"/>`
  : f.beard === 'stubble' ? `<path d="M118 254 Q122 300 165 312 Q208 300 212 254 Q200 288 165 290 Q130 288 118 254" fill="${hc}" opacity=".28"/>` : '';
const ear = `<ellipse cx="109" cy="246" rx="11" ry="16" fill="${sk}" stroke="${skD}" stroke-width="2"/><ellipse cx="221" cy="246" rx="11" ry="16" fill="${sk}" stroke="${skD}" stroke-width="2"/>`;
const earring = f.earring ? `<circle cx="109" cy="266" r="5" fill="${k.trim}"/><circle cx="221" cy="266" r="5" fill="${k.trim}"/>` : '';
// pelo: atrás y adelante
const back = ({
  pony: `<path d="M210 205 Q262 215 252 290 Q246 320 232 336 Q238 290 214 252 Z" fill="${hc}"/>`,
  bun: `<circle cx="165" cy="168" r="26" fill="${hc}"/>`,
  curly: [[110, 220], [104, 260], [112, 298], [220, 220], [226, 260], [218, 298], [130, 190], [200, 190], [165, 180]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="${hc}"/>`).join(''),
} as Record<string, string>)[f.hair] || '';
const front = ({
  bald: `<path d="M110 235 Q108 200 122 196 L126 236 Z M220 235 Q222 200 208 196 L204 236 Z" fill="${hc}"/>`,
  pony: `<path d="M107 240 Q104 178 165 176 Q228 178 223 240 Q214 206 186 198 Q150 212 116 222 Z" fill="${hc}"/>`,
  bun: `<path d="M107 242 Q104 182 165 180 Q226 182 223 242 Q216 206 165 202 Q114 206 107 242 Z" fill="${hc}"/>`,
  curly: `<path d="M107 236 Q106 180 165 176 Q224 180 223 236 Q206 200 184 206 Q172 196 160 206 Q140 196 124 210 Q112 218 107 236" fill="${hc}"/>`,
  short: `<path d="M108 236 Q104 178 165 174 Q228 178 222 236 Q218 208 200 200 Q170 210 128 200 Q112 210 108 236" fill="${hc}"/>`,
  cap: `<path d="M106 226 Q106 168 165 166 Q224 168 224 226 Z" fill="${k.base[1]}"/><path d="M106 222 Q165 212 244 226 Q250 234 236 236 Q170 226 106 232 Z" fill="${fanShade(k.base[1], .7)}"/>
        <rect x="${k.cross ? 150 : 150}" y="172" width="30" height="40" rx="4" fill="${k.trim}" opacity=".95"/><path d="M108 232 Q106 250 110 256 L118 234 Z M222 232 Q224 250 220 256 L212 234 Z" fill="${hc}"/>`
} as Record<string, string>)[f.hair] || '';
// camiseta
const jersey = `
  <defs><linearGradient id="${u}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${k.base[0]}"/><stop offset=".55" stop-color="${k.base[1]}"/><stop offset="1" stop-color="${k.base[2]}"/></linearGradient>
    <clipPath id="${u}c"><path d="M52 520 L62 352 Q72 306 128 298 L202 298 Q258 306 268 352 L278 520 Z"/></clipPath></defs>
  <path d="M52 520 L62 352 Q72 306 128 298 L202 298 Q258 306 268 352 L278 520 Z" fill="url(#${u}s)"/>
  ${k.cross ? `<g clip-path="url(#${u}c)"><rect x="112" y="290" width="26" height="240" fill="${k.trim}"/><rect x="40" y="398" width="260" height="28" fill="${k.trim}"/></g>` : ''}
  <path d="M136 298 Q165 340 194 298 L202 302 Q165 356 128 302 Z" fill="${k.trim}"/>
  <image href="${escHtml(crest)}" x="188" y="338" width="40" height="47"/>
  <path d="M90 470 Q165 486 240 470" stroke="${fanShade(k.base[1], .8)}" stroke-width="3" fill="none" opacity=".5"/>`;
return `<svg viewBox="0 0 330 470" class="fbob${f.jump ? ' fjump' : ''}" style="animation-delay:${(-Math.random() * .8).toFixed(2)}s">
  <g class="body">
    ${f.prop === 'scarf' ? '' : ''}
    ${arm('L', P.L, P.cl[0])}${arm('R', P.R, P.cl[1])}
    <rect x="146" y="270" width="38" height="40" fill="${skD}"/>
    ${jersey}
    <g class="head" style="animation-delay:${-Math.random() * 1.6}s">
      ${back}${ear}${earring}
      <ellipse cx="165" cy="245" rx="58" ry="${f.age === 'kid' ? 60 : 64}" fill="${sk}"/>
      ${front}${wrinkles}${cheeks}${paint}${brows}${eyes}${glasses}
      <path d="M160 248 Q165 262 170 248" stroke="${skD}" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${beard}${mouth}
    </g>
    ${scarf}
  </g></svg>`;
}

let fansTeam = 0, fansTimer: ReturnType<typeof setTimeout> | undefined, pyroTimer: ReturnType<typeof setInterval> | undefined, flagUid = 0;
// bandera/lienzo que flamea: el contenido se corta en franjas verticales que ondulan con desfase
function waveFlag(x0: number, y0: number, w: number, h: number, kit: KitHincha, crest: string, text: string, amp: number, tf = .64) {
  const id = 'wf' + (++flagUid), N = 18, sw = w / N, G = kit.trim, Y = kit.base[1];
  const cw = Math.min(h * .52, w * .19), avail = w - w * .07 - cw * 1.05, fs = Math.min(h * .42, avail / (text.length * tf));
  const content = `<g id="${id}"><rect x="0" y="0" width="${w}" height="${h}" fill="${Y}"/>
    <rect x="0" y="0" width="${w}" height="${h * .1}" fill="${G}"/><rect x="0" y="${h * .9}" width="${w}" height="${h * .1}" fill="${G}"/>
    <image href="${escHtml(crest)}" x="${w * .03}" y="${h / 2 - cw * .58}" width="${cw}" height="${cw * 1.16}"/>
    <text x="${w * .03 + cw * 1.05 + (w - w * .03 - cw * 1.05) / 2}" y="${h * .5}" dy=".36em" text-anchor="middle" font-family="Poppins,system-ui,sans-serif" font-weight="800" font-style="italic"
      font-size="${fs}" fill="${G}" stroke="#fff" stroke-width="${fs * .09}" paint-order="stroke" letter-spacing="1">${esc(text)}</text></g>`;
  let strips = '';
  for (let i = 0; i < N; i++) {
    const a = amp * Math.pow(i / (N - 1), .8);
    strips += `<div class="fs" data-a="${a.toFixed(2)}" data-d="${(i * .075).toFixed(3)}" style="left:${(x0 + i * sw).toFixed(2)}px;top:${y0}px;width:${(sw + .8).toFixed(2)}px;height:${h}px"><svg width="${(sw + .8).toFixed(2)}" height="${h}" viewBox="${(i * sw).toFixed(2)} 0 ${(sw + .8).toFixed(2)} ${h}"><use href="#${id}"/></svg><i class="fsh"></i></div>`;
  }
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${content}</defs></svg>${strips}`;
}
const ANIMS: Animation[] = [];
function anim(el: Element, kf: Keyframe[], opt: KeyframeAnimationOptions) { try { const a = el.animate(kf, opt); ANIMS.push(a); return a; } catch (e) { return null; } }
function stopAnims() { ANIMS.splice(0).forEach(a => { try { a.cancel(); } catch (e) {} }); }
function waveStrips(root: Element) {
  if (S!.lite) return;
  root.querySelectorAll<HTMLElement>('.fs').forEach(st => {
    const a = Number(st.dataset.a), d = -Number(st.dataset.d) * 1000;
    anim(st, [{ transform: `translateY(${-a}px)` }, { transform: `translateY(${a}px)` }, { transform: `translateY(${-a}px)` }], { duration: 1150, iterations: Infinity, easing: 'ease-in-out', delay: d });
    const fsh = st.querySelector('.fsh'); if (fsh) anim(fsh, [{ opacity: 0 }, { opacity: .17 }, { opacity: 0 }], { duration: 1150, iterations: Infinity, easing: 'ease-in-out', delay: d - 280 });
  });
}
// papel picado cayendo sobre un grupo de hinchas
function confetti(box: HTMLElement, left: number, width: number, kit: KitHincha, count: number) {
  const z = document.createElement('div'); z.className = 'cfz'; z.style.left = left + 'px'; z.style.width = width + 'px';
  const cols = [kit.base[1], kit.trim, '#ffffff', kit.base[0]];
  for (let i = 0; i < count; i++) {
    const c = document.createElement('i'); c.className = 'cf';
    const d = 3.2 + Math.random() * 2.6;
    c.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;background:${cols[i % cols.length]};width:${(8 + Math.random() * 6).toFixed(1)}px;height:${(12 + Math.random() * 8).toFixed(1)}px`;
    z.appendChild(c);
    const dx = (Math.random() * 120 - 60).toFixed(0), r = (Math.random() * 900 - 450).toFixed(0);
    anim(c, [{ transform: 'translate(0,0) rotate(0deg) rotateY(0deg)' }, { transform: `translate(${dx}px,800px) rotate(${r}deg) rotateY(900deg)` }], { duration: d * 1000, iterations: Infinity, delay: -Math.random() * d * 1000 });
  }
  box.appendChild(z);
}
// fuegos artificiales sobre los hinchas (cohete que sube y estalla), alternando lados
function startPyro(box: HTMLElement, zone: number, kit: KitHincha) {
  const P = document.createElement('div'); P.className = 'pyro'; box.appendChild(P);
  const cols = [kit.base[1], '#ffffff', kit.trim, kit.base[0]];   // colores del equipo
  let side = 0;
  const burst = () => {
    if (!P.isConnected) return clearInterval(pyroTimer);
    const x0 = 120 + Math.random() * Math.max(10, zone - 240), x = side ? 1920 - x0 : x0, y = 330 + Math.random() * 200; side = 1 - side;
    const col = cols[Math.floor(Math.random() * cols.length)], col2 = cols[Math.floor(Math.random() * cols.length)];
    const g = document.createElement('div'); g.style.cssText = `position:absolute;left:${x}px;top:${y}px`;
    const up = 380 + Math.random() * 120;
    g.innerHTML = `<i class="rk" style="background:${col}"></i>` + Array.from({ length: 24 }, (_, i) => `<i class="pp" style="background:${i % 3 ? col : col2}"></i>`).join('');
    P.appendChild(g);
    g.querySelector<ElementoUI>('.rk')!.animate([{ transform: `translateY(${up}px)`, opacity: 1 }, { transform: 'translateY(0)', opacity: 1, offset: .9 }, { transform: 'translateY(0)', opacity: 0 }], { duration: 500, easing: 'ease-out', fill: 'forwards' });
    g.querySelectorAll<ElementoUI>('.pp').forEach((pp, i) => {
      const a = i / 24 * Math.PI * 2, r = 95 + Math.random() * 45, tx = Math.cos(a) * r, ty = Math.sin(a) * r;
      pp.animate([{ opacity: 1, transform: 'translate(0,0) scale(1.2)' }, { opacity: 1, transform: `translate(${tx}px,${ty}px) scale(.9)`, offset: .75 }, { opacity: 0, transform: `translate(${tx}px,${ty + 45}px) scale(.4)` }],
        { duration: 1150, delay: 450, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' });
    });
    setTimeout(() => g.remove(), 1800);
  };
  clearInterval(pyroTimer); setTimeout(burst, 900); pyroTimer = setInterval(burst, 850);
}
function fanKit(t: Equipo): KitHincha { const k = FAN_KIT[t.kit] || FAN_KIT.qui; return VERDE && k.trim === '#1E8E3E' ? Object.assign({}, k, { trim: '#0B3A1C' }) : k; }
function paintFans(n: number) {
  const box = $('fans'), t = eqS(n), kit = fanKit(t), crest = teamLogo(S, L, n as Lado);
  const zone = S!.lineupMode === 'pitch' ? 430 : 550;   // ancho libre a cada lado de la tarjeta
  // orden de afuera hacia adentro: izquierda = joven con bandera, niña, abuelo · derecha = señora con bufanda, chica, papá
  const ORDER = [[2, 1, 0], [3, 4, 5]], f = zone / 550;
  const party = !!kit.chant;   // lienzos con el grito del equipo, papel picado y fuegos artificiales
  clearTimeout(fansTimer); clearInterval(pyroTimer); stopAnims(); box.classList.remove('out'); box.innerHTML = ''; fanUid = 0; flagUid = 0;
  const placed: Record<string, { left: number; w: number; h: number; sc: number }> = {};
  ORDER.forEach((ids, side) => ids.forEach((id, j) => {
    const fan = Object.assign({}, FANS[id], party && j !== 1 ? { prop: 'hold' } : {}), sc = (j === 1 ? .64 : .86) * f;
    const el = document.createElement('div'); el.className = 'fan rise';
    const w = 330 * sc, h = 470 * sc;
    el.style.width = w + 'px'; el.style.height = h + 'px';
    const x = j === 0 ? -15 : j === 1 ? zone * .5 - w / 2 : zone - w + 25;
    el.style.left = (side ? 1920 - x - w : x) + 'px';
    el.style.animationDelay = (.25 + j * .14 + side * .07) + 's';
    el.style.zIndex = j === 1 ? '3' : '2';
    el.innerHTML = fanSVG(fan, kit, crest);
    box.appendChild(el); placed[id] = { left: side ? 1920 - x - w : x, w, h, sc };
  }));
  if (party) {
    [[2, 0], [3, 5]].forEach(([a, c], side) => {   // lienzo entre el hincha de afuera y el de adentro
      const A = placed[side ? c : a], C = placed[side ? a : c];   // A = el de la izquierda en pantalla
      const x1 = A.left + 62 * A.sc, x2 = C.left + 268 * C.sc, W = x2 - x1, H = 118 * f, top = 1120 - A.h + 150 * A.sc - H * .95;
      const lz = document.createElement('div'); lz.className = 'lz'; lz.style.cssText += `left:${x1}px;top:${top}px;width:${W}px;height:${H}px;animation-delay:${.65 + side * .07}s,${.65 + side * .07 + .6}s`;
      lz.innerHTML = waveFlag(0, 0, W, H, kit, crest, kit.chant, 5);
      box.appendChild(lz); waveStrips(lz);
      confetti(box, side ? 1920 - zone : 0, zone, kit, S!.lite ? 10 : 34);
    });
    if (!S!.lite) startPyro(box, zone, kit);
  }
  fansTeam = n;
}
function hideFans() {
  const box = $('fans'); if (!fansTeam) return;
  box.classList.add('out'); fansTeam = 0; clearTimeout(fansTimer); clearInterval(pyroTimer);
  fansTimer = setTimeout(() => { if (!fansTeam) { stopAnims(); box.innerHTML = ''; box.classList.remove('out'); } }, 550);
}
function renderFans(P: Estado | null) {
  const lu = S!.show.lineup || 0, on = lu && S!.lineupFans !== false;
  if (!on) { hideFans(); return; }
  const p: Partial<Estado> = P ? P : {}, pt: Partial<Equipo> = (P && eqDe(P, lu)) || {}, t = eqS(lu);
  if (fansTeam !== lu || !P || p.lineupMode !== S!.lineupMode || pt.kit !== t.kit || !!p.lite !== !!S!.lite || pt.logo !== t.logo || (P.lineupFans === false)) paintFans(lu);
}
