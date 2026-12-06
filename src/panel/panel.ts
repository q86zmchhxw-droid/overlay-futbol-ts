// @ts-nocheck — código heredado; se tipa por etapas (ver PLAN.md)
{
  const PRESETS = [
    ['ANFA Quillota', 'logos/quillota.png'],
    ['AFLP', 'logos/aflp.png'],
    ['ARFA V Región', 'logos/arfa.png']
  ];
  const $ = id => document.getElementById(id);
  if (typeof STATE_VERSION === 'undefined' || STATE_VERSION !== '20261206-01') {
    const w = document.createElement('div');
    w.style.cssText = 'position:sticky;top:0;z-index:20;background:#c0392b;color:#fff;font-weight:700;padding:10px 16px;text-align:center';
    w.textContent = '⚠ Versión antigua en caché. Recarga la página con Ctrl+F5 (o Cmd+Shift+R en Mac).';
    document.body.prepend(w);
  }
  const get = (o, p) => p.split('.').reduce((x, k) => x && x[k], o);
  const set = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((x, k) => x[k], o)[last] = v; };

  function toast(msg, good) {
    let t = $('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#c0392b;color:#fff;padding:10px 16px;border-radius:8px;font-weight:700;z-index:9;transition:opacity .3s;pointer-events:none'; document.body.appendChild(t); }
    t.style.background = good ? '#1f8f45' : '#c0392b';
    t.textContent = msg; t.style.opacity = 1; clearTimeout(t._h); t._h = setTimeout(() => t.style.opacity = 0, 2500);
  }
  function confirmClick(btn, action) {
    if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = btn.dataset.label; action(); return; }
    btn.dataset.label = btn.textContent; btn.dataset.armed = 1; btn.textContent = '¿Seguro? Clic de nuevo';
    setTimeout(() => { if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = btn.dataset.label; } }, 3000);
  }

  // ---- sala ----
  let room = roomFromUrl();
  if (!room) { try { room = localStorage.getItem('pva2_room'); } catch (e) {} }
  if (!room) room = randomRoom();
  try { localStorage.setItem('pva2_room', room); } catch (e) {}
  const qs = new URLSearchParams(location.search); qs.set('sala', room); history.replaceState(null, '', '?' + qs.toString());
  const dir = location.href.split('?')[0].replace(/[^/]*$/, '');
  const extra = qs.get('broker') ? '&broker=' + encodeURIComponent(qs.get('broker')) : '';
  $('roomCode').textContent = room;
  $('lnkOverlay').value = dir + 'overlay.html?sala=' + room + extra;
  $('lnkPanel').value = dir + 'control.html?sala=' + room + extra;
  $('pvf').src = 'overlay.html?preview&sala=' + room + extra;
  $('pvf2').src = 'overlay.html?preview&pvw&sala=' + room + extra;
  document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => {
    const inp = $(b.dataset.copy); inp.select();
    (navigator.clipboard ? navigator.clipboard.writeText(inp.value) : Promise.reject()).then(() => { b.textContent = '¡Copiado!'; setTimeout(() => b.textContent = 'Copiar', 1500); })
      .catch(() => { try { document.execCommand('copy'); b.textContent = '¡Copiado!'; } catch (e) {} });
  });
  $('newRoom').onclick = e => confirmClick(e.currentTarget, () => {
    const r = randomRoom(); try { localStorage.setItem('pva2_room', r); } catch (er) {}
    qs.set('sala', r); location.search = '?' + qs.toString();
  });

  // ---- estado y conexión ----
  let S = withDefaults(), L = Object.assign({}, DEFAULT_LOGOS), ready = false, online = false, LIB = {};
  // ---- guardado seguro: cada cambio queda "pendiente" en este equipo hasta que el servidor confirma que lo recibió ----
  // Si se corta internet o se refresca la página, al volver gana la versión más nueva y lo pendiente se reenvía solo.
  const SYNC_KEYS = ['state', 'logos', 'rosters', 'tanda'], SYK = 'pva2_sync_' + room;
  let SY = (() => { try { return JSON.parse(localStorage.getItem(SYK)) || {}; } catch (e) { return {}; } })();
  SYNC_KEYS.forEach(k => { if (!SY[k] || typeof SY[k].t !== 'number') SY[k] = { t: 0, ok: true }; });
  const saveSY = () => { try { localStorage.setItem(SYK, JSON.stringify(SY)); } catch (e) {} };
  const pendingKeys = () => SYNC_KEYS.filter(k => !SY[k].ok);
  const markDirty = k => { SY[k] = { t: Date.now(), ok: false }; saveSY(); paintSync(); };
  const remoteWins = (k, sentAt) => SY[k].ok || !(SY[k].t > (sentAt || 0));   // lo del servidor solo gana si es más nuevo que lo pendiente
  function paintSync() {
    const e = document.getElementById('syncSt'); if (!e) return;
    const n = pendingKeys().length;
    const [txt, cls] = !n ? ['✓ Guardado', 'sy'] : online ? ['⏳ Guardando…', 'sy wait'] : ['⚠ Sin conexión · cambios guardados en este equipo, se enviarán al reconectar', 'sy off'];
    if (e.textContent !== txt) e.textContent = txt; if (e.className !== cls) e.className = cls;
  }
  // al abrir, se muestra al tiro lo último guardado en este equipo (después llega lo del servidor)
  let tdSeen = false;
  const LOCAL0 = (() => { try { return JSON.parse(localStorage.getItem('pva2_bk_' + room)); } catch (e) { return null; } })();
  if (LOCAL0 && LOCAL0.state) {
    S = withDefaults(JSON.parse(JSON.stringify(LOCAL0.state))); L = Object.assign({}, DEFAULT_LOGOS, LOCAL0.logos || {}); LIB = LOCAL0.rosters || {};
  }
  const conn = connectRoom(room, {
    onState: (s, retained, at) => { ready = true; if (!remoteWins('state', at)) { resend('state'); paint(); return; } S = s; paint(); },
    onLogos: (l, at) => { if (!remoteWins('logos', at)) { resend('logos'); return; } L = l; paint(); },
    onRosters: (r, at) => { if (!remoteWins('rosters', at)) { resend('rosters'); return; } LIB = r || {}; paint(); },
    onTanda: (t, at) => {
      if (!t) return; tdSeen = true;
      if (!remoteWins('tanda', at)) {   // lo de este equipo es más nuevo: se conserva y se reenvía
        if (!TT) { const l = loadLocal(); TT = TND_useProf(TND_fix(l && l.tanda ? l.tanda : t), tdProf); tdPaintAll(); }
        resend('tanda'); return;
      }
      tdOnRemote(t);
    },
    onMusicSt: (st, from) => muOnSt(st, from),
    onAck: (a, from) => cxOnAck(a, from),
    onBrokers: () => { try { cxPaint(); } catch (e) {} },
    onStatus: (t, ok) => { online = ok; $('status').textContent = t; $('status').className = 'st' + (ok ? ' ok' : ''); paintSync(); }
  });
  if (conn) for (const [k, fn] of [['state', 'publishState'], ['logos', 'publishLogos'], ['rosters', 'publishRosters'], ['tanda', 'publishTanda']]) {
    const orig = conn[fn];
    conn[fn] = v => { const t = Date.now(); SY[k] = { t, ok: false }; saveSY(); paintSync(); orig(v, err => { if (!err && SY[k].t === t) { SY[k].ok = true; saveSY(); } paintSync(); }); };
  }
  function resend(k) {
    if (!conn) return;
    if (k === 'state') conn.publishState(S); else if (k === 'logos') conn.publishLogos(L); else if (k === 'rosters') conn.publishRosters(LIB); else if (k === 'tanda' && TT) conn.publishTanda(TT);
  }
  if (conn) conn.onConnect(() => { pendingKeys().forEach(resend); });   // al reconectar: reenvía lo pendiente
  paintSync();
  if (conn) conn.onConnect(() => setTimeout(() => {
    if (!ready) {
      ready = true;
      const local = loadLocal();
      if (local && local.state) {   // el servidor no tiene datos de esta sala: se recupera la copia de este navegador
        applyBackup(local, false);
        toast('Se recuperaron los datos guardados en este navegador', true);
      } else { conn.publishState(S); conn.publishLogos(L); }   // sala nueva: valores iniciales
    }
    if (!TT) { const local = loadLocal(); TT = TND_useProf(TND_fix(local && local.tanda ? local.tanda : TND_EX()), tdProf); tdPublish(true); tdPaintAll(); }   // tanda: copia local o ejemplo
    else if (!tdSeen) tdPublish(true);   // el servidor no tenía la tanda: se envía la de este equipo
  }, 1500));

  let pubTimer;
  function publish(now) {
    if (!conn) return;
    if (!online) toast('Sin conexión: el cambio se enviará al reconectar');
    clearTimeout(pubTimer);
    if (now) conn.publishState(S); else { markDirty('state'); pubTimer = setTimeout(() => { pubTimer = 0; conn.publishState(S); }, 250); }
    saveLocal();
  }
  // primero se envía al overlay y después se dibuja el panel: un error de dibujo nunca bloquea el envío
  function commit() { publish(true); paint(); }
  function commitLogos() { if (conn) conn.publishLogos(L); saveLocal(); paint(); }
  setInterval(() => { if (conn && online && S.clock.running) conn.tick(); }, 10000);

  // ---- pintar el panel ----
  let warned = false;

  // ---- pestañas y secciones plegables (el estado se guarda en este dispositivo) ----
  const UIK = 'pva2_ui_v1';
  let UI = (() => { try { return JSON.parse(localStorage.getItem(UIK)) || null; } catch (e) { return null; } })();
  if (!UI) UI = {};
  if (!UI.secs) UI.secs = {};
  if (!UI.tab) UI.tab = 'pre';
  const saveUI = () => { try { localStorage.setItem(UIK, JSON.stringify(UI)); } catch (e) {} };
  function applyUI() {
    document.querySelectorAll('.tabs [data-tab]').forEach(b => { const on = UI.tab === b.dataset.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    document.querySelectorAll('.tabpanel').forEach(p => p.classList.toggle('on', UI.tab === 'all' || UI.tab === p.dataset.panel));
    document.querySelectorAll('section[data-sec]').forEach(sc => { const open = UI.secs[sc.dataset.sec] !== false; sc.classList.toggle('collapsed', !open); const h = sc.querySelector('h2.sh'); h.setAttribute('aria-expanded', open); h.querySelector('.chev').textContent = open ? '▾' : '▸'; });
    [['pv', 'pvBox1', 'pvf', 'pvTg', 'pvw1'], ['pv2', 'pvBox2', 'pvf2', 'pvTg2', 'pvw2']].forEach(([k, box, f, tg, wk]) => {
      const off = UI[k] === false, fr = $(f);
      $(box).classList.toggle('off', off); $(tg).textContent = off ? 'Mostrar' : 'Ocultar';
      if (off && fr.getAttribute('src')) { fr.dataset.src = fr.getAttribute('src'); fr.removeAttribute('src'); }   // oculta = no consume recursos
      if (!off && !fr.getAttribute('src') && fr.dataset.src) fr.setAttribute('src', fr.dataset.src);
      if (UI[wk]) $(box).style.width = UI[wk] + 'px';
    });
  }
  document.querySelectorAll('.tabs [data-tab]').forEach(b => b.onclick = () => { UI.tab = b.dataset.tab; saveUI(); applyUI(); window.scrollTo({ top: 0 }); });
  document.querySelectorAll('section h2.sh').forEach(h => {
    const tog = () => { const k = h.parentElement.dataset.sec; UI.secs[k] = UI.secs[k] === false; saveUI(); applyUI(); };
    h.onclick = tog; h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } };
  });
  const tabSecs = () => document.querySelectorAll(UI.tab === 'all' ? 'section[data-sec]' : `.tabpanel[data-panel="${UI.tab}"] section[data-sec]`);
  $('expandAll').onclick = () => { tabSecs().forEach(sc => UI.secs[sc.dataset.sec] = true); saveUI(); applyUI(); };
  $('collapseAll').onclick = () => { tabSecs().forEach(sc => UI.secs[sc.dataset.sec] = false); saveUI(); applyUI(); };
  $('pvTg').onclick = () => { UI.pv = UI.pv === false; saveUI(); applyUI(); };
  $('pvTg2').onclick = () => { UI.pv2 = UI.pv2 === false; saveUI(); applyUI(); };
  // cada ventana de vista previa cambia de tamaño por separado (arrastrando la esquina izquierda)
  document.querySelectorAll('[data-grip]').forEach(g => g.addEventListener('pointerdown', e => {
    const box = g.parentElement, k = 'pvw' + g.dataset.grip, x0 = e.clientX, w0 = box.offsetWidth;
    g.setPointerCapture(e.pointerId); e.preventDefault();
    const mv = ev => { const w = Math.round(Math.min(Math.min(960, innerWidth * .6), Math.max(260, w0 + (x0 - ev.clientX)))); box.style.width = w + 'px'; UI[k] = w; };
    const up = () => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); saveUI(); };
    g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  }));
  applyUI();
  // resumen que se ve en el título de cada sección cerrada
  function paintSummaries() {
    const t1 = S.team1, t2 = S.team2, set = (k, v) => { const e = $('sum-' + k); if (e && e.textContent !== v) e.textContent = v; };
    const on = [];
    if (S.show.bug) on.push('Marcador'); if (S.show.intro) on.push('Presentación'); if (S.show.half) on.push('Entretiempo'); if (S.show.result) on.push('Resultado');
    if (S.tanda && S.tanda.on && TT && !TND_plan(TT, S.tanda, now()).ended) on.push('Tanda ' + TND_PNAME[(S.tanda.prof) || 'ent']);
    if (S.show.pens) on.push('Penales'); if (S.show.lineup) on.push('Formación ' + S['team' + S.show.lineup].abbr); if (S.show.holo) on.push('Holograma ' + S['team' + S.show.holo].abbr); if (S.show.champ) on.push('Campeón ' + S['team' + S.show.champ].abbr);
    set('mostrar', on.length ? 'En pantalla: ' + on.join(' · ') : 'Nada en pantalla');
    const oa = $('onair'); if (oa) oa.textContent = on.length ? '🔴 Al aire: ' + on.join(' · ') : 'Nada al aire';
    const lt = document.querySelector('.tabs [data-tab="live"]'); if (lt) lt.classList.toggle('air', on.some(x => x !== 'Marcador' && !x.startsWith('Tanda')));
    const tt = document.querySelector('.tabs [data-tab="tanda"]'); if (tt) tt.classList.toggle('air', on.some(x => x.startsWith('Tanda')));
    if (TT) { const p = TND_plan(TT, S.tanda, now()), P = TT.profiles[(S.tanda && S.tanda.prof) || 'ent']; set('tanda', p.idx >= 0 ? '🔴 Al aire (' + TND_PNAME[(S.tanda && S.tanda.prof) || 'ent'] + '): ' + tdName(P.blocks[p.idx]) + (S.tanda.mode === 'auto' ? ' (automático)' : '') : `Apagada · ${TT.blocks.length} bloques · ${TND_fmt(TND_total(TT).total)}`); }
    set('marcador', `${t1.abbr} ${t1.score} – ${t2.score} ${t2.abbr} · ${({s:'Chico',l:'Grande'})[S.bugSize] || 'Mediano'} ${({pill:'cápsula',angular:'angular'})[S.bugShape] || 'clásico'}`);
    set('goles', `${(t1.goals || []).length + (t2.goals || []).length} goles registrados`);
    const pc = a => (a || []).filter(x => x === 'g').length; set('penales', `${pc(S.pens.t1)} – ${pc(S.pens.t2)} · ${S.pensStyle === 'bar' ? 'Barra TV' : 'Duelo central'}`);
    set('equipos', `${t1.name} vs ${t2.name}`);
    const xi = t => { const X = xiLines(t); return XI_KEYS.reduce((n, k) => n + X[k].filter(p => p.name).length, 0); };
    set('formaciones', `Local ${xi(t1)}/11 · Visita ${xi(t2)}/11 · ${S.lineupMode === 'pitch' ? 'Cancha' : 'Lista'}`);
    set('holograma', (S.show.holo ? 'En pantalla: ' + S['team' + S.show.holo].name : 'Oculto') + (S.holoPlayer !== false ? ' · con jugador 3D' : ''));
    set('textos', S.subtitle || '');
    set('campeon', S.show.champ ? '🏆 En pantalla: ' + S['team' + S.show.champ].name : 'Oculto');
    set('sala', 'Sala ' + room);
    set('rendimiento', S.lite ? '⚡ Modo liviano activado' : 'Normal');
    paintClockSummary();
  }
  function paintClockSummary() { const e = $('sum-crono'); if (e) { const v = `${fmtClock(clockMs(S.clock))} ${S.clock.running ? '▶' : '⏸'} ${S.period || ''}`; if (e.textContent !== v) e.textContent = v; } }

  // estado del jugador 3D, leído desde la vista previa (misma página que OBS)
  setInterval(() => {
    const el = $('hpStat'); if (!el) return;
    let st = '';
    try { const w = $('pvf').contentWindow; st = w && w.P3D_STATUS || ''; } catch (e) {}
    const txt = !$('pvf').getAttribute('src') ? 'Estado: abre la vista previa para verlo' : st === 'listo' ? '✔ Jugador 3D listo' : st === 'cargando' ? '⏳ Cargando modelo 3D…' : st.startsWith('error') ? '⚠ ' + st : 'Estado: en espera';
    if (el.textContent !== txt) { el.textContent = txt; el.className = 'hpstat' + (st.startsWith('error') ? ' err' : st === 'listo' ? ' okk' : ''); }
  }, 1000);

  // ======================= TANDA COMERCIAL =======================
  // TT = contenido (bloques, textos, imágenes) → canal propio "/tanda".  S.tanda = encendido, modo, bloque e inicio → estado general.
  let TT = null, tdEd = 0, tdAsk = -1, tdSub = 'ctl', tdPubT = 0, tdWarn = false, tdBusy = false;
  const tdq = id => document.getElementById(id);
  const tdC = () => S.tanda || (S.tanda = { on: false, mode: 'manual', cur: '', at: 0 });
  const tdEnabled = () => TT.blocks.map((b, i) => b.on ? i : -1).filter(i => i >= 0);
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
    const html = TND_PROFS.map(([k, n, ic]) => `<button data-tdprof="${k}" class="${k === tdProf ? 'on' : ''}${air && tdOnProf() === k ? ' onair' : ''}"><span class="air"></span>${ic} ${n}<small>${TT.profiles[k].blocks.length} bloques · ${TND_fmt(TND_total(TND_useProf(Object.create(TT), k)).total)}${k === sug ? ' · <span class="sug">★ sugerido</span>' : ''}</small></button>`).join('');
    if (box.innerHTML !== html) box.innerHTML = html;
  }
  function tdSetProf(k) {
    tdProf = k; TND_useProf(TT, k); tdEd = 0; tdAsk = -1; try { tdReviewEnd(); } catch (e) {}
    tdq('tdTpl').classList.remove('open'); tdq('tdDist').classList.remove('open');
    try { UI.tdProf = k; saveUI(); } catch (e) {}
    tdPaintAll();
  }
  tdq('tdProfs').onclick = ev => { const b = ev.target.closest('[data-tdprof]'); if (b && TT) tdSetProf(b.dataset.tdprof); };
  function tdOnRemote(t) {
    TT = TND_useProf(TND_fix(t), tdProf);
    const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest('#tdp-ed, #tdp-gen');
    tdPaintList(); if (!typing) { tdPaintEditor(); tdPaintGen(); }
  }
  function tdPublish(now_) {   // contenido de la tanda → overlay (con pausa corta para no saturar al escribir)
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
  function tdChanged(full) { tdPublish(); tdPaintListSoft(); tdPaintChampHint(); tdPaintSync(); if (full) tdPaintEditor(); }
  let tdToastT = 0;
  function tdToast(msg, btn, fn) {
    const t = tdq('tdToast'), b = t.querySelector('button'); t.querySelector('span').textContent = msg;
    b.style.display = btn ? '' : 'none'; b.textContent = btn || ''; b.onclick = () => { t.classList.remove('show'); fn && fn(); };
    t.classList.add('show'); clearTimeout(tdToastT); tdToastT = setTimeout(() => t.classList.remove('show'), 7000);
  }
  // ── control ──
  // Con la tanda APAGADA (o al aire otro perfil), tocar un bloque es solo para revisarlo: se ve en la Pre-visualización
  // y NO sale al aire. Recién al encender la tanda se emite en el overlay.
  let TD_REV = null;   // { i, id }
  const TD_LEGACY = new URLSearchParams(location.search).has('tdlegacy');   // solo para pruebas antiguas: tocar un bloque lo pone al aire
  const tdLiveHere = () => { const c = tdC(); return !!c.on && !tdPlanAny().ended && (c.prof || 'ent') === tdProf; };
  function tdReview(i) {
    const b = TT.blocks[i]; if (!b) return;
    TD_REV = { i, id: b.id };
    const t = now(); PVW_TANDA = { on: true, mode: 'manual', cur: b.id, at: t, run: t, prof: tdProf };
    pvwPush(); tdPaintCtl();
  }
  function tdReviewEnd() { if (!TD_REV && !PVW_TANDA) return; TD_REV = null; PVW_TANDA = null; pvwPush(); if (TT) tdPaintCtl(); }
  document.addEventListener('click', e => { if (e.target.id === 'tdRevX') tdReviewEnd(); });
  function tdShow(i) {   // al cambiar de bloque con la tanda al aire sigue la misma tanda (c.run): la música no se corta
    const c = tdC(), b = TT.blocks[i]; if (!b) return;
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
      const en = tdEnabled(); c.prof = tdProf; c.cur = TT.blocks[en.length ? en[0] : 0].id; c.at = c.run = now(); c.on = true;
      // música automática: entra el tema elegido para este perfil (si ya sonaba ese mismo, sigue sin reiniciar)
      const m = S.music || (S.music = MUS_DEF());
      if (m.auto !== false) {
        const tr = (m.ptrack && m.ptrack[c.prof]) || MUS_TRACKS.find(t => t.prof === c.prof).id;
        const playing = m.on && !musPos(m, now()).ended;
        if (!(playing && m.track === tr)) { m.track = tr; m.seq = (m.seq || 0) + 1; m.at = now(); m.pos = 0; m.mode = 'loop'; MUP[m.seq] = performance.now(); }
        m.on = true; m.byTanda = c.run;
      }
      try { obsWarn(m.auto !== false ? m.track : null, en.map(i => TT.blocks[i])); } catch (e) {}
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
  function tdMode(m) { const c = tdC(), p = tdPlan(); c.mode = m; if (c.on && p.idx >= 0) { if (!c.run) c.run = c.at; c.cur = TT.blocks[p.idx].id; c.at = now(); } commit(); }   // (el modo es común a los tres perfiles)
  // ── lista ──
  function tdPaintList() {
    if (!TT) return;
    const p = tdPlan();
    tdq('tdList').innerHTML = TT.blocks.map((b, i) => `<div class="bl${i === p.idx ? ' cur' : ''}${b.on ? '' : ' dis'}${tdAsk === i ? ' asking' : ''}" data-i="${i}">
      <span class="grip" title="Arrastra para cambiar el orden">⠿</span><input type="checkbox" ${b.on ? 'checked' : ''} title="Incluir en el modo automático"><div class="nm">${tdNm(b, i)}</div>
      ${tdAsk === i ? `<span class="ask">¿Eliminar? <button class="yes">Sí</button><button class="no">No</button></span>`
        : `<button class="lk${b.lock ? ' on' : ''}" title="${b.lock ? 'Duración fija (no se reparte)' : 'Fijar duración'}">${b.lock ? '🔒' : '🔓'}</button><button class="up" title="Subir">↑</button><button class="dn" title="Bajar">↓</button><button class="ed" title="Editar">✎</button><button class="del" title="Eliminar">🗑</button>`}</div>`).join('');
    tdPaintCtl();
  }
  function tdPaintListSoft() {
    document.querySelectorAll('#tdList .bl').forEach((r, i) => { const b = TT.blocks[i]; if (!b) return; const nm = r.querySelector('.nm'), h = tdNm(b, i); if (nm._h !== h) { nm._h = h; nm.innerHTML = h; } });
    const sel = tdq('tdSel'); if (sel && sel.options[tdEd]) sel.options[tdEd].textContent = `${tdEd + 1} · ${tdName(TT.blocks[tdEd])}`;
  }
  function tdPaintCtl() {
    if (!TT) return;
    const c = tdC(), pa = tdPlanAny(), p = tdPlan(), on = !!c.on && !pa.ended, here = on && tdOnProf() === tdProf;
    const pw = tdq('tdPw'); pw.classList.toggle('on', on);
    const tx = here ? `⏻ ${TND_PNAME[tdProf].toUpperCase()} AL AIRE — apagar` : on ? `⏻ AL AIRE: ${TND_PNAME[tdOnProf()].toUpperCase()} — apagar` : `⏻ TANDA APAGADA — encender ${TND_PNAME[tdProf].toUpperCase()}`; if (pw.textContent !== tx) pw.textContent = tx;
    document.querySelectorAll('[data-tdmode]').forEach(b => b.classList.toggle('on', (c.mode || 'manual') === b.dataset.tdmode));
    if (TD_REV && (here || !TT.blocks[TD_REV.i] || TT.blocks[TD_REV.i].id !== TD_REV.id)) { const k = TD_REV && TT.blocks.findIndex(x => x.id === TD_REV.id); if (here || k < 0) tdReviewEnd(); else TD_REV.i = k; }
    document.querySelectorAll('#tdList .bl').forEach((r, i) => { r.classList.toggle('cur', here && i === p.idx); r.classList.toggle('rev', !here && !!TD_REV && i === TD_REV.i); });
    const vw = tdq('tdView'), vt = here ? '👁 Poner al aire' : '👁 Revisar en Pre-visualización'; if (vw && vw.textContent !== vt) vw.textContent = vt;
    tdq('tdProg').firstElementChild.style.width = here && c.mode === 'auto' && p.prog != null ? Math.min(100, p.prog * 100) + '%' : '0';
    const tt = TND_total(TT), tot = tdq('tdTotal'), txt = tdq('tdTotTxt'); let a, b2, w = 0;
    tdPaintProfs();
    if (here && c.mode === 'auto' && p.total) { const el = p.elapsed / 1000, all = p.total / 1000; a = `▶ ${TND_fmt(el)} de ${TND_fmt(all)}`; b2 = `quedan ${TND_fmt(all - el)}`; w = Math.min(100, el / all * 100); }
    else if (here) { a = `✋ Al aire hace ${TND_fmt((now() - (c.at || now())) / 1000)}`; b2 = `en automático duraría ${TND_fmt(tt.total)}`; }
    else { a = `⏱ Duración total: ${TND_fmt(tt.total)}`; b2 = `${TND_PNAME[tdProf]} · ${tt.n} bloques incluidos · bloques ${TND_fmt(tt.blocks)}${tt.count ? ` + cuenta regresiva ${TND_fmt(tt.count)}` : ''}${tt.close ? ` + cortina de salida ${TND_fmt(tt.close)}` : ''}${TT.g.keepTotal ? ' · total fijo' : ''}`; }
    if (tot.textContent !== a) tot.textContent = a; if (txt.textContent !== b2) txt.textContent = b2;
    tdq('tdProgAll').firstElementChild.style.width = w + '%';
  }
  tdq('tdList').onclick = ev => {
    const row = ev.target.closest('.bl'); if (!row || !TT || ev.target.closest('.grip') || tdDragJust) return; const i = +row.dataset.i, B = TT.blocks;
    if (ev.target.matches('input')) { B[i].on = ev.target.checked; tdKeepTotal(); tdPublish(); tdPaintList(); return; }
    if (ev.target.matches('.lk')) { B[i].lock = !B[i].lock; tdPublish(); tdPaintList(); return; }
    if (ev.target.matches('.up, .dn')) { const j = i + (ev.target.matches('.up') ? -1 : 1); if (j < 0 || j >= B.length) return; [B[i], B[j]] = [B[j], B[i]]; if (tdEd === i) tdEd = j; else if (tdEd === j) tdEd = i; tdPublish(); tdPaintAll(); return; }
    if (ev.target.matches('.ed')) { tdEd = i; tdSubTab('ed'); return; }
    if (ev.target.matches('.del')) { tdAsk = i; tdPaintList(); return; }
    if (ev.target.matches('.no')) { tdAsk = -1; tdPaintList(); return; }
    if (ev.target.matches('.yes')) { tdAsk = -1; tdDelete(i); return; }
    if (tdAsk === i) return;
    tdShow(i);
  };
  // ── arrastrar para cambiar el orden (además de las flechas ↑ ↓); funciona con mouse y con el dedo ──
  let tdDrag = null, tdDragJust = false;
  function tdMoveBlock(i, to) {
    const B = TT.blocks; if (to === i || i < 0 || to < 0 || to >= B.length) return;
    const edId = B[tdEd] && B[tdEd].id, [b] = B.splice(i, 1); B.splice(to, 0, b);
    const k = B.findIndex(x => x.id === edId); if (k >= 0) tdEd = k;
    tdPublish(); tdPaintAll();
  }
  tdq('tdList').addEventListener('pointerdown', e => {
    const g = e.target.closest('.grip'); if (!g || !TT) return;
    const row = g.closest('.bl'), rows = [...tdq('tdList').querySelectorAll('.bl')];
    tdDrag = { i: +row.dataset.i, to: +row.dataset.i, row, y0: e.clientY, rows, mids: rows.map(r => { const b = r.getBoundingClientRect(); return b.top + b.height / 2; }) };
    try { g.setPointerCapture(e.pointerId); } catch (x) {}
    row.classList.add('dragging'); e.preventDefault();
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
    if (TT.blocks.length <= 1) { tdToast('Debe quedar al menos un bloque.'); return; }
    const p = tdPlan(), wasOn = p.idx === i, [rm] = TT.blocks.splice(i, 1); tdKeepTotal();
    if (tdEd > i || tdEd >= TT.blocks.length) tdEd = Math.max(0, tdEd - 1);
    tdPublish(true); tdPaintAll();
    if (wasOn) { const en = tdEnabled(), nx = en.find(k => k >= i) ?? en[0]; if (nx != null) tdShow(nx); else { tdC().on = false; commit(); } }
    tdToast(`Se eliminó «${tdName(rm)}».`, 'Deshacer', () => { TT.blocks.splice(Math.min(i, TT.blocks.length), 0, rm); tdKeepTotal(); tdEd = i; tdPublish(true); tdPaintAll(); });
  }
  tdq('tdPw').onclick = tdPower;
  tdq('tdNext').onclick = () => tdStep(1);
  tdq('tdPrev').onclick = () => tdStep(-1);
  document.querySelectorAll('[data-tdmode]').forEach(b => b.onclick = () => tdMode(b.dataset.tdmode));
  // ── plantillas ──
  function tdPaintTpl() {
    const my = TT.tpl || [];
    tdq('tdTpl').innerHTML = `<div class="tg">Plantillas de auspiciadores</div><div class="tgrid">${TND_TPL.map((t, k) => `<button class="tc" data-t="b${k}"><span class="ti">${t.ic}</span><b>${TND_TYPES[t.type].name}</b><small>${t.desc}</small></button>`).join('')}</div>
      <div class="tg">Mis plantillas</div>${my.length ? `<div class="tgrid">${my.map((t, k) => `<button class="tc" data-t="m${k}"><span class="ti">⭐</span><b>${TND_esc(t.label || TND_TYPES[t.type].name)}</b><small>${TND_esc(TND_TYPES[t.type].name)}</small><span class="x" data-rmt="${k}" title="Quitar plantilla">✕</span></button>`).join('')}</div>` : '<div class="hint">Aún no tienes. En ✏️ Editar bloques usa "💾 Guardar como plantilla" para reutilizar un aviso.</div>'}
      <div class="tg">Videos propios</div><div class="tgrid">${TND_VTYPES.map(k => `<button class="tc" data-t="o${k}"><span class="ti">${TND_OIC[k]}</span><b>${TND_TYPES[k].name}</b><small>${TND_TYPES[k].f[0][3].length} versiones · eliges una · ${TND_secs(TND_block(k))} s</small></button>`).join('')}</div>
      <div class="tg">Otros bloques</div><div class="tgrid">${TND_OTHER.map(k => `<button class="tc" data-t="o${k}"><span class="ti">${TND_OIC[k]}</span><b>${TND_TYPES[k].name}</b></button>`).join('')}</div>`;
  }
  tdq('tdNew').onclick = () => { tdPaintTpl(); tdq('tdTpl').classList.toggle('open'); };
  tdq('tdTpl').onclick = ev => {
    const rm = ev.target.closest('[data-rmt]'); if (rm) { TT.tpl.splice(+rm.dataset.rmt, 1); tdPublish(); tdPaintTpl(); return; }
    const c = ev.target.closest('[data-t]'); if (!c) return; const t = c.dataset.t;
    let nb;
    if (t[0] === 'b') { const P = TND_TPL[+t.slice(1)]; nb = Object.assign(TND_block(P.type), JSON.parse(JSON.stringify(P.b))); }
    else if (t[0] === 'm') { nb = JSON.parse(JSON.stringify(TT.tpl[+t.slice(1)])); nb.id = TND_id(); nb.on = true; }
    else nb = TND_block(t.slice(1));
    const p = tdPlan(), at = p.idx >= 0 ? p.idx + 1 : TT.blocks.length;   // queda justo después del bloque al aire
    TT.blocks.splice(at, 0, nb); tdEd = at; tdq('tdTpl').classList.remove('open'); tdKeepTotal();
    tdPublish(true); tdSubTab('ed');
    tdToast(`Nuevo bloque «${tdName(nb)}» agregado en la posición ${at + 1}. Complétalo aquí.`);
  };
  // ── editor ──
  function tdSubTab(t) {
    tdSub = t; document.querySelectorAll('#tdk [data-tds]').forEach(b => b.classList.toggle('on', b.dataset.tds === t));
    document.querySelectorAll('#tdk .tdpane').forEach(p => p.classList.toggle('on', p.id === 'tdp-' + t));
    tdPaintAll();
  }
  document.querySelectorAll('#tdk [data-tds]').forEach(b => b.onclick = () => tdSubTab(b.dataset.tds));
  const tdImgField = (val, p) => `<div class="imgf" data-tdp="${p}"><div class="th" style="${val ? `background-image:url('${TND_esc(val)}')` : ''}">${val ? '' : 'sin imagen'}</div><label class="up">📁 Subir<input type="file" accept="image/*"></label>${val ? '<button class="mini rm">Quitar</button>' : ''}</div>`;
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
    if (tdEd >= TT.blocks.length) tdEd = TT.blocks.length - 1;
    tdq('tdSel').innerHTML = TT.blocks.map((b, i) => `<option value="${i}" ${i === tdEd ? 'selected' : ''}>${i + 1} · ${TND_esc(tdName(b))}</option>`).join('');
    const b = TT.blocks[tdEd]; if (!b) { tdq('tdFields').innerHTML = ''; return; }
    tdq('tdLabel').value = b.label || ''; tdq('tdLabel').placeholder = TND_TYPES[b.type].name; tdq('tdDur').value = TND_VTYPES.includes(b.type) ? TND_secs(b) : b.dur;
    tdq('tdDur').disabled = TND_VTYPES.includes(b.type); tdq('tdDur').title = TND_VTYPES.includes(b.type) ? 'Dura lo que dura el video' : '';
    tdPaintSync();
    tdq('tdCopyTo').innerHTML = '<option value="">📋 Copiar a otro perfil…</option>' + TND_PROFS.filter(([k]) => k !== tdProf).map(([k, n, ic]) => `<option value="${k}">${ic} ${n}</option>`).join('');
    tdq('tdFields').innerHTML = TND_TYPES[b.type].f.map(f => tdField(f, b[f[0]], '')).join('') + (b.type === 'champ' ? '<div id="tdChampHint"></div>' : '');
    tdPaintChampHint();
  }
  function tdPaintSync() {   // texto de ayuda del bloque (en créditos: cuánto dura según la velocidad elegida)
    const b = TT && TT.blocks[tdEd]; if (!b) return;
    let t = TND_TYPES[b.type].sync ? '🔗 ' + TND_TYPES[b.type].sync : '';
    if (b.type === 'credits') { const R = TND_roll(b); t += ` Con la velocidad elegida, el texto tarda ${Math.round(R.secs)} s en pasar completo y el bloque dura ${TND_secs(b)} s.`; }
    if (tdq('tdSync').textContent !== t) tdq('tdSync').textContent = t;
  }
  function tdPaintChampHint() {   // campeón que saldrá al aire (se actualiza con el marcador y los penales)
    const h = tdq('tdChampHint'), b = TT && TT.blocks[tdEd]; if (!h || !b || b.type !== 'champ') return;
    const n = S ? TND_champN(b, S) : 0, t = 'Saldrá como campeón: ' + (tdChampTxt(b) || '—');
    if (h.textContent !== t) h.textContent = t; h.classList.toggle('warn', !n);
  }
  const tdGet = (o, p) => p.split('.').reduce((a, k) => a[k], o);
  const tdSet = (o, p, v) => { const ks = p.split('.'), last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };
  tdq('tdSel').onchange = () => { tdEd = +tdq('tdSel').value; tdPaintEditor(); };
  tdq('tdLabel').oninput = () => { TT.blocks[tdEd].label = tdq('tdLabel').value; tdChanged(); };
  tdq('tdDur').oninput = () => { TT.blocks[tdEd].dur = Math.max(2, +tdq('tdDur').value || 8); tdChanged(); };
  tdq('tdDur').onchange = () => { if (TT.g.keepTotal && TT.blocks[tdEd].type !== 'close') { TT.blocks[tdEd].lock = true; tdKeepTotal(); tdPublish(); tdPaintList(); tdPaintEditor(); tdToast('Este bloque quedó con duración fija 🔒 y el resto se repartió para mantener el total.'); } };
  tdq('tdView').onclick = () => tdShow(tdEd);
  tdq('tdDup').onclick = () => { const c = JSON.parse(JSON.stringify(TT.blocks[tdEd])); c.id = TND_id(); c.label = tdName(c) + ' (copia)'; c.lock = false; TT.blocks.splice(tdEd + 1, 0, c); tdKeepTotal(); tdEd++; tdPublish(true); tdPaintAll(); };
  tdq('tdDel').onclick = e => confirmClick(e.currentTarget, () => tdDelete(tdEd));
  tdq('tdCopyTo').onchange = () => {
    const to = tdq('tdCopyTo').value; tdq('tdCopyTo').value = ''; if (!to || !TT.profiles[to]) return;
    const c = JSON.parse(JSON.stringify(TT.blocks[tdEd])); c.id = TND_id(); c.lock = false; TT.profiles[to].blocks.push(c);
    tdPublish(true); tdPaintProfs(); tdToast(`«${tdName(c)}» copiado al final del perfil ${TND_PNAME[to]}.`);
  };
  tdq('tdSaveTpl').onclick = () => { const c = JSON.parse(JSON.stringify(TT.blocks[tdEd])); c.label = tdName(c); TT.tpl.push(c); tdPublish(); tdToast(`«${c.label}» guardado en Mis plantillas.`); };
  tdq('tdFields').addEventListener('input', ev => { const p = ev.target.dataset.tdp; if (!p || ev.target.type === 'file') return; tdSet(TT.blocks[tdEd], p, ev.target.type === 'number' ? +ev.target.value : ev.target.value); tdChanged(); });
  tdq('tdFields').addEventListener('change', ev => { if (ev.target.type !== 'file') return; const box = ev.target.closest('.imgf'), i = tdEd; tdReadImg(ev.target.files[0], u => { tdSet(TT.blocks[i], box.dataset.tdp, u); tdChanged(true); }); });
  tdq('tdFields').addEventListener('click', ev => {
    const t = ev.target, b = TT.blocks[tdEd];
    if (t.matches('.rm')) { tdSet(b, t.closest('.imgf').dataset.tdp, ''); tdChanged(true); }
    if (t.dataset.addi) { const arr = tdGet(b, t.dataset.addi), tpl = JSON.parse(JSON.stringify(arr[arr.length - 1] || {})); Object.keys(tpl).forEach(k => tpl[k] = k === 'icon' ? '⭐' : ''); arr.push(tpl); tdChanged(true); }
    if (t.dataset.rmi) { const [p, j] = t.dataset.rmi.split('|'); tdGet(b, p).splice(+j, 1); tdChanged(true); }
    if (t.dataset.mv) { const [p, j, d] = t.dataset.mv.split('|'), a = tdGet(b, p), x = +j, y = x + +d; if (y < 0 || y >= a.length) return; [a[x], a[y]] = [a[y], a[x]]; tdChanged(true); }
  });
  function tdReadImg(file, cb, max = 640) {   // reduce la imagen y la pasa a WebP (mantiene transparencia y pesa mucho menos)
    if (!file) return; const fr = new FileReader();
    fr.onload = () => { const im = new Image(); im.onload = () => {
      const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
      let url = c.toDataURL('image/webp', .9); if (!url.startsWith('data:image/webp')) url = c.toDataURL(/png|gif|webp|svg/.test(file.type) ? 'image/png' : 'image/jpeg', .86);
      cb(url); }; im.src = fr.result; };
    fr.readAsDataURL(file);
  }
  // ── general ──
  function tdPaintGen() {
    if (!TT) return;
    document.querySelectorAll('[data-tdg]').forEach(x => { if (document.activeElement !== x) x.value = x.dataset.tdg === 'stripT' ? TT.profiles[tdProf].stripT || '' : TT.g[x.dataset.tdg] ?? ''; });
    tdq('tdStripLbl').textContent = `Texto de la franja (perfil ${TND_PNAME[tdProf]})`;
    tdq('tdWm').innerHTML = tdImgField(TT.g.wm, 'wm');
    tdq('tdStrip').classList.toggle('on', !!TT.g.strip); tdq('tdEnd').classList.toggle('on', !!TT.g.endOff);
    tdq('tdScore').textContent = `${S.team1.name} ${S.team1.score} – ${S.team2.score} ${S.team2.name}`;
  }
  tdq('tdp-gen').addEventListener('input', ev => { const k = ev.target.dataset.tdg; if (!k) return; if (k === 'stripT') TT.profiles[tdProf].stripT = ev.target.value; else TT.g[k] = ev.target.value; tdPublish(); });
  tdq('tdp-gen').addEventListener('change', ev => { if (ev.target.type !== 'file') return; tdReadImg(ev.target.files[0], u => { TT.g.wm = u; tdPublish(); tdPaintGen(); }, 1000); });
  tdq('tdp-gen').addEventListener('click', ev => { if (ev.target.matches('.rm')) { TT.g.wm = ''; tdPublish(); tdPaintGen(); } });
  tdq('tdStrip').onclick = () => { TT.g.strip = !TT.g.strip; tdPublish(); tdPaintGen(); };
  tdq('tdEnd').onclick = () => { TT.g.endOff = !TT.g.endOff; tdPublish(); tdPaintGen(); };
  tdq('tdReset').onclick = e => confirmClick(e.currentTarget, () => { const my = TT.tpl; TT = TND_useProf(TND_fix(TND_EX()), tdProf); TT.tpl = my; tdEd = 0; tdC().on = false; commit(); tdPublish(true); tdPaintAll(); tdToast('Bloques restablecidos al ejemplo.'); });
  // reparto del tiempo total: pide el tiempo de los bloques y la cuenta regresiva de la cortina de salida (se suma al total)
  let tdDistT = 0, tdDistC = 10;
  const tdCloseB = () => TT.blocks.find(b => b.on && b.type === 'close');
  function tdDistOpen() {
    const tt = TND_total(TT), cb = tdCloseB();
    tdDistT = TT.profiles[tdProf].blocksTotal || tt.blocks; tdDistC = cb ? TND_secs(cb) : 0;
    tdq('tdTotIn').value = TND_fmt(tdDistT); tdq('tdCloseIn').value = tdDistC || '';
    tdq('tdCloseQ').style.display = cb ? '' : 'none'; tdq('tdCloseNo').style.display = cb ? 'none' : '';
    tdq('tdKeep').checked = !!TT.g.keepTotal;
    tdq('tdDist').classList.add('open'); tdDistPreview();
  }
  function tdDistPreview() {
    const cb = tdCloseB(), r = TND_distribute(TT, tdDistT), el = tdq('tdDistSum');
    document.querySelectorAll('#tdDist [data-tdt]').forEach(b => b.classList.toggle('on', +b.dataset.tdt === tdDistT));
    document.querySelectorAll('#tdDist [data-tdc]').forEach(b => b.classList.toggle('on', +b.dataset.tdc === tdDistC));
    if (!r.ok) { el.className = 'err'; el.textContent = '⚠ ' + r.msg; tdq('tdDistOk').disabled = true; return r; }
    el.className = 'okk'; tdq('tdDistOk').disabled = false;
    el.textContent = `Total de la tanda: ${TND_fmt(tdDistT + (cb ? tdDistC : 0))}  (bloques ${TND_fmt(tdDistT)}${cb ? ` + cortina de salida ${TND_fmt(tdDistC)}` : ''})`;
    return r;
  }
  function tdDistApply(total, closeSecs, silent) {
    const r = TND_distribute(TT, total); if (!r.ok) { if (!silent) tdToast('⚠ ' + r.msg); return false; }
    const before = TT.blocks.map(b => [b.id, b.dur, b.secs]);
    TT.blocks.forEach(b => { if (r.durs[b.id] != null) b.dur = r.durs[b.id]; if (b.type === 'close' && b.on && closeSecs) b.secs = closeSecs; });
    TT.profiles[tdProf].blocksTotal = total;
    tdPublish(); tdPaintList(); tdPaintEditor();
    if (!silent) tdToast(`Tiempo repartido: la tanda dura ${TND_fmt(TND_total(TT).total)}.`, 'Deshacer', () => {
      before.forEach(([id, d, sc]) => { const b = TT.blocks.find(x => x.id === id); if (b) { b.dur = d; if (sc != null) b.secs = sc; } }); tdPublish(); tdPaintList(); tdPaintEditor(); });
    return true;
  }
  // "Mantener el total": al agregar, quitar o desmarcar bloques se vuelve a repartir el mismo tiempo
  function tdKeepTotal() {
    const P = TT && TT.profiles[tdProf]; if (!TT || !TT.g.keepTotal || !P.blocksTotal) return;
    const r = TND_distribute(TT, P.blocksTotal);
    if (!r.ok) { tdToast('⚠ No se pudo mantener el total: ' + r.msg); return; }
    TT.blocks.forEach(b => { if (r.durs[b.id] != null) b.dur = r.durs[b.id]; });
  }
  tdq('tdDistBtn').onclick = () => tdq('tdDist').classList.contains('open') ? tdq('tdDist').classList.remove('open') : tdDistOpen();
  tdq('tdDistNo').onclick = () => tdq('tdDist').classList.remove('open');
  document.querySelectorAll('#tdDist [data-tdt]').forEach(b => b.onclick = () => { tdDistT = +b.dataset.tdt; tdq('tdTotIn').value = TND_fmt(tdDistT); tdDistPreview(); });
  document.querySelectorAll('#tdDist [data-tdc]').forEach(b => b.onclick = () => { tdDistC = +b.dataset.tdc; tdq('tdCloseIn').value = tdDistC; tdDistPreview(); });
  tdq('tdTotIn').oninput = () => { const v = TND_parseTime(tdq('tdTotIn').value); tdDistT = isFinite(v) ? v : 0; tdDistPreview(); };
  tdq('tdCloseIn').oninput = () => { tdDistC = Math.max(1, Math.min(60, Math.round(+tdq('tdCloseIn').value || 0))) || 0; tdDistPreview(); };
  tdq('tdDistOk').onclick = () => {
    const cb = tdCloseB(); if (cb && !(tdDistC >= 1)) { tdq('tdDistSum').className = 'err'; tdq('tdDistSum').textContent = '⚠ Indica los segundos de la cortina de salida.'; return; }
    TT.g.keepTotal = tdq('tdKeep').checked;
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
    [1, 2].forEach(n => { const im = $('eqL' + n), u = teamLogo(S, L, n); if (im.getAttribute('src') !== u) im.src = u; });
    document.querySelectorAll('.cats .ctn').forEach(x => { const v = S['team' + x.dataset.n].name; if (x.textContent !== v) x.textContent = v; });
    $('n1').textContent = S.team1.name; $('n2').textContent = S.team2.name;
    $('s1').textContent = S.team1.score; $('s2').textContent = S.team2.score;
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
    document.querySelectorAll('[data-bsize]').forEach(b => b.className = (S.bugSize || 'm') === b.dataset.bsize ? 'on' : '');
    document.querySelectorAll('[data-bshape]').forEach(b => b.className = (S.bugShape || 'classic') === b.dataset.bshape ? 'on' : '');
    document.querySelectorAll('[data-pstyle]').forEach(b => b.className = (S.pensStyle === 'bar' ? 'bar' : 'duel') === b.dataset.pstyle ? 'on' : '');
    $('liteTg').className = 'grow ' + (S.lite ? 'on' : '');
    document.querySelectorAll('[data-kit]').forEach(x => { if (document.activeElement !== x) x.value = S['team' + x.dataset.kit].kit || 'qui'; });
    document.querySelectorAll('[data-lumode]').forEach(b => b.className = (S.lineupMode || 'list') === b.dataset.lumode ? 'on' : '');
    document.querySelectorAll('[data-form]').forEach(b => { const [n, f] = b.dataset.form.split(','); b.className = (S['team' + n].formation || '4-3-3') === f ? 'on' : ''; });
    document.querySelectorAll('[data-hgpos]').forEach(b => b.className = (S.holoPos || 'left') === b.dataset.hgpos ? 'on' : '');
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
          const [mi, ni] = row.querySelectorAll('input'); mi.value = g.min || ''; ni.value = g.name || '';
          mi.oninput = () => { const G = S['team' + n].goals[i]; if (!G) return; G.min = mi.value; publish(); };
          ni.oninput = () => { const G = S['team' + n].goals[i]; if (!G) return; G.name = ni.value; publish(); };
          ni.onchange = () => { ni.value = ni.value.toLocaleUpperCase('es-CL'); const G = S['team' + n].goals[i]; if (!G) return; G.name = ni.value; publish(); };
          row.querySelector('button').onclick = () => { S['team' + n].goals.splice(i, 1); commit(); };
          gl.appendChild(row);
        });
      }
      const sel = document.querySelector(`[data-llib="${n}"]`), names = Object.keys(LIB).filter(k => !k.startsWith(CTK) && !k.startsWith(XIK)).sort();
      const cur = sel.value;
      sel.innerHTML = names.length ? names.map(x => `<option></option>`).join('') : '<option value="">(biblioteca vacía)</option>';
      if (names.length) [...sel.options].forEach((o, k) => { o.value = names[k]; o.textContent = names[k]; });
      sel.value = names.includes(cur) ? cur : (names.includes(t.name) ? t.name : (names[0] || ''));
    });
    const P = S.pens, slots = Math.max(P.slots || 5, P.t1.length, P.t2.length);
    [1, 2].forEach(n => {
      $('pl' + n).src = teamLogo(S, L, n); $('pn' + n).textContent = S['team' + n].name;
      const arr = P['t' + n];
      $('pdots' + n).innerHTML = Array.from({ length: slots }, (_, i) => `<i data-dot="${n},${i}" class="${arr[i] || ''}">${arr[i] === 'g' ? '✓' : arr[i] === 'm' ? '✕' : ''}</i>`).join('');
      $('pcnt' + n).textContent = arr.filter(x => x === 'g').length;
    });
    ['1', '2'].forEach(n => { $('y' + n).textContent = S['team' + n].yellow; $('r' + n).textContent = S['team' + n].red; });
    document.querySelectorAll('[data-add]').forEach(b => b.className = Number(b.dataset.add) === S.added ? 'on' : '');
    $('addOff').className = S.added > 0 ? 'on' : 'off';
    document.querySelectorAll('[data-f]').forEach(i => { if (document.activeElement !== i) i.value = get(S, i.dataset.f); });
    document.querySelectorAll('[data-c]').forEach(i => { if (document.activeElement !== i) i.value = S.colors[i.dataset.c]; });
    if (document.activeElement !== $('period')) $('period').value = S.period;
    document.querySelectorAll('[data-logo]').forEach(sel => {
      const cur = L[lkey(sel.dataset.logo)], known = PRESETS.some(p => p[1] === cur);
      sel.innerHTML = PRESETS.map(([n, p]) => `<option value="${p}">${n}</option>`).join('') + (known ? '' : '<option value="__custom">Logo subido</option>');
      sel.value = known ? cur : '__custom';
    });
  }

  // ---- marcador ----
  document.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => {
    const [t, d] = b.dataset.sc.split(',').map(Number); const team = S['team' + t];
    team.score = Math.max(0, team.score + d); commit();
  });
  document.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => {
    const t = Number(b.dataset.goal); S['team' + t].score++; S.goal = { team: t, id: Date.now() };
    (S['team' + t].goals = S['team' + t].goals || []).push({ min: String(Math.max(1, Math.floor(clockMs(S.clock) / 60000)))   /* el minuto que muestra el cronómetro (12:30 → 12') */, name: '' });
    commit();
  });
  // ---- Mostrar en pantalla con pre-visualización ----
  // 1er toque: el cambio se ve solo en la ventana "Pre-visualización" y el botón queda amarillo (no sale al aire).
  // 2º toque antes de 10 s: sale al aire. Si no se vuelve a tocar, se cancela solo.
  const PV_BTN = { tBug: 'bug', tIntro: 'intro', tHalf: 'half', tResult: 'result', tPens: 'pens', tLu1: ['lineup', 1], tLu2: ['lineup', 2], tHg1: ['holo', 1], tHg2: ['holo', 2], tChM1: ['champ', 1], tChM2: ['champ', 2] };
  const PV_NAME = { bug: 'Marcador', intro: 'Presentación', half: 'Entretiempo', result: 'Resultado', pens: 'Penales', lineup: 'Formación', holo: 'Holograma', champ: 'Campeón' };
  const PV_MS = 10000;
  let PV = null;   // { id, at, t }
  function pvNext(id, cur) {   // cómo quedaría "show" después de tocar ese botón
    const sh = Object.assign({}, cur), d = PV_BTN[id];
    if (Array.isArray(d)) { const [k, n] = d; sh[k] = sh[k] === n ? 0 : n; return sh; }
    sh[d] = !sh[d];
    if (sh[d] && d === 'half') sh.result = false;   // entretiempo y resultado usan la misma tarjeta
    if (sh[d] && d === 'result') sh.half = false;
    return sh;
  }
  let PVW_SHOW = null, PVW_TANDA = null;   // lo que la pre-visualización muestra además de lo que está al aire
  function pvSend(show) {
    PVW_SHOW = null;
    if (show) { PVW_SHOW = {}; for (const k in show) if (show[k] !== S.show[k]) PVW_SHOW[k] = show[k]; }
    pvwPush();
  }
  function pvwPush() {
    const w = $('pvf2').contentWindow; if (!w) return;
    try { w.postMessage({ type: 'pvw', show: PVW_SHOW, tanda: PVW_TANDA }, '*'); } catch (e) {}
  }
  $('pvf2').addEventListener('load', () => setTimeout(pvwPush, 1500));   // si la pre-visualización se recarga, recupera lo que estaba mostrando
  function pvLabel(id) {
    const d = PV_BTN[id], k = Array.isArray(d) ? d[0] : d, n = Array.isArray(d) ? d[1] : 0, nx = pvNext(id, S.show);
    const on = Array.isArray(d) ? nx[k] === n : nx[k];
    return (on ? 'Mostrar ' : 'Ocultar ') + PV_NAME[k] + (n ? ' · ' + S['team' + n].name : '');
  }
  function pvClear() { if (!PV) return; clearTimeout(PV.t); PV = null; pvSend(null); paint(); }
  let PV_HID = null;
  const pvIsOn = id => { const d = PV_BTN[id]; return Array.isArray(d) ? S.show[d[0]] === d[1] : !!S.show[d]; };
  function pvPress(id) {
    const t = Date.now();
    if (PV_HID && PV_HID.id === id && t - PV_HID.t < 400) return;   // doble clic al ocultar: el 2º clic no lo vuelve a preparar
    if (pvIsOn(id)) {   // ya está al aire: un solo toque lo oculta de inmediato (sin pre-visualización)
      PV_HID = { id, t };
      if (PV && PV.id === id) { clearTimeout(PV.t); PV = null; }
      S.show = pvNext(id, S.show); commit();
      pvSend(PV ? pvNext(PV.id, S.show) : null); return;
    }
    if (PV && PV.id === id) {
      if (/^tChM/.test(id) && t - PV.at < 500) return;   // campeón: un doble clic muy rápido no lo saca al aire
      clearTimeout(PV.t); PV = null; S.show = pvNext(id, S.show); CH_ARM = null; pvSend(null); commit(); return;
    }
    if (PV) clearTimeout(PV.t);
    PV = { id, at: t, t: setTimeout(() => { PV = null; pvSend(null); paint(); }, PV_MS) };
    pvSend(pvNext(id, S.show)); paint();
  }
  Object.keys(PV_BTN).forEach(id => $(id).onclick = () => pvPress(id));
  setInterval(() => {   // cuenta regresiva en la pre-visualización
    const tg = $('pvwTag'); if (!tg) return;
    let v = PV ? `👁 ${pvLabel(PV.id)} · toca el botón otra vez para enviarlo (${Math.max(0, Math.ceil((PV.at + PV_MS - Date.now()) / 1000))} s)` : '';
    if (!v && TD_REV && TT) { const b = TT.blocks.find(x => x.id === TD_REV.id); v = b ? `👁 Revisión de tanda: ${TD_REV.i + 1} · ${tdName(b)} — no sale al aire. Para emitir, enciende la tanda.` : ''; }
    if (tg.dataset.v !== v) { tg.dataset.v = v; tg.innerHTML = TND_esc(v) + (v && !PV && TD_REV ? ' <button id="tdRevX">✕ Cerrar revisión</button>' : ''); }
    tg.classList.toggle('on', !!v);
  }, 250);
  document.querySelectorAll('[data-card]').forEach(b => b.onclick = () => {
    const [n, c, d] = b.dataset.card.split(','); const t = S['team' + n];
    t[c] = Math.max(0, (t[c] || 0) + Number(d));
    if (Number(d) > 0) S.cardEv = { team: Number(n), type: c, id: Date.now() };   // aviso flotante en el overlay
    commit();
  });
  // ---- formaciones y goleadores ----
  [1, 2].forEach(n => {
    $('ro' + n).oninput = () => { S['team' + n].roster = $('ro' + n).value; paint(); publish(); };
    $('ro' + n).onchange = () => {   // al terminar de escribir o pegar: todo a mayúscula
      const up = $('ro' + n).value.toLocaleUpperCase('es-CL');
      if (up !== $('ro' + n).value) { $('ro' + n).value = up; S['team' + n].roster = up; commit(); }
    };
  });
  document.querySelectorAll('[data-gadd]').forEach(b => b.onclick = () => { const t = S['team' + b.dataset.gadd]; (t.goals = t.goals || []).push({ min: '', name: '' }); commit(); });
  document.querySelectorAll('[data-lsave]').forEach(b => b.onclick = () => {
    const t = S['team' + b.dataset.lsave];
    if (!(t.roster || '').trim()) return toast('Primero pega el plantel');
    ensureXI(t); LIB[t.name] = t.roster; LIB[XIK + t.name] = JSON.stringify({ formation: t.formation, xi: t.xi, subs: t.subs });
    if (conn) conn.publishRosters(LIB); paint();
    b.textContent = '✔ Guardado'; setTimeout(() => b.textContent = '💾 Guardar en biblioteca', 1500);
  });
  document.querySelectorAll('[data-lload]').forEach(b => b.onclick = () => {
    const n = b.dataset.lload, name = document.querySelector(`[data-llib="${n}"]`).value;
    if (!LIB[name]) return toast('No hay listas guardadas todavía');
    const t = S['team' + n]; t.roster = LIB[name];
    try { const x = JSON.parse(LIB[XIK + name] || 'null'); if (x) { t.formation = x.formation; t.xi = x.xi; t.subs = x.subs; ensureXI(t); } } catch (e) {}
    commit(); paintXI(+n, true);
  });

  // ---- jugadores: casillero de número por jugador ----
  function rosterText(r) {
    const ln = p => (p.num ? p.num + ' ' : '') + p.name + (p.pos ? ' - ' + p.pos : '');
    return r.starters.map(ln).concat(r.subs.length ? ['SUPLENTES'].concat(r.subs.map(ln)) : []).join('\n');
  }
  const plantel = n => { const r = parseRoster(S['team' + n].roster); return r.starters.concat(r.subs); };
  function paintPlayers(n, force) {
    const box = $('plst' + n);
    if (!force && box.contains(document.activeElement)) return;   // no redibujar mientras se escribe
    const list = plantel(n), out = document.createDocumentFragment();
    if (!list.length) { box.replaceChildren(); return; }
    const h = document.createElement('div'); h.className = 'ph'; h.textContent = 'Plantel · N°, nombre y posición'; out.appendChild(h);
    list.forEach((p, i) => {
      const row = document.createElement('div'); row.className = 'pr';
      const a = document.createElement('input'); a.className = 'num'; a.type = 'text'; a.inputMode = 'numeric'; a.maxLength = 3; a.placeholder = 'N°'; a.value = p.num;
      const b = document.createElement('input'); b.className = 'nm'; b.type = 'text'; b.value = p.name;
      const c = document.createElement('select'); c.className = 'pos';
      [''].concat(POSITIONS).forEach(v => { const o = document.createElement('option'); o.value = v; o.textContent = v ? v.charAt(0) + v.slice(1).toLowerCase() : '— Posición —'; c.appendChild(o); });
      c.value = p.pos || '';
      const save = () => {
        const cur = plantel(n), q = cur[i]; if (!q) return;
        q.num = a.value.replace(/[^0-9]/g, '').slice(0, 3); q.name = b.value.trim().toLocaleUpperCase('es-CL') || q.name; q.pos = c.value;
        S['team' + n].roster = rosterText({ starters: cur, subs: [] }); $('ro' + n).value = S['team' + n].roster; publish(); paintXI(n);
      };
      a.oninput = () => { const v = a.value.replace(/[^0-9]/g, '').slice(0, 3); if (v !== a.value) a.value = v; save(); };
      b.onchange = () => { save(); b.value = b.value.trim().toLocaleUpperCase('es-CL'); };
      c.onchange = save;
      row.append(a, b, c); out.appendChild(row);
    });
    box.replaceChildren(out);
  }

  // ---- once titular y suplentes ----
  const XI_TITLE = { gk: 'Arquero', def: 'Defensas', mid: 'Mediocampistas', fwd: 'Delanteros' };
  function usedNames(t, except) {
    const u = new Set(); XI_KEYS.forEach(k => xiLines(t)[k].forEach(x => { if (x !== except && x.name) u.add(x.name); }));
    t.subs.forEach(x => { if (x !== except && x.name) u.add(x.name); }); return u;
  }
  // Al elegir un jugador la página NO debe moverse: se guarda la posición y el foco vuelve al mismo puesto
  function keepPlace(n, slot, fn) {
    const y = window.scrollY, x = window.scrollX;
    fn();
    const back = () => { if (Math.abs(window.scrollY - y) > 1) window.scrollTo(x, y); };
    if (slot) { const el = document.querySelector(`#xi${n} [data-slot="${slot}"] select, #sb${n} [data-slot="${slot}"] select`); if (el) try { el.focus({ preventScroll: true }); } catch (e) {} }
    back(); requestAnimationFrame(back); setTimeout(back, 150);
  }
  function slotRow(n, getSlot, pref, onClear, slot) {
    const t = S['team' + n], x = getSlot(), used = usedNames(t, x), pl = plantel(n);
    const row = document.createElement('div'); row.className = 'xr' + (x.name ? '' : ' empty'); if (slot) row.dataset.slot = slot;
    const sel = document.createElement('select');
    const add = (v, txt, dis) => { const o = document.createElement('option'); o.value = v; o.textContent = txt; if (dis) o.disabled = true; sel.appendChild(o); };
    add('', pl.length ? '— Elegir jugador —' : '(carga el plantel)');
    const GROUP = { ARQUERO: 'Arqueros', DEFENSA: 'Defensas', MEDIOCAMPO: 'Mediocampistas', DELANTERO: 'Delanteros', '': 'Sin posición' };
    const groups = (pref ? [pref] : []).concat(POSITIONS.filter(x => x !== pref), ['']);
    groups.forEach(g => {
      const items = pl.map((p, i) => ({ p, i })).filter(({ p }) => (p.pos || '') === g && !used.has(p.name));
      if (!items.length) return;
      const og = document.createElement('optgroup'); og.label = GROUP[g] + (g && g === pref ? ' (este puesto)' : '');
      items.forEach(({ p, i }) => { const o = document.createElement('option'); o.value = String(i); o.textContent = (p.num ? p.num + ' · ' : '') + p.name + ' · ' + (g ? g.charAt(0) + g.slice(1).toLowerCase() : 'sin posición'); og.appendChild(o); });
      sel.appendChild(og);
    });
    if (x.name && !pl.some(p => p.name === x.name)) add('__cur', (x.num ? x.num + ' · ' : '') + x.name);
    const k = pl.findIndex(p => p.name === x.name); sel.value = k >= 0 ? String(k) : (x.name ? '__cur' : '');
    const a = document.createElement('input'); a.className = 'num'; a.type = 'text'; a.inputMode = 'numeric'; a.maxLength = 3; a.placeholder = 'N°'; a.value = x.num;
    const b = document.createElement('input'); b.className = 'nm'; b.type = 'text'; b.placeholder = 'Nombre'; b.value = x.name;
    const d = document.createElement('button'); d.className = 'warn'; d.textContent = '✕'; d.style.padding = '6px 10px'; d.title = 'Vaciar';
    sel.onchange = () => keepPlace(n, slot, () => { const p = plantel(n)[+sel.value]; const y = getSlot(); if (p) { y.num = p.num; y.name = p.name; } else if (sel.value === '') { y.num = ''; y.name = ''; } commit(); paintXI(n, true); });
    a.oninput = () => { const v = a.value.replace(/[^0-9]/g, '').slice(0, 3); a.value = v; getSlot().num = v; publish(); };
    b.oninput = () => { getSlot().name = b.value; publish(); };
    b.onchange = () => keepPlace(n, null, () => { const y = getSlot(); y.name = b.value.trim().toLocaleUpperCase('es-CL'); b.value = y.name; publish(); paintXI(n, true); });
    d.onclick = () => keepPlace(n, null, () => { onClear(); commit(); paintXI(n, true); });
    row.append(sel, a, b, d); return row;
  }
  function paintXI(n, force) {
    const t = S['team' + n], box = $('xi' + n), sb = $('sb' + n);
    if (!force && (box.contains(document.activeElement) || sb.contains(document.activeElement))) return;
    ensureXI(t); const L4 = xiLines(t);
    const fx = document.createDocumentFragment();   // se arma aparte y se reemplaza de una vez: la lista nunca queda vacía (la página no salta)
    XI_KEYS.forEach(k => {
      const h = document.createElement('div'); h.className = 'xh'; h.textContent = XI_TITLE[k] + ' (' + L4[k].length + ')'; fx.appendChild(h);
      L4[k].forEach((_, i) => fx.appendChild(slotRow(n, () => S['team' + n].xi[k][i], XI_POS[k], () => { S['team' + n].xi[k][i] = emptySlot(); }, k + i)));
    });
    box.replaceChildren(fx);
    const fs = document.createDocumentFragment();
    t.subs.forEach((_, i) => fs.appendChild(slotRow(n, () => S['team' + n].subs[i] || emptySlot(), '', () => { S['team' + n].subs.splice(i, 1); }, 'sb' + i)));
    sb.replaceChildren(fs);
  }
  document.querySelectorAll('[data-sbadd]').forEach(b => b.onclick = () => { const n = +b.dataset.sbadd; ensureXI(S['team' + n]).subs.push(emptySlot()); commit(); paintXI(n, true); });


  // ---- cuerpo técnico ----
  const CTK = 'CT§', XIK = 'XI§';   // prefijos en la biblioteca: cuerpo técnico / once y suplentes   // prefijo en la biblioteca para listas de cuerpo técnico
  // Cada equipo del holograma ocupa varias celdas (una por categoría): "hgCol(n)" las trata como un solo bloque
  function hgCol(n) {
    const cells = () => document.querySelectorAll(`[data-hg="${n}"]`);
    return { dataset: { hg: String(n) }, querySelector: q => { for (const c of cells()) { const e = c.querySelector(q); if (e) return e; } return null; }, contains: el => [...cells()].some(c => c.contains(el)) };
  }
  function paintStaff(n, col, force) {
    col = col || hgCol(n);
    const H = holoOf(n), ta = col.querySelector('.cttext'), SF = col.querySelector('.hgstaff');
    if (document.activeElement !== ta) ta.value = staffText(H.staff);
    const sel = col.querySelector('[data-ctlib]'), cur = sel.value, tn = S['team' + n].name;
    const names = Object.keys(LIB).filter(k => k.startsWith(CTK)).map(k => k.slice(CTK.length)).sort();
    sel.innerHTML = names.length ? names.map(() => '<option></option>').join('') : '<option value="">(sin listas guardadas)</option>';
    if (names.length) [...sel.options].forEach((o, k) => { o.value = names[k]; o.textContent = names[k]; });
    sel.value = names.includes(cur) ? cur : (names.includes(tn) ? tn : (names[0] || ''));
    if (!force && SF.contains(document.activeElement)) return;
    SF.innerHTML = '';
    H.staff.forEach((x0, i) => {
      const X = () => holoOf(n).staff[i] || x0, x = x0;
      const row = document.createElement('div'); row.className = 'gr';
      const a = document.createElement('select'); a.style.cssText = 'width:210px;flex:none';
      const opts = [''].concat(STAFF_ROLES); if (x.role && !opts.includes(x.role)) opts.push(x.role);
      opts.forEach(r => { const o = document.createElement('option'); o.value = r; o.textContent = r || '— Cargo —'; a.appendChild(o); });
      a.value = x.role || '';
      const b = inp(x.name, 'Nombre', 'flex:1'), d = document.createElement('button');
      d.className = 'warn'; d.textContent = '✕'; d.style.padding = '6px 10px';
      a.onchange = () => { X().role = a.value; ta.value = staffText(holoOf(n).staff); publish(); };
      b.oninput = () => { X().name = b.value; publish(); };
      b.onchange = () => { const x = X(); x.name = UP(b.value); b.value = x.name; ta.value = staffText(holoOf(n).staff); publish(); };
      d.onclick = () => { holoOf(n).staff.splice(i, 1); commit(); paintHolo(true); };
      row.append(a, b, d); SF.appendChild(row);
    });
  }
  [1, 2].map(hgCol).forEach(col => {
    const n = +col.dataset.hg, ta = col.querySelector('.cttext');
    ta.oninput = () => { holoOf(n).staff = parseStaff(ta.value); publish(); paintStaff(n, col, true); };
    ta.onchange = () => { ta.value = staffText(holoOf(n).staff); };
    col.querySelector('[data-ctsave]').onclick = e => {
      const H = holoOf(n), b = e.currentTarget;
      if (!H.staff.length) return toast('Primero pega o agrega el cuerpo técnico');
      LIB[CTK + S['team' + n].name] = staffText(H.staff); if (conn) conn.publishRosters(LIB); paint();
      b.textContent = '✔ Guardado'; setTimeout(() => b.textContent = '💾 Guardar', 1500);
    };
    col.querySelector('[data-ctload]').onclick = () => {
      const name = col.querySelector('[data-ctlib]').value;
      if (!LIB[CTK + name]) return toast('No hay listas de cuerpo técnico guardadas');
      holoOf(n).staff = parseStaff(LIB[CTK + name]); commit(); paintHolo(true);
    };
  });

  // ---- holograma ----
  const UP = x => (x || '').toLocaleUpperCase('es-CL');
  function holoOf(n) {
    const t = S['team' + n];
    t.holo = t.holo || {}; t.holo.path = t.holo.path || []; t.holo.scorers = t.holo.scorers || []; t.holo.staff = t.holo.staff || [];
    return t.holo;
  }
  function inp(val, ph, style, list) { const i = document.createElement('input'); i.type = 'text'; i.value = val ?? ''; i.placeholder = ph; if (style) i.style.cssText = style; if (list) i.setAttribute('list', list); return i; }
  // Orden de las filas del holograma (también ordena las categorías del panel en el mismo orden)
  function paintHoloRows() {
    const rows = holoRows(S), box = $('hgRowsCfg'), cats = $('hgCats'); if (!box) return;
    const key = JSON.stringify(rows);
    if (box.dataset.k !== key) {
      box.dataset.k = key;
      box.innerHTML = rows.map((r, i) => `<div class="hr${r.on ? '' : ' off'}" data-k="${r.k}"><b>${i + 1}</b><span>${HOLO_ROWS.find(h => h[0] === r.k)[1]}</span>
        <label title="Mostrar esta fila en pantalla"><input type="checkbox" data-hron="${r.k}" ${r.on ? 'checked' : ''}>visible</label>
        <button data-hrmv="${r.k},-1" ${i ? '' : 'disabled'} title="Subir">↑</button><button data-hrmv="${r.k},1" ${i < rows.length - 1 ? '' : 'disabled'} title="Bajar">↓</button></div>`).join('');
      rows.forEach(r => { const c = cats.querySelector(`[data-hgrow="${r.k}"]`); if (c) { cats.appendChild(c); c.classList.toggle('off', !r.on); } });
    }
  }
  $('hgRowsCfg').addEventListener('click', e => {
    const b = e.target.closest('[data-hrmv]'); if (!b) return;
    const [k, d] = b.dataset.hrmv.split(','), rows = holoRows(S), i = rows.findIndex(r => r.k === k), j = i + +d;
    if (i < 0 || j < 0 || j >= rows.length) return;
    [rows[i], rows[j]] = [rows[j], rows[i]]; S.holoRows = rows; commit();
  });
  $('hgRowsCfg').addEventListener('change', e => {
    const k = e.target.dataset.hron; if (!k) return;
    const rows = holoRows(S); rows.find(r => r.k === k).on = e.target.checked;
    if (!rows.some(r => r.on)) { e.target.checked = true; return toast('Debe quedar al menos una fila visible'); }
    S.holoRows = rows; commit();
  });
  function paintHolo(force) {
    paintHoloRows();
    [1, 2].map(hgCol).forEach(col => {
      const n = +col.dataset.hg, H = holoOf(n);
      col.querySelector('.hgname').textContent = S['team' + n].name;
      if (!force && col.contains(document.activeElement)) return;   // no redibujar mientras se escribe
      const P = col.querySelector('.hgpath'); P.innerHTML = '';
      H.path.forEach((r0, i) => {
        const R = () => holoOf(n).path[i] || r0, r = r0;
        const row = document.createElement('div'); row.className = 'gr';
        const f = [inp(r.round, 'Ronda', 'width:110px;flex:none'), inp(r.rival, 'Rival', 'flex:1'), inp(r.gf, 'GF', 'width:50px;flex:none'), inp(r.gc, 'GC', 'width:50px;flex:none'), inp(r.pen, 'ej. 4-3', 'width:70px;flex:none')];
        ['round', 'rival', 'gf', 'gc', 'pen'].forEach((k, j) => {
          f[j].oninput = () => { const r = R(); r[k] = (k === 'gf' || k === 'gc') ? f[j].value.replace(/[^0-9]/g, '') : f[j].value; if (f[j].value !== r[k]) f[j].value = r[k]; publish(); };
          if (k === 'round' || k === 'rival') f[j].onchange = () => { const r = R(); r[k] = UP(f[j].value); f[j].value = r[k]; publish(); };
          row.appendChild(f[j]);
        });
        const d = document.createElement('button'); d.className = 'warn'; d.textContent = '✕'; d.style.padding = '6px 10px'; d.title = 'Quitar esta ronda';
        d.disabled = H.path.length <= 1;
        d.onclick = () => { holoOf(n).path.splice(i, 1); commit(); paintHolo(true); };
        row.appendChild(d);
        P.appendChild(row);
      });
      col.querySelector('[data-hgadd="path"]').disabled = H.path.length >= 7;
      const SC = col.querySelector('.hgscorers'); SC.innerHTML = '';
      H.scorers.forEach((x0, i) => {
        const X = () => holoOf(n).scorers[i] || x0, x = x0;
        const row = document.createElement('div'); row.className = 'gr';
        const a = inp(x.name, 'Jugador', 'flex:1', 'dl' + n), b = inp(x.goals, 'Goles', 'width:70px;flex:none'), d = document.createElement('button');
        d.className = 'warn'; d.textContent = '✕'; d.style.padding = '6px 10px';
        a.oninput = () => { X().name = a.value; publish(); }; a.onchange = () => { const x = X(); x.name = UP(a.value).replace(/^\s*\d{1,3}\s*[-.)·:]?\s+/, ''); a.value = x.name; publish(); };
        b.oninput = () => { const x = X(); x.goals = b.value.replace(/[^0-9]/g, ''); b.value = x.goals; publish(); };
        d.onclick = () => { holoOf(n).scorers.splice(i, 1); commit(); paintHolo(true); };
        row.append(a, b, d); SC.appendChild(row);
      });
      col.querySelector('[data-hgadd="scorers"]').disabled = H.scorers.length >= 5;
      paintStaff(n, col);
    });
  }
  document.querySelectorAll('[data-hgadd]').forEach(b => b.onclick = () => {
    const n = +b.closest('[data-hg]').dataset.hg, H = holoOf(n), k = b.dataset.hgadd;
    if (k === 'scorers') { if (H.scorers.length < 5) H.scorers.push({ name: '', goals: '' }); }
    else if (k === 'path') { if (H.path.length < 7) H.path.push({ round: '', rival: '', gf: '', gc: '', pen: '' }); }
    else H.staff.push({ role: '', name: '' });
    commit(); paintHolo(true);
    const box = b.previousElementSibling, last = box.lastElementChild; if (last) last.querySelector('input').focus();
  });
  $('hpOn').onclick = () => { S.holoPlayer = true; commit(); };
  $('hpOff').onclick = () => { S.holoPlayer = false; commit(); };
  $('hgGlass').onclick = () => { S.holoStyle = 'glass'; commit(); };
  $('hgSolid').onclick = () => { S.holoStyle = 'solid'; commit(); };
  document.querySelectorAll('[data-bsize]').forEach(b => b.onclick = () => { S.bugSize = b.dataset.bsize; commit(); });
  document.querySelectorAll('[data-bshape]').forEach(b => b.onclick = () => { S.bugShape = b.dataset.bshape; commit(); });
  document.querySelectorAll('[data-pstyle]').forEach(b => b.onclick = () => { S.pensStyle = b.dataset.pstyle; commit(); });
  $('liteTg').onclick = () => { S.lite = !S.lite; commit(); };
  // Campeón con doble confirmación: el primer toque solo "arma" el botón; hay que tocar de nuevo (después de medio
  // segundo y antes de 4 s) para que salga al aire. Así un toque accidental o un doble clic rápido no lo activa.
  // Ocultarlo es inmediato.
  let CH_ARM = null;   // { n, at }
  function champClick(n) {
    if (S.show.champ === n) { CH_ARM = null; S.show.champ = 0; commit(); return; }
    const t = Date.now();
    if (CH_ARM && CH_ARM.n === n && t - CH_ARM.at >= 500 && t - CH_ARM.at <= 4000) { CH_ARM = null; S.show.champ = n; commit(); return; }
    if (CH_ARM && CH_ARM.n === n && t - CH_ARM.at < 500) return;   // doble clic muy rápido: no cuenta como confirmación
    CH_ARM = { n, at: t }; paint();
    setTimeout(() => { if (CH_ARM && CH_ARM.at === t) { CH_ARM = null; paint(); } }, 4000);
  }
  [1, 2].forEach(n => $('tCh' + n).onclick = () => champClick(n));   // los de "Mostrar en pantalla" usan la pre-visualización
  $('fansTg').onclick = () => { S.lineupFans = S.lineupFans === false; commit(); };
  document.querySelectorAll('[data-kit]').forEach(x => x.onchange = () => { S['team' + x.dataset.kit].kit = x.value; commit(); });
  document.querySelectorAll('[data-lumode]').forEach(b => b.onclick = () => { S.lineupMode = b.dataset.lumode; commit(); });
  document.querySelectorAll('[data-form]').forEach(b => b.onclick = () => { const [n, f] = b.dataset.form.split(','); setFormation(S['team' + n], f); commit(); paintXI(+n, true); });
  document.querySelectorAll('[data-hgpos]').forEach(b => b.onclick = () => { S.holoPos = b.dataset.hgpos; commit(); });

  // ---- respaldo ----
  const LKEY = () => 'pva2_bk_' + room;
  let saveT;
  function saveLocal() {
    clearTimeout(saveT);
    saveT = setTimeout(saveLocalNow, 400);
  }
  function saveLocalNow() { clearTimeout(saveT); try { localStorage.setItem(LKEY(), JSON.stringify(makeBackup())); } catch (e) {} }
  // al refrescar, cerrar o cambiar de pestaña: se envía y se guarda todo al instante
  function flushAll() {
    if (pubTimer) { clearTimeout(pubTimer); pubTimer = 0; if (conn) conn.publishState(S); }
    if (tdPubT) { tdPublish(true); tdPubT = 0; }
    saveLocalNow(); saveSY();
  }
  addEventListener('pagehide', flushAll);
  addEventListener('beforeunload', flushAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushAll(); });
  function loadLocal() { try { return JSON.parse(localStorage.getItem(LKEY())); } catch (e) { return null; } }
  function makeBackup() {
    return { app: 'overlay-futbol', version: STATE_VERSION, savedAt: Date.now(), room, state: S, logos: L, rosters: LIB, tanda: TT };
  }
  function applyBackup(data, mergeLib) {
    const st = withDefaults(JSON.parse(JSON.stringify(data.state)));
    // el cronómetro se restaura detenido en el tiempo que marcaba al respaldar
    if (st.clock.running) st.clock = { running: false, startedAt: 0, baseMs: st.clock.baseMs + Math.max(0, (data.savedAt || Date.now()) - st.clock.startedAt) };
    // no repetir animaciones de gol / tarjeta al restaurar
    st.goal = S.goal; st.cardEv = S.cardEv;
    S = st;
    L = Object.assign({}, DEFAULT_LOGOS, data.logos || {});
    LIB = mergeLib ? Object.assign({}, LIB, data.rosters || {}) : Object.assign({}, data.rosters || {}, LIB);
    if (data.tanda) TT = TND_useProf(TND_fix(JSON.parse(JSON.stringify(data.tanda))), tdProf);
    if (conn) { conn.publishState(S); conn.publishLogos(L); conn.publishRosters(LIB); if (TT) conn.publishTanda(TT); }
    saveLocal(); paint(); tdPaintAll();
  }
  $('bkDown').onclick = () => {
    const d = new Date(), pad = n => String(n).padStart(2, '0');
    const name = `respaldo-marcador-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}.json`;
    const blob = new Blob([JSON.stringify(makeBackup(), null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    toast('Respaldo descargado: ' + name, true);
  };
  let pendingBk = null;
  $('bkFile').onchange = () => {
    const f = $('bkFile').files[0]; pendingBk = null; $('bkRestore').disabled = true;
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const data = JSON.parse(rd.result);
        if (data.app !== 'overlay-futbol' || !data.state) throw new Error('formato');
        pendingBk = data; $('bkRestore').disabled = false;
        const when = data.savedAt ? new Date(data.savedAt).toLocaleString('es-CL') : 'fecha desconocida';
        const st = withDefaults(data.state);
        $('bkInfo').textContent = `Respaldo del ${when}: ${st.team1.name} ${st.team1.score} - ${st.team2.score} ${st.team2.name}. Presiona "Restaurar respaldo" para aplicarlo.`;
      } catch (e) { toast('Ese archivo no es un respaldo válido del marcador'); }
    };
    rd.readAsText(f);
  };
  $('bkRestore').onclick = e => confirmClick(e.currentTarget, () => {
    if (!pendingBk) return;
    applyBackup(pendingBk, true);
    pendingBk = null; $('bkRestore').disabled = true; $('bkFile').value = '';
    toast('Respaldo restaurado', true);
  });

  // ---- penales ----
  function penSlots() { const P = S.pens; return Math.max(P.slots || 5, P.t1.length, P.t2.length); }
  function fitSlots() { const P = S.pens; P.slots = Math.max(P.slots || 5, P.t1.length, P.t2.length); }
  document.querySelectorAll('[data-pen]').forEach(b => b.onclick = () => {
    const [n, v] = b.dataset.pen.split(','); const arr = S.pens['t' + n];
    arr.push(v); fitSlots(); commit();
  });
  document.querySelectorAll('[data-undo]').forEach(b => b.onclick = () => { S.pens['t' + b.dataset.undo].pop(); commit(); });
  document.addEventListener('click', e => {
    const d = e.target.closest('[data-dot]'); if (!d) return;
    const [n, i] = d.dataset.dot.split(',').map(Number); const arr = S.pens['t' + n];
    if (i > arr.length) return toast('Marca primero los lanzamientos anteriores');
    if (i === arr.length) arr.push('g');
    else if (arr[i] === 'g') arr[i] = 'm';
    else if (i === arr.length - 1) arr.pop();
    else arr[i] = 'g';
    fitSlots(); commit();
  });
  $('penSlot').onclick = () => { S.pens.slots = penSlots() + 1; commit(); };
  $('penReset').onclick = e => confirmClick(e.currentTarget, () => { S.pens = { t1: [], t2: [], slots: 5 }; commit(); });
  $('penShow').onclick = () => { S.show.pens = !S.show.pens; commit(); };
  document.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { S.added = Number(b.dataset.add); commit(); });
  $('addBtn').onclick = () => {
    const v = parseInt($('addIn').value, 10);
    if (!(v >= 0 && v <= 30)) return toast('Escribe los minutos agregados (0 a 30)');
    S.added = v; $('addIn').value = ''; commit();
  };
  $('addOff').onclick = () => { S.added = 0; commit(); };

  // ---- cronómetro ----
  const now = () => Date.now() - clockSkew;
  function startStop() {
    const c = S.clock;
    if (c.running) { c.baseMs = clockMs(c); c.running = false; } else { c.startedAt = now(); c.running = true; }
    commit();
  }
  $('startStop').onclick = startStop;
  $('resetClk').onclick = e => confirmClick(e.currentTarget, () => { S.clock = { running: false, startedAt: 0, baseMs: 0 }; commit(); });
  document.querySelectorAll('[data-adj]').forEach(b => b.onclick = () => {
    const c = S.clock; c.baseMs = Math.max(0, clockMs(c) + Number(b.dataset.adj) * 1000); c.startedAt = now(); commit();
  });
  $('setBtn').onclick = () => {
    const m = $('setTime').value.trim().match(/^(\d{1,3})(?::(\d{1,2}))?$/);
    if (!m) return toast('Escribe el tiempo como mm:ss, por ejemplo 40:00');
    S.clock.baseMs = (Number(m[1]) * 60 + Number(m[2] || 0)) * 1000; S.clock.startedAt = now(); $('setTime').value = ''; commit();
  };
  document.querySelectorAll('[data-per]').forEach(b => b.onclick = () => { S.period = b.dataset.per; commit(); });
  $('period').oninput = e => { S.period = e.target.value; publish(); };
  document.addEventListener('keydown', e => {
    if (e.code === 'Space' && !['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(document.activeElement.tagName)) { e.preventDefault(); startStop(); }
  });
  setInterval(() => { $('clk').textContent = fmtClock(clockMs(S.clock)); paintClockSummary(); }, 200);

  // ---- textos, logos, colores ----
  document.querySelectorAll('[data-f]').forEach(i => i.oninput = () => { set(S, i.dataset.f, i.value); paint(); publish(); });
  document.querySelectorAll('[data-c]').forEach(i => i.oninput = () => { S.colors[i.dataset.c] = i.value; publish(); paintPalettes(); });
  document.querySelectorAll('[data-logo]').forEach(sel => sel.onchange = () => { if (sel.value !== '__custom') { L[lkey(sel.dataset.logo)] = sel.value; commitLogos(); } });
  function lkey(k) { return k === 'team1' ? logoKey(S, 1) : k === 'team2' ? logoKey(S, 2) : k; }
  document.querySelectorAll('[data-up]').forEach(inp => inp.onchange = () => {
    const f = inp.files[0]; if (!f) return;
    if (inp.dataset.up === 'league') { lgUpload(f); inp.value = ''; return; }
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 300 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      L[lkey(inp.dataset.up)] = cv.toDataURL('image/png'); commitLogos(); inp.value = '';
    };
    img.src = URL.createObjectURL(f);
  });
  $('swap').onclick = () => {
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    S.team1.logo = logoKey(S, 1); S.team2.logo = logoKey(S, 2);   // cada equipo se lleva su logo
    [S.team1, S.team2] = [S.team2, S.team1]; [S.pens.t1, S.pens.t2] = [S.pens.t2, S.pens.t1];
    commit();   // un solo mensaje: nombre y logo no pueden quedar desfasados
  };
  $('resetAll').onclick = e => confirmClick(e.currentTarget, () => {   // los logos subidos y las paletas propias se conservan
    const lib = L.lib, pals = S.palettes; S = withDefaults(); if (pals) S.palettes = pals; L = Object.assign({}, DEFAULT_LOGOS); if (lib) L.lib = lib; commit(); commitLogos();
  });

  // ---- logos del torneo: galería (hasta 15 propios + los de fábrica); borde verde = el que está en pantalla ----
  const LG_MAX = 15;
  const lgLib = () => Array.isArray(L.lib) ? L.lib : (L.lib = []);
  function lgUpload(f) {
    if (lgLib().length >= LG_MAX) return toast('Ya tienes 15 logos: borra uno para subir otro');
    const img = new Image();
    img.onload = () => {   // 240 px en WebP (liviano para los servidores; mantiene la transparencia)
      const k = Math.min(1, 240 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      let u = cv.toDataURL('image/webp', .9); if (!u.startsWith('data:image/webp')) u = cv.toDataURL('image/png');
      lgLib().push({ id: 'lg' + Date.now().toString(36), n: (f.name || 'Logo').replace(/\.[^.]+$/, '').slice(0, 30), src: u });
      L.league = u; commitLogos(); URL.revokeObjectURL(img.src);
    };
    img.onerror = () => toast('No se pudo leer esa imagen');
    img.src = URL.createObjectURL(f);
  }
  function paintLogoGal() {
    const g = $('lgGal'); if (!g) return;
    const lib = lgLib(), cur = L.league || '', items = PRESETS.map(([n, p]) => ({ n, src: p, pre: true })).concat(lib);
    if (cur && !items.some(x => x.src === cur)) items.unshift({ n: 'Logo actual', src: cur, cur: true });
    const key = items.map(x => (x.id || x.n) + (x.src === cur ? '*' : '') + x.src.length).join('|') + lib.length;
    if (g.dataset.k === key) return; g.dataset.k = key;
    g.innerHTML = items.map((x, i) => `<div class="lg${x.src === cur ? ' on' : ''}" data-lgi="${i}" title="${TND_esc(x.n)}"><img alt="" src="${TND_esc(x.src)}">${x.pre ? `<small>${TND_esc(x.n)}</small>` : `<button class="x" data-lgdel="${i}" title="Quitar">✕</button>`}</div>`).join('')
      + `<label class="lg lgadd${lib.length >= LG_MAX ? ' dis' : ''}"><b>＋</b>Subir logo<input type="file" accept="image/*" data-up="league" ${lib.length >= LG_MAX ? 'disabled' : ''}></label>`;
    g._items = items;
    $('lgCnt').textContent = `${lib.length} / ${LG_MAX} propios`;
    const up = g.querySelector('[data-up="league"]'); up.onchange = () => { const f = up.files[0]; if (f) lgUpload(f); up.value = ''; };
  }
  $('lgGal').addEventListener('click', e => {
    const g = $('lgGal'), d = e.target.closest('[data-lgdel]');
    if (d) {
      e.stopPropagation(); const x = g._items[+d.dataset.lgdel]; if (!x) return;
      return confirmClick(d, () => {
        if (x.id) L.lib = lgLib().filter(y => y.id !== x.id);
        if (L.league === x.src) L.league = DEFAULT_LOGOS.league;
        commitLogos();
      });
    }
    const t = e.target.closest('[data-lgi]'); if (!t) return;
    const x = g._items[+t.dataset.lgi]; if (x && L.league !== x.src) { L.league = x.src; commitLogos(); }
  });

  // ---- paletas de colores: ARFA (la original) + 20 más + las que guarde el usuario ----
  const PALETTES = [
    ['ARFA', '#0E4F22', '#082812', '#F9DF19'], ['Azul real y oro', '#1B3F93', '#0B1D4A', '#F2C230'], ['Rojo fuego', '#B3141C', '#5E0A0E', '#FFD23F'],
    ['Noche neón', '#1A1446', '#0A0722', '#00F0FF'], ['Morado imperial', '#4B1D8F', '#22093F', '#FFB627'], ['Esmeralda', '#00875A', '#003D29', '#FFFFFF'],
    ['Atardecer', '#D9480F', '#6B1F05', '#FFE066'], ['Caribe', '#00838F', '#003840', '#FFD166'], ['Grafito y lima', '#2B2F36', '#121417', '#B6FF3B'],
    ['Vino y dorado', '#7A1230', '#3A0716', '#F4C95D'], ['Celeste cielo', '#1E88E5', '#0D3C70', '#FFE14D'], ['Bosque y naranja', '#1F5130', '#0C2414', '#FF8C2B'],
    ['Negro y oro', '#1C1C1C', '#0A0A0A', '#D4AF37'], ['Fucsia eléctrico', '#C2185B', '#5C0A2B', '#00E5FF'], ['Océano', '#0B3C5D', '#041C2C', '#3DDCFF'],
    ['Chile', '#D52B1E', '#0039A6', '#FFFFFF'], ['Verde lima', '#2E7D32', '#123617', '#E6FF00'], ['Púrpura y turquesa', '#5B2C83', '#2A1240', '#2DE1C2'],
    ['Acero y rojo', '#37474F', '#1A2327', '#FF3D3D'], ['Café y crema', '#6D4C41', '#3E2723', '#FFCC80'], ['Cobalto y naranja', '#0047AB', '#001F4D', '#FF8F1F']
  ].map(([n, main, dark, accent]) => ({ n, main, dark, accent, pre: true }));
  const palAll = () => PALETTES.concat((S.palettes || []).map(p => Object.assign({}, p, { pre: false })));
  const sameCol = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
  const palIsCur = p => sameCol(p.main, S.colors.main) && sameCol(p.dark, S.colors.dark) && sameCol(p.accent, S.colors.accent);
  function applyPalette(p) {
    const old = Object.assign({}, S.colors), map = {};
    const put = (o, n) => { if (o) map[String(o).toLowerCase()] = n; };
    put(old.main, p.main); put(old.dark, p.dark); put(old.accent, p.accent);
    S.colors = { main: p.main, dark: p.dark, accent: p.accent }; S.palette = p.n;
    if (TT) {   // la tanda también cambia: sus colores generales y los colores de bloque que seguían la paleta anterior
      put(TT.g.main, p.main); put(TT.g.dark, p.dark); put(TT.g.acc, p.accent);
      TT.g.main = p.main; TT.g.dark = p.dark; TT.g.acc = p.accent;
      const fix = b => { for (const f of (TND_TYPES[b.type] || { f: [] }).f) if (f[2] === 'color' && b[f[0]] && map[String(b[f[0]]).toLowerCase()]) b[f[0]] = map[String(b[f[0]]).toLowerCase()]; };
      for (const k in TT.profiles) (TT.profiles[k].blocks || []).forEach(fix);
      (TT.blocks || []).forEach(fix);
      tdPublish();
    }
    commit();
  }
  function paintPalettes() {
    const g = $('palGrid'); if (!g) return;
    const all = palAll(), key = JSON.stringify([all, S.colors]);
    if (g.dataset.k === key) return; g.dataset.k = key;
    g.innerHTML = all.map((p, i) => `<button class="pal${palIsCur(p) ? ' on' : ''}" data-pal="${i}" title="Usar la paleta ${TND_esc(p.n)}"><div class="sw"><i style="background:${p.main}"></i><i style="background:${p.dark}"></i><i style="background:${p.accent}"></i></div>${TND_esc(p.n)}${p.pre ? '' : '<small>propia</small>'}${p.pre ? '' : `<span class="x" data-paldel="${i}" role="button" title="Borrar paleta">✕</span>`}</button>`).join('');
    g._all = all;
    const cur = all.find(palIsCur); const sm = $('sum-colores'); if (sm) sm.textContent = cur ? 'Paleta: ' + cur.n : 'Colores personalizados';
  }
  $('palGrid').addEventListener('click', e => {
    const g = $('palGrid'), d = e.target.closest('[data-paldel]');
    if (d) { e.stopPropagation(); const p = g._all[+d.dataset.paldel]; S.palettes = (S.palettes || []).filter(x => x.n !== p.n); commit(); return; }
    const b = e.target.closest('[data-pal]'); if (!b) return;
    const p = g._all[+b.dataset.pal]; if (p && !palIsCur(p)) applyPalette(p);
  });
  $('palSave').onclick = () => {
    let n = $('palName').value.trim().toLocaleUpperCase('es-CL').slice(0, 24);
    if (!n) { $('palName').focus(); return toast('Escribe un nombre para la paleta'); }
    if (PALETTES.some(p => p.n.toLocaleUpperCase('es-CL') === n)) n += ' (PROPIA)';
    const pals = (S.palettes || []).filter(p => p.n !== n);
    if (pals.length >= 20) return toast('Puedes guardar hasta 20 paletas propias');
    pals.push({ n, main: S.colors.main, dark: S.colors.dark, accent: S.colors.accent }); S.palettes = pals; S.palette = n;
    $('palName').value = ''; commit(); toast('Paleta guardada: ' + n, true);
  };
  paintLogoGal(); paintPalettes();

  // ======================= MÚSICA DE FONDO =======================
  // El panel solo guarda en el estado qué suena y desde cuándo; el overlay de OBS reproduce.
  const muM = () => { if (!S.music) S.music = MUS_DEF(); return S.music; };
  var MST = {};   // último informe de cada overlay de OBS conectado (var: el panel puede pintarse antes de llegar aquí)
  var MUP = {}, MUSHIFT = {}, MUORD = '', muOffAt = 0, muPrevTl = 1;   // hora en que se presionó cada orden · corrimientos ya aplicados · última confirmación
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
  $('muVol').oninput = () => { muM().vol = $('muVol').value / 100; $('muVolV').textContent = $('muVol').value + '%'; publish(); muEngApply(); };
  $('muNp').onchange = () => { muM().np = $('muNp').checked; commit(); };
  $('muModes').onclick = e => { const b = e.target.closest('[data-mumode]'); if (b) muMode(b.dataset.mumode); };
  $('muTrks').onclick = e => {
    const st = e.target.closest('[data-mustar]');
    if (st) { const m = muM(), t = musTrack(st.dataset.mustar); m.ptrack = Object.assign({ ini: 'ini1', ent: 'ent1', fin: 'fin1' }, m.ptrack || {}, { [t.prof]: t.id }); commit(); return; }
    const b = e.target.closest('[data-mut]'); if (b) muPick(b.dataset.mut);
  };
  $('muAuto').onchange = () => { muM().auto = $('muAuto').checked; commit(); };
  $('muFade').onclick = e => { const b = e.target.closest('[data-mufade]'); if (b) { muM().fade = +b.dataset.mufade; commit(); } };
  // Copia local de la música en este panel, en silencio: alimenta el medidor y permite "Escuchar aquí".
  // Sigue el mismo estado que el overlay de OBS, así que mide exactamente lo que suena allá.
  const MUE = MusicEngine({ muted: !UI.muMon, now: () => now() });
  window.MUE = MUE;
  function muEngApply() { try { MUE.apply(muM(), now()); } catch (e) { console.error('música:', e); } }
  $('muMon').onchange = () => { UI.muMon = $('muMon').checked; saveUI(); MUE.setMuted(!UI.muMon); };
  // ---- medidor de nivel estilo mezclador de OBS ----
  const MTR = { lvl: [-Infinity, -Infinity], hold: [-Infinity, -Infinity], holdAt: [0, 0], last: performance.now() };
  const M_MIN = -60, OBS_COL = { bgG: '#267f26', bgY: '#7f7f26', bgR: '#7f2626', fgG: '#4cff4c', fgY: '#ffff4c', fgR: '#ff4c4c' };
  function muMeterDraw() {
    const cv = $('muCv'); if (!cv || !cv.offsetWidth) return;
    const dpr = window.devicePixelRatio || 1, W = cv.offsetWidth, H = 44;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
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
      [[0, xY, OBS_COL.bgG, OBS_COL.fgG], [xY, xR, OBS_COL.bgY, OBS_COL.fgY], [xR, W, OBS_COL.bgR, OBS_COL.fgR]].forEach(([a, b, bg, fg]) => {
        g.fillStyle = bg; g.fillRect(a, y, b - a, barH);
        if (lx > a) { g.fillStyle = fg; g.fillRect(a, y, Math.min(lx, b) - a, barH); }
      });
      if (MTR.hold[c] > M_MIN) { const hx = x(MTR.hold[c]); g.fillStyle = MTR.hold[c] >= -9 ? OBS_COL.fgR : MTR.hold[c] >= -20 ? OBS_COL.fgY : OBS_COL.fgG; g.fillRect(Math.max(0, hx - 2), y, 2, barH); }
    }
    // escala en dB como en OBS: 0, -5, -10 … -60
    g.fillStyle = '#8fa1ad'; g.font = '10px Poppins, Arial'; g.textBaseline = 'top';
    for (let d = 0; d >= M_MIN; d -= 5) {
      const px = x(d); g.fillRect(Math.round(px) - (d === 0 ? 1 : 0), 26, 1, 4);
      const tx = String(d); const w = g.measureText(tx).width; g.fillText(tx, Math.max(0, Math.min(W - w, px - w / 2)), 31);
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
    document.querySelectorAll('#muModes [data-mumode]').forEach(b => b.classList.toggle('on', b.dataset.mumode === m.mode));
    if (document.activeElement !== $('muVol')) { const v = Math.round((m.vol ?? 0.8) * 100); if (+$('muVol').value !== v) $('muVol').value = v; $('muVolV').textContent = v + '%'; }
    $('muNp').checked = m.np !== false; $('muMon').checked = !!UI.muMon;
    $('muAuto').checked = m.auto !== false; $('muAutoRow').style.opacity = m.auto !== false ? 1 : .45;
    document.querySelectorAll('#muFade [data-mufade]').forEach(b => b.classList.toggle('on', +b.dataset.mufade === (+m.fade || 4)));
    muEngApply();
    const t = P.t, a = t.ls / t.dur * 100, b = t.le / t.dur * 100;
    $('muLp').style.cssText = m.mode === 'loop' ? `left:${a}%;width:${b - a}%` : 'display:none';
    $('muA').style.left = a + '%'; $('muB').style.left = b + '%';
    $('muA').querySelector('b').textContent = musFmt(t.ls); $('muB').querySelector('b').textContent = musFmt(t.le);
    $('muA').title = 'Inicio del loop · ' + musFmt(t.ls); $('muB').title = 'Final del loop · ' + musFmt(t.le) + ' (vuelve a ' + musFmt(t.ls) + ')';
    $('muMarks').classList.toggle('off', m.mode !== 'loop');
    $('muInfo').textContent = m.mode === 'loop' ? '🔁 loop' : '🏁 completo'; $('muEnd').textContent = musFmt(t.dur);
    muPaintProg();
    const sum = on ? '🔊 ' + t.name + ' · ' + (m.mode === 'loop' ? 'loop' : 'completo') + (m.duck ? ' · bajada para hablar' : '') : 'En silencio · ' + t.name;
    const se = $('sum-musica'); if (se && se.textContent !== sum) se.textContent = sum;
    const tb = document.querySelector('.tabs [data-tab="musica"]'); if (tb) tb.classList.toggle('air', on);
    muPaintSt();
  }
  function muPaintProg() {
    const m = muM(), P = musPos(m, now()), on = m.on && !P.ended, p = on ? P.p : 0;
    $('muProg').querySelector('i').style.width = (p / P.t.dur * 100) + '%';
    const v = musFmt(p); if ($('muNow').textContent !== v) $('muNow').textContent = v;
  }
  // ======================= CONEXIÓN CON OBS: indicador, confirmaciones y reenvío =======================
  var CXLAT = [], CXLATK = {};   // últimos 20 retardos de ida (ms) de los avisos a OBS
  var CXACK = { s: {}, at: 0 };   // lo último que OBS confirmó haber aplicado (por tipo de dato) y cuándo
  const CX_T0 = Date.now();   // solo se esperan confirmaciones de cambios hechos desde que se abrió este panel
  function cxOnAck(a, from) {
    if (!a) return;
    for (const k in a) CXACK.s[k] = Math.max(CXACK.s[k] || 0, a[k] || 0);
    // retardo de ida = (ida y vuelta − 120 ms que OBS agrupa confirmaciones) ÷ 2. Solo con el reloj de este panel.
    for (const k in a) {
      const t0 = SY[k] && SY[k].t;
      if (t0 && t0 >= CX_T0 && a[k] === t0 && !CXLATK[k + t0]) { CXLATK[k + t0] = 1; CXLAT.push(Math.max(0, Math.round((Date.now() - t0 - 120) / 2))); }
    }
    if (CXLAT.length > 20) CXLAT.splice(0, CXLAT.length - 20);
    CXACK.at = Date.now(); cxPaint();
  }
  function cxState() {
    const all = Object.values(MST || {}), last = all.length ? Math.max(...all.map(x => x.at)) : 0, age = last ? (Date.now() - last) / 1000 : Infinity;
    const obs = !isFinite(age) ? 'none' : age < 6 ? 'on' : age < 10 ? 'slow' : 'off';
    // cambios propios que OBS aún no confirma
    let wait = 0;
    for (const k of SYNC_KEYS) { const t = SY[k] && SY[k].t; if (t && t >= CX_T0 && !((CXACK.s[k] || 0) >= t)) wait = Math.max(wait, (Date.now() - t) / 1000); }
    return { obs, age, wait, br: conn ? conn.brokers() : [] };
  }
  function cxPaint() {
    const c = cxState(), btn = $('obsSt'); if (!btn) return;
    const brOk = c.br.filter(b => b.connected).length, dots = c.br.map(b => b.connected ? '●' : '○').join('');
    let txt, cls;
    if (c.obs === 'none') { txt = '⚪ OBS sin datos'; cls = ''; }
    else if (c.obs === 'off') { txt = '🔴 OBS desconectado'; cls = 'e'; }
    else if (c.wait > 3) { txt = `⚠ OBS no confirma (${Math.round(c.wait)} s)`; cls = 'e'; }
    else if (c.wait > 0) { txt = '⏳ OBS aplicando…'; cls = 'w'; }
    else { txt = c.obs === 'slow' ? '🟡 OBS lento' : '🟢 OBS al día'; cls = c.obs === 'slow' ? 'w' : 'ok'; }
    txt += ' ' + dots;
    if (btn.textContent !== txt) btn.textContent = txt;
    btn.className = 'obs ' + cls;
    btn.title = `Overlay de OBS: ${c.obs === 'on' ? 'en línea' : c.obs === 'off' ? 'sin conexión' : c.obs === 'slow' ? 'responde lento' : 'sin datos'} · servidores conectados: ${brOk} de ${c.br.length} (clic para ver detalles)`;
    // detalle en Sistema → Conexión con OBS
    const brt = c.br.map((b, i) => `${b.connected ? '🟢' : '🔴'} Servidor ${i + 1} (${b.name})${b.connected && b.rtt >= 0 ? ' · ' + b.rtt + ' ms' : b.connected ? '' : ' · caído'}`).join('   ') + (brOk >= 1 && brOk < c.br.length ? '   → respaldo activo' : '');
    if ($('cxBr').textContent !== brt) $('cxBr').textContent = brt;
    const obsT = c.obs === 'none' ? '⚪ Sin datos todavía (ábrelo en OBS)' : c.obs === 'off' ? `🔴 Sin conexión desde hace ${Math.round(c.age)} s` : c.obs === 'slow' ? `🟡 Sin noticias hace ${Math.round(c.age)} s` : '🟢 En línea';
    if ($('cxObs').textContent !== obsT) $('cxObs').textContent = obsT;
    const ackT = c.wait > 3 ? `⚠ OBS no ha confirmado el último cambio (hace ${Math.round(c.wait)} s). Prueba "Reenviar todo a OBS".` : c.wait > 0 ? '⏳ Enviado, esperando confirmación de OBS…' : CXACK.at ? `✔ OBS al día · última confirmación hace ${Math.max(0, Math.round((Date.now() - CXACK.at) / 1000))} s` : '—';
    if ($('cxAck').textContent !== ackT) $('cxAck').textContent = ackT;
    $('cxAck').className = c.wait > 3 ? 'e' : '';
    const se = $('sum-conexion'), sm = txt; if (se && se.textContent !== sm) se.textContent = sm;
    cxPaintMed();
  }
  // ---- medidor: retardo, música/videos listos en OBS, cortes y disco ----
  const cxMs = v => v >= 1000 ? (v / 1000).toFixed(1).replace('.', ',') + ' s' : v + ' ms';
  const cxDot = v => v < 500 ? '🟢' : v < 1500 ? '🟡' : '🔴';
  const cxSet = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; };
  function obsMed() { const o = Object.values(MST || {}).filter(x => x.st && x.st.med).sort((a, b) => b.at - a.at)[0]; return o && Date.now() - o.at < 15000 ? o : null; }
  function cxPaintMed() {
    if (CXLAT.length) {
      const last = CXLAT[CXLAT.length - 1], avg = Math.round(CXLAT.reduce((a, b) => a + b, 0) / CXLAT.length), max = Math.max(...CXLAT);
      cxSet('cxLat', `${cxDot(avg)} Último ${cxMs(last)} · promedio ${cxMs(avg)} · peor ${cxMs(max)} (últimos ${CXLAT.length})`);
    }
    const o = obsMed(), md = o && o.st.med;
    if (!md) { ['cxMus', 'cxVid', 'cxPrep', 'cxCut', 'cxDisk'].forEach(id => cxSet(id, '— (sin datos de OBS)')); return; }
    const nT = MUS_TRACKS.length, nOk = (md.musOk || []).length, nDec = (md.musDec || []).length;
    cxSet('cxMus', `${nOk >= nT ? '🟢' : '⏳'} ${nOk}/${nT} descargados · ${nDec} ${nDec === 1 ? "listo" : "listos"} para sonar`);
    cxSet('cxVid', md.vidOk >= md.vidTot ? `🟢 ${md.vidOk}/${md.vidTot} listos` : `⏳ ${md.vidOk}/${md.vidTot} · descargando: ${(md.vidMiss || []).join(', ')}`);
    cxSet('cxPrep', (md.lastVid ? `Último video: ${cxMs(md.lastVid.ms)}` : 'Último video: —') + (o.st.loadMs != null ? ` · última música: ${cxMs(o.st.loadMs)}` : ''));
    cxSet('cxCut', md.cuts ? `🟡 ${md.cuts} en la última hora (el más largo ${md.cutMax} s)` : '🟢 Sin cortes en la última hora');
    cxSet('cxDisk', md.disk != null ? `${String(md.disk).replace('.', ',')} MB guardados (versión ${md.ver})` : md.sw === false ? '— (no disponible en este OBS)' : '⏳ activándose…');
  }
  // aviso preventivo (no bloquea): lo que se pone al aire y OBS todavía no tiene descargado
  function obsWarn(track, blocks) {
    const o = obsMed(), md = o && o.st.med; if (!md) return;
    const miss = [];
    if (track && !(md.musOk || []).includes(track)) miss.push('este tema de música');
    if (blocks && blocks.some(b => b && TND_VTYPES.includes(b.type) && (md.vidMiss || []).includes(TND_clipSrc(b).split('/').pop().replace('.mp4', '')))) miss.push('un video de la tanda');
    if (miss.length) toast('⚠ OBS aún descarga ' + miss.join(' y ') + ': puede tardar en verse/sonar');
  }
  $('cxPurge').onclick = () => {
    if (!confirm('¿Borrar los archivos guardados en el computador de OBS y volver a descargarlos?\n\nEl overlay de OBS se recargará (tarda unos segundos). Tus datos del panel NO se borran.')) return;
    S.sys = Object.assign({}, S.sys, { purge: Date.now() }); commit(); toast('Orden enviada a OBS');
  };
  $('obsSt').onclick = () => { const b = document.querySelector('.tabs [data-tab="sys"]'); if (b) b.click(); setTimeout(() => { const x = document.querySelector('[data-sec="conexion"]'); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80); };
  $('cxResend').onclick = () => {
    if (!conn) return;
    conn.publishState(S); conn.publishLogos(L); conn.publishRosters(LIB); if (TT) conn.publishTanda(TT);
    toast('Todo reenviado a OBS'); cxPaint();
  };
  setInterval(() => { try { cxPaint(); } catch (e) {} }, 500);
  if (new URLSearchParams(location.search).has('debug')) { window.__S = () => S; window.__commit = commit; window.__TT = () => TT; window.__L = () => L; window.__LIB = () => LIB; }   // solo para pruebas
  setInterval(() => {
    if (!S) return;
    const m = muM();
    if (m.on && musPos(m, now()).ended) { m.on = false; commit(); return; }   // modo completo: terminó el tema
    // música de la tanda: el medidor del panel baja igual que OBS, y al terminar el desvanecido se apaga
    const tl = musTandaLevel(m, S.tanda, TT, now()), F = Math.max(1, +m.fade || 4);
    try { MUE.setTandaLevel(tl, tl === 0 && S.tanda && !S.tanda.on ? F : 0); } catch (e) {}
    if (m.on && m.byTanda && tl === 0) {
      if (!muOffAt) muOffAt = Date.now() + (S.tanda && !S.tanda.on && muPrevTl > 0.05 ? F * 1000 + 600 : 600);   // si ya venía desvanecida (fin de la tanda), se apaga enseguida
      else if (Date.now() > muOffAt) { muOffAt = 0; m.on = false; m.byTanda = 0; commit(); return; }
    } else muOffAt = 0;
    muPrevTl = tl;
    try { muPaintProg(); muPaintSt(); } catch (e) {}
  }, 250);

  [['pv', 'pvf'], ['pv2', 'pvf2']].forEach(([a, b]) => { const pv = $(a), fr = $(b); new ResizeObserver(() => fr.style.transform = `scale(${pv.clientWidth / 1920})`).observe(pv); });
  paint();
}
