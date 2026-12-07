// =====================================================================================
// PlanTanda: datos y lógica de la tanda comercial (sin nada visual): tipos de bloque, plantillas,
// perfiles, secuencia (qué bloque corresponde en cada instante), tiempos y reparto automático.
// Los datos del partido (nombres, escudos, marcador, goles, tarjetas) se heredan siempre del marcador global.
// =====================================================================================
const TND_ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const TND_esc = (s: unknown): string => String(s ?? '').replace(/[&<>"]/g, c => TND_ESC[c]);
const TND_br = (s: unknown): string => TND_esc(s).replace(/\n/g, '<br>');
const TND_lines = (s: unknown): string[] => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
const TND_id = (): string => 'b' + Math.random().toString(36).slice(2, 9);

// Campos editables de cada tipo: [clave, etiqueta, tipo, (sub-campos, máximo)]
// Campos: [clave, etiqueta, tipo de campo, (opciones o sub-campos), (máximo)]
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CampoTanda = [string, string, string, any?, number?];
const TND_TYPES: Record<string, { name: string; sync?: string; f: CampoTanda[] }> = {
  open:  { name: 'Cortina de entrada', f: [['title', 'Título', 'text'], ['sub', 'Subtítulo', 'text'], ['logo', 'Logo (vacío = logo de la liga)', 'img'], ['logo2', 'Segundo logo (opcional)', 'img'], ['c1', 'Color franja 1', 'color'], ['c2', 'Color franja 2', 'color']] },
  match: { name: 'Ficha del partido', sync: 'Escudos y nombres completos desde el marcador.', f: [['comp', 'Competencia', 'text'], ['phase', 'Fase', 'text'], ['venue', 'Estadio', 'text'], ['date', 'Fecha', 'text'], ['time', 'Hora', 'text']] },
  path:  { name: 'Camino a la final', sync: 'Resultados cargados en el Holograma de cada equipo (Pre-partido → Holograma).', f: [['title', 'Título', 'text']] },
  xi:    { name: 'Formación titular', sync: 'Titulares, esquema y DT desde Pre-partido → Formaciones y Holograma.', f: [['team', 'Equipo', 'sel', [['1', 'Equipo 1 (local)'], ['2', 'Equipo 2 (visita)']]], ['title', 'Título', 'text']] },
  refs:  { name: 'Árbitros y cuerpos técnicos', sync: 'Los directores técnicos se toman del cuerpo técnico cargado en el Holograma.', f: [['title', 'Título', 'text'], ['ref', 'Árbitro central', 'text'], ['a1', 'Asistente 1', 'text'], ['a2', 'Asistente 2', 'text'], ['fourth', 'Cuarto árbitro', 'text']] },
  count: { name: 'Cuenta regresiva al inicio', sync: 'Dura exactamente los minutos indicados.', f: [['title', 'Título', 'text'], ['mins', 'Minutos', 'num'], ['sub', 'Texto inferior', 'text']] },
  kickoff: { name: 'Cortina de inicio', sync: 'Escudos desde el marcador.', f: [['title', 'Título', 'text'], ['sub', 'Texto inferior', 'text']] },
  fulltime: { name: 'Final del partido', sync: 'Resultado, escudos y penales desde el marcador.', f: [['title', 'Título', 'text'], ['sub', 'Texto inferior', 'text']] },
  mvp:   { name: 'Figura del partido', f: [['title', 'Título', 'text'], ['team', 'Equipo', 'sel', [['1', 'Equipo 1'], ['2', 'Equipo 2']]], ['num', 'Número', 'text'], ['player', 'Jugador', 'text'], ['note', 'Detalle (opcional)', 'text'], ['photo', 'Foto (opcional)', 'img']] },
  champ: { name: 'Campeón', sync: 'Muestra el banner de campeón (cinta, hinchas y fuegos artificiales) con los colores del equipo. En automático, el campeón sale del marcador y, si hay empate, de los penales.', f: [['team', 'Equipo campeón', 'sel', [['auto', 'Automático: el ganador según el marcador y los penales'], ['1', 'Equipo 1'], ['2', 'Equipo 2']]], ['info', 'Bajo la cinta', 'sel', [['full', 'Nombre del campeón y resultado'], ['name', 'Solo el nombre del campeón'], ['none', 'Nada (solo la cinta)']]]] },
  credits: { name: 'Créditos de la transmisión', sync: 'La velocidad define cuánto dura el desplazamiento: el bloque dura lo necesario para que pasen todos los créditos.', f: [['title', 'Título', 'text'], ['lines', 'Créditos · una por línea: cargo | nombre', 'area'], ['speed', 'Velocidad del texto', 'sel', [['mlenta', '🐢 Muy lenta'], ['lenta', 'Lenta'], ['normal', 'Normal'], ['rapida', '🐇 Rápida']]], ['logo', 'Logo', 'img']] },
  bye:   { name: 'Cortina de despedida', f: [['title', 'Título', 'text'], ['sub', 'Texto inferior', 'text'], ['logo', 'Logo', 'img'], ['ig', 'Instagram', 'text'], ['wa', 'WhatsApp', 'text']] },
  res:   { name: 'Resumen del partido', sync: 'Nombres, escudos, marcador, goles y tarjetas se toman del marcador global.', f: [['head', 'Encabezado', 'text'], ['gl', 'Título de goles', 'text'], ['cl', 'Título de tarjetas', 'text']] },
  pres:  { name: 'Presentado por', f: [['lead', 'Texto superior', 'text'], ['logo', 'Logo del auspiciador', 'img'], ['icon', 'Ícono si no hay logo (emoji)', 'text'], ['name', 'Nombre (Enter = 2ª línea)', 'area'], ['slogan', 'Lema', 'text'], ['info', 'Dirección / info', 'text'], ['ig', 'Instagram', 'text'], ['wa', 'WhatsApp', 'text'], ['col', 'Color del nombre', 'color'], ['icol', 'Color del círculo del ícono', 'color'], ['card', 'Color de la tarjeta', 'color']] },
  avA:   { name: 'Aviso pantalla completa', f: [['brand', 'Negocio', 'text'], ['img', 'Foto del producto', 'img'], ['icon', 'Ícono si no hay foto (emoji)', 'text'], ['head', 'Título (Enter = 2ª línea)', 'area'], ['desc', 'Descripción', 'text'], ['pTop', 'Texto sobre el precio', 'text'], ['price', 'Precio u oferta', 'text'], ['pBot', 'Texto bajo el precio', 'text'], ['phone', 'Teléfono', 'text'], ['addr', 'Dirección', 'text'], ['ig', 'Instagram', 'text'], ['wa', 'WhatsApp', 'text'], ['circ', 'Color del círculo', 'color'], ['tag', 'Color del sello', 'color'], ['bar', 'Color de la barra inferior', 'color']] },
  avB:   { name: 'Aviso marco en L', f: [['logo', 'Logo', 'img'], ['icon', 'Ícono si no hay logo (emoji)', 'text'], ['name', 'Nombre (Enter = 2ª línea)', 'area'], ['slogan', 'Lema', 'text'], ['offers', 'Ofertas que rotan · una por línea: texto | destacado | texto chico', 'area'], ['ticker', 'Cinta inferior (separa con ·)', 'text'], ['contact', 'Contacto', 'text'], ['ig', 'Instagram', 'text'], ['wa', 'WhatsApp', 'text'], ['col', 'Color del marco', 'color'], ['col2', 'Color del marco (degradado)', 'color']] },
  avC:   { name: 'Muro de auspiciadores', f: [['small', 'Texto pequeño', 'text'], ['title', 'Título', 'text'], ['items', 'Auspiciadores (hasta 9)', 'list', [['img', 'Logo', 'img'], ['icon', 'Ícono (emoji)', 'text'], ['name', 'Nombre', 'text'], ['cat', 'Rubro', 'text'], ['ig', 'Instagram', 'text'], ['wa', 'WhatsApp', 'text']], 9]] },
  promo: { name: 'Autopromoción', f: [['q1', 'Pregunta', 'text'], ['q2', 'Pregunta (destacado)', 'text'], ['items', 'Lista (una por línea)', 'area'], ['media', 'Pantalla inclinada', 'sel', [['draw', '🏟️ Dibujo: cancha con el marcador'], ['video', '🎬 Video: 2 repeticiones en secuencia y bucle'], ['photo', '🖼️ Foto: la que subas abajo']]], ['img', 'Foto (para la opción Foto)', 'img'], ['ig', 'Instagram', 'text'], ['wa', 'WhatsApp', 'text']] },
  tor:   { name: 'Próximos partidos', f: [['small', 'Texto pequeño', 'text'], ['title', 'Título', 'text'], ['items', 'Partidos (hasta 4)', 'list', [['date', 'Fecha', 'text'], ['time', 'Hora', 'text'], ['home', 'Local', 'text'], ['away', 'Visita', 'text']], 4], ['msg', 'Mensaje final', 'text']] },
  vArfa: { name: 'Video ARFA SUB 17', sync: 'Video a pantalla completa, sin sonido. Dura lo que dura el video.', f: [['clip', 'Versión', 'sel', [['arfa-verde', '🟢 Verde']]]] },
  vPva:  { name: 'Video PVA SPORT', sync: 'Video a pantalla completa, sin sonido. Dura lo que dura el video.', f: [['clip', 'Versión', 'sel', [['pva-negro', '⚫ Negro'], ['pva-rojo', '🔴 Rojo vino'], ['pva-azul', '🔵 Azul'], ['pva-negro-v2', '⚫ Negro · versión 2']]]] },
  vUser: { name: 'Video de la Biblioteca', sync: 'Un video que subiste en la pestaña Biblioteca. Pantalla completa, sin sonido. Dura lo que dura el video.', f: [['clip', 'Video', 'sel', [['', '— Aún no hay videos en la Biblioteca —']]]] },
  close: { name: 'Cortina de salida', sync: 'Los escudos son los de los equipos del marcador.', f: [['small', 'Texto pequeño', 'text'], ['title', 'Título', 'text'], ['secs', 'Segundos de cuenta regresiva', 'num']] }
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TND_BASE: Record<string, { dur: number; [k: string]: any }> = {
  open:  { dur: 6, title: 'ENTRETIEMPO', sub: 'FINAL REGIONAL DE SELECCIONES · SUB 17', logo: '', logo2: '', c1: '#F9DF19', c2: '#0E4F22' },
  match: { dur: 10, comp: 'FINAL REGIONAL DE SELECCIONES SUB 17', phase: 'GRAN FINAL', venue: 'ESTADIO SAUSALITO', date: 'VIERNES 5 DE DICIEMBRE', time: '15:00 HRS' },
  path:  { dur: 12, title: 'CAMINO A LA FINAL' },
  xi:    { dur: 12, team: '1', title: 'FORMACIÓN TITULAR' },
  refs:  { dur: 10, title: 'ÁRBITROS Y CUERPOS TÉCNICOS', ref: 'NOMBRE APELLIDO', a1: 'NOMBRE APELLIDO', a2: 'NOMBRE APELLIDO', fourth: 'NOMBRE APELLIDO' },
  count: { dur: 300, mins: 5, title: 'EL PARTIDO COMIENZA EN', sub: 'FINAL REGIONAL DE SELECCIONES · SUB 17' },
  kickoff: { dur: 6, title: '¡COMIENZA LA FINAL!', sub: 'SUB 17 · 2026' },
  fulltime: { dur: 8, title: 'FINAL DEL PARTIDO', sub: 'FINAL REGIONAL DE SELECCIONES · SUB 17' },
  mvp:   { dur: 10, title: 'FIGURA DEL PARTIDO', team: '1', num: '10', player: 'NOMBRE DEL JUGADOR', note: '', photo: '' },
  champ: { dur: 12, team: 'auto', info: 'full' },
  credits: { dur: 14, speed: 'lenta', title: 'EQUIPO DE TRANSMISIÓN', lines: 'PRODUCCIÓN | PVA SPORT\nRELATO | NOMBRE APELLIDO\nCOMENTARIOS | NOMBRE APELLIDO\nCÁMARAS | NOMBRE APELLIDO\nREPETICIONES | NOMBRE APELLIDO\nGRÁFICOS | PVA SPORT', logo: 'logos/pva.png' },
  bye:   { dur: 10, title: '¡GRACIAS POR ACOMPAÑARNOS!', sub: 'NOS VEMOS EN LA PRÓXIMA TRANSMISIÓN', logo: 'logos/pva.png', ig: '@pvasport', wa: '+56 9 3872 1239' },
  res:   { dur: 10, head: 'RESUMEN · PRIMER TIEMPO', gl: 'GOLES', cl: 'TARJETAS' },
  pres:  { dur: 8, lead: 'ESTE PARTIDO ES PRESENTADO POR', logo: '', icon: '⚽', name: 'DEPORTES\nEL GOLAZO', slogan: 'TODO PARA TU EQUIPO', info: '📍 Av. Ejemplo 123, Viña del Mar · Camisetas, balones y calzado', ig: '@deporteselgolazo', wa: '+56 9 1111 2222', col: '#C62828', icol: '#E53935', card: '#FFFFFF' },
  avA:   { dur: 12, brand: 'SANGUCHERÍA LA ESQUINA', img: '', icon: '🥪', head: 'COMBO\nENTRETIEMPO', desc: 'Churrasco italiano + bebida 500 cc', pTop: 'SOLO', price: '$3.990', pBot: 'HOY', phone: '📲 +56 9 1234 5678', addr: '📍 Calle Ejemplo 456', ig: '@laesquina', wa: '', circ: '#F0A23A', tag: '#E53935', bar: '#F9DF19' },
  avB:   { dur: 14, logo: '', icon: '🔧', name: 'FERRETERÍA\nEL TORNILLO', slogan: 'DESDE 1998', offers: 'TALADROS | -20%\nPINTURAS | 2x1\nDESPACHO | GRATIS | en tu comuna', ticker: 'HERRAMIENTAS · PINTURAS · GASFITERÍA · ELECTRICIDAD · MATERIALES DE CONSTRUCCIÓN · ABIERTO DOMINGO', contact: '📍 Calle Ejemplo 789', ig: '@eltornillo', wa: '+56 9 8765 4321', col: '#123F8A', col2: '#0B2557' },
  avC:   { dur: 10, small: 'GRACIAS A', title: 'AUSPICIAN ESTA TRANSMISIÓN', items: [
    { img: '', icon: '⚽', name: 'DEPORTES EL GOLAZO', cat: 'ARTÍCULOS DEPORTIVOS', ig: '@elgolazo' }, { img: '', icon: '🥪', name: 'SANGUCHERÍA LA ESQUINA', cat: 'COMIDA RÁPIDA', wa: '+56 9 1234 5678' }, { img: '', icon: '🔧', name: 'FERRETERÍA EL TORNILLO', cat: 'HERRAMIENTAS' },
    { img: '', icon: '🚗', name: 'TALLER DON LUCHO', cat: 'MECÁNICA' }, { img: '', icon: '🥖', name: 'PANADERÍA TRIGO DE ORO', cat: 'PAN AMASADO' }, { img: '', icon: '💊', name: 'FARMACIA DEL BARRIO', cat: 'SALUD' }] },
  promo: { dur: 12, media: 'video', q1: '¿QUIERES TU PARTIDO', q2: 'TRANSMITIDO ASÍ?', items: 'Marcador y estadísticas en vivo\nRepeticiones de goles\nGráficos 3D, hologramas y celebraciones\nEn vivo por Instagram, YouTube o Facebook', img: '', ig: '@tu_cuenta', wa: '+56 9 XXXX XXXX' },
  tor:   { dur: 10, small: 'NO TE LO PIERDAS', title: 'PRÓXIMOS PARTIDOS', items: [
    { date: 'SÁB 12 DIC', time: '16:00 hrs', home: 'VILLA ALEMANA', away: 'LIMACHE' }, { date: 'DOM 13 DIC', time: '11:00 hrs', home: 'CONCÓN', away: 'QUILPUÉ' }, { date: 'DOM 13 DIC', time: '17:30 hrs', home: 'VIÑA DEL MAR', away: 'VALPARAÍSO' }], msg: '📺 Transmisiones en vivo por nuestro Instagram · ¡Gracias por acompañarnos!' },
  vArfa: { dur: 5, clip: 'arfa-verde' },
  vPva:  { dur: 5, clip: 'pva-negro' },
  vUser: { dur: 5, clip: '' },
  close: { dur: 11, small: 'VOLVEMOS A LA CANCHA', title: 'COMIENZA EL SEGUNDO TIEMPO', secs: 10 }
};
const TND_block = (type: string, over?: Partial<BloqueTanda>): BloqueTanda => Object.assign({ id: TND_id(), type, on: true, label: '' }, JSON.parse(JSON.stringify(TND_BASE[type])), over || {});
// Tres perfiles de tanda: Comienzo (antes del partido), Entretiempo y Final (después del partido)
const TND_PROFS: readonly [PerfilTanda, string, string][] = [['ini', 'Comienzo', '🟢'], ['ent', 'Entretiempo', '⏸️'], ['fin', 'Final', '🏁']];
const TND_PNAME = Object.fromEntries(TND_PROFS.map(([k, n]) => [k, n])) as Record<PerfilTanda, string>;
const TND_DEFPROF = (): Record<PerfilTanda, PerfilTandaDatos> => ({
  ini: { stripT: 'PREVIA', blocks: [
    TND_block('open', { title: 'BIENVENIDOS', logo2: 'logos/pva.png', label: 'Cortina de bienvenida' }), TND_block('match'), TND_block('path'),
    TND_block('xi', { team: '1' }), TND_block('xi', { team: '2' }), TND_block('refs'),
    TND_block('pres'), TND_block('avA'), TND_block('avC'), TND_block('count'), TND_block('kickoff')] },
  ent: { stripT: 'ENTRETIEMPO', blocks: ['open', 'res', 'pres', 'avA', 'avB', 'avC', 'promo', 'tor', 'close'].map(t => TND_block(t)) },
  fin: { stripT: 'FINAL', blocks: [
    TND_block('fulltime'), TND_block('res', { head: 'RESUMEN DEL PARTIDO' }), TND_block('mvp'), TND_block('champ'),
    TND_block('avC', { small: 'AUSPICIADORES', title: 'GRACIAS POR HACER POSIBLE ESTA TRANSMISIÓN', label: 'Agradecimientos' }),
    TND_block('credits'), TND_block('promo'), TND_block('tor'), TND_block('bye')] }
});
const TND_EX = (): Tanda => ({
  g: { main: '#0E4F22', dark: '#082812', acc: '#F9DF19', wm: 'logos/pva.png', strip: true, endOff: true },
  profiles: TND_DEFPROF(),
  tpl: []
});
// T.blocks = bloques del perfil en uso (no se guarda: solo atajo)
function TND_useProf(T: Tanda, p: PerfilTanda): Tanda {
  if (!T.profiles[p]) p = 'ent';
  Object.defineProperty(T, '_prof', { value: p, writable: true, configurable: true, enumerable: false });
  if (!Object.getOwnPropertyDescriptor(T, 'blocks') || Object.getOwnPropertyDescriptor(T, 'blocks')!.enumerable)
    { delete T.blocks; Object.defineProperty(T, 'blocks', { get() { return this.profiles[this._prof].blocks; }, set(v) { this.profiles[this._prof].blocks = v; }, configurable: true, enumerable: false }); }
  return T;
}
// Completa datos guardados con versiones anteriores (una sola tanda → perfil Entretiempo; ids, campos nuevos)
function TND_fix(T: Tanda | null | undefined): Tanda {
  if (!T || (!T.profiles && !Array.isArray(T.blocks))) T = TND_EX();
  const def = TND_DEFPROF(), prev = T._prof;
  if (!T.profiles) {   // formato anterior: la tanda existente pasa a ser el perfil Entretiempo
    const old = T.blocks; delete T.blocks;
    T.profiles = { ini: def.ini, ent: { stripT: String((T.g && T.g.stripT) || 'ENTRETIEMPO'), blocksTotal: (T.g && T.g.blocksTotal) as number | undefined, blocks: old || [] }, fin: def.fin };
  }
  T.g = Object.assign(TND_EX().g, T.g || {}); T.tpl = Array.isArray(T.tpl) ? T.tpl : [];
  const seen = new Set();
  for (const [k] of TND_PROFS) {
    const P = T.profiles[k] = Object.assign({ stripT: def[k].stripT }, T.profiles[k] || def[k]);
    P.blocks = (Array.isArray(P.blocks) ? P.blocks : def[k].blocks).filter(b => b && TND_TYPES[b.type]).map(b => Object.assign({ id: TND_id(), on: true, label: '' }, JSON.parse(JSON.stringify(TND_BASE[b.type])), b));
    P.blocks.forEach(b => { if (seen.has(b.id)) b.id = TND_id(); seen.add(b.id); });
    P.blocks.forEach(b => { if (b.type === 'vArfa' && !TND_CLIPS[b.clip]) b.clip = 'arfa-verde'; });   // versión retirada (ARFA Azul) → Verde
  }
  return TND_useProf(T, prev || 'ent');
}
// Plantillas para nuevos bloques (contenido de muestra para reemplazar)
const TND_TPL: readonly { type: string; ic: string; desc: string; b: Partial<BloqueTanda> }[] = [
  { type: 'pres', ic: '🏆', desc: 'Auspiciador principal en tarjeta que gira', b: { lead: 'ESTE PARTIDO ES PRESENTADO POR', logo: '', icon: '⭐', name: 'NOMBRE DEL\nAUSPICIADOR', slogan: 'TU LEMA AQUÍ', info: '📍 Dirección · rubro o productos', col: '#0E4F22', icol: '#F9DF19', card: '#FFFFFF' } },
  { type: 'avA', ic: '🖼️', desc: 'Producto, oferta con precio y contacto', b: { brand: 'NOMBRE DEL NEGOCIO', img: '', icon: '🛍️', head: 'TÍTULO DE\nLA OFERTA', desc: 'Descripción del producto o servicio', pTop: 'SOLO', price: '$0.000', pBot: 'HOY', phone: '📲 +56 9 0000 0000', addr: '📍 Dirección del local', circ: '#F0A23A', tag: '#E53935', bar: '#F9DF19' } },
  { type: 'avB', ic: '📐', desc: 'Marco en L: se sigue viendo la cancha', b: { logo: '', icon: '🏪', name: 'NOMBRE DEL\nNEGOCIO', slogan: 'TU LEMA', offers: 'OFERTA 1 | -10%\nOFERTA 2 | 2x1\nOFERTA 3 | GRATIS | detalle', ticker: 'PRODUCTO 1 · PRODUCTO 2 · PRODUCTO 3 · HORARIO DE ATENCIÓN', contact: '📲 +56 9 0000 0000 · 📍 Dirección', col: '#123F8A', col2: '#0B2557' } },
  { type: 'avC', ic: '🧱', desc: 'Logos de todos los auspiciadores', b: { small: 'GRACIAS A', title: 'AUSPICIAN ESTA TRANSMISIÓN', items: [{ img: '', icon: '⭐', name: 'AUSPICIADOR 1', cat: 'RUBRO' }, { img: '', icon: '⭐', name: 'AUSPICIADOR 2', cat: 'RUBRO' }, { img: '', icon: '⭐', name: 'AUSPICIADOR 3', cat: 'RUBRO' }] } }
];
// Videos propios (1080p, sin audio, optimizados para web): duración de cada uno en segundos
const TND_CLIPS: Record<string, number> = { 'arfa-verde': 5, 'pva-negro': 5, 'pva-rojo': 5, 'pva-azul': 5, 'pva-negro-v2': 5 };
const TND_VTYPES: readonly string[] = ['vArfa', 'vPva', 'vUser'];
/** Videos de la Biblioteca: 'u_<id>' → ruta en el repositorio (videos/usuario/…). Los registra BibliotecaRecursos.sincronizarVideos. */
const TND_UCLIPS: Record<string, Url> = {};
const TND_clipSrc = (b: BloqueTanda): Url => b.type === 'vUser' ? (TND_UCLIPS[b.clip] || '') : 'videos/clips/' + (TND_CLIPS[b.clip] ? b.clip : TND_BASE[b.type].clip) + '.mp4';
const TND_OTHER: readonly string[] = ['open', 'match', 'path', 'xi', 'refs', 'count', 'kickoff', 'res', 'promo', 'tor', 'close', 'fulltime', 'mvp', 'champ', 'credits', 'bye'];
// Videos de la autopromoción (720p, sin audio): se reproducen uno tras otro, en bucle
const TND_VIDEOS: readonly Url[] = ['videos/promo1.mp4', 'videos/promo2.mp4'];

const TND_media = (b: BloqueTanda): string => b.media || (b.img ? 'photo' : 'draw');
const TND_OIC: Record<string, string> = { vArfa: '🎞️', vPva: '🎞️', vUser: '📚', open: '🎬', res: '📊', promo: '📣', tor: '📅', close: '⏱️', match: '🆚', path: '🛤️', xi: '📋', refs: '🧑‍⚖️', count: '⏳', kickoff: '💥', fulltime: '🏁', mvp: '⭐', champ: '🏆', credits: '🎞️', bye: '👋' };
const TND_NOSTRIP: readonly string[] = ['vArfa', 'vPva', 'vUser', 'open', 'close', 'avA', 'avB', 'res', 'count', 'kickoff', 'fulltime', 'champ', 'bye', 'mvp'];

// ── Datos del partido (siempre del marcador global) ──
interface DatosEquipoTanda { name: string; abbr: string; logo: Url; score: number; yellow: number; red: number; goals: string[]; kit: string; pens: number; hasPens: boolean }
function TND_match(S: Estado, L?: Logos | null): DatosEquipoTanda[] {
  const t = (n: Lado): Partial<Equipo> => S[('team' + n) as ClaveEquipo] || {}, logo = (n: Lado) => (typeof teamLogo === 'function' ? teamLogo(S, (L || {}) as Logos, n) : '') || '';
  const mn = (g: Gol) => (g.min == null ? '' : String(g.min)).trim().replace(/['’´"]+$/, '');   // "12'" o "12" → 12'
  const goals = (n: Lado) => (t(n).goals || []).filter(g => (g.name || '').trim() || mn(g)).map(g => `${mn(g) ? mn(g) + "' " : ''}${(g.name || '').trim()}`.trim());
  const pens = (n: Lado) => (((S.pens || {}) as Partial<Penales>)[('t' + n) as 't1' | 't2'] || []).filter(x => x === 'g').length, hasPens = (((S.pens || {}) as Partial<Penales>).t1 || []).length + (((S.pens || {}) as Partial<Penales>).t2 || []).length > 0;
  return ([1, 2] as Lado[]).map(n => ({ name: t(n).name || '', abbr: t(n).abbr || '', logo: logo(n), score: t(n).score ?? 0, yellow: t(n).yellow || 0, red: t(n).red || 0, goals: goals(n),
    kit: t(n).kit || (n === 1 ? 'qui' : 'aflp'), pens: pens(n), hasPens }));
}
// Resultado final según el marcador: los penales solo cuentan si el partido terminó empatado.
// w = ganador (1 o 2; 0 = todavía sin ganador: empate sin penales o penales igualados)
function TND_final(S: Estado, L?: Logos | null) {
  const m = TND_match(S, L), tie = m[0].score === m[1].score, pen = tie && m[0].hasPens;
  const w: 0 | 1 | 2 = !tie ? (m[0].score > m[1].score ? 1 : 2) : pen && m[0].pens !== m[1].pens ? (m[0].pens > m[1].pens ? 1 : 2) : 0;
  const txt = `${m[0].abbr || m[0].name} ${m[0].score} - ${m[1].score} ${m[1].abbr || m[1].name}` + (pen ? ` · PENALES ${m[0].pens} - ${m[1].pens}` : '');
  return { w, tie, pen, m, txt };
}
function TND_winner(S: Estado): 0 | 1 | 2 { return TND_final(S).w; }
// Equipo campeón de un bloque "Campeón" (automático = el ganador del marcador; 0 = aún no hay ganador)
const TND_champN = (b: BloqueTanda, S: Estado): 0 | 1 | 2 => b.team === 'auto' || !b.team ? TND_winner(S) : (+b.team === 2 ? 2 : 1);
const TND_KIT: Record<string, [Color, Color, Color]> = { qui: ['#2F62D0', '#F2DA45', '#1B3F93'], aflp: ['#FFD21F', '#1E8E3E', '#C9A400'] };
const TND_dt = (t: Partial<Equipo>): string => { const st = ((t.holo || {}) as Partial<Holograma>).staff || []; const d = st.find(x => /DIRECTOR/.test(x.role || '')) || st.find(x => /TÉCNICO|ENTRENADOR/.test(x.role || '')); return d ? d.name : ''; };
// Firma de lo que cada bloque toma del marcador (para redibujar solo si cambia)
function TND_sig(b: BloqueTanda, S: Estado | null, L?: Logos | null): string {
  if (!S) return '';
  const m = TND_match(S, L);
  if (b.type === 'res') return JSON.stringify(m);
  if (b.type === 'close') return m[0].logo + '|' + m[1].logo;
  if (b.type === 'open') return b.logo ? '' : (S ? leagueLogo(S, L) : '');
  if (b.type === 'promo') return TND_media(b) === 'draw' ? m.map(x => x.abbr + x.score).join('|') + (S && leagueLogo(S, L) ? 'L' : '') : '';
  if (['match', 'kickoff', 'count', 'fulltime', 'mvp', 'champ'].includes(b.type)) return JSON.stringify(m) + (b.type === 'champ' ? TND_winner(S) : '');
  if (b.type === 'path') return JSON.stringify([m[0].name, m[0].logo, m[1].name, m[1].logo, (S.team1.holo || {}).path, (S.team2.holo || {}).path]);
  if (b.type === 'xi') { const t = S[b.team === '2' ? 'team2' : 'team1']; return JSON.stringify([t.name, t.formation, t.xi, (t.holo || {}).staff, m.map(x => x.logo)]); }
  if (b.type === 'refs') return JSON.stringify([m.map(x => x.name + x.logo), TND_dt(S.team1), TND_dt(S.team2)]);
  return '';
}

// ── Secuencia: qué bloque corresponde en un instante (igual en todos los equipos conectados) ──
// ctl = S.tanda = { on, mode:'manual'|'auto', cur:<id de bloque>, at:<ms inicio> }
// la cortina de salida dura exactamente sus segundos de cuenta regresiva; el resto, su duración
// Créditos: el texto sube a velocidad fija (px/s) y el bloque dura lo necesario para que pasen todos
const TND_RSPD: Record<string, number> = { mlenta: 55, lenta: 75, normal: 100, rapida: 140 };
function TND_roll(b: BloqueTanda) {
  const n = TND_lines(b.lines).length, dist = 1080 + 150 + n * 132;   // desde abajo hasta que sale el último crédito por arriba
  const secs = Math.round(dist / (TND_RSPD[b.speed] || TND_RSPD.lenta) * 10) / 10;
  return { dist, secs, need: Math.ceil(secs) + 1 };
}
const TND_secs = (b: BloqueTanda): number => b.type === 'credits' ? Math.max(Math.round(+(b.dur as number) || 8), TND_roll(b).need) : TND_VTYPES.includes(b.type) ? (TND_CLIPS[b.clip] || TND_CLIPS[TND_BASE[b.type].clip] || 5) : b.type === 'close' ? Math.max(1, Math.round(+b.secs || 10)) : b.type === 'count' ? Math.max(1, Math.round(+b.mins || 5)) * 60 : Math.max(2, Math.round(+(b.dur as number) || 8));
const TND_segDur = (b: BloqueTanda): number => TND_secs(b) * 1000;
interface PasoTanda { idx: number; ended?: boolean; start?: number; key?: string; prog?: number; elapsed?: number; total?: number }
/** Qué bloque corresponde en el instante now (ctl = S.tanda). */
function TND_plan(T: Tanda | null | undefined, c: TandaAlAire | null | undefined, now: number): PasoTanda {
  const P = T && c && T.profiles && T.profiles[c.prof || 'ent'];
  if (!P || !c.on || !P.blocks.length) return { idx: -1 };
  const B = P.blocks;
  let i = B.findIndex(b => b.id === c.cur); if (i < 0) i = Math.max(0, B.findIndex(b => b.on));
  let start = c.at || now, t = now - start;
  if (c.mode !== 'auto') {
    const b = B[i];
    if (b.type === 'close' && T.g.endOff && t > TND_segDur(b)) return { idx: -1, ended: true };
    return { idx: i, start, key: b.id + '@' + start };
  }
  // duración total de la secuencia que arrancó en el bloque elegido
  let total = 0; for (let k = i, first = true; k < B.length; k++) if (first || B[k].on) { total += TND_segDur(B[k]); first = false; }
  const t0 = t;
  for (let guard = 0; guard < 500; guard++) {
    const b = B[i], d = TND_segDur(b);
    if (t < d) return { idx: i, start, key: b.id + '@' + start, prog: t / d, elapsed: t0, total };
    let j = i + 1; while (j < B.length && !B[j].on) j++;
    if (j >= B.length) return T.g.endOff ? { idx: -1, ended: true } : { idx: i, start, key: b.id + '@' + start, prog: 1, elapsed: total, total };
    t -= d; start += d; i = j;
  }
  return { idx: -1, ended: true };
}

// ── Tiempo total y reparto automático ──
const TND_fmt = (sec: number): string => { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
const TND_parseTime = (x: unknown): number => { const v = String(x || '').trim(); const m = v.match(/^(\d+)\s*[:.]\s*(\d{1,2})$/); if (m) return +m[1] * 60 + +m[2]; const n = parseFloat(v.replace(',', '.')); return isFinite(n) ? Math.round(n) : NaN; };
// Suma de los bloques incluidos (☑): bloques + cortina de salida por separado
function TND_total(T: Tanda) {
  let blocks = 0, close = 0, count = 0, n = 0;
  (T.blocks || []).forEach(b => { if (!b.on) return; n++; if (b.type === 'close') close += TND_secs(b); else if (b.type === 'count') count += TND_secs(b); else blocks += TND_secs(b); });
  return { blocks, close, count, total: blocks + close + count, n };
}
// Más tiempo para autopromoción, presentado por y muro de auspiciadores
const TND_PRIO: Record<string, number> = { promo: 1.6, pres: 1.6, avC: 1.6 };
// Mínimo por tipo para que la animación de cada bloque alcance a verse completa
const TND_MIN: Record<string, number> = { open: 5, res: 6, pres: 6, avA: 7, avB: 9, avC: 7, promo: 7, tor: 6, match: 6, path: 7, xi: 8, refs: 6, kickoff: 4, fulltime: 5, mvp: 6, champ: 8, credits: 8, bye: 5 };
const TND_minOf = (b: BloqueTanda): number => b.type === 'credits' ? Math.max(TND_MIN.credits, TND_roll(b).need) : (TND_MIN[b.type] || 5);
const TND_weight = (b: BloqueTanda): number => TND_BASE[b.type].dur * (TND_PRIO[b.type] || 1);
// Reparte "total" segundos entre los bloques incluidos (sin la cortina de salida y sin los que tienen candado 🔒).
// Proporcional a un peso fijo por tipo (no se acumula al repetir), respeta mínimos y suma exacto.
// Devuelve { ok, durs: {id: seg}, min, msg }
function TND_distribute(T: Tanda, total: number): { ok: boolean; durs?: Record<string, number>; min?: number; msg?: string } {
  total = Math.round(+total);
  const TB = T.blocks || [];
  const inc = TB.filter(b => b.on && b.type !== 'close' && b.type !== 'count');
  const fixedT = (b: BloqueTanda) => b.lock || TND_VTYPES.includes(b.type);   // los videos duran lo que dura el video
  const locked = inc.filter(fixedT), free = inc.filter(b => !fixedT(b));
  const fixed = locked.reduce((a, b) => a + TND_secs(b), 0);
  const minFree = free.reduce((a, b) => a + TND_minOf(b), 0);
  if (!free.length) return { ok: false, msg: 'No hay bloques para repartir: todos los incluidos tienen candado 🔒 o no hay bloques marcados ☑.' };
  if (!(total > 0)) return { ok: false, msg: 'Escribe un tiempo válido (por ejemplo 2:00).' };
  if (fixed + minFree > total) return { ok: false, min: fixed + minFree, msg: `El tiempo no alcanza: con estos bloques el mínimo es ${TND_fmt(fixed + minFree)} (para que cada animación se vea completa).` };
  let avail = total - fixed, pool = free.slice(); const out: Record<string, number> = {};
  // mínimos: el bloque que quedaría bajo su mínimo se fija en el mínimo y se vuelve a repartir el resto
  for (let guard = 0; guard < 50; guard++) {
    const W = pool.reduce((a, b) => a + TND_weight(b), 0);
    const low = pool.filter(b => avail * TND_weight(b) / W < TND_minOf(b));
    if (!low.length) { pool.forEach(b => out[b.id] = avail * TND_weight(b) / W); break; }
    low.forEach(b => { out[b.id] = TND_minOf(b); avail -= out[b.id]; }); pool = pool.filter(b => !low.includes(b));
    if (!pool.length) break;
  }
  // segundos enteros con suma exacta: la diferencia va a los de mayor fracción (prioridad a los destacados)
  const ids = Object.keys(out), floor: Record<string, number> = {}; let sum = 0;
  ids.forEach(id => { floor[id] = Math.floor(out[id] + 1e-9); sum += floor[id]; });
  let rest = total - fixed - sum;
  const byId: Record<string, BloqueTanda> = Object.fromEntries(TB.map(b => [b.id, b]));
  ids.sort((a, b) => (out[b] - floor[b]) - (out[a] - floor[a]) || (TND_PRIO[byId[b].type] || 1) - (TND_PRIO[byId[a].type] || 1));
  for (let k = 0; rest > 0; k = (k + 1) % ids.length) { floor[ids[k]]++; rest--; }
  return { ok: true, durs: floor };
}

