// =====================================================================================
// Funciones del modelo de datos (sin nada visual): salas, reloj, planteles, once titular, holograma.
// =====================================================================================

function randomRoom(): string {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = '';
  for (const b of crypto.getRandomValues(new Uint8Array(8))) s += a[b % a.length];
  return s;
}
function roomFromUrl(): string | null {
  const r = new URLSearchParams(location.search).get('sala');
  return r && /^[a-z0-9-]{4,40}$/i.test(r) ? r.toLowerCase() : null;
}
function fmtClock(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 1000));
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Objeto = Record<string, any>;
function deepMerge<T extends Objeto>(a: T, b: Objeto): T {
  const x = a as Objeto;
  for (const k in b) {
    if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && x[k] && typeof x[k] === 'object') deepMerge(x[k], b[k]);
    else x[k] = b[k];
  }
  return a;
}
/** Texto en mayúscula y sin tildes, del mismo largo que el original (para recortar por posición). */
const sinTildes = (l: string): string => [...l.toLocaleUpperCase('es-CL')].map(c => c.normalize('NFD')[0]).join('');

// ---- cuerpo técnico ----
function parseStaff(text: string): MiembroCT[] {
  const out: MiembroCT[] = [];
  (text || '').split(/\r?\n/).forEach(line => {
    const l = line.trim(); if (!l) return;
    const norm = sinTildes(l);
    let role = '', name = l;
    for (const [r, rx] of STAFF_RX) {
      const m = norm.match(rx);
      if (m && m.index !== undefined) { const lead = m[1] ? m[1].length : 0; role = r; name = l.slice(0, m.index + lead) + ' ' + l.slice(m.index + m[0].length); break; }
    }
    name = name.replace(/^[\s:\-–|,.·()]+|[\s:\-–|,.·()]+$/g, '').replace(/\s+/g, ' ').toLocaleUpperCase('es-CL');
    if (name || role) out.push({ role, name });
  });
  return out;
}
function staffText(list: MiembroCT[] | undefined): string { return (list || []).map(x => (x.role ? x.role + ': ' : '') + (x.name || '')).join('\n'); }

// ---- planteles ----
interface Token { w: string; i: number; e: number }
/** Busca una frase de posición al final (o al inicio) de la línea. Devuelve la posición y el resto sin la frase. */
function splitPos(line: string): { pos: string; rest: string } {
  const norm = sinTildes(line);
  const toks: Token[] = [...norm.matchAll(/[A-Z0-9]+/g)].map(m => ({ w: m[0], i: m.index!, e: m.index! + m[0].length }));
  const isPos = (w: string) => !!POS_MAP[w], isAny = (w: string) => isPos(w) || POS_QUAL.has(w);
  const SEP = /[-–,|/(:\t]|\s{2,}/;
  // al final: se consumen palabras de posición o complemento mientras quede un nombre delante
  let k = toks.length; while (k > 1 && isAny(toks[k - 1].w)) k--;
  while (k < toks.length && !isPos(toks[k].w)) k++;   // la frase empieza en una palabra de posición o en "centro"…
  if (k > 0 && k < toks.length && toks[k - 1] && POS_QUAL.has(toks[k - 1].w) && toks[k - 1].w === 'CENTRO') k--;
  // la frase no cruza un separador: se toma el último tramo (desde un separador) que contenga una palabra de posición
  for (let m = toks.length - 1; m > k; m--) if (SEP.test(line.slice(toks[m - 1].e, toks[m].i)) && toks.slice(m).some(t => isPos(t.w))) { k = m; break; }
  const tail = toks.slice(k);
  if (tail.length && k > 0) {
    const sep = SEP.test(line.slice(toks[k - 1].e, tail[0].i));
    const weakOnly = tail.every(t => POS_WEAK.has(t.w) || POS_QUAL.has(t.w));
    if (sep || !weakOnly) {
      const key = tail.find(t => isPos(t.w));
      if (key) return { pos: POS_MAP[key.w], rest: line.slice(0, tail[0].i).replace(/[\s\-–,|/(:·]+$/, '').trim() };
    }
  }
  // al inicio: "Delantero - 9 Juan Pérez"
  let h = 0; while (h < toks.length - 1 && isAny(toks[h].w)) h++;
  const head = toks.slice(0, h), hk = head.find(t => isPos(t.w));
  if (hk && h > 0) {
    const gap = line.slice(head[h - 1].e, toks[h].i);
    if (SEP.test(gap) || /^\d/.test(toks[h].w)) return { pos: POS_MAP[hk.w], rest: line.slice(toks[h].i).trim() };
  }
  return { pos: '', rest: line };
}
/** Lista de jugadores: una línea por jugador "10 Nombre"; la línea SUPLENTES separa titulares de suplentes. */
function parseRoster(text: string): { starters: Jugador[]; subs: Jugador[] } {
  const out = { starters: [] as Jugador[], subs: [] as Jugador[] }; let target = out.starters;
  const up = (x: string) => x.toLocaleUpperCase('es-CL');   // nombres siempre en mayúscula
  (text || '').split(/\r?\n/).forEach(line => {
    let l = line.trim(); if (!l) return;
    if (/^(suplentes|banca|reservas|---+)/i.test(l)) { target = out.subs; return; }
    // posición al final de la línea (DELANTERO, Del, Arquero, - DEF, (MC)…)
    const sp = splitPos(l), pos = sp.pos; l = sp.rest;
    if (pos) { const sp2 = splitPos(l); if (sp2.pos) l = sp2.rest; }   // "Defensa | Lateral derecho": se quitan ambas
    let m = l.match(/^(?:(?:n[°ºo]?|nro\.?|#)\s*)?(\d{1,3})(?:\s*[-–.)·:]+\s*|\s+)(.+)$/i);
    if (m) { target.push({ num: m[1], name: up(m[2].trim()), pos }); return; }
    m = l.match(/^(.+?)\s*(?:[-–,]\s*)?(?:\(\s*|#\s*|n[°º]\s*)?(\d{1,3})\s*\)?$/i);
    if (m && /\D/.test(m[1])) { target.push({ num: m[2], name: up(m[1].trim()), pos }); return; }
    target.push({ num: '', name: up(l), pos });
  });
  return out;
}

// ---- once titular (se arma a mano en el panel; la lista de texto es solo el plantel) ----
const emptySlot = (): Puesto => ({ num: '', name: '' });
/** Completa la estructura del once (datos antiguos o incompletos). Corrige en el lugar: no reemplaza objetos. */
function ensureXI<T extends { xi?: OnceTitular; subs?: Puesto[]; formation?: string }>(t: T): T {
  const e = t as T & { xi: OnceTitular; subs: Puesto[]; formation: Esquema };
  e.xi = e.xi && typeof e.xi === 'object' ? e.xi : ({} as OnceTitular);
  const fix = (a: Puesto[], i: number) => {
    const x = a[i] as unknown;
    if (!x || typeof x !== 'object') a[i] = emptySlot();
    else {
      const p = x as { num: unknown; name: unknown };
      if (typeof p.num !== 'string') p.num = p.num == null ? '' : String(p.num);
      if (typeof p.name !== 'string') p.name = p.name == null ? '' : String(p.name);
    }
  };
  XI_KEYS.forEach(k => {
    if (!Array.isArray(e.xi[k])) e.xi[k] = [];
    const a = e.xi[k]; a.length = Math.min(a.length, XI_MAX[k]);
    while (a.length < XI_MAX[k]) a.push(emptySlot());
    a.forEach((_, i) => fix(a, i));
  });
  if (!Array.isArray(e.subs)) e.subs = []; e.subs.forEach((_, i) => fix(e.subs, i));
  if (!FORMATIONS[e.formation]) e.formation = '4-3-3';
  return t;
}
/** Puestos visibles según el esquema: { gk:[...], def:[...], mid:[...], fwd:[...] } */
function xiLines(t: EquipoConfig): OnceTitular {
  ensureXI(t); const c = FORMATIONS[t.formation], out = {} as OnceTitular;
  XI_KEYS.forEach((k, i) => out[k] = t.xi[k].slice(0, c[i]));
  return out;
}
/** Cambio de esquema sin perder jugadores: 4-3-3 → 4-4-2 el 3.er delantero pasa a 4.º medio, y al revés. */
function setFormation(t: EquipoConfig, f: Esquema): void {
  ensureXI(t); if (!FORMATIONS[f] || t.formation === f) return;
  if (f === '4-4-2') { if (!t.xi.mid[3].name) { t.xi.mid[3] = t.xi.fwd[2]; t.xi.fwd[2] = emptySlot(); } }
  else { if (!t.xi.fwd[2].name) { t.xi.fwd[2] = t.xi.mid[3]; t.xi.mid[3] = emptySlot(); } }
  t.formation = f;
}

// ---- holograma ----
/** Resumen del camino a la final (se calcula a partir de los resultados cargados). */
function holoStats(path: RondaCamino[] | undefined) {
  const played = (path || []).filter(r => r.gf !== '' && r.gc !== '' && !isNaN(+r.gf) && !isNaN(+r.gc));
  const gf = played.reduce((a, r) => a + +r.gf, 0), gc = played.reduce((a, r) => a + +r.gc, 0);
  return { pj: played.length, gf, gc, dif: (gf - gc > 0 ? '+' : '') + (gf - gc), vallas: played.filter(r => +r.gc === 0).length };
}
/** Filas del holograma en orden (completa las que falten, sin repetir). */
function holoRows(S: Partial<Estado> | null | undefined): FilaHolo[] {
  const out: FilaHolo[] = [], seen = new Set<string>();
  for (const r of (S && Array.isArray(S.holoRows) ? S.holoRows : [])) if (r && HOLO_ROWS.some(h => h[0] === r.k) && !seen.has(r.k)) { seen.add(r.k); out.push({ k: r.k, on: r.on !== false }); }
  for (const [k] of HOLO_ROWS) if (!seen.has(k)) out.push({ k, on: true });
  return out;
}

// ---- logos ----
// Cada equipo lleva la referencia a su logo (team.logo = 'team1' | 'team2'): al intercambiar
// local/visita el nombre y el logo viajan juntos en un solo mensaje y nunca quedan desfasados.
function logoKey(S: Partial<Estado> | null | undefined, n: Lado): ClaveEquipo {
  const t = S && S[('team' + n) as ClaveEquipo], k = t && t.logo;
  return (k === 'team1' || k === 'team2') ? k : ('team' + n) as ClaveEquipo;
}
function teamLogo(S: Partial<Estado> | null | undefined, L: Logos, n: Lado): Url { return (L[logoKey(S, n)] || L[('team' + n) as ClaveEquipo]) as Url; }

/** Estado completo: rellena lo que falte con los valores por omisión (datos antiguos o parciales). */
function withDefaults(s?: Partial<Estado> | null): Estado {
  const o = deepMerge(structuredClone(DEFAULT_STATE), s || {});
  ensureXI(o.team1); ensureXI(o.team2);
  return o;
}

// ---- reloj ----
// Diferencia de reloj entre este equipo y el que envía los datos, para que el cronómetro
// coincida aunque los relojes de los dispositivos no estén exactamente iguales.
let clockSkew = 0;
function noteSkew(sentAt: number | undefined): void {
  if (!sentAt) return;
  const d = Date.now() - sentAt;
  if (Math.abs(d) < 10 * 60 * 1000) clockSkew = d;
}
function clockMs(c: Reloj): number {
  return c.baseMs + (c.running ? (Date.now() - clockSkew) - c.startedAt : 0);
}

// ---- grupos de datos (ConfigPartido / EstadoVivo) ----
const CLAVES_CONFIG: readonly ClaveConfig[] = ['subtitle', 'introTitle', 'introSub', 'resultTitle', 'halfTitle', 'stadium', 'champTitle', 'champSub',
  'colors', 'palette', 'palettes', 'bugSize', 'bugShape', 'lite', 'lineupFans', 'lineupMode', 'holoPos', 'holoStyle', 'holoRows', 'holoPlayer', 'pensStyle'];
const CLAVES_EQUIPO_CONFIG: readonly (keyof EquipoConfig)[] = ['logo', 'kit', 'name', 'abbr', 'formation', 'roster', 'xi', 'subs', 'holo'];
/** Vista de solo lectura de la configuración del partido. */
function configDe(S: Estado): ConfigPartido { return S as ConfigPartido; }
/** Vista de solo lectura del estado en vivo. */
function vivoDe(S: Estado): EstadoVivo { return S as EstadoVivo; }
