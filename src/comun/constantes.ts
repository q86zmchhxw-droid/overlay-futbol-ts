// =====================================================================================
// Constantes: valores que nunca cambian mientras corre la aplicación.
// =====================================================================================

const STATE_VERSION = '20261207-12';   // debe coincidir con ?v= en control.html y overlay.html

// Tres servidores públicos a la vez: cada mensaje sale por todos y se usa la primera copia que llega.
// Si uno se cae, los otros siguen. ?broker=URL usa uno solo; ?brokers=URL1,URL2 permite elegirlos, pero SOLO entre
// los conocidos o uno local (pruebas): un enlace no puede llevar el panel a un servidor ajeno (OWASP A02).
// Al agregar un servidor (p. ej. el EMQX privado), sumarlo aquí y en connect-src de la CSP (control.html y overlay.html).
const BROKERS_CONOCIDOS: readonly string[] = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const BROKERS: readonly string[] = (() => {
  const q = new URLSearchParams(location.search);
  const pedidos = (q.get('brokers') || q.get('broker') || '').split(',').map(x => x.trim())
    .filter(u => BROKERS_CONOCIDOS.includes(u) || /^wss?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/mqtt$/.test(u));
  return pedidos.length ? pedidos : BROKERS_CONOCIDOS;
})();
const BROKER_NAMES: readonly string[] = BROKERS.map(u => { try { return new URL(u).hostname.replace(/^(broker|test)\./, '').replace(/\.(io|com|org)$/, ''); } catch (e) { return u; } });
const TOPIC_BASE = 'overlayfutbol/v1/';

const ruta3 = (): RondaCamino[] => ['OCTAVOS', 'CUARTOS', 'SEMIFINAL'].map(round => ({ round, rival: '', gf: '', gc: '', pen: '' }));
// el once (xi) y los suplentes (subs) los completa ensureXI al crear el estado (igual que la versión original)
const equipoBase = (logo: 'team1' | 'team2', kit: string, name: string, abbr: string): Equipo => ({
  logo, kit, formation: '4-3-3', name, abbr, score: 0, yellow: 0, red: 0, goals: [], roster: '',
  holo: { path: ruta3(), scorers: [], staff: [] }
}) as Omit<Equipo, 'xi' | 'subs'> as Equipo;

const DEFAULT_STATE: Estado = {
  team1: equipoBase('team1', 'qui', 'ANFA QUILLOTA', 'QUI'),
  team2: equipoBase('team2', 'aflp', 'AFLP', 'AFLP'),
  subtitle: 'FINAL REGIONAL DE SELECCIONES · SUB 17',
  introTitle: 'FINAL REGIONAL DE SELECCIONES',
  introSub: 'SUB 17',
  resultTitle: 'RESULTADO FINAL',
  halfTitle: 'ENTRETIEMPO',
  stadium: '',
  champTitle: 'CAMPEÓN',          // banner de campeón
  champSub: 'SUB 17 · 2026',
  added: 0,
  period: '1T',
  colors: { main: '#0E4F22', dark: '#082812', accent: '#F9DF19' },
  palette: 'ARFA', palettes: [],   // paleta activa y paletas guardadas por el usuario ({ n, main, dark, accent })
  sys: { purge: 0 },               // orden "borrar archivos guardados en OBS" (marca de tiempo)
  clock: { running: false, startedAt: 0, baseMs: 0 },
  show: { bug: true, intro: false, result: false, half: false, pens: false, lineup: 0, holo: 0, champ: 0 },
  lite: false,          // modo liviano: sin efectos continuos en holograma e hinchas
  lineupFans: true,     // hinchas animados junto a la formación
  lineupMode: 'list',   // 'list' = lista con posición · 'pitch' = cancha con esquema
  holoPos: 'left',      // deja espacio para una persona al costado
  holoStyle: 'glass',   // 'glass' = translúcido (OBS) · 'solid' = sólido (chroma key)
  holoRows: [{ k: 'path', on: true }, { k: 'scorers', on: true }, { k: 'staff', on: true }],
  holoPlayer: true,     // jugador 3D a un costado del holograma, con los colores del equipo
  goal: { team: 0, id: 0 },
  cardEv: { team: 0, type: '', id: 0 },
  bugSize: 'm',
  bugShape: 'classic',
  music: { on: false, track: 'ini1', mode: 'loop', seq: 0, at: 0, pos: 0, duck: false, vol: 0.8, np: true, auto: true, fade: 4, ptrack: { ini: 'ini1', ent: 'ent1', fin: 'fin1' }, byTanda: 0 },
  tanda: { on: false, mode: 'manual', cur: '', at: 0, run: 0, prof: 'ent' },
  pensStyle: 'duel',
  pens: { t1: [], t2: [], slots: 5 },
  bib: { datos: {}, videos: [] },
  lock: { on: false }
};
/** Logos de omisión (vacío: los equipos y el torneo heredan de las bibliotecas; ver logoDeEquipo en modelo.ts). */
const DEFAULT_LOGOS: Logos = {};
/** Logos incluidos: están en ambas bibliotecas (equipos y asociaciones). Su id es el archivo (compatible con lo ya elegido). */
/** Versión de la biblioteca de logos de equipos (tema /logoseq). Las de antes de la separación se descartan. */
const VERSION_LOGOS_EQ = 2;
/** Copia en el navegador de la biblioteca de equipos (la clave anterior, pva2_logos_equipos, queda como respaldo). */
const BIB_EQ_LOCAL = 'pva2_logos_equipos2';
const LOGOS_INCLUIDOS: readonly LogoBib[] = [
  { id: 'logos/quillota.png', n: 'ANFA Quillota', src: 'logos/quillota.png', alias: ['quillota'], pre: true },
  { id: 'logos/aflp.png', n: 'AFLP', src: 'logos/aflp.png', alias: ['los placeres', 'aflp los placeres'], pre: true },
  { id: 'logos/arfa.png', n: 'ARFA V Región', src: 'logos/arfa.png', alias: ['arfa', 'arfa v region', 'arfa quinta region'], pre: true, solo: 'torneo' },
];

// ---- cuerpo técnico ----
const STAFF_ROLES = ['DIRECTOR TÉCNICO', 'AYUDANTE TÉCNICO', 'PREPARADOR FÍSICO', 'PREPARADOR DE ARQUEROS', 'KINESIÓLOGO', 'COORDINADOR', 'ASISTENTE TÉCNICO'] as const;
const STAFF_RX: readonly [string, RegExp][] = [   // se revisan en este orden (lo más específico primero), sobre texto en mayúscula y sin tildes
  ['PREPARADOR DE ARQUEROS', /PREPARADOR(?:A)? DE ARQUEROS|ENTRENADOR(?:A)? DE ARQUEROS|(^|[^A-Z])P\.?A\.?(?=[^A-Z]|$)/],
  ['PREPARADOR FÍSICO', /PREPARADOR(?:A)? FISIC[OA]|(^|[^A-Z])P\.?F\.?(?=[^A-Z]|$)/],
  ['ASISTENTE TÉCNICO', /ASISTENTE(?: TECNICO)?/],
  ['AYUDANTE TÉCNICO', /AYUDANTE(?: TECNICO)?|(^|[^A-Z])A\.?T\.?(?=[^A-Z]|$)/],
  ['DIRECTOR TÉCNICO', /DIRECTOR(?:A)? TECNIC[OA]|ENTRENADOR(?:A)?|(^|[^A-Z])D\.?T\.?(?=[^A-Z]|$)/],
  ['KINESIÓLOGO', /KINESIOLOG[OA]|(^|[^A-Z])KINE(?=[^A-Z]|$)/],
  ['COORDINADOR', /COORDINADOR(?:A)?/],
];

// ---- posiciones ----
const POSITIONS = ['ARQUERO', 'DEFENSA', 'MEDIOCAMPO', 'DELANTERO'] as const;
// Palabras que identifican una posición (texto en mayúscula y sin tildes) y palabras que solo la complementan.
const POS_WORDS: Record<string, string> = {
  ARQUERO: 'ARQUERO ARQUERA ARQUEROS PORTERO PORTERA GUARDAMETA GUARDAVALLAS GK ARQ POR',
  DEFENSA: 'DEFENSA DEFENSAS DEFENSOR DEFENSORA DEFENSORES DEF DF LATERAL LATERALES CENTRAL CENTRALES ZAGUERO ZAGUERA STOPPER LIBERO CARRILERO CARRILERA LD LI DFC',
  MEDIOCAMPO: 'MEDIOCAMPO MEDIOCAMPISTA MEDIOCAMPISTAS MEDIOCENTRO VOLANTE VOLANTES MEDIO MEDIOS MED MC MCD MCO MCI PIVOTE ENGANCHE INTERIOR',
  DELANTERO: 'DELANTERO DELANTERA DELANTEROS DEL DC PUNTA PUNTERO PUNTERA ATACANTE EXTREMO EXTREMA CENTRODELANTERO ARIETE'
};
const POS_QUAL = new Set('DE LA Y POR CENTRO CAMPO DERECHO DERECHA IZQUIERDO IZQUIERDA DER IZQ DCHO IZDO OFENSIVO OFENSIVA DEFENSIVO DEFENSIVA MIXTO MIXTA CREATIVO CREACION CONTENCION'.split(' '));
const POS_MAP: Record<string, string> = {}; Object.keys(POS_WORDS).forEach(p => POS_WORDS[p].split(' ').forEach(w => POS_MAP[w] = p));
// Palabras que también pueden ser parte de un nombre: solo cuentan como posición si hay un separador (" - ", ",", "(", tab).
const POS_WEAK = new Set('DEL DE POR DC LD LI DF MC MED PUNTA MEDIO CENTRAL INTERIOR LATERAL'.split(' '));

// ---- once titular ----
const FORMATIONS: Record<Esquema, readonly number[]> = { '4-3-3': [1, 4, 3, 3], '4-4-2': [1, 4, 4, 2] };   // arquero, defensas, medios, delanteros
const XI_KEYS = ['gk', 'def', 'mid', 'fwd'] as const;
type ClaveXI = typeof XI_KEYS[number];
const XI_POS: Record<ClaveXI, string> = { gk: 'ARQUERO', def: 'DEFENSA', mid: 'MEDIOCAMPO', fwd: 'DELANTERO' };
const XI_MAX: Record<ClaveXI, number> = { gk: 1, def: 4, mid: 4, fwd: 3 };

// ---- holograma ----
const HOLO_ROWS: readonly [FilaHolo['k'], string][] = [['path', 'Rondas y rivales'], ['scorers', 'Goleadores'], ['staff', 'Cuerpo técnico']];
