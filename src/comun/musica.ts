// @ts-nocheck — código heredado; se tipa por etapas (ver PLAN.md)
// Música de fondo (compartido por panel y overlay).
// El panel solo guarda en el estado QUÉ suena y DESDE CUÁNDO; el overlay (la fuente de OBS) es el que reproduce.
// Temas de Pixabay (licencia de contenido Pixabay: uso gratis, también comercial). ls/le = parte que se repite en loop,
// encontrada por análisis (dos momentos que suenan igual), dur = duración total.
const MUS_TRACKS = [
  { id: 'ini1', prof: 'ini', ic: '🏟️', name: 'Epic Sport', by: 'Tunetank', desc: 'Épico orquestal', file: 'musica/epic-sport.mp3', ls: 45.9523, le: 135.4068, dur: 149.4988 },
  { id: 'ini2', prof: 'ini', ic: '🎺', name: 'Sport Motivational', by: 'The_Mountain', desc: 'Orquestal motivador', file: 'musica/sport-motivational.mp3', ls: 10.24, le: 100.24, dur: 111.4645 },
  { id: 'ent1', prof: 'ent', ic: '⚡', name: 'Energetic Action Sport', by: 'AlexGrohl', desc: 'Rock de acción', file: 'musica/energetic-action-sport.mp3', ls: 24.0327, le: 91.2327, dur: 106.24 },
  { id: 'ent2', prof: 'ent', ic: '🎸', name: 'Action Rock', by: 'The_Mountain', desc: 'Hard rock', file: 'musica/action-rock.mp3', ls: 21.4785, le: 107.7706, dur: 124.7608 },
  { id: 'fin1', prof: 'fin', ic: '🏆', name: 'Winner Champions Victory', by: 'MFCC', desc: 'Triunfal alegre', file: 'musica/winner-champions-victory.mp3', ls: 25.1008, le: 110.9955, dur: 121.7045 },
  { id: 'fin2', prof: 'fin', ic: '🔥', name: 'Motivation Epic Rock', by: 'AlexGrohl', desc: 'Rock épico', file: 'musica/motivation-epic-rock.mp3', ls: 26.0992, le: 88.8685, dur: 119.1184 },
];
const MUS_PROFS = [['ini', 'Comienzo', '🟢'], ['ent', 'Entretiempo', '⏸️'], ['fin', 'Final', '🏁']];
const MUS_DEF = () => ({ on: false, track: 'ini1', mode: 'loop', seq: 0, at: 0, pos: 0, duck: false, vol: 0.8, np: true,
  auto: true, fade: 4, ptrack: { ini: 'ini1', ent: 'ent1', fin: 'fin1' }, byTanda: 0 });   // auto: la música entra y sale con la tanda
const MUS_XF = 0.25;      // cruce horneado en la unión del loop (s)
const MUS_FADE = 1.2;     // fundido de entrada/salida (s)
const MUS_DUCK = 0.25;    // nivel con "Bajar para hablar"
const musTrack = id => MUS_TRACKS.find(t => t.id === id) || MUS_TRACKS[0];
const musFmt = s => Math.floor(Math.max(0, s) / 60) + ':' + String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0');
// ¿puede pasar a loop desde la posición p? (si ya pasó la parte que se repite, termina con su final)
const musCanLoop = (t, p) => p < t.le - MUS_XF - 0.22;
// Posición (segundos del tema) según el estado, en el instante "now" (ms, reloj ya corregido).
function musPos(m, now) {
  const t = musTrack(m.track);
  let p = (m.pos || 0) + Math.max(0, (now - (m.at || now)) / 1000);
  const loop = m.mode === 'loop' && (m.pos || 0) < t.le;
  if (loop && p >= t.le) p = t.ls + ((p - t.le) % (t.le - t.ls));
  return { p: Math.min(p, t.dur), ended: !loop && p >= t.dur, loop, t };
}

// Nivel de la música según la tanda (0 a 1). Solo aplica si la música la lanzó la tanda que está corriendo
// (m.byTanda = instante en que se encendió esa tanda = S.tanda.run; avanzar o retroceder bloques no la cambia). Se desvanece en los últimos "fade" segundos:
// · modo automático: según el tiempo que le queda a toda la tanda;
// · modo manual: durante la cortina de salida;
// · y si se apaga la tanda, baja a 0.
// Es una cuenta a partir de la hora, así el overlay de OBS y el medidor del panel bajan exactamente igual.
function musTandaLevel(m, c, T, now) {
  const run = c && (c.run || c.at);   // c.run = la tanda encendida (no cambia al pasar de un bloque a otro)
  if (!m || !m.on || !m.byTanda || !c || run !== m.byTanda) return m && m.byTanda && c && run !== m.byTanda ? 0 : 1;
  if (!c.on) return 0;
  const F = Math.max(1, +m.fade || 4), Tp = T && T.profiles ? T : null;
  const p = TND_plan(Tp, c, now);
  if (p.ended || p.idx < 0) return 0;
  let left = Infinity;
  if (c.mode === 'auto' && p.total != null) left = (p.total - p.elapsed) / 1000;
  else {
    const P = Tp.profiles[c.prof || 'ent'], b = P && P.blocks[p.idx];
    if (b && b.type === 'close') left = TND_segDur(b) / 1000 - (now - p.start) / 1000;
  }
  return Math.max(0, Math.min(1, left / F));
}

// ===================== Motor de audio (solo en el overlay) =====================
// opts.visual: no reproduce ni descarga audio (vista previa del panel): solo informa qué debería sonar.
function MusicEngine(opts) {
  const o = Object.assign({ muted: false, visual: false }, opts || {});
  let ctx, master, duckG, tandaG, outG, an, anL, anR, live = null, cfg = MUS_DEF(), want = null, gen = 0, preT = 0, tLvl = 1;
  let shift = null;   // { seq, s, at }: cuántos segundos se corrió el inicio por la carga (lo ajusta el panel)
  const bufs = new Map(), loopBufs = new Map(), loading = new Map();
  const raw = new Map(), rawLoading = new Map();   // MP3 comprimidos ya descargados (pesan poco: ~3 MB c/u)
  const status = { state: 'idle', err: '' };   // idle | loading | playing | blocked | error
  function audio() {
    if (ctx) return ctx;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); duckG = ctx.createGain(); tandaG = ctx.createGain(); outG = ctx.createGain(); an = ctx.createAnalyser(); an.fftSize = 128;
    master.gain.value = cfg.vol; duckG.gain.value = cfg.duck ? MUS_DUCK : 1; tandaG.gain.value = tLvl; outG.gain.value = o.muted ? 0 : 1;
    duckG.connect(tandaG); tandaG.connect(master); master.connect(an); an.connect(outG); outG.connect(ctx.destination);
    // medidor estéreo (después del volumen y de "Bajar para hablar", antes del silencio de monitoreo)
    const sp = ctx.createChannelSplitter(2); anL = ctx.createAnalyser(); anR = ctx.createAnalyser(); anL.fftSize = anR.fftSize = 2048;
    master.connect(sp); sp.connect(anL, 0); sp.connect(anR, 1);
    const wake = () => { if (ctx.state === 'suspended') ctx.resume(); };
    addEventListener('pointerdown', wake); addEventListener('keydown', wake);
    // si el navegador tenía el sonido bloqueado y se desbloquea, se vuelve a alinear con el momento correcto
    ctx.addEventListener('statechange', () => {
      o.onChange && o.onChange();
      if (ctx.state !== 'running' || !live || !cfg.on) return;
      const P = musPos(cfg, o.now ? o.now() : Date.now()), buf = bufs.get(live.t.id);
      if (!buf || P.ended || live.t.id !== P.t.id) return;
      if (Math.abs(headAt(live, ctx.currentTime) - P.p) > 0.5) { const old = live; live = start(live.t, buf, P.loop, P.p, 0, 0.35); fadeOut(old, 0.2); }
    });
    return ctx;
  }
  // descarga el MP3 una sola vez y lo guarda comprimido: después ya no depende de internet
  function fetchRaw(t) {
    if (raw.has(t.id)) return Promise.resolve(raw.get(t.id));
    if (rawLoading.has(t.id)) return rawLoading.get(t.id);
    const pr = fetch(t.file).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then(ab => { raw.set(t.id, ab); rawLoading.delete(t.id); o.onChange && o.onChange(); return ab; })
      .catch(e => { rawLoading.delete(t.id); throw e; });
    rawLoading.set(t.id, pr); return pr;
  }
  function load(t) {
    if (bufs.has(t.id)) return Promise.resolve(bufs.get(t.id));
    if (loading.has(t.id)) return loading.get(t.id);
    const pr = fetchRaw(t)
      .then(ab => audio().decodeAudioData(ab.slice(0)))   // copia: decodificar consume el original
      .then(b => {
        bufs.set(t.id, b); loading.delete(t.id);
        // se guardan como máximo 3 temas decodificados (cada uno ocupa bastante memoria)
        // nunca se descarta el que suena ni el elegido en el panel
        while (bufs.size > 3) {
          const keep = new Set([live && live.t.id, cfg.track]);
          const k = [...bufs.keys()].find(k => !keep.has(k)); if (!k) break;
          bufs.delete(k); loopBufs.delete(k);
        }
        return b;
      })
      .catch(e => { loading.delete(t.id); throw e; });
    loading.set(t.id, pr); return pr;
  }
  function loopBuffer(t, buf) {
    if (loopBufs.has(t.id)) return loopBufs.get(t.id);
    const b = ctx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate), sr = buf.sampleRate;
    const a = Math.round(t.ls * sr), e = Math.round(t.le * sr), f = Math.round(MUS_XF * sr);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const s = buf.getChannelData(c), d = b.getChannelData(c); d.set(s);
      for (let i = 0; i < f; i++) { const r = i / f; d[e - f + i] = s[e - f + i] * Math.sqrt(1 - r) + s[a - f + i] * Math.sqrt(r); }
    }
    loopBufs.set(t.id, b); return b;
  }
  function start(t, buf, loop, offset, at, fade, prevFadeStart) {
    const g = ctx.createGain(), s = ctx.createBufferSource(), sr = buf.sampleRate;
    s.buffer = loop ? loopBuffer(t, buf) : buf; s.connect(g); g.connect(duckG);
    if (loop) { s.loop = true; s.loopStart = Math.round(t.ls * sr) / sr; s.loopEnd = Math.min(buf.length, Math.round(t.le * sr)) / sr; }
    const when = at || ctx.currentTime + 0.06;
    if (fade) { g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(1, when + fade); }
    else if (prevFadeStart !== undefined && when < prevFadeStart + MUS_FADE) {
      g.gain.setValueAtTime(0.0001 * Math.pow(1e4, (when - prevFadeStart) / MUS_FADE), when); g.gain.exponentialRampToValueAtTime(1, prevFadeStart + MUS_FADE);
    } else g.gain.setValueAtTime(1, when);
    s.start(when, Math.max(0, offset));
    const L = { t, s, g, when, off: Math.max(0, offset), loop, seq: cfg.seq, fadeStart: fade ? when : prevFadeStart };
    s.onended = () => { if (live === L) { live = null; status.state = 'idle'; o.onChange && o.onChange(); } };
    return L;
  }
  function headAt(L, T) {
    let p = L.off + Math.max(0, T - L.when);
    if (L.loop) { const a = L.s.loopStart, b = L.s.loopEnd; if (p >= b) p = a + ((p - b) % (b - a)); }
    return p;
  }
  function fadeOut(L, sec) {
    if (!L) return; const now = ctx.currentTime;
    L.g.gain.cancelScheduledValues(now); L.g.gain.setValueAtTime(Math.max(L.g.gain.value, 0.0001), now);
    L.g.gain.exponentialRampToValueAtTime(0.0001, now + sec);
    L.s.onended = null; try { L.s.stop(now + sec + 0.05); } catch (e) {}
  }
  // cambio de modo sin reiniciar: corte en la misma muestra
  function switchMode(loop) {
    const L = live, t = L.t, buf = bufs.get(t.id); if (!buf) return;
    let T = ctx.currentTime + 0.08, ph = headAt(L, T);
    const zone = t.le - MUS_XF - 0.02;
    if (loop && !musCanLoop(t, ph)) return;
    if (!loop && L.loop && ph >= zone && ph < t.le) T += (t.le - ph) + 0.03;
    T = Math.round(T * ctx.sampleRate) / ctx.sampleRate; ph = headAt(L, T);
    if (ph >= buf.duration - 0.05) return;
    live = start(t, buf, loop, ph, T, 0, L.fadeStart);
    L.s.onended = null; try { L.s.stop(T); } catch (e) {}
  }
  function stopAll(sec) { if (live) { fadeOut(live, sec); live = null; } }
  // Aplica el estado que llega del panel. now = ms con el reloj corregido.
  async function apply(m, now) {
    const prev = cfg; cfg = Object.assign(MUS_DEF(), m || {});
    if (o.visual) return;
    if (ctx) {
      const n = ctx.currentTime;
      if (prev.vol !== cfg.vol) master.gain.setTargetAtTime(cfg.vol, n, 0.05);
      if (prev.duck !== cfg.duck) { duckG.gain.cancelScheduledValues(n); duckG.gain.setValueAtTime(duckG.gain.value, n); duckG.gain.linearRampToValueAtTime(cfg.duck ? MUS_DUCK : 1, n + 0.6); }
    }
    const t = musTrack(cfg.track);
    if (!cfg.on) {   // apagada: deja listo el tema elegido, de inmediato (0,3 s)
      if (ctx) stopAll(MUS_FADE); want = null; status.state = 'idle';
      clearTimeout(preT); preT = setTimeout(() => { if (!cfg.on && cfg.track === t.id) load(t).catch(() => {}); }, 300);   // listo para sonar casi al instante
      return;
    }
    const P = musPos(cfg, now);
    if (P.ended) { if (ctx) stopAll(0.4); status.state = 'idle'; return; }
    // mismo tema y misma "reproducción": solo puede haber cambiado el modo
    if (live && live.t.id === t.id && live.seq === cfg.seq) {
      if (live.loop !== P.loop) { switchMode(P.loop); return; }
      // si quedó desfasado más de 0,4 s respecto de lo que dice el panel, se realinea con un cruce corto
      const pend = shift && shift.seq === cfg.seq && shift.at === cfg.at ? shift.s : 0;   // el panel aún no corrió su barra
      const want2 = musPos(Object.assign({}, cfg, { pos: (cfg.pos || 0) - pend }), o.now ? o.now() : Date.now());
      const buf = bufs.get(t.id), here = headAt(live, ctx.currentTime);
      let d = Math.abs(here - want2.p); if (live.loop) d = Math.min(d, (t.le - t.ls) - d);
      if (buf && d > 0.4 && !want2.ended && want2.p >= 0) { const old = live; live = start(t, buf, want2.loop, want2.p, 0, 0.25, undefined); live.seq = cfg.seq; fadeOut(old, 0.25); }
      return;
    }
    const arrived = musPos(cfg, o.now ? o.now() : Date.now()).p, t0 = performance.now();   // dónde iba el tema al llegar la orden
    const my = ++gen; want = cfg.seq;
    status.state = 'loading'; o.onChange && o.onChange();
    let buf;
    try { audio(); buf = await load(t); } catch (e) { if (my === gen) { status.state = 'error'; status.err = String(e.message || e); o.onChange && o.onChange(); } return; }
    if (my !== gen || !cfg.on || cfg.seq !== want) return;   // llegó otra orden mientras cargaba
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});   // sin esperar: si está bloqueado, sigue al desbloquearse
    const P2 = musPos(cfg, o.now ? o.now() : Date.now());
    if (P2.ended) return;
    const old = live;
    // orden nueva (no una conexión tardía): aunque la carga haya tardado, el tema entra desde donde iba al llegar la orden,
    // sin saltarse el inicio; el retraso se informa al panel para que corra su barra y todos queden sincronizados
    const isNew = !(cfg.pos > 0) && arrived < 5 && o.fromStart;
    const off = isNew ? Math.min(arrived, P2.p) : P2.p;
    if (isNew && P2.p - off > 0.15) shift = { seq: cfg.seq, s: +(P2.p - off).toFixed(3), at: cfg.at }; else if (isNew) shift = null;
    const fresh = off < 2;   // recién iniciado: entra con fundido largo; si es una conexión tardía, entra rápido
    live = start(t, buf, P2.loop, off, 0, fresh ? MUS_FADE : 0.35);
    status.loadMs = Math.round((performance.now() - t0) );
    if (old) fadeOut(old, MUS_FADE * 1.6);
    status.state = ctx.state === 'running' ? 'playing' : 'blocked'; status.err = '';
    o.onChange && o.onChange();
  }
  // 1 · deja los 6 temas descargados en segundo plano, uno tras otro (el elegido primero)
  let preAll = false;
  function preloadAll(delay) {
    if (preAll || o.visual) return; preAll = true;
    setTimeout(async () => {
      const order = [musTrack(cfg.track), ...MUS_TRACKS.filter(t => t.id !== cfg.track)];
      for (const t of order) {   // reintenta sin rendirse (esperas de 3 a 15 s): con 4G inestable igual termina bajando
        for (let k = 0; ; k++) { try { await fetchRaw(t); break; } catch (e) { await new Promise(r => setTimeout(r, Math.min(3000 * (k + 1), 15000))); } }
      }
    }, delay || 0);
  }
  // 2 · audio siempre despierto: el motor se enciende al abrir el overlay y se reactiva si se suspende
  function warm() {
    if (o.visual) return;
    audio(); if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    setInterval(() => { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); }, 5000);
  }
  return {
    apply, status, preloadAll, warm,
    get shift() { return shift; },
    get seq() { return live ? live.seq : null; },
    get ready() { return raw.size; },
    get rawIds() { return [...raw.keys()]; },     // temas descargados
    get decIds() { return [...bufs.keys()]; },    // temas listos para sonar
    // nivel que impone la tanda (desvanecer al final); se llama seguido con el valor calculado por musTandaLevel
    setTandaLevel(v, slow) {
      v = Math.max(0, Math.min(1, v)); if (Math.abs(v - tLvl) < 0.002 && !slow) return; tLvl = v;
      if (tandaG && ctx) { const n = ctx.currentTime; tandaG.gain.cancelScheduledValues(n); tandaG.gain.setTargetAtTime(v, n, slow ? slow / 4 : 0.12); }
    },
    get tandaLevel() { return tLvl; },
    setMuted(v) { o.muted = !!v; if (outG && ctx) outG.gain.setTargetAtTime(v ? 0 : 1, ctx.currentTime, 0.03); },
    get muted() { return o.muted; },
    get ctxState() { return ctx ? ctx.state : 'none'; },
    get playing() { return o.visual ? !!(cfg.on && !musPos(cfg, o.now ? o.now() : Date.now()).ended) : !!live; },
    get trackId() { return o.visual ? (cfg.on ? cfg.track : null) : live ? live.t.id : null; },
    // nivel de cada canal en dBFS: pico y promedio (RMS) de los últimos ~46 ms
    meter() {
      const out = [];
      for (const a of [anL, anR]) {
        if (!a || !ctx || ctx.state !== 'running') { out.push({ peak: -Infinity, rms: -Infinity }); continue; }
        const b = new Float32Array(a.fftSize); a.getFloatTimeDomainData(b);
        let pk = 0, sq = 0; for (let i = 0; i < b.length; i++) { const v = Math.abs(b[i]); if (v > pk) pk = v; sq += v * v; }
        out.push({ peak: 20 * Math.log10(pk || 1e-9), rms: 20 * Math.log10(Math.sqrt(sq / b.length) || 1e-9) });
      }
      return out;
    },
    position() { return live ? headAt(live, ctx.currentTime) : 0; },
    levels() { if (!an) return null; const d = new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(d); return d; },
    rms() { if (!an) return 0; const b = new Float32Array(an.fftSize); an.getFloatTimeDomainData(b); return Math.sqrt(b.reduce((a, v) => a + v * v, 0) / b.length); },
    _debug: () => ({ live, ctx, bufs, loopBufs, headAt })
  };
}
