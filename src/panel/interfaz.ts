// Resúmenes de cada sección (se ven en el título cuando está cerrada), "Al aire" y estado del jugador 3D.
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- pintar el panel ----
let warned = false;

// ---- pestañas, secciones plegables, vistas previas y modo noche/día: los maneja la interfaz en Svelte (src/ui/) ----
// El estado (pestaña abierta, perfil de tanda, "escuchar aquí"…) se comparte por window.PVA_UI y se guarda en este dispositivo.
const UI = PVA_UI.estado;
const saveUI = PVA_UI.guardar;
// resumen que se ve en el título de cada sección cerrada
function paintSummaries() {
  const t1 = S.team1, t2 = S.team2, set = (k, v) => { const e = $('sum-' + k); if (e && e.textContent !== v) e.textContent = v; };
  const on: string[] = [];
  if (S.show.bug) on.push('Marcador'); if (S.show.intro) on.push('Presentación'); if (S.show.half) on.push('Entretiempo'); if (S.show.result) on.push('Resultado');
  if (S.tanda && S.tanda.on && TT && !TND_plan(TT, S.tanda, now()).ended) on.push('Tanda ' + TND_PNAME[(S.tanda.prof) || 'ent']);
  if (S.show.pens) on.push('Penales'); if (S.show.lineup) on.push('Formación ' + S['team' + S.show.lineup].abbr); if (S.show.holo) on.push('Holograma ' + S['team' + S.show.holo].abbr); if (S.show.champ) on.push('Campeón ' + S['team' + S.show.champ].abbr);
  set('mostrar', on.length ? 'En pantalla: ' + on.join(' · ') : 'Nada en pantalla');
  const oa = $('onair'); if (oa) oa.textContent = on.length ? '🔴 Al aire: ' + on.join(' · ') : 'Nada al aire';
  const lt = document.querySelector<ElementoUI>('.tabs [data-tab="live"]'); if (lt) lt.classList.toggle('air', on.some(x => x !== 'Marcador' && !x.startsWith('Tanda')));
  const tt = document.querySelector<ElementoUI>('.tabs [data-tab="tanda"]'); if (tt) tt.classList.toggle('air', on.some(x => x.startsWith('Tanda')));
  if (TT) { const p = TND_plan(TT, S.tanda, now()), P = TT!.profiles[(S.tanda && S.tanda.prof) || 'ent']; set('tanda', p.idx >= 0 ? '🔴 Al aire (' + TND_PNAME[(S.tanda && S.tanda.prof) || 'ent'] + '): ' + tdName(P.blocks[p.idx]) + (S.tanda.mode === 'auto' ? ' (automático)' : '') : `Apagada · ${TT!.blocks!.length} bloques · ${TND_fmt(TND_total(TT).total)}`); }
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
