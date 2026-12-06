// @ts-nocheck — código heredado; se tipa por etapas (ver PLAN.md)
{
  if (new URLSearchParams(location.search).has('preview')) document.body.classList.add('preview');
  const get = (o, path) => path.split('.').reduce((x, k) => x && x[k], o);
  let S = null, L = Object.assign({}, DEFAULT_LOGOS), prev = null;
  const $ = id => document.getElementById(id);

  function toggle(el, on, wasOn) {
    if (on && !wasOn) { el.classList.remove('hidden', 'out'); void el.offsetWidth; el.classList.add('in'); }
    else if (!on && wasOn) { el.classList.remove('in'); el.classList.add('out'); setTimeout(() => { if (el.classList.contains('out')) el.classList.add('hidden'); }, 600); }
  }
  function bump(el, v) { if (el.textContent !== String(v)) { el.textContent = v; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }

  function paintLogos() {
    document.querySelectorAll('[data-l]').forEach(e => { const k = e.dataset.l, v = k === 'team1' ? teamLogo(S, L, 1) : k === 'team2' ? teamLogo(S, L, 2) : L[k]; if (v && e.getAttribute('src') !== v) e.src = v; });
  }
  // ---------- tanda comercial de entretiempo ----------
  // El contenido (bloques, textos, imágenes) llega por su propio canal; S.tanda dice si está al aire, el modo y el bloque.
  // Qué bloque se ve se calcula con la hora (TND_plan), así OBS, la vista previa y el celular muestran lo mismo.
  let T = null, tOn = false, tTarget = false, tPowT = 0, tKey = '', tIdx = -1, tStart = 0, tSigs = [], tLastN = -1, tChampN = 0;
  const tEl = i => document.getElementById('tb-' + i);
  const tProf = () => (S && S.tanda && S.tanda.prof) || 'ent';   // perfil al aire: Comienzo, Entretiempo o Final
  function tandaSet(t) {
    T = t ? TND_useProf(TND_fix(t), tProf()) : null;
    tBuild();
  }
  function tBuild() {
    const box = $('tblocks'); if (!box) return;
    if (!T) { box.innerHTML = ''; tTarget = tOn = false; $('tanda').classList.add('off'); return; }
    const st = $('tanda').style, wp = $('wipe').style;
    for (const [k, v] of TND_vars(T.g)) { st.setProperty(k, v); wp.setProperty(k, v); }   // la paleta afecta a toda la tanda
    $('twm').src = T.g.wm || ''; $('twm').style.display = T.g.wm ? '' : 'none';
    const onId = tIdx >= 0 && box.children[tIdx] ? box.children[tIdx].dataset.id : '';
    box.innerHTML = T.blocks.map((b, i) => `<div class="blk k-${b.type}" id="tb-${i}" data-id="${b.id}"></div>`).join('');
    tSigs = T.blocks.map((b, i) => { const e = tEl(i); e.innerHTML = TND_render(b, S, L); TND_fit(e); return TND_sig(b, S, L); });
    // el bloque al aire sigue al aire (con su contenido nuevo) aunque cambie el orden
    const ni = T.blocks.findIndex(b => b.id === onId);
    if (tOn && ni >= 0) { tIdx = ni; const e = tEl(ni); e.classList.add('on'); tAfterEnter(e, T.blocks[ni]); } else if (tOn) { tKey = ''; tIdx = -1; }
    tandaSync();
  }
  // datos del marcador global → bloques que los muestran (resumen, cortinas, franja)
  function tandaSync() {
    if (!T || !S) return;
    T.blocks.forEach((b, i) => {
      const sg = TND_sig(b, S, L); if (sg === tSigs[i]) return;
      tSigs[i] = sg; const e = tEl(i); if (!e) return;
      e.innerHTML = TND_render(b, S, L); TND_fit(e);
      if (i === tIdx && tOn) tAfterEnter(e, b);
    });
    const sp = $('strip'); sp.innerHTML = TND_strip(T, S, L); TND_fit(sp, 'strip');
  }
  function tVideos(e) { document.querySelectorAll('#tblocks .blk').forEach(x => TND_vid(x, x === e)); }   // solo suena/corre el video del bloque al aire
  // bloque "Campeón": muestra el banner de campeón real (cinta, hinchas, fuegos artificiales) mientras está al aire
  // automático: el ganador del marcador (y de los penales si hay empate); se actualiza si cambia el resultado mientras está al aire
  let tChampK = '';
  function tChampShow(b) {
    const n = TND_champN(b, S); if (!n) { tChampHide(); return; }
    const F = TND_final(S, L), inf = b.info || 'full', k = n + '|' + inf + '|' + (inf === 'full' ? F.txt : '') + '|' + S['team' + n].name;
    if (tChampN === n && tChampK === k) return; tChampN = n; tChampK = k;
    paintChamp(n, inf === 'none' ? null : { name: S['team' + n].name, line: inf === 'full' ? F.txt : '' });
  }
  function tChampHide() { tChampK = ''; if (!tChampN) return; tChampN = 0; if (S && S.show.champ) { champKey = ''; renderChamp(); } else hideChamp(); }
  function tAfterEnter(e, b) {
    tVideos(e);
    if (b.type === 'champ') tChampShow(b); else tChampHide();
    $('tbg').classList.toggle('show', b.type !== 'avB' && b.type !== 'champ' && !TND_VTYPES.includes(b.type));   // los videos cubren toda la pantalla
    $('strip').classList.toggle('show', !!T.g.strip && !TND_NOSTRIP.includes(b.type));
    tLastN = -1;
  }
  function tandaUpdate() {
    if (!S || !T) return;
    if (T._prof !== tProf()) { TND_useProf(T, tProf()); tKey = ''; tIdx = -1; tBuild(); }   // cambió el perfil al aire
    const now = Date.now() - clockSkew, p = TND_plan(T, S.tanda, now), want = p.idx >= 0;
    if (want !== tTarget) {   // encender / apagar con cortina
      tTarget = want; const w = $('wipe'); w.classList.remove('go'); void w.offsetWidth; w.classList.add('go');
      clearTimeout(tPowT);
      tPowT = setTimeout(() => {
        tOn = tTarget; document.querySelectorAll('#tblocks .blk').forEach(b => b.classList.remove('on', 'leave')); tVideos(null); if (!tOn) tChampHide();
        $('tanda').classList.toggle('off', !tOn); $('tbg').classList.remove('show'); $('strip').classList.remove('show'); tKey = ''; tIdx = -1;
        tandaUpdate();
      }, 480);
      return;
    }
    if (!tOn || !want) return;
    if (p.key !== tKey) {
      const prev = tIdx >= 0 && tIdx !== p.idx ? tEl(tIdx) : null, e = tEl(p.idx), b = T.blocks[p.idx];
      tKey = p.key; tIdx = p.idx; tStart = p.start;
      document.querySelectorAll('#tblocks .blk.on').forEach(x => { if (x !== e && x !== prev) x.classList.remove('on'); });
      const enter = () => { if (tIdx !== p.idx || !e) return; document.querySelectorAll('#tblocks .blk.on').forEach(x => { if (x !== e) x.classList.remove('on'); }); e.classList.remove('leave', 'on'); void e.offsetWidth; e.classList.add('on'); TND_fit(e); tAfterEnter(e, b); };
      if (prev && prev.classList.contains('on')) { prev.classList.remove('on'); prev.classList.add('leave'); setTimeout(() => prev.classList.remove('leave'), 460); setTimeout(enter, 260); }
      else enter();
    }
    const b = T.blocks[tIdx], e = tEl(tIdx);
    if (b && b.type === 'champ' && e && e.classList.contains('on')) tChampShow(b);   // por si cambia el marcador o los penales
    if (b && b.type === 'count' && e) {   // cuenta regresiva al inicio (minutos:segundos)
      const left = Math.max(0, TND_secs(b) - Math.floor((now - tStart) / 1000)), C = e.querySelector('.clk');
      const v = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
      if (C && C.textContent !== v) C.textContent = v;
    }
    if (b && b.type === 'close' && e) {   // cuenta regresiva según la hora (igual en todos los equipos)
      const S0 = TND_secs(b), el = (now - tStart) / 1000, n = Math.max(1, S0 - Math.floor(el)), N = e.querySelector('.n'), A = e.querySelector('.arc');
      if (N && n !== tLastN) { tLastN = n; N.textContent = n; N.classList.remove('tickA'); void N.offsetWidth; N.classList.add('tickA'); }
      if (A) A.style.strokeDashoffset = 1193.8 * Math.min(1, el / S0);
    }
  }
  function render(fresh) {
    const P = prev;
    const safe = f => { try { f(); } catch (e) { console.error('overlay:', e); } };
    safe(() => document.body.classList.toggle('lite', !!S.lite));
    safe(() => { const b = document.body.classList, z = ['s','m','l'].includes(S.bugSize) ? S.bugSize : 'm', f = ['classic','pill','angular'].includes(S.bugShape) ? S.bugShape : 'classic';
      ['s','m','l'].forEach(k => b.toggle('bug-' + k, k === z)); ['classic','pill','angular'].forEach(k => b.toggle('shape-' + k, k === f)); });
    // 1. eventos primero (gol y tarjeta), así ningún otro error los puede bloquear
    safe(() => { if (fresh && P && S.goal && S.goal.id && S.goal.id !== (P.goal || {}).id) playGoal(S.goal.team); });
    safe(() => { if (fresh && P && S.show.bug && S.cardEv && S.cardEv.id && S.cardEv.id !== (P.cardEv || {}).id) playCard(S.cardEv); });
    safe(paintLogos);
    // 2. cada parte se dibuja por separado
    safe(() => {
      const r = document.documentElement.style;
      r.setProperty('--main', S.colors.main); r.setProperty('--dark', S.colors.dark); r.setProperty('--accent', S.colors.accent);
      document.querySelectorAll('[data-t]').forEach(e => e.textContent = get(S, e.dataset.t) ?? '');
    });
    safe(() => {
      if (P) { bump($('s1'), S.team1.score); bump($('s2'), S.team2.score); }
      else { $('s1').textContent = S.team1.score; $('s2').textContent = S.team2.score; }
      document.querySelectorAll('.r1').forEach(e => e.textContent = S.team1.score);
      document.querySelectorAll('.r2').forEach(e => e.textContent = S.team2.score);
    });
    safe(() => toggle($('bug'), S.show.bug, P ? P.show.bug : false));
    safe(() => toggle($('intro'), S.show.intro, P ? P.show.intro : false));
    safe(() => {
      const card = s => s && (s.show.result || s.show.half);
      $('resHead').textContent = S.show.half ? S.halfTitle : S.resultTitle;
      toggle($('result'), card(S), card(P));
      // resultado final empatado con penales: se indican los penales junto al marcador
      const F = TND_final(S, L), pe = $('resPen'), v = F.pen && !S.show.half ? `PENALES ${F.m[0].pens} - ${F.m[1].pens}` : '';
      if (pe.textContent !== v) pe.textContent = v; pe.classList.toggle('hidden', !v);
    });
    safe(() => { paintCards(1); paintCards(2); });
    safe(() => $('led').classList.toggle('on', !!S.clock.running));
    safe(() => { const foot = $('resFoot'); foot.textContent = S.stadium || ''; foot.classList.toggle('hidden', !(S.show.half && S.stadium)); });
    safe(() => toggle($('pens'), !!S.show.pens, P ? !!P.show.pens : false));
    safe(paintPens);
    safe(paintGoals);
    safe(() => {
      const lu = S.show.lineup || 0, plu = P ? (P.show.lineup || 0) : 0;
      if (lu && (lu !== plu || !P || JSON.stringify([S['team' + lu].xi, S['team' + lu].subs]) !== JSON.stringify([P['team' + lu].xi, P['team' + lu].subs]) || S['team' + lu].name !== P['team' + lu].name || S.lineupMode !== P.lineupMode || S['team' + lu].formation !== P['team' + lu].formation || S['team' + lu].logo !== P['team' + lu].logo || S['team' + lu].kit !== P['team' + lu].kit)) paintLineup(lu);
      if (lu && plu && lu !== plu) { const el = $('lineup'); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
      toggle($('lineup'), !!lu, !!plu);
      safe(() => renderFans(P));
      safe(renderChamp);
    });
    safe(() => renderHolo(P));
    safe(syncPlayer);
    safe(tandaSync);
    safe(() => {
      const ad = $('added'), was = P ? P.added : 0;
      if (S.added > 0) { ad.textContent = '+' + S.added; if (!(was > 0)) { ad.classList.remove('hidden', 'show'); void ad.offsetWidth; ad.classList.add('show'); } }
      else ad.classList.add('hidden');
    });
    prev = structuredClone(S);
  }

  function paintCards(n) {
    const t = S['team' + n], p = prev && prev['team' + n], box = $('c' + n);
    const items = [];
    if (t.yellow > 0) items.push(['y', t.yellow, !p || t.yellow > (p.yellow || 0)]);
    if (t.red > 0) items.push(['r', t.red, !p || t.red > (p.red || 0)]);
    if (n === 2) items.reverse();
    box.innerHTML = '';
    items.forEach(([c, v, isNew]) => { const i = document.createElement('i'); i.className = c + (isNew && prev ? ' pop' : ''); i.textContent = v; box.appendChild(i); });
  }

  // colores de cada lado según la camiseta del equipo (Quillota azul, Los Placeres amarillo)
  const PEN_COL = { qui: ['#1E4FB8', '#123784', '#fff'], aflp: ['#FFD21F', '#e8b800', '#0b1410'] };
  function penWinner(a, b, reg) {
    const ga = a.filter(x => x === 'g').length, gb = b.filter(x => x === 'g').length, na = a.length, nb = b.length;
    if (na <= reg && nb <= reg) {
      if (ga + (reg - na) < gb) return 2; if (gb + (reg - nb) < ga) return 1;
      if (na === reg && nb === reg && ga !== gb) return ga > gb ? 1 : 2; return 0;
    }
    if (na === nb && ga !== gb) return ga > gb ? 1 : 2; return 0;
  }
  function paintPens() {
    const P = S.pens || { t1: [], t2: [], slots: 5 }, PP = prev && prev.pens, el = $('pens');
    const style = S.pensStyle === 'bar' ? 'bar' : 'duel';
    el.classList.toggle('st-duel', style === 'duel'); el.classList.toggle('st-bar', style === 'bar');
    [1, 2].forEach(n => { const c = PEN_COL[S['team' + n].kit] || PEN_COL[n === 1 ? 'qui' : 'aflp'], k = n === 1 ? 'a' : 'b';
      el.style.setProperty('--p' + k, c[0]); el.style.setProperty('--p' + k + '2', c[1]); el.style.setProperty('--p' + k + 'fg', c[2]);
      $('pS' + n).classList.toggle('dk', c[2] !== '#fff'); });
    const a = P.t1 || [], b = P.t2 || [], w = penWinner(a, b, 5);
    const slots = w ? Math.max(P.slots || 5, a.length, b.length) : Math.max(P.slots || 5, a.length + (a.length <= b.length ? 1 : 0), b.length + (b.length < a.length ? 1 : 0));
    const next = w ? 0 : a.length < b.length ? 1 : b.length < a.length ? 2 : 0;   // a quién le toca (si no están parejos)
    [1, 2].forEach(n => {
      const arr = n === 1 ? a : b, old = PP ? PP['t' + n] || [] : arr;
      const html = Array.from({ length: slots }, (_, i) => {
        const v = arr[i], cls = [v === 'g' ? 'g' : v === 'm' ? 'm' : '', !v && next === n && i === arr.length ? 'nx' : '', v && prev && old[i] !== v ? 'pop' : ''].filter(Boolean).join(' ');
        return `<i${cls ? ` class="${cls}"` : ''}>${v === 'g' ? '✓' : v === 'm' ? '✕' : ''}</i>`;
      }).join('');
      $('pd' + n).innerHTML = html; $('pb' + n).innerHTML = html;
      const goals = String(arr.filter(x => x === 'g').length), oldG = String(old.filter(x => x === 'g').length);
      [$('pc' + n), $('pn' + n)].forEach(e => { if (e.textContent !== goals) { e.textContent = goals; if (prev && goals !== oldG) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } } });
      $('pS' + n).classList.toggle('win', w === n); $('pT' + n).classList.toggle('win', w === n);
    });
    $('pbl').textContent = w ? 'GANA ' + (S['team' + w].abbr || '') : 'PENALES';
  }


  function esc(x) { return String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function paintGoals() {
    [1, 2].forEach(n => {
      const g = (S['team' + n].goals || []);
      $('gl' + n).innerHTML = g.map(x => `<div>⚽ <b>${esc(x.min || '')}${x.min ? "'" : ''}</b>${esc((x.name || '').replace(/^\s*\d{1,3}\s*[-.)·:]?\s+/, '').toLocaleUpperCase('es-CL'))}</div>`).join('');
    });
  }

  // ---- hinchas: 6 del equipo cuya formación se muestra (3 a cada lado de la tarjeta) ----
const FAN_KIT = {
  qui:  { base: ['#3468D6', '#1E4FB8', '#123784'], trim: '#F2DA45', cross: true, chant: '¡AGUANTE QUILLOTA!' },
  aflp: { base: ['#FFE45C', '#FFD21F', '#D9A800'], trim: '#1E8E3E', cross: false, chant: 'LEPELEPELE!' }
};
// Seis hinchas distintos (sexo, edad, rasgos): tres a la izquierda y tres a la derecha
const FANS = [
  { id: 'abuelo',  skin: '#E8B98F', hair: 'bald',  hairC: '#d9d9d9', male: 1, age: 'senior', beard: 'mustache', glasses: 1, prop: 'clap',  s: 1.0,  x: 20,  jump: 0 },
  { id: 'nina',    skin: '#8D5A3B', hair: 'pony',  hairC: '#1c1410', male: 0, age: 'kid',    paint: 1, prop: 'wave',  s: .74, x: 235, jump: 1 },
  { id: 'joven',   skin: '#C68A5E', hair: 'cap',   hairC: '#2a1a10', male: 1, age: 'adult',  beard: 'stubble', prop: 'flag', s: 1.04, x: 395, jump: 0 },
  { id: 'senora',  skin: '#F1C7A3', hair: 'bun',   hairC: '#9aa0a6', male: 0, age: 'senior', glasses: 1, earring: 1, prop: 'scarf', s: .97, x: 20,  jump: 0 },
  { id: 'chica',   skin: '#B9784F', hair: 'curly', hairC: '#3a2216', male: 0, age: 'teen',   earring: 1, paint: 1, prop: 'pump', s: .9, x: 255, jump: 1 },
  { id: 'papa',    skin: '#6E4129', hair: 'short', hairC: '#0f0b08', male: 1, age: 'adult',  beard: 'full', prop: 'wave', s: 1.06, x: 420, jump: 0 }
];
const fanShade = (c, f) => { const n = parseInt(c.slice(1), 16); const ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))); return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join(''); };
let fanUid = 0;
function fanSVG(f, k, crest) {
  const u = 'f' + (++fanUid), sk = f.skin, skD = fanShade(sk, .82), hc = f.hairC;
  // brazos: hombros en (92,318) y (238,318); manos según el gesto
  const P = {
    wave:  { L: [[70, 250], [62, 165]], R: [[262, 250], [270, 165]], cl: ['waveL', 'waveR'] },
    clap:  { L: [[96, 238], [150, 182]], R: [[234, 238], [180, 182]], cl: ['clapL', 'clapR'] },
    flag:  { L: [[80, 380], [96, 440]], R: [[268, 245], [262, 150]], cl: ['', ''] },
    pole:  { L: [[70, 250], [62, 165]], R: [[268, 245], [262, 150]], cl: ['waveL', ''] },
    cheer: { L: [[70, 250], [62, 165]], R: [[270, 248], [255, 150]], cl: ['waveL', 'pump'] },
    scarf: { L: [[60, 250], [70, 160]], R: [[270, 250], [260, 160]], cl: ['', ''] },
    hold:  { L: [[60, 250], [70, 160]], R: [[270, 250], [260, 160]], cl: ['', ''] },
    pump:  { L: [[78, 380], [100, 450]], R: [[270, 248], [255, 150]], cl: ['', 'pump'] }
  }[f.prop];
  const arm = (side, pts, cl) => {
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
        <image href="${crest}" x="${h[0] + 40}" y="${h[1] - 140}" width="52" height="62"/>` : ''}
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
  const back = {
    pony: `<path d="M210 205 Q262 215 252 290 Q246 320 232 336 Q238 290 214 252 Z" fill="${hc}"/>`,
    bun: `<circle cx="165" cy="168" r="26" fill="${hc}"/>`,
    curly: [[110, 220], [104, 260], [112, 298], [220, 220], [226, 260], [218, 298], [130, 190], [200, 190], [165, 180]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="${hc}"/>`).join(''),
  }[f.hair] || '';
  const front = {
    bald: `<path d="M110 235 Q108 200 122 196 L126 236 Z M220 235 Q222 200 208 196 L204 236 Z" fill="${hc}"/>`,
    pony: `<path d="M107 240 Q104 178 165 176 Q228 178 223 240 Q214 206 186 198 Q150 212 116 222 Z" fill="${hc}"/>`,
    bun: `<path d="M107 242 Q104 182 165 180 Q226 182 223 242 Q216 206 165 202 Q114 206 107 242 Z" fill="${hc}"/>`,
    curly: `<path d="M107 236 Q106 180 165 176 Q224 180 223 236 Q206 200 184 206 Q172 196 160 206 Q140 196 124 210 Q112 218 107 236" fill="${hc}"/>`,
    short: `<path d="M108 236 Q104 178 165 174 Q228 178 222 236 Q218 208 200 200 Q170 210 128 200 Q112 210 108 236" fill="${hc}"/>`,
    cap: `<path d="M106 226 Q106 168 165 166 Q224 168 224 226 Z" fill="${k.base[1]}"/><path d="M106 222 Q165 212 244 226 Q250 234 236 236 Q170 226 106 232 Z" fill="${fanShade(k.base[1], .7)}"/>
          <rect x="${k.cross ? 150 : 150}" y="172" width="30" height="40" rx="4" fill="${k.trim}" opacity=".95"/><path d="M108 232 Q106 250 110 256 L118 234 Z M222 232 Q224 250 220 256 L212 234 Z" fill="${hc}"/>`
  }[f.hair] || '';
  // camiseta
  const jersey = `
    <defs><linearGradient id="${u}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${k.base[0]}"/><stop offset=".55" stop-color="${k.base[1]}"/><stop offset="1" stop-color="${k.base[2]}"/></linearGradient>
      <clipPath id="${u}c"><path d="M52 520 L62 352 Q72 306 128 298 L202 298 Q258 306 268 352 L278 520 Z"/></clipPath></defs>
    <path d="M52 520 L62 352 Q72 306 128 298 L202 298 Q258 306 268 352 L278 520 Z" fill="url(#${u}s)"/>
    ${k.cross ? `<g clip-path="url(#${u}c)"><rect x="112" y="290" width="26" height="240" fill="${k.trim}"/><rect x="40" y="398" width="260" height="28" fill="${k.trim}"/></g>` : ''}
    <path d="M136 298 Q165 340 194 298 L202 302 Q165 356 128 302 Z" fill="${k.trim}"/>
    <image href="${crest}" x="188" y="338" width="40" height="47"/>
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

  let fansTeam = 0, fansTimer, pyroTimer, flagUid = 0;
  // bandera/lienzo que flamea: el contenido se corta en franjas verticales que ondulan con desfase
  function waveFlag(x0, y0, w, h, kit, crest, text, amp, tf = .64) {
    const id = 'wf' + (++flagUid), N = 18, sw = w / N, G = kit.trim, Y = kit.base[1];
    const cw = Math.min(h * .52, w * .19), avail = w - w * .07 - cw * 1.05, fs = Math.min(h * .42, avail / (text.length * tf));
    const content = `<g id="${id}"><rect x="0" y="0" width="${w}" height="${h}" fill="${Y}"/>
      <rect x="0" y="0" width="${w}" height="${h * .1}" fill="${G}"/><rect x="0" y="${h * .9}" width="${w}" height="${h * .1}" fill="${G}"/>
      <image href="${crest}" x="${w * .03}" y="${h / 2 - cw * .58}" width="${cw}" height="${cw * 1.16}"/>
      <text x="${w * .03 + cw * 1.05 + (w - w * .03 - cw * 1.05) / 2}" y="${h * .5}" dy=".36em" text-anchor="middle" font-family="Poppins,system-ui,sans-serif" font-weight="800" font-style="italic"
        font-size="${fs}" fill="${G}" stroke="#fff" stroke-width="${fs * .09}" paint-order="stroke" letter-spacing="1">${esc(text)}</text></g>`;
    let strips = '';
    for (let i = 0; i < N; i++) {
      const a = amp * Math.pow(i / (N - 1), .8);
      strips += `<div class="fs" data-a="${a.toFixed(2)}" data-d="${(i * .075).toFixed(3)}" style="left:${(x0 + i * sw).toFixed(2)}px;top:${y0}px;width:${(sw + .8).toFixed(2)}px;height:${h}px"><svg width="${(sw + .8).toFixed(2)}" height="${h}" viewBox="${(i * sw).toFixed(2)} 0 ${(sw + .8).toFixed(2)} ${h}"><use href="#${id}"/></svg><i class="fsh"></i></div>`;
    }
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${content}</defs></svg>${strips}`;
  }
  const ANIMS = [];
  function anim(el, kf, opt) { try { const a = el.animate(kf, opt); ANIMS.push(a); return a; } catch (e) { return null; } }
  function stopAnims() { ANIMS.splice(0).forEach(a => { try { a.cancel(); } catch (e) {} }); }
  function waveStrips(root) {
    if (S.lite) return;
    root.querySelectorAll('.fs').forEach(st => {
      const a = +st.dataset.a, d = -(+st.dataset.d) * 1000;
      anim(st, [{ transform: `translateY(${-a}px)` }, { transform: `translateY(${a}px)` }, { transform: `translateY(${-a}px)` }], { duration: 1150, iterations: Infinity, easing: 'ease-in-out', delay: d });
      anim(st.querySelector('.fsh'), [{ opacity: 0 }, { opacity: .17 }, { opacity: 0 }], { duration: 1150, iterations: Infinity, easing: 'ease-in-out', delay: d - 280 });
    });
  }
  // papel picado cayendo sobre un grupo de hinchas
  function confetti(box, left, width, kit, count) {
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
  function startPyro(box, zone, kit) {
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
      g.querySelector('.rk').animate([{ transform: `translateY(${up}px)`, opacity: 1 }, { transform: 'translateY(0)', opacity: 1, offset: .9 }, { transform: 'translateY(0)', opacity: 0 }], { duration: 500, easing: 'ease-out', fill: 'forwards' });
      g.querySelectorAll('.pp').forEach((pp, i) => {
        const a = i / 24 * Math.PI * 2, r = 95 + Math.random() * 45, tx = Math.cos(a) * r, ty = Math.sin(a) * r;
        pp.animate([{ opacity: 1, transform: 'translate(0,0) scale(1.2)' }, { opacity: 1, transform: `translate(${tx}px,${ty}px) scale(.9)`, offset: .75 }, { opacity: 0, transform: `translate(${tx}px,${ty + 45}px) scale(.4)` }],
          { duration: 1150, delay: 450, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' });
      });
      setTimeout(() => g.remove(), 1800);
    };
    clearInterval(pyroTimer); setTimeout(burst, 900); pyroTimer = setInterval(burst, 850);
  }
  function fanKit(t) { const k = FAN_KIT[t.kit] || FAN_KIT.qui; return VERDE && k.trim === '#1E8E3E' ? Object.assign({}, k, { trim: '#0B3A1C' }) : k; }
  function paintFans(n) {
    const box = $('fans'), t = S['team' + n], kit = fanKit(t), crest = teamLogo(S, L, n);
    const zone = S.lineupMode === 'pitch' ? 430 : 550;   // ancho libre a cada lado de la tarjeta
    // orden de afuera hacia adentro: izquierda = joven con bandera, niña, abuelo · derecha = señora con bufanda, chica, papá
    const ORDER = [[2, 1, 0], [3, 4, 5]], f = zone / 550;
    const party = !!kit.chant;   // lienzos con el grito del equipo, papel picado y fuegos artificiales
    clearTimeout(fansTimer); clearInterval(pyroTimer); stopAnims(); box.classList.remove('out'); box.innerHTML = ''; fanUid = 0; flagUid = 0;
    const placed = {};
    ORDER.forEach((ids, side) => ids.forEach((id, j) => {
      const fan = Object.assign({}, FANS[id], party && j !== 1 ? { prop: 'hold' } : {}), sc = (j === 1 ? .64 : .86) * f;
      const el = document.createElement('div'); el.className = 'fan rise';
      const w = 330 * sc, h = 470 * sc;
      el.style.width = w + 'px'; el.style.height = h + 'px';
      const x = j === 0 ? -15 : j === 1 ? zone * .5 - w / 2 : zone - w + 25;
      el.style.left = (side ? 1920 - x - w : x) + 'px';
      el.style.animationDelay = (.25 + j * .14 + side * .07) + 's';
      el.style.zIndex = j === 1 ? 3 : 2;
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
        confetti(box, side ? 1920 - zone : 0, zone, kit, S.lite ? 10 : 34);
      });
      if (!S.lite) startPyro(box, zone, kit);
    }
    fansTeam = n;
  }
  function hideFans() {
    const box = $('fans'); if (!fansTeam) return;
    box.classList.add('out'); fansTeam = 0; clearTimeout(fansTimer); clearInterval(pyroTimer);
    fansTimer = setTimeout(() => { if (!fansTeam) { stopAnims(); box.innerHTML = ''; box.classList.remove('out'); } }, 550);
  }
  function renderFans(P) {
    const lu = S.show.lineup || 0, on = lu && S.lineupFans !== false;
    if (!on) { hideFans(); return; }
    const p = P ? P : {}, pt = (P && P['team' + lu]) || {}, t = S['team' + lu];
    if (fansTeam !== lu || !P || p.lineupMode !== S.lineupMode || pt.kit !== t.kit || !!p.lite !== !!S.lite || pt.logo !== t.logo || (P.lineupFans === false)) paintFans(lu);
  }


  // ---- banner CAMPEÓN (cinta flameante, hinchas con banderas, papel picado, fuegos y gritos) ----
  const CH_COL = {
    qui:  { b1: '#1E4FB8', b2: '#123784', ac: '#F2DA45', dk: '#0a1f52', fg: '#fff', cheers: ['¡CAMPEONES!', '¡AGUANTE QUILLOTA!', '¡DALE AZUL!', '¡OLÉ, OLÉ!'], conf: ['#1E4FB8', '#F2DA45', '#ffffff', '#3468D6'] },
    aflp: { b1: '#FFD21F', b2: '#e8b800', ac: '#1E8E3E', dk: '#0b3a1c', fg: '#0b3a1c', cheers: ['¡CAMPEONES!', '¡LEPELEPELE!', '¡VAMOS PLACERES!', '¡OLÉ, OLÉ!'], conf: ['#FFD21F', '#1E8E3E', '#ffffff', '#FFE45C'] }
  };
  let champTeam = 0, champKey = '', champTimers = [], champHide;
  const CH_ANIMS = [];
  function chAnim(el, kf, opt) { try { const a = el.animate(kf, opt); CH_ANIMS.push(a); return a; } catch (e) { return null; } }
  function champStop() { champTimers.forEach(t => { clearInterval(t); clearTimeout(t); }); champTimers = []; CH_ANIMS.splice(0).forEach(a => { try { a.cancel(); } catch (e) {} }); }
  function champWave(root, dur, sh) {
    if (S.lite) return;
    root.querySelectorAll('.fs').forEach(st => {
      const a = +st.dataset.a, d = -(+st.dataset.d) * 1000;
      chAnim(st, [{ transform: `translateY(${-a}px)` }, { transform: `translateY(${a}px)` }, { transform: `translateY(${-a}px)` }], { duration: dur, iterations: Infinity, easing: 'ease-in-out', delay: d });
      const f = st.querySelector('.fsh'); if (f) chAnim(f, [{ opacity: 0 }, { opacity: sh }, { opacity: 0 }], { duration: dur, iterations: Infinity, easing: 'ease-in-out', delay: d - dur * .23 });
    });
  }
  function champRibbon(W, H, c, cr, title) {
    const N = 26, sw = W / N, id = 'chr' + (++flagUid), fs = Math.min(H * .43, (W - H * 1.2) / (Math.max(4, title.length) * .66));
    const content = `<g id="${id}"><rect width="${W}" height="${H}" fill="${c.b1}"/><rect width="${W}" height="${H * .09}" fill="${c.ac}"/><rect y="${H * .91}" width="${W}" height="${H * .09}" fill="${c.ac}"/>
      <image href="${cr}" x="34" y="${H * .2}" width="${H * .52}" height="${H * .6}"/><image href="${cr}" x="${W - 34 - H * .52}" y="${H * .2}" width="${H * .52}" height="${H * .6}"/>
      <text x="${W / 2}" y="${H * .52}" dy=".36em" text-anchor="middle" font-family="Poppins,system-ui,sans-serif" font-weight="800" font-style="italic" font-size="${fs.toFixed(1)}" fill="${c.ac}" stroke="${c.dk}" stroke-width="10" paint-order="stroke" letter-spacing="3">${esc(title)}</text></g>`;
    let s = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${content}</defs></svg>`;
    for (let i = 0; i < N; i++) {
      const a = 11 * Math.sin(i / (N - 1) * Math.PI) + 3;
      s += `<div class="fs" data-a="${a.toFixed(1)}" data-d="${(i * .07).toFixed(2)}" style="left:${(i * sw).toFixed(1)}px;width:${(sw + .8).toFixed(1)}px;height:${H}px"><svg width="${(sw + .8).toFixed(1)}" height="${H}" viewBox="${(i * sw).toFixed(1)} 0 ${(sw + .8).toFixed(1)} ${H}"><use href="#${id}"/></svg><i class="fsh"></i></div>`;
    }
    return s;
  }
  function paintChamp(n, info) {   // info (solo desde la tanda): { name, line } = nombre del campeón y resultado bajo la cinta
    const box = $('champ'), t = S['team' + n], base = CH_COL[t.kit] || CH_COL.qui;
    const c = VERDE && t.kit === 'aflp' ? Object.assign({}, base, { ac: '#0B3A1C', conf: ['#FFD21F', '#0B3A1C', '#ffffff', '#FFE45C'] }) : base;
    const kit = fanKit(t), cr = teamLogo(S, L, n), title = (S.champTitle || 'CAMPEÓN').trim(), sub = (S.champSub || '').trim();
    clearTimeout(champHide); champStop(); box.classList.remove('out'); box.innerHTML = ''; fanUid = 0;
    ['b1', 'b2', 'ac', 'dk', 'fg'].forEach(k => box.style.setProperty('--' + k, c[k]));
    const tail = `<svg viewBox="0 0 110 200" width="110" height="200"><path d="M110 15 L0 45 L38 100 L0 155 L110 185 Z" fill="${c.b2}" stroke="${c.ac}" stroke-width="8"/></svg>`;
    box.innerHTML = `<div class="ch-in"><div class="tails l">${tail}</div><div class="tails r">${tail}</div><div class="rib">${champRibbon(980, 260, c, cr, title)}</div><div class="shine"></div>
      ${sub ? `<div class="cband"><div class="band">${esc(sub)}</div></div>` : ''}
      ${info ? `<div class="cinfo${sub ? '' : ' up'}"><b>${esc(info.name)}</b>${info.line ? `<small>${esc(info.line)}</small>` : ''}</div>` : ''}</div><div class="cfx"></div>`;
    box.querySelectorAll('.cinfo b, .cinfo small').forEach(x => { let fs = parseFloat(getComputedStyle(x).fontSize); x.style.display = 'inline-block'; while (x.offsetWidth > 960 && fs > 20) { fs -= 2; x.style.fontSize = fs + 'px'; } x.style.display = ''; });   // nombres largos: se achican
    champWave(box.querySelector('.rib'), 1500, .16);
    // hinchas: 3 por lado, los de afuera con banderas grandes que flamean
    const ORDER = [[2, 1, 0], [3, 4, 5]], zone = 600;
    ORDER.forEach((ids, side) => ids.forEach((id, j) => {
      const fan = Object.assign({}, FANS[id], { jump: 1 });
      fan.prop = j === 0 ? 'pole' : (id === 0 || id === 1) ? 'wave' : 'cheer';   // todos con ambos brazos a la vista
      const sc = j === 1 ? .66 : .88, el = document.createElement('div'); el.className = 'fan rise';
      const w = 330 * sc, h = 470 * sc; el.style.width = w + 'px'; el.style.height = h + 'px';
      const x = j === 0 ? -10 : j === 1 ? zone * .5 - w / 2 : zone - w;
      el.style.left = (side ? 1920 - x - w : x) + 'px'; el.style.animationDelay = (.2 + j * .12 + side * .06) + 's'; el.style.zIndex = j === 1 ? 3 : 2;
      const fb = document.createElement('div'); fb.className = 'fb'; fb.style.animationDelay = (-Math.random() * .6).toFixed(2) + 's';
      fb.innerHTML = fanSVG(fan, kit, cr);
      const sv = fb.querySelector('svg'); sv.classList.remove('fbob', 'fjump');
      if (j === 0) {
        if (side) sv.style.transform = 'scaleX(-1)';
        const hx = side ? 330 - 262 : 262, FW = 250 * sc, FH = 150 * sc;
        const pole = document.createElement('div'); pole.className = 'pole'; pole.style.cssText = `left:${(hx - 5) * sc}px;top:${-130 * sc}px;width:${10 * sc}px;height:${320 * sc}px`;
        const fl = document.createElement('div'); fl.className = 'flg'; fl.style.cssText = `left:${(side ? hx - 4 - 250 : hx + 4) * sc}px;top:${-120 * sc}px;width:${FW}px;height:${FH}px`;
        fl.innerHTML = waveFlag(0, 0, FW, FH, kit, cr, title, 6, .86);
        if (side) fl.querySelectorAll('.fs').forEach((st, k, all) => st.dataset.a = (+all[all.length - 1 - k].dataset.a).toFixed(2));   // ondula más en la punta (afuera)
        fb.append(pole, fl); champWave(fl, 1500, .15);
      }
      el.appendChild(fb); box.appendChild(el);
    }));
    // papel picado a pantalla completa
    const fx = box.querySelector('.cfx'), cnt = S.lite ? 30 : 110;
    for (let i = 0; i < cnt; i++) {
      const e = document.createElement('i'), d = 4 + Math.random() * 3;
      e.className = 'cf'; e.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;width:${(9 + Math.random() * 7).toFixed(0)}px;height:${(13 + Math.random() * 9).toFixed(0)}px;background:${c.conf[i % 4]}`;
      fx.appendChild(e);
      chAnim(e, [{ transform: 'translate(0,0) rotate(0deg) rotateY(0deg)' }, { transform: `translate(${(Math.random() * 160 - 80).toFixed(0)}px,1150px) rotate(${(Math.random() * 900 - 450).toFixed(0)}deg) rotateY(1000deg)` }],
        { duration: d * 1000, iterations: Infinity, delay: -Math.random() * d * 1000 * .7 });
    }
    // fuegos artificiales sobre toda la pantalla
    if (!S.lite) {
      const burst = () => {
        const x = 120 + Math.random() * 1680, y = 110 + Math.random() * 320, up = 420 + Math.random() * 200;
        const col = c.conf[Math.floor(Math.random() * 3)], col2 = c.conf[Math.floor(Math.random() * 4)];
        const g = document.createElement('div'); g.style.cssText = `position:absolute;left:${x}px;top:${y}px`;
        g.innerHTML = `<i class="rk" style="background:${col}"></i>` + Array.from({ length: 30 }, (_, i) => `<i class="pp" style="background:${i % 3 ? col : col2}"></i>`).join('');
        fx.appendChild(g);
        g.querySelector('.rk').animate([{ transform: `translateY(${up}px)`, opacity: 1 }, { transform: 'translateY(0)', opacity: 1, offset: .9 }, { transform: 'translateY(0)', opacity: 0 }], { duration: 550, easing: 'ease-out', fill: 'forwards' });
        g.querySelectorAll('.pp').forEach((p, i) => { const a = i / 30 * Math.PI * 2, r = 120 + Math.random() * 60, tx = Math.cos(a) * r, ty = Math.sin(a) * r;
          p.animate([{ opacity: 1, transform: 'translate(0,0) scale(1.3)' }, { opacity: 1, transform: `translate(${tx}px,${ty}px) scale(.9)`, offset: .75 }, { opacity: 0, transform: `translate(${tx}px,${ty + 60}px) scale(.4)` }], { duration: 1300, delay: 500, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' }); });
        setTimeout(() => g.remove(), 2000);
      };
      champTimers.push(setTimeout(burst, 300), setInterval(burst, 520));
    }
    // gritos de alegría junto a los hinchas de adentro
    let k = 0;
    const shout = () => {
      const side = k % 2, txt = c.cheers[k % c.cheers.length]; k++;
      const s = document.createElement('div'); s.className = 'shout ' + (side ? 'r' : 'l');
      s.style.cssText = `background:${c.ac};color:${c.ac === '#F2DA45' ? c.dk : '#fff'};--sb:${c.ac}`;
      s.textContent = txt; fx.appendChild(s); setTimeout(() => s.remove(), 1900);
    };
    champTimers.push(setTimeout(shout, 900), setInterval(shout, 1100));
    champTeam = n;
  }
  function hideChamp() {
    const box = $('champ'); if (!champTeam) return;
    champTeam = 0; box.classList.add('out'); champTimers.forEach(t => { clearInterval(t); clearTimeout(t); }); champTimers = [];
    clearTimeout(champHide); champHide = setTimeout(() => { if (!champTeam) { champStop(); box.innerHTML = ''; box.classList.remove('out'); } }, 550);
  }
  function renderChamp() {
    const n = S.show.champ || 0; if (!n) { if (!tChampN) hideChamp(); champKey = ''; return; }   // si la tanda muestra el campeón, no se oculta
    const t = S['team' + n], key = [n, t.kit, t.logo, t.name, S.champTitle, S.champSub, !!S.lite, L[logoKey(S, n)] ? L[logoKey(S, n)].length : 0].join('|');
    if (key !== champKey || !champTeam) { champKey = key; paintChamp(n); }
  }

  function paintLineup(n) {
    const t = S['team' + n], el = $('lineup'), pitch = S.lineupMode === 'pitch';
    $('luLogo').src = teamLogo(S, L, n); $('luName').textContent = t.name;
    el.classList.toggle('pm', pitch); el.classList.toggle('kit-qui', t.kit === 'qui');
    const X = xiLines(t);
    const flat = XI_KEYS.flatMap(k => X[k].filter(p => p.name).map(p => Object.assign({ pos: XI_POS[k] }, p)));
    $('luList').innerHTML = flat.map((p, i) => `<div class="pl" style="animation-delay:${.35 + i * .06}s"><div class="n">${esc(p.num)}</div><span>${esc(p.name)}</span><div class="ps">${esc(p.pos)}</div></div>`).join('')
      || '<div class="pl"><span>Define el once titular en el panel</span></div>';
    if (pitch) {
      $('luForm').textContent = t.formation;
      const g = document.querySelector('#luPitch .stripes');
      if (!g.childElementCount) g.innerHTML = Array.from({ length: 10 }, (_, i) => `<rect class="${i % 2 ? 'g2' : 'g1'}" x="0" y="${i * 78}" width="1040" height="78" fill="${i % 2 ? '#2f8a3c' : '#38994a'}"/>`).join('');
      const rows = [X.fwd, X.mid, X.def, X.gk], Y = [16, 39, 63, 84];   // % de alto: delanteros, medios, defensas, arquero
      let k = 0;
      $('luPks').innerHTML = rows.map((ln, ri) => ln.map((p, i) => {
        const sp = 94 / (ln.length + 1), x = 3 + sp * (i + 1), edge = ln.length >= 4 && (i === 0 || i === ln.length - 1) && ri < 3 ? -3 : 0, mw = Math.min(230, Math.round(1040 * sp / 100) - 14);
        return `<div class="pk${ri === 3 ? ' gk' : ''}${p.name ? '' : ' vac'}" style="left:${x}%;top:${Y[ri] + edge}%;margin-top:-37px;animation-delay:${.4 + (k++) * .05}s"><div class="sh">${esc(p.num)}</div>${p.name ? `<div class="nm" style="max-width:${mw}px">${esc(p.name)}</div>` : ''}</div>`;
      }).join('')).join('');
    }
    const subs = (t.subs || []).filter(p => p.name);
    $('luSubs').innerHTML = subs.length ? '<b>SUPLENTES</b>' + subs.map(p => esc((p.num ? p.num + ' ' : '') + p.name)).join(' · ') : '';
  }



  // ---------- holograma ----------
  const VERDE = new URLSearchParams(location.search).get('fondo') === 'verde';
  if (VERDE) document.body.classList.add('verde');
  let hgTeam = 0, hgTimer;
  function fillHolo(n) {
    requestAnimationFrame(() => {   // si no cabe en pantalla, se compacta
      const el = $('hg'), pn = el.querySelector('.hg-panel'); if (!pn) return;
      const rw = $('hgRows'); rw.style.zoom = '';
      el.classList.remove('tight'); if (pn.offsetHeight > 860) el.classList.add('tight');
      if (pn.offsetHeight > 860) { const h = rw.offsetHeight, z = Math.max(.55, (h - (pn.offsetHeight - 860)) / h); rw.style.zoom = z.toFixed(3); }   // muchas rondas: se achica para caber
      pn.style.setProperty('--ph', pn.offsetHeight + 'px');
    });
    const t = S['team' + n], H = t.holo || { path: [], scorers: [], staff: [] };
    $('hgLogo').src = teamLogo(S, L, n); $('hgName').textContent = t.name;
    $('hgSub').textContent = [S.introTitle, S.introSub].filter(Boolean).join(' · ');
    // filas en el orden elegido en el panel (Pre-partido → Holograma → Orden de las filas); las apagadas no se muestran
    const rows = (H.path || []).filter(r => (r.rival || '').trim() || r.gf !== '' || r.gc !== '');
    const sc = (H.scorers || []).filter(x => (x.name || '').trim()).slice(0, 5);
    const sf = (H.staff || []).filter(x => (x.name || '').trim());
    let d = 1.45;
    const SEC = {
      path: () => `<div class="hg-h">CAMINO A LA FINAL</div><div class="hg-path" id="hgPath">${rows.length ? rows.map((r, i) => {
        const pen = (r.pen || '').trim();
        return `<div class="hg-rw hg-rev" style="animation-delay:${(d + .1 + i * .15).toFixed(2)}s"><div class="hg-rd">${esc(r.round || '')}</div><div class="hg-rv">${esc((r.rival || '').toLocaleUpperCase('es-CL'))}</div><div class="hg-sc">${esc(r.gf === '' ? '-' : r.gf)} - ${esc(r.gc === '' ? '-' : r.gc)}</div><div class="hg-rs ${pen ? 'pen' : ''}">${pen ? 'PEN ' + esc(pen) : 'GANÓ'}</div></div>`;
      }).join('') : '<div class="hg-empty">Carga los resultados en el panel (sección Holograma)</div>'}</div>`,
      scorers: () => `<div class="hg-h">GOLEADORES</div><div class="hg-grid" id="hgScorers">${sc.length ? sc.map(x => `<div class="hg-li">⚽ <span class="nm">${esc(x.name.toLocaleUpperCase('es-CL'))}</span><span class="v">${esc(x.goals || 0)} ${+x.goals === 1 ? 'GOL' : 'GOLES'}</span></div>`).join('') : '<div class="hg-empty">Sin goleadores cargados</div>'}</div>`,
      staff: () => `<div class="hg-h">CUERPO TÉCNICO</div><div class="hg-grid" id="hgStaff">${sf.length ? sf.map(x => `<div class="hg-li st"><span class="rl">${esc((x.role || '').toLocaleUpperCase('es-CL'))}</span><span class="nm">${esc(x.name.toLocaleUpperCase('es-CL'))}</span></div>`).join('') : '<div class="hg-empty">Sin cuerpo técnico cargado</div>'}</div>`
    };
    $('hgRows').innerHTML = holoRows(S).filter(r => r.on).map(r => {
      const h = `<div class="hg-sec hg-rev" data-row="${r.k}" style="animation-delay:${d.toFixed(2)}s">${SEC[r.k]()}</div>`;
      d += r.k === 'path' ? .3 + rows.length * .15 : .35; return h;
    }).join('');
  }
  // ---------- jugador 3D junto al holograma (módulo aparte, se carga solo al usarlo) ----------
  let p3dW = { team: 0 }, p3dLoad = null;
  function syncPlayer() {
    const n = S.show.holo || 0, on = !!n && S.holoPlayer !== false;
    p3dW = on ? { team: n, kit: S['team' + n].kit || (n === 1 ? 'qui' : 'aflp'), crest: teamLogo(S, L, n), side: S.holoPos || 'left', lite: !!S.lite, verde: VERDE, delay: .55 } : { team: 0 };
    if (window.P3D) { window.P3D.set(p3dW); return; }
    if (S.holoPlayer === false || p3dLoad) return;
    if (on) loadPlayer();
    else if (!p3dPre) p3dPre = setTimeout(loadPlayer, 4000);   // precarga en segundo plano: listo antes de mostrar el holograma
  }
  let p3dPre = 0;
  function loadPlayer() {
    if (p3dLoad || window.P3D) return;
    window.P3D_STATUS = 'cargando';
    p3dLoad = import('./lib3d/player3d.js?v=' + STATE_VERSION)
      .then(() => window.P3D && window.P3D.set(p3dW))
      .catch(e => { window.P3D_STATUS = 'error: ' + (e && e.message || e); console.warn('Jugador 3D no disponible:', e); });
  }
  function renderHolo(P) {
    const el = $('hg'), n = S.show.holo || 0, pn = P ? (P.show.holo || 0) : 0;
    ['left', 'center', 'right'].forEach(k => el.classList.toggle('pos-' + k, (S.holoPos || 'left') === k)); el.classList.toggle('solid', VERDE || S.holoStyle === 'solid'); el.classList.toggle('glass', !(VERDE || S.holoStyle === 'solid'));
    const enter = k => { clearTimeout(hgTimer); hgTeam = k; fillHolo(k); el.classList.remove('hidden', 'off', 'on', 'settled'); void el.offsetWidth; el.classList.add('on'); hgTimer = setTimeout(() => el.classList.add('settled'), 3000); };
    const leave = then => { clearTimeout(hgTimer); el.classList.remove('on', 'settled'); void el.offsetWidth; el.classList.add('off'); hgTimer = setTimeout(() => { if (then) then(); else { el.classList.add('hidden'); el.classList.remove('off'); hgTeam = 0; } }, 1250); };
    if (n && !pn) enter(n);
    else if (!n && pn) leave();
    else if (n && pn && n !== pn) leave(() => enter(n));
    else if (n && n === hgTeam) fillHolo(n);            // datos editados mientras se muestra
  }

  let cardTimer;
  function playCard(ev) {
    const n = $('cardNote'), t = ev.team === 2 ? S.team2 : S.team1;
    n.classList.toggle('red', ev.type === 'red');
    $('cardTxt').textContent = ev.type === 'red' ? 'TARJETA ROJA' : 'TARJETA AMARILLA';
    $('cardTeam').textContent = '· ' + t.name;
    n.classList.remove('hidden', 'play'); void n.offsetWidth; n.classList.add('play');
    clearTimeout(cardTimer); cardTimer = setTimeout(() => { n.classList.add('hidden'); n.classList.remove('play'); }, 4900);
  }

  let goalTimer;
  function playGoal(team) {
    const t = team === 2 ? S.team2 : S.team1, g = $('goal');
    $('goalLogo').src = teamLogo(S, L, team === 2 ? 2 : 1);
    $('goalName').textContent = t.name;
    g.classList.remove('hidden', 'play'); void g.offsetWidth; g.classList.add('play');
    clearTimeout(goalTimer); goalTimer = setTimeout(() => { g.classList.add('hidden'); g.classList.remove('play'); }, 5800);
  }
  function tick() {
    if (S) { const v = fmtClock(clockMs(S.clock)), c = $('clock'); if (c.textContent !== v) c.textContent = v; }   // solo cuando cambia el segundo
    requestAnimationFrame(tick);
  }

  const room = roomFromUrl();
  paintLogos();
  if (!room) $('nosala').classList.remove('hidden');
  // Pre-visualización del panel (?pvw): muestra el estado en vivo + el cambio que se está por enviar (llega por postMessage)
  const PVW = new URLSearchParams(location.search).has('pvw');
  let PVW_OV = null, LIVE_S = null;
  let PVW_TD = null;   // revisión de un bloque de tanda (solo en la pre-visualización)
  const pvwMerge = s => (!PVW_OV && !PVW_TD) ? s : Object.assign({}, s, PVW_OV ? { show: Object.assign({}, s.show, PVW_OV) } : {}, PVW_TD ? { tanda: PVW_TD } : {});
  if (PVW) addEventListener('message', e => {
    if (!e.data || e.data.type !== 'pvw') return;
    PVW_OV = e.data.show && Object.keys(e.data.show).length ? e.data.show : null;
    PVW_TD = e.data.tanda || null;
    if (LIVE_S) { S = pvwMerge(LIVE_S); render(true); }
  });
  // ===== Cortes de conexión: cuando se caen los 3 servidores a la vez (se informa al panel, última hora) =====
  const NETLOG = { cuts: [], down: 0, up: false };
  function netNote(ok) {
    if (ok) NETLOG.up = true;
    if (!ok && !NETLOG.up) return;   // antes de la primera conexión no es un corte
    if (!ok && !NETLOG.down) NETLOG.down = Date.now();
    if (ok && NETLOG.down) { NETLOG.cuts.push({ at: NETLOG.down, s: Math.max(1, Math.round((Date.now() - NETLOG.down) / 1000)) }); NETLOG.down = 0; }
    NETLOG.cuts = NETLOG.cuts.filter(c => Date.now() - c.at < 3600e3);
  }
  const conn = room ? connectRoom(room, {
    onState: (s, retained) => { LIVE_S = s; S = PVW ? pvwMerge(s) : s; render(!retained); musApply(); try { purgeCheck(s); } catch (e) {} },
    onLogos: l => { L = l; paintLogos(); if (S && S.show.lineup) paintLineup(S.show.lineup); if (S && S.show.holo && hgTeam) fillHolo(hgTeam); if (S) { try { syncPlayer(); } catch (e) { console.warn(e); } } },
    onTanda: t => { try { tandaSet(t); } catch (e) { console.error('tanda:', e); } },
    onStatus: (t, ok) => { netNote(ok); if (new URLSearchParams(location.search).has('debug')) console.log('MQTT:', t); if (ok) musReport(true); },
    onApplied: (k, sentAt) => ackLater(k, sentAt)
  }) : null;
  // ===== Confirmación al panel: "OBS aplicó este cambio" (solo el overlay de OBS, no la vista previa) =====
  const ACKQ = {}; let ackT = 0;
  function ackLater(k, sentAt) {
    if (!conn || new URLSearchParams(location.search).has('preview')) return;
    ACKQ[k] = Math.max(ACKQ[k] || 0, sentAt || 0);
    clearTimeout(ackT); ackT = setTimeout(() => { const a = Object.assign({}, ACKQ); for (const x in ACKQ) delete ACKQ[x]; conn.publishAck(a); }, 120);
  }
  // ===== Resincronización de seguridad: cada 3 minutos (y al volver la red) se piden de nuevo los datos guardados =====
  if (conn) {
    setInterval(() => conn.resync(), 180000);
    addEventListener('online', () => setTimeout(() => conn.resync(), 1500));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) conn.resync(); });
  }
  // ===== Música de fondo: el overlay de OBS es el que suena; la vista previa del panel queda en silencio =====
  const PREVIEW = new URLSearchParams(location.search).has('preview');
  // la vista previa del panel no descarga ni reproduce audio (el panel tiene su propio monitor y medidor)
  const MUS = MusicEngine({ visual: PREVIEW, fromStart: true, now: () => Date.now() - clockSkew, onChange: () => musReport(true) });
  window.MUS = MUS;
  // audio encendido y los 6 temas listos de antemano; a los 8 s se bajan los videos de la tanda a memoria (sin competir por la red)
  if (!PREVIEW) { MUS.warm(); MUS.preloadAll(2500); setTimeout(() => TND_preload(() => musReport()), 8000); }
  // ===== Copias en el disco del computador de OBS (service worker). Solo el overlay de OBS; ?nosw lo desactiva =====
  const SWINFO = window.SWINFO = { mb: null, n: 0, ver: '' };
  const SWOK = !PREVIEW && 'serviceWorker' in navigator && (location.protocol === 'https:' || new URLSearchParams(location.search).has('swtest')) && !new URLSearchParams(location.search).has('nosw');
  const swAsk = window.swAsk = m => { try { navigator.serviceWorker.controller && navigator.serviceWorker.controller.postMessage(m); } catch (e) {} };
  if (SWOK) {
    navigator.serviceWorker.register('sw.js?v=' + STATE_VERSION).catch(e => console.warn('sw:', e));
    navigator.serviceWorker.addEventListener('message', e => {
      const d = e.data || {};
      if (d.type === 'swInfo') { Object.assign(SWINFO, d); musReport(true); }
      if (d.type === 'swCleared') location.reload();   // vuelve a bajar todo limpio
    });
    setTimeout(() => swAsk('info'), 15000); setInterval(() => swAsk('info'), 60000);
  }
  // orden del panel "Borrar archivos guardados en OBS" (Sistema → Conexión con OBS)
  let pgFirst = true;   // el primer estado recibido al abrir solo se anota (una orden anterior no recarga un overlay recién abierto)
  function purgeCheck(s) {
    const first = pgFirst; pgFirst = false;
    const pg = s && s.sys && s.sys.purge; if (!pg || PREVIEW) return;
    let seen = 0; try { seen = +localStorage.getItem('pva2_purge') || 0; } catch (e) {}
    if (pg === seen) return;
    try { localStorage.setItem('pva2_purge', pg); } catch (e) {}
    if (first || Date.now() - clockSkew - pg > 60000) return;   // orden anterior a abrir el overlay, o antigua: solo se anota
    if (SWOK && navigator.serviceWorker.controller) swAsk('clear'); else location.reload();
  }
  $('npEq').innerHTML = '<i></i>'.repeat(9);
  function musApply() { if (!S) return; try { MUS.apply(S.music, Date.now() - clockSkew); } catch (e) { console.error('música:', e); } }
  let musLast = '', musLastAt = 0;
  function musReport(force) {   // informa al panel si el audio está sonando de verdad (solo el overlay de OBS, no la vista previa)
    if (!conn || PREVIEW) return;
    const st = { state: MUS.status.state, ctx: MUS.ctxState, track: MUS.trackId, err: MUS.status.err, pos: +MUS.position().toFixed(1), ready: MUS.ready, total: MUS_TRACKS.length,
      seq: MUS.seq, shift: MUS.shift, loadMs: MUS.status.loadMs, rtt: conn.rtt(), br: conn.brokers().map(b => b.connected ? 1 : 0) };
    const all = TND_mediaAll(), miss = TND_vidMiss();
    st.med = { musOk: MUS.rawIds, musDec: MUS.decIds, vidOk: all.length - miss.length, vidTot: all.length, vidMiss: miss,
      lastVid: TND_MEDIA.last, disk: SWINFO.mb, ver: SWINFO.ver, sw: SWOK,
      cuts: NETLOG.cuts.length, cutMax: NETLOG.cuts.reduce((a, c) => Math.max(a, c.s), 0) };
    if (st.state === 'playing' && st.ctx !== 'running') st.state = 'blocked';
    if (st.state === 'blocked' && st.ctx === 'running') st.state = 'playing';
    const key = st.state + st.ctx + st.track + st.err + st.ready + st.seq + JSON.stringify(st.shift) + st.br.join('') + '|' + st.med.musDec.join() + st.med.vidOk + st.med.cuts + st.med.disk + JSON.stringify(st.med.lastVid);
    if (force || key !== musLast || Date.now() - musLastAt > 3000) { musLast = key; musLastAt = Date.now(); conn.publishMusicSt(st); }
  }
  function musTick() {
    if (!S) return;
    const m = S.music || {}, P = musPos(m, Date.now() - clockSkew);
    // música lanzada por la tanda: se desvanece al final de la tanda (o al apagarla)
    const tl = musTandaLevel(m, S.tanda, T, Date.now() - clockSkew);
    MUS.setTandaLevel(tl, tl === 0 && S.tanda && !S.tanda.on ? Math.max(1, +m.fade || 4) : 0);
    const show = !!(m.on && m.np !== false && !P.ended && MUS.playing && tl > 0.02);   // se oculta al terminar el desvanecido de la tanda
    const np = $('np'); if (np.classList.contains('show') !== show) np.classList.toggle('show', show);
    const nm = MUS.trackId ? musTrack(MUS.trackId).name : P.t.name; if ($('npName').textContent !== nm) $('npName').textContent = nm;
    if (show) { const d = MUS.levels(), bars = $('npEq').children, t = Date.now() / 160; for (let i = 0; i < bars.length; i++) bars[i].style.height = (10 + (d ? d[1 + i * 3] / 255 : PREVIEW ? .35 + .3 * Math.sin(t + i * 1.7) : 0) * 50) + 'px'; }
    if (m.on && P.ended && MUS.playing) musApply();   // modo completo: terminó el tema
    musReport(false);
  }
  setInterval(() => { try { musTick(); } catch (e) { console.error('música:', e); } }, 120);
  addEventListener('pagehide', () => { if (conn && !PREVIEW) conn.publishMusicSt({ state: 'gone' }); });   // al cerrar/recargar avisa al panel
  tick();
  setInterval(() => { try { tandaUpdate(); } catch (e) { console.error('tanda:', e); } }, 150);
}
