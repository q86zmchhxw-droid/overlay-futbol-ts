// Formaciones: planteles, once titular y suplentes.
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- formaciones y goleadores ----
[1, 2].forEach(n => {
  $('ro' + n).oninput = () => { S['team' + n].roster = $('ro' + n).value; paint(); publish(); };
  $('ro' + n).onchange = () => {   // al terminar de escribir o pegar: todo a mayúscula
    const up = $('ro' + n).value.toLocaleUpperCase('es-CL');
    if (up !== $('ro' + n).value) { $('ro' + n).value = up; S['team' + n].roster = up; commit(); }
  };
});
document.querySelectorAll<ElementoUI>('[data-gadd]').forEach(b => b.onclick = () => { const t = S['team' + b.dataset.gadd]; (t.goals = t.goals || []).push({ min: '', name: '' }); commit(); });
document.querySelectorAll<ElementoUI>('[data-lsave]').forEach(b => b.onclick = () => {
  const t = S['team' + b.dataset.lsave];
  if (!(t.roster || '').trim()) return toast('Primero pega el plantel');
  ensureXI(t); LIB[t.name] = t.roster; LIB[XIK + t.name] = JSON.stringify({ formation: t.formation, xi: t.xi, subs: t.subs });
  if (conn) conn.publishRosters(LIB); paint();
  b.textContent = '✔ Guardado'; setTimeout(() => b.textContent = '💾 Guardar en biblioteca', 1500);
});
document.querySelectorAll<ElementoUI>('[data-lload]').forEach(b => b.onclick = () => {
  const n = b.dataset.lload, name = document.querySelector<ElementoUI>(`[data-llib="${n}"]`)!.value;
  if (!LIB[name]) return toast('No hay listas guardadas todavía');
  const t = S['team' + n]; t.roster = LIB[name];
  try { const x = JSON.parse(LIB[XIK + name] || 'null'); if (x) { t.formation = x.formation; t.xi = x.xi; t.subs = x.subs; ensureXI(t); } } catch (e) {}
  commit(); paintXI(+n!, true);
});

// ---- jugadores: casillero de número por jugador ----
function rosterText(r) {
  const ln = p => (p.num ? p.num + ' ' : '') + p.name + (p.pos ? ' - ' + p.pos : '');
  return r.starters.map(ln).concat(r.subs.length ? ['SUPLENTES'].concat(r.subs.map(ln)) : []).join('\n');
}
const plantel = n => { const r = parseRoster(S['team' + n].roster); return r.starters.concat(r.subs); };
function paintPlayers(n, force?: boolean) {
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
  if (slot) { const el = document.querySelector<ElementoUI>(`#xi${n} [data-slot="${slot}"] select, #sb${n} [data-slot="${slot}"] select`); if (el) try { el.focus({ preventScroll: true }); } catch (e) {} }
  back(); requestAnimationFrame(back); setTimeout(back, 150);
}
function slotRow(n, getSlot, pref, onClear, slot) {
  const t = S['team' + n], x = getSlot(), used = usedNames(t, x), pl = plantel(n);
  const row = document.createElement('div'); row.className = 'xr' + (x.name ? '' : ' empty'); if (slot) row.dataset.slot = slot;
  const sel = document.createElement('select');
  const add = (v, txt, dis?) => { const o = document.createElement('option'); o.value = v; o.textContent = txt; if (dis) o.disabled = true; sel.appendChild(o); };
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
function paintXI(n, force?: boolean) {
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
document.querySelectorAll<ElementoUI>('[data-sbadd]').forEach(b => b.onclick = () => { const n = +b.dataset.sbadd!; ensureXI(S['team' + n]).subs.push(emptySlot()); commit(); paintXI(n, true); });
