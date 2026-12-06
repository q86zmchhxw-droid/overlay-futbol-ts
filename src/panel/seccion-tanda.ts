// Sección Tanda comercial: lista, editor, perfiles, revisión y reparto de tiempo.
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ======================= TANDA COMERCIAL =======================
// TT = contenido (bloques, textos, imágenes) → canal propio "/tanda".  S.tanda = encendido, modo, bloque e inicio → estado general.
let TT: Tanda | null = null, tdEd = 0, tdAsk = -1, tdSub = 'ctl', tdPubT = 0, tdWarn = false, tdBusy = false;
/** Elemento de la página por id (existe en el HTML). Tipo amplio: campos, imágenes, videos e iframes. */
const tdq = (id: string): ElementoUI => document.getElementById(id) as ElementoUI;
const tdC = () => S.tanda || (S.tanda = { on: false, mode: 'manual', cur: '', at: 0, run: 0, prof: 'ent' });
const tdEnabled = () => TT!.blocks!.map((b, i) => b.on ? i : -1).filter(i => i >= 0);
const tdPlanAny = () => TT ? TND_plan(TT, S.tanda, now()) : { idx: -1 };   // lo que está al aire (cualquier perfil)
const tdPlan = () => TT && tdOnProf() === tdProf ? TND_plan(TT, S.tanda, now()) : { idx: -1 };   // al aire en el perfil que estás viendo
const tdName = b => b.label || TND_TYPES[b.type].name;
// Resumen de la configuración de cada bloque (se ve en la lista, bajo el nombre)
const tdOneLine = v => String(v || '').replace(/\s*\n\s*/g, ' ').trim();
const tdSelTxt = (b, k) => { const f = TND_TYPES[b.type].f.find(x => x[0] === k), o = f && f[3].find(x => x[0] === (b[k] || f[3][0][0])); return o ? o[1] : ''; };
function tdChampTxt(b) {
  if (!S) return '';
  const F = TND_final(S), n = TND_champN(b, S), auto = b.team === 'auto' || !b.team;
  if (!n) return auto ? `⚠ Automático: aún sin ganador (${F.txt}${F.tie && !F.pen ? ' · empate, faltan penales' : ''}) → no se mostrará campeón` : '';
  return `🏆 ${S['team' + n].name}${auto ? ` (automático · ${F.txt})` : ' (elegido a mano)'}`;
}
function tdSum(b) {
  const j = (...a) => a.map(tdOneLine).filter(Boolean).join(' · '), F = S ? TND_final(S) : null;
  const tn = n => S ? S['team' + n].name : 'Equipo ' + n, cnt = (n, w) => n + ' ' + w + (n === 1 ? '' : /[aeiou]$/.test(w) ? 's' : 'es');
  switch (b.type) {
    case 'open': return j(b.title, b.sub);
    case 'match': return j(b.phase, b.venue, b.date, b.time);
    case 'path': case 'kickoff': return j(b.title, b.sub);
    case 'xi': return j(tn(b.team === '2' ? 2 : 1), b.title);
    case 'refs': return j('Árbitro: ' + (b.ref || '—'), b.a1 && 'Asist.: ' + b.a1, b.a2);
    case 'count': return j(`${Math.max(1, +b.mins || 5)} min`, b.title);
    case 'fulltime': return j(b.title, F && F.txt);
    case 'res': return j(b.head, F && F.txt);
    case 'mvp': return j((b.num ? '#' + b.num + ' ' : '') + (b.player || ''), tn(b.team === '2' ? 2 : 1));
    case 'champ': return j(tdChampTxt(b), (b.info || 'full') === 'full' ? '' : tdSelTxt(b, 'info'));
    case 'credits': return j(b.title, cnt(TND_lines(b.lines).length, 'crédito'), 'velocidad ' + tdSelTxt(b, 'speed').replace(/[🐢🐇]\s*/u, '').toLowerCase());
    case 'bye': return j(b.title, b.ig, b.wa);
    case 'pres': return j(b.name, b.slogan, b.ig, b.wa);
    case 'avA': return j(b.brand, b.price && (b.pTop + ' ' + b.price), b.phone, b.ig, b.wa);
    case 'avB': return j(b.name, cnt(TND_lines(b.offers).length, 'oferta'), b.contact, b.ig, b.wa);
    case 'avC': { const it = b.items || []; return j(cnt(it.length, 'auspiciador') + (it.length ? ': ' + it.map(x => x.name).filter(Boolean).join(', ') : '')); }
    case 'promo': return j(tdSelTxt(b, 'media'), b.ig, b.wa);
    case 'tor': { const it = b.items || []; return j(cnt(it.length, 'partido'), it[0] && `${it[0].date} ${it[0].home} vs ${it[0].away}`); }
    case 'vArfa': case 'vPva': return j('Versión: ' + tdSelTxt(b, 'clip'), 'pantalla completa, sin sonido');
    case 'close': return j(b.title, `cuenta ${Math.max(1, Math.round(+b.secs || 10))} s`);
  }
  return '';
}
const tdNm = (b, i) => { const sm = tdSum(b); return `${i + 1} · ${TND_esc(tdName(b))}<small>${TND_esc(TND_TYPES[b.type].name)} · ${TND_secs(b)} s${b.lock ? ' · fijo' : ''}</small>${sm ? `<em class="sum" title="${TND_esc(sm)}">${TND_esc(sm)}</em>` : ''}`; };
// ── perfiles: Comienzo · Entretiempo · Final ──
let tdProf = (UI && ['ini', 'ent', 'fin'].includes(UI.tdProf)) ? UI.tdProf : 'ent';
const tdOnProf = () => (S.tanda && S.tanda.prof) || 'ent';
function tdSuggest() {   // perfil sugerido según el período y el cronómetro del partido
  const per = (S.period || '').toUpperCase();
  if (per === 'ET') return 'ent';
  if (per === 'FINAL') return 'fin';
  if (per === '1T' && !S.clock.running && clockMs(S.clock) < 1000) return 'ini';
  return '';
}
function tdPaintProfs() {
  const box = tdq('tdProfs'); if (!box || !TT) return;
  const c = S.tanda || {}, air = c.on && TT ? !TND_plan(TT, c, now()).ended : false, sug = tdSuggest();
  const html = TND_PROFS.map(([k, n, ic]) => `<button data-tdprof="${k}" class="${k === tdProf ? 'on' : ''}${air && tdOnProf() === k ? ' onair' : ''}"><span class="air"></span>${ic} ${n}<small>${TT!.profiles[k].blocks.length} bloques · ${TND_fmt(TND_total(TND_useProf(Object.create(TT), k)).total)}${k === sug ? ' · <span class="sug">★ sugerido</span>' : ''}</small></button>`).join('');
  if (box.innerHTML !== html) box.innerHTML = html;
}
function tdSetProf(k) {
  tdProf = k; TND_useProf(TT!, k); tdEd = 0; tdAsk = -1; try { tdReviewEnd(); } catch (e) {}
  tdq('tdTpl').classList.remove('open'); tdq('tdDist').classList.remove('open');
  try { UI.tdProf = k; saveUI(); } catch (e) {}
  tdPaintAll();
}
tdq('tdProfs').onclick = ev => { const b = (ev.target as ElementoUI).closest<ElementoUI>('[data-tdprof]'); if (b && TT) tdSetProf(b.dataset.tdprof); };
function tdOnRemote(t) {
  TT = TND_useProf(TND_fix(t), tdProf);
  const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest<ElementoUI>('#tdp-ed, #tdp-gen');
  tdPaintList(); if (!typing) { tdPaintEditor(); tdPaintGen(); }
}
function tdPublish(now_?: boolean) {   // contenido de la tanda → overlay (con pausa corta para no saturar al escribir)
  clearTimeout(tdPubT);
  const go = () => {
    if (!conn || !TT) return;
    const size = JSON.stringify(TT).length;
    if (size > 900000 && !tdWarn) { tdWarn = true; tdToast('⚠ La tanda pesa ' + Math.round(size / 1024) + ' KB: usa imágenes más livianas o quita algunas para que llegue bien a OBS.'); }
    if (size <= 900000) tdWarn = false;
    tdPubT = 0; conn.publishTanda(TT); saveLocal();
  };
  if (now_) go(); else { if (TT) { markDirty('tanda'); saveLocal(); } tdPubT = setTimeout(go, 350); }
}
function tdChanged(full?: boolean) { tdPublish(); tdPaintListSoft(); tdPaintChampHint(); tdPaintSync(); if (full) tdPaintEditor(); }
let tdToastT = 0;
function tdToast(msg: string, btn?: string, fn?: () => void) {
  const t = tdq('tdToast'), b = t.querySelector<ElementoUI>('button'); t.querySelector<ElementoUI>('span')!.textContent = msg;
  b!.style.display = btn ? '' : 'none'; b!.textContent = btn || ''; b!.onclick = () => { t.classList.remove('show'); fn && fn(); };
  t.classList.add('show'); clearTimeout(tdToastT); tdToastT = setTimeout(() => t.classList.remove('show'), 7000);
}
// ── control ──
// Con la tanda APAGADA (o al aire otro perfil), tocar un bloque es solo para revisarlo: se ve en la Pre-visualización
// y NO sale al aire. Recién al encender la tanda se emite en el overlay.
let TD_REV: { i: number; id: string } | null = null;   // bloque en revisión
const TD_LEGACY = new URLSearchParams(location.search).has('tdlegacy');   // solo para pruebas antiguas: tocar un bloque lo pone al aire
const tdLiveHere = () => { const c = tdC(); return !!c.on && !tdPlanAny().ended && (c.prof || 'ent') === tdProf; };
function tdReview(i) {
  const b = TT!.blocks![i]; if (!b) return;
  TD_REV = { i, id: b.id };
  const t = now(); PVW_TANDA = { on: true, mode: 'manual', cur: b.id, at: t, run: t, prof: tdProf };
  pvwPush(); tdPaintCtl();
}
function tdReviewEnd() { if (!TD_REV && !PVW_TANDA) return; TD_REV = null; PVW_TANDA = null; pvwPush(); if (TT) tdPaintCtl(); }
document.addEventListener('click', e => { if ((e.target as ElementoUI).id === 'tdRevX') tdReviewEnd(); });
function tdShow(i) {   // al cambiar de bloque con la tanda al aire sigue la misma tanda (c.run): la música no se corta
  const c = tdC(), b = TT!.blocks![i]; if (!b) return;
  if (!tdLiveHere() && !TD_LEGACY) return tdReview(i);
  tdReviewEnd();
  const same = tdLiveHere();
  if (same && !c.run) c.run = c.at; c.prof = tdProf; c.cur = b.id; c.at = now(); if (!same) c.run = c.at; c.on = true; commit();
  try { obsWarn(null, [b]); } catch (e) {}
}
function tdPower() {
  const c = tdC(), p = tdPlanAny();
  tdReviewEnd();
  if (c.on && !p.ended) c.on = false;
  else {
    const en = tdEnabled(); c.prof = tdProf; c.cur = TT!.blocks![en.length ? en[0] : 0].id; c.at = c.run = now(); c.on = true;
    // música automática: entra el tema elegido para este perfil (si ya sonaba ese mismo, sigue sin reiniciar)
    const m = S.music || (S.music = MUS_DEF());
    if (m.auto !== false) {
      const tr = (m.ptrack && m.ptrack[c.prof]) || MUS_TRACKS.find(t => t.prof === c.prof)!.id;
      const playing = m.on && !musPos(m, now()).ended;
      if (!(playing && m.track === tr)) { m.track = tr; m.seq = (m.seq || 0) + 1; m.at = now(); m.pos = 0; m.mode = 'loop'; MUP[m.seq] = performance.now(); }
      m.on = true; m.byTanda = c.run;
    }
    try { obsWarn(m.auto !== false ? m.track : null, en.map(i => TT!.blocks![i])); } catch (e) {}
  }
  commit();
}
function tdStep(dir) {
  const en = tdEnabled(); if (!en.length) return;
  const p = tdLiveHere() ? tdPlan() : { idx: TD_REV ? TD_REV.i : -1 };   // apagada: Anterior/Siguiente recorren la revisión
  if (p.idx < 0) { tdShow(en[dir > 0 ? 0 : en.length - 1]); return; }
  let k = en.indexOf(p.idx);
  if (k < 0) { k = dir > 0 ? en.findIndex(i => i > p.idx) : en.length - 1 - [...en].reverse().findIndex(i => i < p.idx); if (k < 0 || k >= en.length) k = dir > 0 ? 0 : en.length - 1; tdShow(en[k]); return; }
  tdShow(en[(k + dir + en.length) % en.length]);
}
function tdMode(m) { const c = tdC(), p = tdPlan(); c.mode = m; if (c.on && p.idx >= 0) { if (!c.run) c.run = c.at; c.cur = TT!.blocks![p.idx].id; c.at = now(); } commit(); }   // (el modo es común a los tres perfiles)
// ── lista ──
function tdPaintList() {
  if (!TT) return;
  const p = tdPlan();
  tdq('tdList').innerHTML = TT!.blocks!.map((b, i) => `<div class="bl${i === p.idx ? ' cur' : ''}${b.on ? '' : ' dis'}${tdAsk === i ? ' asking' : ''}" data-i="${i}">
    <span class="grip" title="Arrastra para cambiar el orden">⠿</span><input type="checkbox" ${b.on ? 'checked' : ''} title="Incluir en el modo automático"><div class="nm">${tdNm(b, i)}</div>
    ${tdAsk === i ? `<span class="ask">¿Eliminar? <button class="yes">Sí</button><button class="no">No</button></span>`
      : `<button class="lk${b.lock ? ' on' : ''}" title="${b.lock ? 'Duración fija (no se reparte)' : 'Fijar duración'}">${b.lock ? '🔒' : '🔓'}</button><button class="up" title="Subir">↑</button><button class="dn" title="Bajar">↓</button><button class="ed" title="Editar">✎</button><button class="del" title="Eliminar">🗑</button>`}</div>`).join('');
  tdPaintCtl();
}
function tdPaintListSoft() {
  document.querySelectorAll<ElementoUI>('#tdList .bl').forEach((r, i) => { const b = TT!.blocks![i]; if (!b) return; const nm = r.querySelector<ElementoUI>('.nm'), h = tdNm(b, i); if (nm!._h !== h) { nm!._h = h; nm!.innerHTML = h; } });
  const sel = tdq('tdSel'); if (sel && sel.options[tdEd]) sel.options[tdEd].textContent = `${tdEd + 1} · ${tdName(TT!.blocks![tdEd])}`;
}
function tdPaintCtl() {
  if (!TT) return;
  const c = tdC(), pa = tdPlanAny(), p = tdPlan(), on = !!c.on && !pa.ended, here = on && tdOnProf() === tdProf;
  const pw = tdq('tdPw'); pw.classList.toggle('on', on);
  const tx = here ? `⏻ ${TND_PNAME[tdProf].toUpperCase()} AL AIRE — apagar` : on ? `⏻ AL AIRE: ${TND_PNAME[tdOnProf()].toUpperCase()} — apagar` : `⏻ TANDA APAGADA — encender ${TND_PNAME[tdProf].toUpperCase()}`; if (pw.textContent !== tx) pw.textContent = tx;
  document.querySelectorAll<ElementoUI>('[data-tdmode]').forEach(b => b.classList.toggle('on', (c.mode || 'manual') === b.dataset.tdmode));
  if (TD_REV && (here || !TT!.blocks![TD_REV.i] || TT!.blocks![TD_REV.i].id !== TD_REV.id)) { const k = TD_REV && TT!.blocks!.findIndex(x => x.id === TD_REV!.id); if (here || k < 0) tdReviewEnd(); else TD_REV.i = k; }
  document.querySelectorAll<ElementoUI>('#tdList .bl').forEach((r, i) => { r.classList.toggle('cur', here && i === p.idx); r.classList.toggle('rev', !here && !!TD_REV && i === TD_REV.i); });
  const vw = tdq('tdView'), vt = here ? '👁 Poner al aire' : '👁 Revisar en Pre-visualización'; if (vw && vw.textContent !== vt) vw.textContent = vt;
  (tdq('tdProg').firstElementChild as HTMLElement).style.width = here && c.mode === 'auto' && p.prog != null ? Math.min(100, p.prog * 100) + '%' : '0';
  const tt = TND_total(TT), tot = tdq('tdTotal'), txt = tdq('tdTotTxt'); let a, b2, w = 0;
  tdPaintProfs();
  if (here && c.mode === 'auto' && p.total) { const el = p.elapsed! / 1000, all = p.total / 1000; a = `▶ ${TND_fmt(el)} de ${TND_fmt(all)}`; b2 = `quedan ${TND_fmt(all - el)}`; w = Math.min(100, el / all * 100); }
  else if (here) { a = `✋ Al aire hace ${TND_fmt((now() - (c.at || now())) / 1000)}`; b2 = `en automático duraría ${TND_fmt(tt.total)}`; }
  else { a = `⏱ Duración total: ${TND_fmt(tt.total)}`; b2 = `${TND_PNAME[tdProf]} · ${tt.n} bloques incluidos · bloques ${TND_fmt(tt.blocks)}${tt.count ? ` + cuenta regresiva ${TND_fmt(tt.count)}` : ''}${tt.close ? ` + cortina de salida ${TND_fmt(tt.close)}` : ''}${TT!.g.keepTotal ? ' · total fijo' : ''}`; }
  if (tot.textContent !== a) tot.textContent = a; if (txt.textContent !== b2) txt.textContent = b2;
  (tdq('tdProgAll').firstElementChild as HTMLElement).style.width = w + '%';
}
tdq('tdList').onclick = ev => {
  const row = (ev.target as ElementoUI).closest<ElementoUI>('.bl'); if (!row || !TT || (ev.target as ElementoUI).closest<ElementoUI>('.grip') || tdDragJust) return; const i = +row.dataset.i!, B = TT!.blocks!;
  if ((ev.target as ElementoUI).matches('input')) { B![i].on = (ev.target as ElementoUI).checked; tdKeepTotal(); tdPublish(); tdPaintList(); return; }
  if ((ev.target as ElementoUI).matches('.lk')) { B![i].lock = !B![i].lock; tdPublish(); tdPaintList(); return; }
  if ((ev.target as ElementoUI).matches('.up, .dn')) { const j = i + ((ev.target as ElementoUI).matches('.up') ? -1 : 1); if (j < 0 || j >= B!.length) return; [B![i], B![j]] = [B![j], B![i]]; if (tdEd === i) tdEd = j; else if (tdEd === j) tdEd = i; tdPublish(); tdPaintAll(); return; }
  if ((ev.target as ElementoUI).matches('.ed')) { tdEd = i; tdSubTab('ed'); return; }
  if ((ev.target as ElementoUI).matches('.del')) { tdAsk = i; tdPaintList(); return; }
  if ((ev.target as ElementoUI).matches('.no')) { tdAsk = -1; tdPaintList(); return; }
  if ((ev.target as ElementoUI).matches('.yes')) { tdAsk = -1; tdDelete(i); return; }
  if (tdAsk === i) return;
  tdShow(i);
};
// ── arrastrar para cambiar el orden (además de las flechas ↑ ↓); funciona con mouse y con el dedo ──
let tdDrag: { i: number; to: number; row: ElementoUI; y0: number; rows: ElementoUI[]; mids: number[]; moved?: boolean } | null = null, tdDragJust = false;
function tdMoveBlock(i, to) {
  const B = TT!.blocks!; if (to === i || i < 0 || to < 0 || to >= B!.length) return;
  const edId = B![tdEd] && B![tdEd].id, [b] = B!.splice(i, 1); B!.splice(to, 0, b);
  const k = B!.findIndex(x => x.id === edId); if (k >= 0) tdEd = k;
  tdPublish(); tdPaintAll();
}
tdq('tdList').addEventListener('pointerdown', e => {
  const g = (e.target as ElementoUI).closest<ElementoUI>('.grip'); if (!g || !TT) return;
  const row = g.closest<ElementoUI>('.bl'), rows = [...tdq('tdList').querySelectorAll<ElementoUI>('.bl')];
  tdDrag = { i: +row!.dataset.i!, to: +row!.dataset.i!, row: row!, y0: e.clientY, rows, mids: rows.map(r => { const b = r.getBoundingClientRect(); return b.top + b.height / 2; }) };
  try { g.setPointerCapture(e.pointerId); } catch (x) {}
  row!.classList.add('dragging'); e.preventDefault();
});
tdq('tdList').addEventListener('pointermove', e => {
  const d = tdDrag; if (!d) return;
  d.row.style.transform = `translateY(${e.clientY - d.y0}px)`;
  const others = d.rows.filter((r, k) => k !== d.i), om = d.mids.filter((m, k) => k !== d.i);
  d.to = om.filter(m => m < e.clientY).length;
  others.forEach((r, k) => { r.classList.toggle('dropb', k === d.to); r.classList.toggle('dropa', d.to === others.length && k === others.length - 1); });
});
const tdDragEnd = () => {
  const d = tdDrag; if (!d) return; tdDrag = null;
  d.rows.forEach(r => r.classList.remove('dropb', 'dropa', 'dragging')); d.row.style.transform = '';
  tdDragJust = true; setTimeout(() => tdDragJust = false, 50);
  tdMoveBlock(d.i, d.to);
};
tdq('tdList').addEventListener('pointerup', tdDragEnd);
tdq('tdList').addEventListener('pointercancel', tdDragEnd);
function tdDelete(i) {
  if (TT!.blocks!.length <= 1) { tdToast('Debe quedar al menos un bloque.'); return; }
  const p = tdPlan(), wasOn = p.idx === i, [rm] = TT!.blocks!.splice(i, 1); tdKeepTotal();
  if (tdEd > i || tdEd >= TT!.blocks!.length) tdEd = Math.max(0, tdEd - 1);
  tdPublish(true); tdPaintAll();
  if (wasOn) { const en = tdEnabled(), nx = en.find(k => k >= i) ?? en[0]; if (nx != null) tdShow(nx); else { tdC().on = false; commit(); } }
  tdToast(`Se eliminó «${tdName(rm)}».`, 'Deshacer', () => { TT!.blocks!.splice(Math.min(i, TT!.blocks!.length), 0, rm); tdKeepTotal(); tdEd = i; tdPublish(true); tdPaintAll(); });
}
tdq('tdPw').onclick = tdPower;
tdq('tdNext').onclick = () => tdStep(1);
tdq('tdPrev').onclick = () => tdStep(-1);
document.querySelectorAll<ElementoUI>('[data-tdmode]').forEach(b => b.onclick = () => tdMode(b.dataset.tdmode));
// ── plantillas ──
function tdPaintTpl() {
  const my = TT!.tpl || [];
  tdq('tdTpl').innerHTML = `<div class="tg">Plantillas de auspiciadores</div><div class="tgrid">${TND_TPL.map((t, k) => `<button class="tc" data-t="b${k}"><span class="ti">${t.ic}</span><b>${TND_TYPES[t.type].name}</b><small>${t.desc}</small></button>`).join('')}</div>
    <div class="tg">Mis plantillas</div>${my.length ? `<div class="tgrid">${my.map((t, k) => `<button class="tc" data-t="m${k}"><span class="ti">⭐</span><b>${TND_esc(t.label || TND_TYPES[t.type].name)}</b><small>${TND_esc(TND_TYPES[t.type].name)}</small><span class="x" data-rmt="${k}" title="Quitar plantilla">✕</span></button>`).join('')}</div>` : '<div class="hint">Aún no tienes. En ✏️ Editar bloques usa "💾 Guardar como plantilla" para reutilizar un aviso.</div>'}
    <div class="tg">Videos propios</div><div class="tgrid">${TND_VTYPES.map(k => `<button class="tc" data-t="o${k}"><span class="ti">${TND_OIC[k]}</span><b>${TND_TYPES[k].name}</b><small>${k === 'vUser' ? ((S.bib && S.bib.videos) || []).length + ' en la Biblioteca · eliges uno' : (TND_TYPES[k].f[0][3].length === 1 ? '1 versión' : TND_TYPES[k].f[0][3].length + ' versiones · eliges una') + ' · ' + TND_secs(TND_block(k)) + ' s'}</small></button>`).join('')}</div>
    <div class="tg">Otros bloques</div><div class="tgrid">${TND_OTHER.map(k => `<button class="tc" data-t="o${k}"><span class="ti">${TND_OIC[k]}</span><b>${TND_TYPES[k].name}</b></button>`).join('')}</div>`;
}
tdq('tdNew').onclick = () => { tdPaintTpl(); tdq('tdTpl').classList.toggle('open'); };
tdq('tdTpl').onclick = ev => {
  const rm = (ev.target as ElementoUI).closest<ElementoUI>('[data-rmt]'); if (rm) { TT!.tpl.splice(+rm.dataset.rmt!, 1); tdPublish(); tdPaintTpl(); return; }
  const c = (ev.target as ElementoUI).closest<ElementoUI>('[data-t]'); if (!c) return; const t = c.dataset.t;
  let nb;
  if (t![0] === 'b') { const P = TND_TPL[+t!.slice(1)]; nb = Object.assign(TND_block(P.type), JSON.parse(JSON.stringify(P.b))); }
  else if (t![0] === 'm') { nb = JSON.parse(JSON.stringify(TT!.tpl[+t!.slice(1)])); nb.id = TND_id(); nb.on = true; }
  else nb = TND_block(t!.slice(1));
  const p = tdPlan(), at = p.idx >= 0 ? p.idx + 1 : TT!.blocks!.length;   // queda justo después del bloque al aire
  TT!.blocks!.splice(at, 0, nb); tdEd = at; tdq('tdTpl').classList.remove('open'); tdKeepTotal();
  tdPublish(true); tdSubTab('ed');
  tdToast(`Nuevo bloque «${tdName(nb)}» agregado en la posición ${at + 1}. Complétalo aquí.`);
};
// ── editor ──
function tdSubTab(t) {
  tdSub = t; document.querySelectorAll<ElementoUI>('#tdk [data-tds]').forEach(b => b.classList.toggle('on', b.dataset.tds === t));
  document.querySelectorAll<ElementoUI>('#tdk .tdpane').forEach(p => p.classList.toggle('on', p.id === 'tdp-' + t));
  tdPaintAll();
}
document.querySelectorAll<ElementoUI>('#tdk [data-tds]').forEach(b => b.onclick = () => tdSubTab(b.dataset.tds));
const tdImgField = (val, p) => `<div class="imgf" data-tdp="${p}"><div class="th" style="${val ? `background-image:url('${TND_esc(val)}')` : ''}">${val ? '' : 'sin imagen'}</div><label class="up">📁 Subir<input type="file" accept="image/*"></label><button class="mini bibpk" title="Elegir de la Biblioteca">📚 Biblioteca</button>${val ? '<button class="mini rm">Quitar</button>' : ''}</div>`;
function tdField(f, v, path) {
  const [k, label, t] = f, p = path + k, e = TND_esc;
  if (t === 'text' && (k === 'ig' || k === 'wa')) return `<div class="tdf soc"><label><img src="icons/${k === 'ig' ? 'instagram' : 'whatsapp'}.png" alt="">${label}</label><div class="socin"><img src="icons/${k === 'ig' ? 'instagram' : 'whatsapp'}.png" alt=""><input type="text" data-tdp="${p}" value="${e(v)}" placeholder="${k === 'ig' ? '@cuenta' : '+56 9 0000 0000'}"></div></div>`;
  if (t === 'text') return `<div class="tdf"><label>${label}</label><input type="text" data-tdp="${p}" value="${e(v)}"></div>`;
  if (t === 'num') return `<div class="tdf"><label>${label}</label><input type="number" min="3" max="60" data-tdp="${p}" value="${e(v)}"></div>`;
  if (t === 'area') return `<div class="tdf"><label>${label}</label><textarea data-tdp="${p}">${e(v)}</textarea></div>`;
  if (t === 'color') return `<div class="tdf inl"><label>${label}</label><input type="color" data-tdp="${p}" value="${e(v || '#ffffff')}"></div>`;
  if (t === 'sel') return `<div class="tdf"><label>${label}</label><select data-tdp="${p}">${f[3].map(([val, txt]) => `<option value="${val}" ${(v || f[3][0][0]) === val ? 'selected' : ''}>${txt}</option>`).join('')}</select>${k === 'media' ? `<div class="hint">🎬 Video: ${TND_VIDEOS.length} repeticiones optimizadas (720p, sin audio) que se reproducen una tras otra en bucle, solo mientras el bloque está al aire.</div>` : ''}</div>`;
  if (t === 'img') return `<div class="tdf"><label>${label}</label>${tdImgField(v, p)}</div>`;
  if (t === 'list') {
    const sub = f[3], max = f[4], arr = v || [];
    return `<div class="tdf"><label>${label}</label><div class="lst">${arr.map((it, j) => `<div class="it"><div class="ith">#${j + 1}<span><button class="mini" data-mv="${p}|${j}|-1">↑</button> <button class="mini" data-mv="${p}|${j}|1">↓</button> <button class="mini" data-rmi="${p}|${j}">✕</button></span></div>${sub.map(sf => tdField(sf, it[sf[0]], `${p}.${j}.`)).join('')}</div>`).join('')}
      ${arr.length < max ? `<button class="mini" data-addi="${p}">＋ Agregar</button>` : ''}</div></div>`;
  }
  return '';
}
function tdPaintEditor() {
  if (!TT) return;
  if (tdEd >= TT!.blocks!.length) tdEd = TT!.blocks!.length - 1;
  tdq('tdSel').innerHTML = TT!.blocks!.map((b, i) => `<option value="${i}" ${i === tdEd ? 'selected' : ''}>${i + 1} · ${TND_esc(tdName(b))}</option>`).join('');
  const b = TT!.blocks![tdEd]; if (!b) { tdq('tdFields').innerHTML = ''; return; }
  tdq('tdLabel').value = b.label || ''; tdq('tdLabel').placeholder = TND_TYPES[b.type].name; tdq('tdDur')!.value = String(TND_VTYPES.includes(b.type) ? TND_secs(b) : b.dur);
  tdq('tdDur').disabled = TND_VTYPES.includes(b.type); tdq('tdDur').title = TND_VTYPES.includes(b.type) ? 'Dura lo que dura el video' : '';
  tdPaintSync();
  tdq('tdCopyTo').innerHTML = '<option value="">📋 Copiar a otro perfil…</option>' + TND_PROFS.filter(([k]) => k !== tdProf).map(([k, n, ic]) => `<option value="${k}">${ic} ${n}</option>`).join('');
  tdq('tdFields').innerHTML = TND_TYPES[b.type].f.map(f => tdField(f, b[f[0]], '')).join('') + (b.type === 'champ' ? '<div id="tdChampHint"></div>' : '');
  tdPaintChampHint();
}
function tdPaintSync() {   // texto de ayuda del bloque (en créditos: cuánto dura según la velocidad elegida)
  const b = TT && TT!.blocks![tdEd]; if (!b) return;
  let t = TND_TYPES[b.type].sync ? '🔗 ' + TND_TYPES[b.type].sync : '';
  if (b.type === 'credits') { const R = TND_roll(b); t += ` Con la velocidad elegida, el texto tarda ${Math.round(R.secs)} s en pasar completo y el bloque dura ${TND_secs(b)} s.`; }
  if (tdq('tdSync').textContent !== t) tdq('tdSync').textContent = t;
}
function tdPaintChampHint() {   // campeón que saldrá al aire (se actualiza con el marcador y los penales)
  const h = tdq('tdChampHint'), b = TT && TT!.blocks![tdEd]; if (!h || !b || b.type !== 'champ') return;
  const n = S ? TND_champN(b, S) : 0, t = 'Saldrá como campeón: ' + (tdChampTxt(b) || '—');
  if (h.textContent !== t) h.textContent = t; h.classList.toggle('warn', !n);
}
const tdGet = (o, p) => p.split('.').reduce((a, k) => a[k], o);
const tdSet = (o, p, v) => { const ks = p.split('.'), last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };
tdq('tdSel').onchange = () => { tdEd = +tdq('tdSel').value; tdPaintEditor(); };
tdq('tdLabel').oninput = () => { TT!.blocks![tdEd].label = tdq('tdLabel').value; tdChanged(); };
tdq('tdDur').oninput = () => { TT!.blocks![tdEd].dur = Math.max(2, +tdq('tdDur').value || 8); tdChanged(); };
tdq('tdDur').onchange = () => { if (TT!.g.keepTotal && TT!.blocks![tdEd].type !== 'close') { TT!.blocks![tdEd].lock = true; tdKeepTotal(); tdPublish(); tdPaintList(); tdPaintEditor(); tdToast('Este bloque quedó con duración fija 🔒 y el resto se repartió para mantener el total.'); } };
tdq('tdView').onclick = () => tdShow(tdEd);
tdq('tdDup').onclick = () => { const c = JSON.parse(JSON.stringify(TT!.blocks![tdEd])); c.id = TND_id(); c.label = tdName(c) + ' (copia)'; c.lock = false; TT!.blocks!.splice(tdEd + 1, 0, c); tdKeepTotal(); tdEd++; tdPublish(true); tdPaintAll(); };
tdq('tdDel').onclick = e => confirmClick((e.currentTarget as ElementoUI), () => tdDelete(tdEd));
tdq('tdCopyTo').onchange = () => {
  const to = tdq('tdCopyTo').value; tdq('tdCopyTo').value = ''; if (!to || !TT!.profiles[to]) return;
  const c = JSON.parse(JSON.stringify(TT!.blocks![tdEd])); c.id = TND_id(); c.lock = false; TT!.profiles[to].blocks.push(c);
  tdPublish(true); tdPaintProfs(); tdToast(`«${tdName(c)}» copiado al final del perfil ${TND_PNAME[to]}.`);
};
tdq('tdSaveTpl').onclick = () => { const c = JSON.parse(JSON.stringify(TT!.blocks![tdEd])); c.label = tdName(c); TT!.tpl.push(c); tdPublish(); tdToast(`«${c.label}» guardado en Mis plantillas.`); };
tdq('tdFields').addEventListener('input', ev => { const p = (ev.target as ElementoUI).dataset.tdp; if (!p || (ev.target as ElementoUI).type === 'file') return; tdSet(TT!.blocks![tdEd], p, (ev.target as ElementoUI).type === 'number' ? +(ev.target as ElementoUI).value : (ev.target as ElementoUI).value); tdChanged(); });
tdq('tdFields').addEventListener('change', ev => { if ((ev.target as ElementoUI).type !== 'file') return; const box = (ev.target as ElementoUI).closest<ElementoUI>('.imgf'), i = tdEd; tdReadImg((ev.target as ElementoUI).files![0], u => { tdSet(TT!.blocks![i], box!.dataset.tdp, u); tdChanged(true); }); });
tdq('tdFields').addEventListener('click', ev => {
  const t = (ev.target as ElementoUI), b = TT!.blocks![tdEd];
  if (t.matches('.rm')) { tdSet(b, t.closest<ElementoUI>('.imgf')!.dataset.tdp, ''); tdChanged(true); }
  if (t.matches('.bibpk')) { const box = t.closest<ElementoUI>('.imgf'), i = tdEd; bibPick(t, u => { tdSet(TT!.blocks![i], box!.dataset.tdp, u); tdChanged(true); }); }
  if (t.dataset.addi) { const arr = tdGet(b, t.dataset.addi), tpl = JSON.parse(JSON.stringify(arr[arr.length - 1] || {})); Object.keys(tpl).forEach(k => tpl[k] = k === 'icon' ? '⭐' : ''); arr.push(tpl); tdChanged(true); }
  if (t.dataset.rmi) { const [p, j] = t.dataset.rmi.split('|'); tdGet(b, p).splice(+j, 1); tdChanged(true); }
  if (t.dataset.mv) { const [p, j, d] = t.dataset.mv.split('|'), a = tdGet(b, p), x = +j, y = x + +d; if (y < 0 || y >= a.length) return; [a[x], a[y]] = [a[y], a[x]]; tdChanged(true); }
});
function tdReadImg(file, cb, max = 640) {   // reduce la imagen y la pasa a WebP (mantiene transparencia y pesa mucho menos)
  if (!file) return; const fr = new FileReader();
  fr.onload = () => { const im = new Image(); im.onload = () => {
    const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
    const g = c.getContext('2d'); g!.imageSmoothingQuality = 'high'; g!.drawImage(im, 0, 0, c.width, c.height);
    let url = c.toDataURL('image/webp', .9); if (!url.startsWith('data:image/webp')) url = c.toDataURL(/png|gif|webp|svg/.test(file.type) ? 'image/png' : 'image/jpeg', .86);
    cb(url); }; im.src = String(fr.result); };
  fr.readAsDataURL(file);
}
// ── general ──
function tdPaintGen() {
  if (!TT) return;
  document.querySelectorAll<ElementoUI>('[data-tdg]').forEach(x => { if (document.activeElement !== x) x.value = x.dataset.tdg === 'stripT' ? TT!.profiles[tdProf].stripT || '' : TT!.g[x.dataset.tdg!] ?? ''; });
  tdq('tdStripLbl').textContent = `Texto de la franja (perfil ${TND_PNAME[tdProf]})`;
  tdq('tdWm').innerHTML = tdImgField(TT!.g.wm, 'wm');
  tdq('tdStrip').classList.toggle('on', !!TT!.g.strip); tdq('tdEnd').classList.toggle('on', !!TT!.g.endOff);
  tdq('tdScore').textContent = `${S.team1.name} ${S.team1.score} – ${S.team2.score} ${S.team2.name}`;
}
tdq('tdp-gen').addEventListener('input', ev => { const k = (ev.target as ElementoUI).dataset.tdg; if (!k) return; if (k === 'stripT') TT!.profiles[tdProf].stripT = (ev.target as ElementoUI).value; else TT!.g[k] = (ev.target as ElementoUI).value; tdPublish(); });
tdq('tdp-gen').addEventListener('change', ev => { if ((ev.target as ElementoUI).type !== 'file') return; tdReadImg((ev.target as ElementoUI).files![0], u => { TT!.g.wm = u; tdPublish(); tdPaintGen(); }, 1000); });
tdq('tdp-gen').addEventListener('click', ev => { if ((ev.target as ElementoUI).matches('.rm')) { TT!.g.wm = ''; tdPublish(); tdPaintGen(); } });
tdq('tdStrip').onclick = () => { TT!.g.strip = !TT!.g.strip; tdPublish(); tdPaintGen(); };
tdq('tdEnd').onclick = () => { TT!.g.endOff = !TT!.g.endOff; tdPublish(); tdPaintGen(); };
tdq('tdReset').onclick = e => confirmClick((e.currentTarget as ElementoUI), () => { const my = TT!.tpl; TT = TND_useProf(TND_fix(TND_EX()), tdProf); TT!.tpl = my; tdEd = 0; tdC().on = false; commit(); tdPublish(true); tdPaintAll(); tdToast('Bloques restablecidos al ejemplo.'); });
// reparto del tiempo total: pide el tiempo de los bloques y la cuenta regresiva de la cortina de salida (se suma al total)
let tdDistT = 0, tdDistC = 10;
const tdCloseB = () => TT!.blocks!.find(b => b.on && b.type === 'close');
function tdDistOpen() {
  const tt = TND_total(TT!), cb = tdCloseB();
  tdDistT = TT!.profiles[tdProf].blocksTotal || tt.blocks; tdDistC = cb ? TND_secs(cb) : 0;
  tdq('tdTotIn').value = TND_fmt(tdDistT); tdq('tdCloseIn').value = tdDistC ? String(tdDistC) : '';
  tdq('tdCloseQ').style.display = cb ? '' : 'none'; tdq('tdCloseNo').style.display = cb ? 'none' : '';
  tdq('tdKeep').checked = !!TT!.g.keepTotal;
  tdq('tdDist').classList.add('open'); tdDistPreview();
}
function tdDistPreview() {
  const cb = tdCloseB(), r = TND_distribute(TT!, tdDistT), el = tdq('tdDistSum');
  document.querySelectorAll<ElementoUI>('#tdDist [data-tdt]').forEach(b => b.classList.toggle('on', +b.dataset.tdt! === tdDistT));
  document.querySelectorAll<ElementoUI>('#tdDist [data-tdc]').forEach(b => b.classList.toggle('on', +b.dataset.tdc! === tdDistC));
  if (!r.ok) { el.className = 'err'; el.textContent = '⚠ ' + r.msg; tdq('tdDistOk').disabled = true; return r; }
  el.className = 'okk'; tdq('tdDistOk').disabled = false;
  el.textContent = `Total de la tanda: ${TND_fmt(tdDistT + (cb ? tdDistC : 0))}  (bloques ${TND_fmt(tdDistT)}${cb ? ` + cortina de salida ${TND_fmt(tdDistC)}` : ''})`;
  return r;
}
function tdDistApply(total, closeSecs, silent?: boolean) {
  const r = TND_distribute(TT!, total); if (!r.ok) { if (!silent) tdToast('⚠ ' + r.msg); return false; }
  const before = TT!.blocks!.map(b => [b.id, b.dur, b.secs]);
  TT!.blocks!.forEach(b => { if (r.durs![b.id] != null) b.dur = r.durs![b.id]; if (b.type === 'close' && b.on && closeSecs) b.secs = closeSecs; });
  TT!.profiles[tdProf].blocksTotal = total;
  tdPublish(); tdPaintList(); tdPaintEditor();
  if (!silent) tdToast(`Tiempo repartido: la tanda dura ${TND_fmt(TND_total(TT!).total)}.`, 'Deshacer', () => {
    before.forEach(([id, d, sc]) => { const b = TT!.blocks!.find(x => x.id === id); if (b) { b.dur = d; if (sc != null) b.secs = sc; } }); tdPublish(); tdPaintList(); tdPaintEditor(); });
  return true;
}
// "Mantener el total": al agregar, quitar o desmarcar bloques se vuelve a repartir el mismo tiempo
function tdKeepTotal() {
  const P = TT && TT!.profiles[tdProf]; if (!TT || !TT!.g.keepTotal || !P.blocksTotal) return;
  const r = TND_distribute(TT, P.blocksTotal);
  if (!r.ok) { tdToast('⚠ No se pudo mantener el total: ' + r.msg); return; }
  TT!.blocks!.forEach(b => { if (r.durs![b.id] != null) b.dur = r.durs![b.id]; });
}
tdq('tdDistBtn').onclick = () => tdq('tdDist').classList.contains('open') ? tdq('tdDist').classList.remove('open') : tdDistOpen();
tdq('tdDistNo').onclick = () => tdq('tdDist').classList.remove('open');
document.querySelectorAll<ElementoUI>('#tdDist [data-tdt]').forEach(b => b.onclick = () => { tdDistT = +b.dataset.tdt!; tdq('tdTotIn').value = TND_fmt(tdDistT); tdDistPreview(); });
document.querySelectorAll<ElementoUI>('#tdDist [data-tdc]').forEach(b => b.onclick = () => { tdDistC = +b.dataset.tdc!; tdq('tdCloseIn').value = String(tdDistC); tdDistPreview(); });
tdq('tdTotIn').oninput = () => { const v = TND_parseTime(tdq('tdTotIn').value); tdDistT = isFinite(v) ? v : 0; tdDistPreview(); };
tdq('tdCloseIn').oninput = () => { tdDistC = Math.max(1, Math.min(60, Math.round(+tdq('tdCloseIn').value || 0))) || 0; tdDistPreview(); };
tdq('tdDistOk').onclick = () => {
  const cb = tdCloseB(); if (cb && !(tdDistC >= 1)) { tdq('tdDistSum').className = 'err'; tdq('tdDistSum').textContent = '⚠ Indica los segundos de la cortina de salida.'; return; }
  TT!.g.keepTotal = tdq('tdKeep').checked;
  if (tdDistApply(tdDistT, cb ? tdDistC : 0)) tdq('tdDist').classList.remove('open');
};
function tdPaintAll() { if (!TT) return; tdAsk = -1; tdPaintList(); tdPaintEditor(); tdPaintGen(); }
// seguimiento: bloque al aire, barra de progreso y apagado al terminar (igual que lo calcula el overlay)
setInterval(() => {
  if (!TT || !ready) return;
  const c = tdC(), p = tdPlan();
  if (c.on && p.ended && !tdBusy) { tdBusy = true; c.on = false; commit(); setTimeout(() => tdBusy = false, 1500); }
  tdPaintCtl();
}, 300);
function paint() {
  try { BibliotecaRecursos.sincronizarVideos(S); } catch (e) {}   // videos de la Biblioteca para la tanda
  try { lockPaint(); } catch (e) {}   // candado "Partido en curso"
  try { if (TT) { tdPaintCtl(); tdPaintListSoft(); tdPaintChampHint(); const e = tdq('tdScore'); if (e) e.textContent = `${S.team1.name} ${S.team1.score} – ${S.team2.score} ${S.team2.name}`; } } catch (e) { console.error(e); }
  try { paintLogoGal(); paintPalettes(); } catch (e) { if (!(e instanceof ReferenceError)) console.error(e); }
  try { paintPanel(); }
  catch (e) {
    console.error('panel:', e);
    if (!warned) { warned = true; toast('El panel tiene archivos antiguos en caché: recarga la página (Ctrl+F5)'); }
  }
  try { paintSummaries(); } catch (e) { console.error('resumen:', e); }
  try { muPaint(); } catch (e) { console.error('música:', e); }
}
function paintPanel() {
  $('l1').src = teamLogo(S, L, 1); $('l2').src = teamLogo(S, L, 2);
  [1, 2].forEach(n => { const im = $('eqL' + n), u = teamLogo(S, L, n as Lado); if (im.getAttribute('src') !== u) im.src = u; });
  document.querySelectorAll<ElementoUI>('.cats .ctn').forEach(x => { const v = S['team' + x.dataset.n].name; if (x.textContent !== v) x.textContent = v; });
  $('n1').textContent = S.team1.name; $('n2').textContent = S.team2.name;
  $('s1').textContent = String(S.team1.score); $('s2').textContent = String(S.team2.score);
  $('startStop').textContent = S.clock.running ? '⏸ Pausar' : '▶ Iniciar';
  $('startStop').className = (S.clock.running ? 'warn' : 'go') + ' grow';
  [['tBug', 'bug'], ['tIntro', 'intro'], ['tResult', 'result'], ['tHalf', 'half'], ['tPens', 'pens']].forEach(([id, k]) => $(id).className = 'grow ' + (S.show[k] ? 'on' : 'off'));
  $('penShow').className = 'grow ' + (S.show.pens ? 'on' : '');
  $('tHg1').className = 'grow ' + (S.show.holo === 1 ? 'on' : 'off'); $('tHg2').className = 'grow ' + (S.show.holo === 2 ? 'on' : 'off');
  $('hpOn').className = S.holoPlayer !== false ? 'on' : ''; $('hpOff').className = S.holoPlayer === false ? 'on' : '';
  $('hgGlass').className = S.holoStyle !== 'solid' ? 'on' : ''; $('hgSolid').className = S.holoStyle === 'solid' ? 'on' : '';
  $('fansTg').className = S.lineupFans !== false ? 'on' : '';
  const chArm = n => typeof CH_ARM !== 'undefined' && CH_ARM && CH_ARM.n === n;
  [1, 2].forEach(n => $('tChM' + n).className = 'grow ' + (S.show.champ === n ? 'on' : 'off'));
  [['tLu', 'Formación'], ['tHg', 'Holograma'], ['tChM', '🏆 Campeón']].forEach(([id, lab]) => [1, 2].forEach(n => {
    const b = $(id + n), name = S['team' + n].name || (n === 1 ? 'Local' : 'Visita');
    const lb = typeof PV !== 'undefined' && PV && PV.id === id + n ? '👁 Toca otra vez para enviar' : lab, v = lb + '|' + name;
    if (b.dataset.v !== v) { b.dataset.v = v; b.textContent = lb; const t = document.createElement('span'); t.className = 'tn'; t.textContent = name; b.appendChild(t); b.title = lb + ' ' + name; }
  }));
  [1, 2].forEach(n => { const b = $('tCh' + n), v = chArm(n) ? '⚠ ¿Mostrar campeón: ' + S['team' + n].name + '? Toca otra vez' : '🏆 Campeón: ' + S['team' + n].name; if (b.textContent !== v) b.textContent = v; b.className = 'grow ' + (S.show.champ === n ? 'on' : chArm(n) ? 'armed' : 'off'); });
  document.querySelectorAll<ElementoUI>('[data-bsize]').forEach(b => b.className = (S.bugSize || 'm') === b.dataset.bsize ? 'on' : '');
  document.querySelectorAll<ElementoUI>('[data-bshape]').forEach(b => b.className = (S.bugShape || 'classic') === b.dataset.bshape ? 'on' : '');
  document.querySelectorAll<ElementoUI>('[data-pstyle]').forEach(b => b.className = (S.pensStyle === 'bar' ? 'bar' : 'duel') === b.dataset.pstyle ? 'on' : '');
  $('liteTg').className = 'grow ' + (S.lite ? 'on' : '');
  document.querySelectorAll<ElementoUI>('[data-kit]').forEach(x => { if (document.activeElement !== x) x.value = S['team' + x.dataset.kit].kit || 'qui'; });
  document.querySelectorAll<ElementoUI>('[data-lumode]').forEach(b => b.className = (S.lineupMode || 'list') === b.dataset.lumode ? 'on' : '');
  document.querySelectorAll<ElementoUI>('[data-form]').forEach(b => { const [n, f] = b.dataset.form!.split(','); b.className = (S['team' + n].formation || '4-3-3') === f ? 'on' : ''; });
  document.querySelectorAll<ElementoUI>('[data-hgpos]').forEach(b => b.className = (S.holoPos || 'left') === b.dataset.hgpos ? 'on' : '');
  paintHolo();
  $('tLu1').className = 'grow ' + (S.show.lineup === 1 ? 'on' : 'off'); $('tLu2').className = 'grow ' + (S.show.lineup === 2 ? 'on' : 'off');
  if (typeof PV !== 'undefined' && PV) $(PV.id).classList.add('pv');
  [1, 2].forEach(n => {
    const t = S['team' + n];
    $('gn' + n).textContent = t.name; $('fn' + n).textContent = t.name;
    if (document.activeElement !== $('ro' + n)) $('ro' + n).value = t.roster || '';
    paintPlayers(n); paintXI(n);
    const r = parseRoster(t.roster);
    $('rc' + n).textContent = (r.starters.length + r.subs.length) + ' jugadores en el plantel';
    $('dl' + n).innerHTML = r.starters.concat(r.subs).map(p => `<option value="${(p.num ? p.num + ' ' : '') + p.name.replace(/"/g, '')}">`).join('');
    const gl = $('gList' + n);
    if (!gl.contains(document.activeElement)) {
      gl.innerHTML = '';
      (t.goals || []).forEach((g, i) => {
        const row = document.createElement('div'); row.className = 'gr';
        row.innerHTML = `<input type="text" placeholder="min" value=""><input type="text" list="dl${n}" placeholder="Jugador" value="" style="flex:1"><button class="warn">✕</button>`;
        const [mi, ni] = row.querySelectorAll<ElementoUI>('input'); mi.value = g.min || ''; ni.value = g.name || '';
        mi.oninput = () => { const G = S['team' + n].goals[i]; if (!G) return; G.min = mi.value; publish(); };
        ni.oninput = () => { const G = S['team' + n].goals[i]; if (!G) return; G.name = ni.value; publish(); };
        ni.onchange = () => { ni.value = ni.value.toLocaleUpperCase('es-CL'); const G = S['team' + n].goals[i]; if (!G) return; G.name = ni.value; publish(); };
        row.querySelector<ElementoUI>('button')!.onclick = () => { S['team' + n].goals.splice(i, 1); commit(); };
        gl.appendChild(row);
      });
    }
    const sel = document.querySelector<ElementoUI>(`[data-llib="${n}"]`), names = Object.keys(LIB).filter(k => !k.startsWith(CTK) && !k.startsWith(XIK)).sort();
    const cur = sel!.value;
    sel!.innerHTML = names.length ? names.map(x => `<option></option>`).join('') : '<option value="">(biblioteca vacía)</option>';
    if (names.length) [...sel!.options].forEach((o, k) => { o.value = names[k]; o.textContent = names[k]; });
    sel!.value = names.includes(cur) ? cur : (names.includes(t.name) ? t.name : (names[0] || ''));
  });
  const P = S.pens, slots = Math.max(P.slots || 5, P.t1.length, P.t2.length);
  [1, 2].forEach(n => {
    $('pl' + n).src = teamLogo(S, L, n as Lado); $('pn' + n).textContent = S['team' + n].name;
    const arr = P['t' + n];
    $('pdots' + n).innerHTML = Array.from({ length: slots }, (_, i) => `<i data-dot="${n},${i}" class="${arr[i] || ''}">${arr[i] === 'g' ? '✓' : arr[i] === 'm' ? '✕' : ''}</i>`).join('');
    $('pcnt' + n).textContent = arr.filter(x => x === 'g').length;
  });
  ['1', '2'].forEach(n => { $('y' + n).textContent = S['team' + n].yellow; $('r' + n).textContent = S['team' + n].red; });
  document.querySelectorAll<ElementoUI>('[data-add]').forEach(b => b.className = Number(b.dataset.add) === S.added ? 'on' : '');
  $('addOff').className = S.added > 0 ? 'on' : 'off';
  document.querySelectorAll<ElementoUI>('[data-f]').forEach(i => { if (document.activeElement !== i) i.value = get(S, i.dataset.f); });
  document.querySelectorAll<ElementoUI>('[data-c]').forEach(i => { if (document.activeElement !== i) i.value = S.colors[i.dataset.c!]; });
  if (document.activeElement !== $('period')) $('period').value = S.period;
  document.querySelectorAll<ElementoUI>('[data-logo]').forEach(sel => {
    const cur = L[lkey(sel.dataset.logo)] as string, known = PRESETS.some(p => p[1] === cur);
    sel.innerHTML = PRESETS.map(([n, p]) => `<option value="${p}">${n}</option>`).join('') + (known ? '' : '<option value="__custom">Logo subido</option>');
    sel.value = known ? cur : '__custom';
  });
}
