// Cuerpo técnico y holograma.
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- cuerpo técnico ----
const CTK = 'CT§', XIK = 'XI§';   // prefijos en la biblioteca: cuerpo técnico / once y suplentes   // prefijo en la biblioteca para listas de cuerpo técnico
// Cada equipo del holograma ocupa varias celdas (una por categoría): "hgCol(n)" las trata como un solo bloque
/** Columna "virtual" de un equipo: reúne las celdas [data-hg=n] de todas las filas del holograma. */
interface ColumnaHolo { dataset: { hg: string }; querySelector(q: string): ElementoUI; contains(el: Node | null): boolean }
function hgCol(n: number): ColumnaHolo {
  const cells = () => document.querySelectorAll<ElementoUI>(`[data-hg="${n}"]`);
  return { dataset: { hg: String(n) }, querySelector: q => { for (const c of cells()) { const e = c.querySelector<ElementoUI>(q); if (e) return e; } return null as unknown as ElementoUI; }, contains: el => [...cells()].some(c => c.contains(el)) };
}
function paintStaff(n, col, force?: boolean) {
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
  ta!.oninput = () => { holoOf(n).staff = parseStaff(ta!.value); publish(); paintStaff(n, col, true); };
  ta!.onchange = () => { ta!.value = staffText(holoOf(n).staff); };
  col.querySelector('[data-ctsave]').onclick = e => {
    const H = holoOf(n), b = (e.currentTarget as ElementoUI);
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
function inp(val, ph, style?, list?) { const i = document.createElement('input'); i.type = 'text'; i.value = val ?? ''; i.placeholder = ph; if (style) i.style.cssText = style; if (list) i.setAttribute('list', list); return i; }
// Orden de las filas del holograma (también ordena las categorías del panel en el mismo orden)
function paintHoloRows() {
  const rows = holoRows(S), box = $('hgRowsCfg'), cats = $('hgCats'); if (!box) return;
  const key = JSON.stringify(rows);
  if (box.dataset.k !== key) {
    box.dataset.k = key;
    box.innerHTML = rows.map((r, i) => `<div class="hr${r.on ? '' : ' off'}" data-k="${r.k}"><b>${i + 1}</b><span>${HOLO_ROWS.find(h => h[0] === r.k)![1]}</span>
      <label title="Mostrar esta fila en pantalla"><input type="checkbox" data-hron="${r.k}" ${r.on ? 'checked' : ''}>visible</label>
      <button data-hrmv="${r.k},-1" ${i ? '' : 'disabled'} title="Subir">↑</button><button data-hrmv="${r.k},1" ${i < rows.length - 1 ? '' : 'disabled'} title="Bajar">↓</button></div>`).join('');
    rows.forEach(r => { const c = cats.querySelector<ElementoUI>(`[data-hgrow="${r.k}"]`); if (c) { cats.appendChild(c); c.classList.toggle('off', !r.on); } });
  }
}
$('hgRowsCfg').addEventListener('click', e => {
  const b = (e.target as ElementoUI).closest<ElementoUI>('[data-hrmv]'); if (!b) return;
  const [k, d] = b.dataset.hrmv!.split(','), rows = holoRows(S), i = rows.findIndex(r => r.k === k), j = i + +d;
  if (i < 0 || j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j], rows[i]]; S.holoRows = rows; commit();
});
$('hgRowsCfg').addEventListener('change', e => {
  const k = (e.target as ElementoUI).dataset.hron; if (!k) return;
  const rows = holoRows(S); rows.find(r => r.k === k)!.on = (e.target as ElementoUI).checked;
  if (!rows.some(r => r.on)) { (e.target as ElementoUI).checked = true; return toast('Debe quedar al menos una fila visible'); }
  S.holoRows = rows; commit();
});
function paintHolo(force?: boolean) {
  paintHoloRows();
  [1, 2].map(hgCol).forEach(col => {
    const n = +col.dataset.hg, H = holoOf(n);
    col.querySelector('.hgname').textContent = S['team' + n].name;
    if (!force && col.contains(document.activeElement)) return;   // no redibujar mientras se escribe
    const P = col.querySelector('.hgpath'); P!.innerHTML = '';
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
      P!.appendChild(row);
    });
    col.querySelector('[data-hgadd="path"]').disabled = H.path.length >= 7;
    const SC = col.querySelector('.hgscorers'); SC!.innerHTML = '';
    H.scorers.forEach((x0, i) => {
      const X = () => holoOf(n).scorers[i] || x0, x = x0;
      const row = document.createElement('div'); row.className = 'gr';
      const a = inp(x.name, 'Jugador', 'flex:1', 'dl' + n), b = inp(x.goals, 'Goles', 'width:70px;flex:none'), d = document.createElement('button');
      d.className = 'warn'; d.textContent = '✕'; d.style.padding = '6px 10px';
      a.oninput = () => { X().name = a.value; publish(); }; a.onchange = () => { const x = X(); x.name = UP(a.value).replace(/^\s*\d{1,3}\s*[-.)·:]?\s+/, ''); a.value = x.name; publish(); };
      b.oninput = () => { const x = X(); x.goals = b.value.replace(/[^0-9]/g, ''); b.value = x.goals; publish(); };
      d.onclick = () => { holoOf(n).scorers.splice(i, 1); commit(); paintHolo(true); };
      row.append(a, b, d); SC!.appendChild(row);
    });
    col.querySelector('[data-hgadd="scorers"]').disabled = H.scorers.length >= 5;
    paintStaff(n, col);
  });
}
document.querySelectorAll<ElementoUI>('[data-hgadd]').forEach(b => b.onclick = () => {
  const n = +b.closest<ElementoUI>('[data-hg]')!.dataset.hg!, H = holoOf(n), k = b.dataset.hgadd;
  if (k === 'scorers') { if (H.scorers.length < 5) H.scorers.push({ name: '', goals: '' }); }
  else if (k === 'path') { if (H.path.length < 7) H.path.push({ round: '', rival: '', gf: '', gc: '', pen: '' }); }
  else H.staff.push({ role: '', name: '' });
  commit(); paintHolo(true);
  const box = b.previousElementSibling, last = box!.lastElementChild; if (last) last.querySelector<ElementoUI>('input')!.focus();
});
$('hpOn').onclick = () => { S.holoPlayer = true; commit(); };
$('hpOff').onclick = () => { S.holoPlayer = false; commit(); };
$('hgGlass').onclick = () => { S.holoStyle = 'glass'; commit(); };
$('hgSolid').onclick = () => { S.holoStyle = 'solid'; commit(); };
document.querySelectorAll<ElementoUI>('[data-bsize]').forEach(b => b.onclick = () => { S.bugSize = b.dataset.bsize as Estado['bugSize']; commit(); });
document.querySelectorAll<ElementoUI>('[data-bshape]').forEach(b => b.onclick = () => { S.bugShape = b.dataset.bshape as Estado['bugShape']; commit(); });
document.querySelectorAll<ElementoUI>('[data-pstyle]').forEach(b => b.onclick = () => { S.pensStyle = b.dataset.pstyle as Estado['pensStyle']; commit(); });
$('liteTg').onclick = () => { S.lite = !S.lite; commit(); };
// Campeón con doble confirmación: el primer toque solo "arma" el botón; hay que tocar de nuevo (después de medio
// segundo y antes de 4 s) para que salga al aire. Así un toque accidental o un doble clic rápido no lo activa.
// Ocultarlo es inmediato.
let CH_ARM: { n: number; at: number } | null = null;   // campeón armado (primer toque)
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
document.querySelectorAll<ElementoUI>('[data-kit]').forEach(x => x.onchange = () => { S['team' + x.dataset.kit].kit = x.value; commit(); });
document.querySelectorAll<ElementoUI>('[data-lumode]').forEach(b => b.onclick = () => { S.lineupMode = b.dataset.lumode as Estado['lineupMode']; commit(); });
document.querySelectorAll<ElementoUI>('[data-form]').forEach(b => b.onclick = () => { const [n, f] = b.dataset.form!.split(','); setFormation(S['team' + n], f as Esquema); commit(); paintXI(+n, true); });
document.querySelectorAll<ElementoUI>('[data-hgpos]').forEach(b => b.onclick = () => { S.holoPos = b.dataset.hgpos as Estado['holoPos']; commit(); });
