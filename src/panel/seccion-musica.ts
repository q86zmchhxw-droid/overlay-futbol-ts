// Música de fondo y medidor de nivel.
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ======================= MÚSICA DE FONDO =======================
// El panel solo guarda en el estado qué suena y desde cuándo; el overlay de OBS reproduce.
const muM = () => { if (!S.music) S.music = MUS_DEF(); return S.music; };
var MST: Record<string, { st: any; at: number }> = {};   // último informe de cada overlay de OBS conectado (var: el panel puede pintarse antes de llegar aquí)
var MUP: Record<number, number> = {}, MUSHIFT: Record<number, number> = {}, MUORD = '', muOffAt = 0, muPrevTl = 1;   // hora en que se presionó cada orden · corrimientos ya aplicados · última confirmación
function muOnSt(st, from) {
  if (!st) return;
  if (st.state === 'gone') delete MST[from || '?']; else MST[from || '?'] = { st, at: Date.now() };
  const m = muM();
  // 4 · OBS tardó en partir pero entró desde el inicio: se corre la barra del panel para seguir sincronizados
  if (st.shift && st.shift.seq === m.seq && st.shift.at === m.at && m.on && !MUSHIFT[m.seq]) { MUSHIFT[m.seq] = 1; m.at += st.shift.s * 1000; commit(); }
  // 5 · cuánto tardó OBS en sonar desde que presionaste el botón
  if (st.state === 'playing' && st.seq === m.seq && MUP[m.seq]) {
    MUORD = `▶ Última orden: OBS sonó en ${Math.round(performance.now() - MUP[m.seq])} ms` + (st.loadMs != null ? ` (preparar el tema: ${st.loadMs} ms)` : ''); delete MUP[m.seq];
  }
  muPaintSt();
}
function muPlay() { const m = muM(); m.byTanda = 0; m.on = true; m.seq = (m.seq || 0) + 1; m.at = now(); m.pos = 0; MUP[m.seq] = performance.now(); MUORD = '⏳ Orden enviada, esperando a OBS…'; commit(); try { obsWarn(m.track); } catch (e) {} }
function muStop() { const m = muM(); m.on = false; m.byTanda = 0; commit(); }
function muPick(id) {
  const m = muM(); if (m.track === id && m.on) return;
  m.track = id;
  if (m.on) { m.seq = (m.seq || 0) + 1; m.at = now(); m.pos = 0; MUP[m.seq] = performance.now(); MUORD = '⏳ Orden enviada, esperando a OBS…'; }   // cambio de tema: entra con fundido cruzado
  commit();
}
function muMode(mode) {
  const m = muM(); if (m.mode === mode) return;
  if (m.on) {
    const P = musPos(m, now());
    if (P.ended) { m.on = false; m.mode = mode; commit(); return; }
    if (mode === 'loop' && !musCanLoop(P.t, P.p)) { toast('El tema ya pasó la parte que se repite: terminará con su final'); return; }
    m.pos = P.p; m.at = now();   // sigue desde donde va: no se reinicia
  }
  m.mode = mode; commit();
}
$('muPlay').onclick = () => { const m = muM(); if (m.on && !musPos(m, now()).ended) muStop(); else muPlay(); };
$('muDuck').onclick = () => { const m = muM(); m.duck = !m.duck; commit(); };
$('muVol').oninput = () => { muM().vol = +$('muVol').value / 100; $('muVolV').textContent = $('muVol').value + '%'; publish(); muEngApply(); };
$('muNp').onchange = () => { muM().np = $('muNp').checked; commit(); };
$('muModes').onclick = e => { const b = (e.target as ElementoUI).closest<ElementoUI>('[data-mumode]'); if (b) muMode(b.dataset.mumode); };
$('muTrks').onclick = e => {
  const st = (e.target as ElementoUI).closest<ElementoUI>('[data-mustar]');
  if (st) { const m = muM(), t = musTrack(st.dataset.mustar!); m.ptrack = Object.assign({ ini: 'ini1', ent: 'ent1', fin: 'fin1' }, m.ptrack || {}, { [t.prof]: t.id }); commit(); return; }
  const b = (e.target as ElementoUI).closest<ElementoUI>('[data-mut]'); if (b) muPick(b.dataset.mut);
};
$('muAuto').onchange = () => { muM().auto = $('muAuto').checked; commit(); };
$('muFade').onclick = e => { const b = (e.target as ElementoUI).closest<ElementoUI>('[data-mufade]'); if (b) { muM().fade = +b.dataset.mufade!; commit(); } };
// Copia local de la música en este panel, en silencio: alimenta el medidor y permite "Escuchar aquí".
// Sigue el mismo estado que el overlay de OBS, así que mide exactamente lo que suena allá.
const MUE = MusicEngine({ muted: !UI.muMon, now: () => now() });
(window as Window & { MUE?: unknown }).MUE = MUE;
function muEngApply() { try { MUE.apply(muM(), now()); } catch (e) { console.error('música:', e); } }
$('muMon').onchange = () => { UI.muMon = $('muMon').checked; saveUI(); MUE.setMuted(!UI.muMon); };
// ---- medidor de nivel estilo mezclador de OBS ----
const MTR = { lvl: [-Infinity, -Infinity], hold: [-Infinity, -Infinity], holdAt: [0, 0], last: performance.now() };
const M_MIN = -60, OBS_COL = { bgG: '#267f26', bgY: '#7f7f26', bgR: '#7f2626', fgG: '#4cff4c', fgY: '#ffff4c', fgR: '#ff4c4c' };
function muMeterDraw() {
  const cv = $('muCv'); if (!cv || !cv.offsetWidth) return;
  const dpr = window.devicePixelRatio || 1, W = cv.offsetWidth, H = 44;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'); g!.setTransform(dpr, 0, 0, dpr, 0, 0); g!.clearRect(0, 0, W, H);
  const t = performance.now(), dt = Math.min(0.1, (t - MTR.last) / 1000); MTR.last = t;
  const live = MUE.meter(), m = muM(), on = m.on && !musPos(m, now()).ended;
  const x = db => Math.max(0, Math.min(1, (db - M_MIN) / -M_MIN)) * W;
  const xY = x(-20), xR = x(-9), barH = 9;
  for (let c = 0; c < 2; c++) {
    const pk = on ? live[c].peak : -Infinity;
    // caída como OBS (rápida): el nivel sube al instante y baja ~24 dB por segundo
    MTR.lvl[c] = pk >= MTR.lvl[c] ? pk : Math.max(pk, MTR.lvl[c] - 23.53 * dt);
    if (pk >= MTR.hold[c]) { MTR.hold[c] = pk; MTR.holdAt[c] = t; } else if (t - MTR.holdAt[c] > 1500) MTR.hold[c] = Math.max(pk, MTR.hold[c] - 20 * dt);
    const y = 2 + c * (barH + 3), lx = x(MTR.lvl[c]);
    // fondo oscuro de las tres zonas y nivel encendido encima
    ([[0, xY, OBS_COL.bgG, OBS_COL.fgG], [xY, xR, OBS_COL.bgY, OBS_COL.fgY], [xR, W, OBS_COL.bgR, OBS_COL.fgR]] as [number, number, string, string][]).forEach(([a, b, bg, fg]) => {
      g!.fillStyle = bg; g!.fillRect(a, y, b - a, barH);
      if (lx > a) { g!.fillStyle = fg; g!.fillRect(a, y, Math.min(lx, b) - a, barH); }
    });
    if (MTR.hold[c] > M_MIN) { const hx = x(MTR.hold[c]); g!.fillStyle = MTR.hold[c] >= -9 ? OBS_COL.fgR : MTR.hold[c] >= -20 ? OBS_COL.fgY : OBS_COL.fgG; g!.fillRect(Math.max(0, hx - 2), y, 2, barH); }
  }
  // escala en dB como en OBS: 0, -5, -10 … -60
  g!.fillStyle = '#8fa1ad'; g!.font = '10px Poppins, Arial'; g!.textBaseline = 'top';
  for (let d = 0; d >= M_MIN; d -= 5) {
    const px = x(d); g!.fillRect(Math.round(px) - (d === 0 ? 1 : 0), 26, 1, 4);
    const tx = String(d); const w = g!.measureText(tx).width; g!.fillText(tx, Math.max(0, Math.min(W - w, px - w / 2)), 31);
  }
  const top = Math.max(MTR.hold[0], MTR.hold[1]);
  const txt = top > M_MIN ? top.toFixed(1) + ' dB' : '-inf dB';
  const de = $('muDb'); if (de.textContent !== txt) { de.textContent = txt; }
  de.className = top >= -0.5 ? 'clip' : top >= -9 ? 'r' : top >= -20 ? 'y' : '';
  const ms = !on ? '' : MUE.ctxState !== 'running' ? '⚠ Haz clic en cualquier parte del panel para activar el medidor' : MUE.playing ? '' : '⏳ cargando…';
  if ($('muMeterSt').textContent !== ms) $('muMeterSt').textContent = ms;
}
(function mtrLoop() { try { if (UI.tab === 'musica' || UI.tab === 'all') muMeterDraw(); } catch (e) {} requestAnimationFrame(mtrLoop); })();
function muPaintSt() {
  const m = muM(), el = $('muSt'); let txt, cls = '';
  const all = Object.values(MST || {}).filter(x => Date.now() - x.at < 8000).map(x => x.st);
  const blocked = all.filter(x => x.state === 'blocked' || (x.ctx === 'suspended' && m.on));
  const playing = all.filter(x => x.state === 'playing' && x.ctx === 'running' && x.track);
  const err = all.find(x => x.state === 'error'), loading = all.some(x => x.state === 'loading');
  const n = all.length > 1 ? ` (${all.length} overlays abiertos)` : '';
  if (!all.length) { txt = '⚪ Sin noticias del overlay de OBS. Ábrelo en OBS (o en otra pestaña) para que suene.'; cls = 'w'; }
  else if (err) { txt = '⚠ El overlay no pudo cargar el tema: ' + (err.err || 'error') + n; cls = 'e'; }
  else if (playing.length) {
    txt = '🔊 Overlay de OBS sonando: ' + musTrack(playing[0].track).name + n; cls = 'ok';
    if (blocked.length) { txt += ' · ⚠ ' + (blocked.length === 1 ? 'otro overlay abierto en una pestaña tiene' : blocked.length + ' overlays tienen') + ' el sonido bloqueado: haz clic en esa pestaña'; cls = 'e'; }
  }
  else if (blocked.length) { txt = '⚠ El navegador del overlay bloqueó el sonido. En OBS no pasa; si lo abriste en una pestaña, haz clic en ella una vez.' + n; cls = 'e'; }
  else if (loading) txt = '⏳ El overlay está cargando el tema…';
  else txt = m.on ? '⏳ Esperando que el overlay empiece a sonar…' : '✔ Overlay de OBS conectado · en silencio' + n;
  // 5 · indicador de respuesta: OBS en línea, su tiempo de respuesta y el de este panel
  const last = Math.max(0, ...Object.values(MST || {}).map(x => x.at)), age = last ? (Date.now() - last) / 1000 : Infinity;
  const ortt = all.map(x => x.rtt).filter(x => x >= 0), myr = conn ? conn.rtt() : -1;
  const on2 = $('muNetObs');
  const ot = !isFinite(age) ? '⚪ OBS: sin datos todavía' : age < 6 ? `🟢 OBS en línea` + (ortt.length ? ` · responde en ${Math.min(...ortt)} ms` : '') : age < 10 ? `🟡 OBS sin noticias hace ${Math.round(age)} s` : `🔴 OBS sin conexión desde hace ${Math.round(age)} s`;
  if (on2.textContent !== ot) on2.textContent = ot;
  on2.className = !isFinite(age) ? '' : age < 6 ? 'ok' : age < 10 ? 'w' : 'e';
  const mt = online ? `🖥 Este panel: ${myr >= 0 ? myr + ' ms' : 'midiendo…'}` : '🔴 Este panel sin conexión';
  if ($('muNetMe').textContent !== mt) $('muNetMe').textContent = mt;
  if ($('muNetOrd').textContent !== MUORD) $('muNetOrd').textContent = MUORD;
  const rd = all.filter(x => x.total).map(x => x.ready), mx = rd.length ? Math.min(...rd) : -1, tot = MUS_TRACKS.length;
  if (all.length && mx >= 0) txt += mx >= tot ? ` · ✔ ${tot}/${tot} temas listos en OBS` : ` · ⏳ OBS preparando temas ${mx}/${tot}`;
  if (el.textContent !== txt) el.textContent = txt;
  el.className = 'must ' + cls;
}
function muPaint() {
  const m = muM(), P = musPos(m, now()), on = m.on && !P.ended;
  const pt = Object.assign({ ini: 'ini1', ent: 'ent1', fin: 'fin1' }, m.ptrack || {});
  const row = t => `<div class="mutw"><button class="mut${t.id === m.track ? ' sel' : ''}" data-mut="${t.id}"><span class="ic">${t.ic}</span><span class="nm"><b>${t.name}</b><small>${t.by} · ${t.desc} · ${musFmt(t.dur)}</small></span>${t.id === m.track && on ? '<span class="pl">▶</span>' : ''}</button><button class="must2${pt[t.prof] === t.id ? ' on' : ''}" data-mustar="${t.id}" title="${pt[t.prof] === t.id ? 'Tema de la tanda para este perfil' : 'Usar este tema cuando se encienda la tanda de este perfil'}">${pt[t.prof] === t.id ? '★' : '☆'}</button></div>`;
  const html = MUS_PROFS.map(([k, n, ic]) => `<div class="mugrp">${ic} ${n}</div>` + MUS_TRACKS.filter(t => t.prof === k).map(row).join('')).join('');
  if ($('muTrks').dataset.h !== html) { $('muTrks').innerHTML = html; $('muTrks').dataset.h = html; }
  $('muPlay').textContent = on ? '⏹ Detener' : '▶ Reproducir'; $('muPlay').className = on ? 'warn' : 'go';
  $('muDuck').classList.toggle('on', !!m.duck);
  document.querySelectorAll<ElementoUI>('#muModes [data-mumode]').forEach(b => b.classList.toggle('on', b.dataset.mumode === m.mode));
  if (document.activeElement !== $('muVol')) { const v = Math.round((m.vol ?? 0.8) * 100); if (+$('muVol').value !== v) $('muVol').value = String(v); $('muVolV').textContent = v + '%'; }
  $('muNp').checked = m.np !== false; $('muMon').checked = !!UI.muMon;
  $('muAuto').checked = m.auto !== false; $('muAutoRow').style.opacity = m.auto !== false ? '1' : '.45';
  document.querySelectorAll<ElementoUI>('#muFade [data-mufade]').forEach(b => b.classList.toggle('on', +b.dataset.mufade! === (+m.fade || 4)));
  muEngApply();
  const t = P.t, a = t.ls / t.dur * 100, b = t.le / t.dur * 100;
  $('muLp').style.cssText = m.mode === 'loop' ? `left:${a}%;width:${b - a}%` : 'display:none';
  $('muA').style.left = a + '%'; $('muB').style.left = b + '%';
  $('muA').querySelector<ElementoUI>('b')!.textContent = musFmt(t.ls); $('muB').querySelector<ElementoUI>('b')!.textContent = musFmt(t.le);
  $('muA').title = 'Inicio del loop · ' + musFmt(t.ls); $('muB').title = 'Final del loop · ' + musFmt(t.le) + ' (vuelve a ' + musFmt(t.ls) + ')';
  $('muMarks').classList.toggle('off', m.mode !== 'loop');
  $('muInfo').textContent = m.mode === 'loop' ? '🔁 loop' : '🏁 completo'; $('muEnd').textContent = musFmt(t.dur);
  muPaintProg();
  const sum = on ? '🔊 ' + t.name + ' · ' + (m.mode === 'loop' ? 'loop' : 'completo') + (m.duck ? ' · bajada para hablar' : '') : 'En silencio · ' + t.name;
  const se = $('sum-musica'); if (se && se.textContent !== sum) se.textContent = sum;
  const tb = document.querySelector<ElementoUI>('.tabs [data-tab="musica"]'); if (tb) tb.classList.toggle('air', on);
  muPaintSt();
}
function muPaintProg() {
  const m = muM(), P = musPos(m, now()), on = m.on && !P.ended, p = on ? P.p : 0;
  $('muProg').querySelector<ElementoUI>('i')!.style.width = (p / P.t.dur * 100) + '%';
  const v = musFmt(p); if ($('muNow').textContent !== v) $('muNow').textContent = v;
}
