// @ts-nocheck — código heredado; se tipa por etapas (ver PLAN.md)
// Tanda comercial de entretiempo: tipos de bloque, plantillas, dibujo y secuencia.
// Lo comparten overlay.html (dibuja) y control.html (edita y controla).
// Los datos del partido (nombres, escudos, marcador, goles, tarjetas) se heredan siempre del marcador global.
const TND_esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TND_br = s => TND_esc(s).replace(/\n/g, '<br>');
const TND_lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
const TND_id = () => 'b' + Math.random().toString(36).slice(2, 9);

// Campos editables de cada tipo: [clave, etiqueta, tipo, (sub-campos, máximo)]
const TND_TYPES = {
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
  vArfa: { name: 'Video ARFA SUB 17', sync: 'Video a pantalla completa, sin sonido. Dura lo que dura el video.', f: [['clip', 'Versión', 'sel', [['arfa-verde', '🟢 Verde'], ['arfa-azul', '🔵 Azul']]]] },
  vPva:  { name: 'Video PVA SPORT', sync: 'Video a pantalla completa, sin sonido. Dura lo que dura el video.', f: [['clip', 'Versión', 'sel', [['pva-negro', '⚫ Negro'], ['pva-rojo', '🔴 Rojo vino'], ['pva-azul', '🔵 Azul'], ['pva-negro-v2', '⚫ Negro · versión 2']]]] },
  close: { name: 'Cortina de salida', sync: 'Los escudos son los de los equipos del marcador.', f: [['small', 'Texto pequeño', 'text'], ['title', 'Título', 'text'], ['secs', 'Segundos de cuenta regresiva', 'num']] }
};
const TND_BASE = {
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
  close: { dur: 11, small: 'VOLVEMOS A LA CANCHA', title: 'COMIENZA EL SEGUNDO TIEMPO', secs: 10 }
};
const TND_block = (type, over) => Object.assign({ id: TND_id(), type, on: true, label: '' }, JSON.parse(JSON.stringify(TND_BASE[type])), over || {});
// Tres perfiles de tanda: Comienzo (antes del partido), Entretiempo y Final (después del partido)
const TND_PROFS = [['ini', 'Comienzo', '🟢'], ['ent', 'Entretiempo', '⏸️'], ['fin', 'Final', '🏁']];
const TND_PNAME = Object.fromEntries(TND_PROFS.map(([k, n]) => [k, n]));
const TND_DEFPROF = () => ({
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
const TND_EX = () => ({
  g: { main: '#0E4F22', dark: '#082812', acc: '#F9DF19', wm: 'logos/pva.png', strip: true, endOff: true },
  profiles: TND_DEFPROF(),
  tpl: []
});
// T.blocks = bloques del perfil en uso (no se guarda: solo atajo)
function TND_useProf(T, p) {
  if (!T.profiles[p]) p = 'ent';
  Object.defineProperty(T, '_prof', { value: p, writable: true, configurable: true, enumerable: false });
  if (!Object.getOwnPropertyDescriptor(T, 'blocks') || Object.getOwnPropertyDescriptor(T, 'blocks').enumerable)
    { delete T.blocks; Object.defineProperty(T, 'blocks', { get() { return this.profiles[this._prof].blocks; }, set(v) { this.profiles[this._prof].blocks = v; }, configurable: true, enumerable: false }); }
  return T;
}
// Completa datos guardados con versiones anteriores (una sola tanda → perfil Entretiempo; ids, campos nuevos)
function TND_fix(T) {
  if (!T || (!T.profiles && !Array.isArray(T.blocks))) T = TND_EX();
  const def = TND_DEFPROF(), prev = T._prof;
  if (!T.profiles) {   // formato anterior: la tanda existente pasa a ser el perfil Entretiempo
    const old = T.blocks; delete T.blocks;
    T.profiles = { ini: def.ini, ent: { stripT: (T.g && T.g.stripT) || 'ENTRETIEMPO', blocksTotal: T.g && T.g.blocksTotal, blocks: old }, fin: def.fin };
  }
  T.g = Object.assign(TND_EX().g, T.g || {}); T.tpl = Array.isArray(T.tpl) ? T.tpl : [];
  const seen = new Set();
  for (const [k] of TND_PROFS) {
    const P = T.profiles[k] = Object.assign({ stripT: def[k].stripT }, T.profiles[k] || def[k]);
    P.blocks = (Array.isArray(P.blocks) ? P.blocks : def[k].blocks).filter(b => b && TND_TYPES[b.type]).map(b => Object.assign({ id: TND_id(), on: true, label: '' }, JSON.parse(JSON.stringify(TND_BASE[b.type])), b));
    P.blocks.forEach(b => { if (seen.has(b.id)) b.id = TND_id(); seen.add(b.id); });
  }
  return TND_useProf(T, prev || 'ent');
}
// Plantillas para nuevos bloques (contenido de muestra para reemplazar)
const TND_TPL = [
  { type: 'pres', ic: '🏆', desc: 'Auspiciador principal en tarjeta que gira', b: { lead: 'ESTE PARTIDO ES PRESENTADO POR', logo: '', icon: '⭐', name: 'NOMBRE DEL\nAUSPICIADOR', slogan: 'TU LEMA AQUÍ', info: '📍 Dirección · rubro o productos', col: '#0E4F22', icol: '#F9DF19', card: '#FFFFFF' } },
  { type: 'avA', ic: '🖼️', desc: 'Producto, oferta con precio y contacto', b: { brand: 'NOMBRE DEL NEGOCIO', img: '', icon: '🛍️', head: 'TÍTULO DE\nLA OFERTA', desc: 'Descripción del producto o servicio', pTop: 'SOLO', price: '$0.000', pBot: 'HOY', phone: '📲 +56 9 0000 0000', addr: '📍 Dirección del local', circ: '#F0A23A', tag: '#E53935', bar: '#F9DF19' } },
  { type: 'avB', ic: '📐', desc: 'Marco en L: se sigue viendo la cancha', b: { logo: '', icon: '🏪', name: 'NOMBRE DEL\nNEGOCIO', slogan: 'TU LEMA', offers: 'OFERTA 1 | -10%\nOFERTA 2 | 2x1\nOFERTA 3 | GRATIS | detalle', ticker: 'PRODUCTO 1 · PRODUCTO 2 · PRODUCTO 3 · HORARIO DE ATENCIÓN', contact: '📲 +56 9 0000 0000 · 📍 Dirección', col: '#123F8A', col2: '#0B2557' } },
  { type: 'avC', ic: '🧱', desc: 'Logos de todos los auspiciadores', b: { small: 'GRACIAS A', title: 'AUSPICIAN ESTA TRANSMISIÓN', items: [{ img: '', icon: '⭐', name: 'AUSPICIADOR 1', cat: 'RUBRO' }, { img: '', icon: '⭐', name: 'AUSPICIADOR 2', cat: 'RUBRO' }, { img: '', icon: '⭐', name: 'AUSPICIADOR 3', cat: 'RUBRO' }] } }
];
// Videos propios (1080p, sin audio, optimizados para web): duración de cada uno en segundos
const TND_CLIPS = { 'arfa-verde': 5, 'arfa-azul': 5, 'pva-negro': 5, 'pva-rojo': 5, 'pva-azul': 5, 'pva-negro-v2': 5 };
const TND_VTYPES = ['vArfa', 'vPva'];
const TND_clipSrc = b => 'videos/clips/' + (TND_CLIPS[b.clip] ? b.clip : TND_BASE[b.type].clip) + '.mp4';
const TND_OTHER = ['open', 'match', 'path', 'xi', 'refs', 'count', 'kickoff', 'res', 'promo', 'tor', 'close', 'fulltime', 'mvp', 'champ', 'credits', 'bye'];
// Videos de la autopromoción (720p, sin audio): se reproducen uno tras otro, en bucle
const TND_VIDEOS = ['videos/promo1.mp4', 'videos/promo2.mp4'];

// ===== Videos guardados en memoria (solo el overlay de OBS; lo inicia overlay.html con TND_preload) =====
// Al salir al aire ya no se descarga nada: se usa la copia en memoria. Si aún no está, se usa internet como antes.
const TND_MEDIA = { url: {}, st: {}, ms: {}, last: null };   // url → copia en memoria · estado (baja/ok/error) · ms que tardó en bajar
const TND_mediaAll = () => [...Object.keys(TND_CLIPS).map(c => 'videos/clips/' + c + '.mp4'), ...TND_VIDEOS];
const TND_src = u => TND_MEDIA.url[u] || u;
const TND_vidMiss = () => TND_mediaAll().filter(u => TND_MEDIA.st[u] !== 'ok').map(u => u.split('/').pop().replace('.mp4', ''));
async function TND_preload(onChange) {   // baja los videos uno tras otro, en segundo plano, reintentando sin rendirse
  if (TND_MEDIA.started) return; TND_MEDIA.started = true;
  for (const u of TND_mediaAll()) {
    for (let k = 0; TND_MEDIA.st[u] !== 'ok'; k++) {
      TND_MEDIA.st[u] = 'baja'; onChange && onChange();
      try {
        const t0 = performance.now(), r = await fetch(u);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const bl = await r.blob();
        TND_MEDIA.url[u] = URL.createObjectURL(bl); TND_MEDIA.st[u] = 'ok'; TND_MEDIA.ms[u] = Math.round(performance.now() - t0);
        TND_swapSrc(u);
      } catch (e) {
        TND_MEDIA.st[u] = 'error'; onChange && onChange();
        await new Promise(r => setTimeout(r, Math.min(3000 * (k + 1), 15000)));
      }
    }
    onChange && onChange();
  }
}
const TND_setV = (v, u) => { v.dataset.src = u; v.src = TND_src(u); };   // data-src guarda el nombre original del video
function TND_swapSrc(u) {   // los videos ya dibujados que no están al aire pasan a usar la copia en memoria
  document.querySelectorAll('#tanda video[data-src="' + u + '"]').forEach(v => { if (v.paused) { v.src = TND_MEDIA.url[u]; v.load(); } });
}
const TND_media = b => b.media || (b.img ? 'photo' : 'draw');
const TND_OIC = { vArfa: '🎞️', vPva: '🎞️', open: '🎬', res: '📊', promo: '📣', tor: '📅', close: '⏱️', match: '🆚', path: '🛤️', xi: '📋', refs: '🧑‍⚖️', count: '⏳', kickoff: '💥', fulltime: '🏁', mvp: '⭐', champ: '🏆', credits: '🎞️', bye: '👋' };
const TND_NOSTRIP = ['vArfa', 'vPva', 'open', 'close', 'avA', 'avB', 'res', 'count', 'kickoff', 'fulltime', 'champ', 'bye', 'mvp'];

// ── Datos del partido (siempre del marcador global) ──
function TND_match(S, L) {
  const t = n => S['team' + n] || {}, logo = n => (typeof teamLogo === 'function' ? teamLogo(S, L || {}, n) : '') || '';
  const mn = g => (g.min == null ? '' : String(g.min)).trim().replace(/['’´"]+$/, '');   // "12'" o "12" → 12'
  const goals = n => (t(n).goals || []).filter(g => (g.name || '').trim() || mn(g)).map(g => `${mn(g) ? mn(g) + "' " : ''}${(g.name || '').trim()}`.trim());
  const pens = n => ((S.pens || {})['t' + n] || []).filter(x => x === 'g').length, hasPens = ((S.pens || {}).t1 || []).length + ((S.pens || {}).t2 || []).length > 0;
  return [1, 2].map(n => ({ name: t(n).name || '', abbr: t(n).abbr || '', logo: logo(n), score: t(n).score ?? 0, yellow: t(n).yellow || 0, red: t(n).red || 0, goals: goals(n),
    kit: t(n).kit || (n === 1 ? 'qui' : 'aflp'), pens: pens(n), hasPens }));
}
// Resultado final según el marcador: los penales solo cuentan si el partido terminó empatado.
// w = ganador (1 o 2; 0 = todavía sin ganador: empate sin penales o penales igualados)
function TND_final(S, L) {
  const m = TND_match(S, L || {}), tie = m[0].score === m[1].score, pen = tie && m[0].hasPens;
  const w = !tie ? (m[0].score > m[1].score ? 1 : 2) : pen && m[0].pens !== m[1].pens ? (m[0].pens > m[1].pens ? 1 : 2) : 0;
  const txt = `${m[0].abbr || m[0].name} ${m[0].score} - ${m[1].score} ${m[1].abbr || m[1].name}` + (pen ? ` · PENALES ${m[0].pens} - ${m[1].pens}` : '');
  return { w, tie, pen, m, txt };
}
function TND_winner(S) { return TND_final(S).w; }
// Equipo campeón de un bloque "Campeón" (automático = el ganador del marcador; 0 = aún no hay ganador)
const TND_champN = (b, S) => b.team === 'auto' || !b.team ? TND_winner(S) : (+b.team === 2 ? 2 : 1);
const TND_KIT = { qui: ['#2F62D0', '#F2DA45', '#1B3F93'], aflp: ['#FFD21F', '#1E8E3E', '#C9A400'] };
const TND_dt = t => { const st = ((t.holo || {}).staff || []); const d = st.find(x => /DIRECTOR/.test(x.role || '')) || st.find(x => /TÉCNICO|ENTRENADOR/.test(x.role || '')); return d ? d.name : ''; };
// Firma de lo que cada bloque toma del marcador (para redibujar solo si cambia)
function TND_sig(b, S, L) {
  if (!S) return '';
  const m = TND_match(S, L);
  if (b.type === 'res') return JSON.stringify(m);
  if (b.type === 'close') return m[0].logo + '|' + m[1].logo;
  if (b.type === 'open') return b.logo ? '' : (L && L.league) || '';
  if (b.type === 'promo') return TND_media(b) === 'draw' ? m.map(x => x.abbr + x.score).join('|') + (L && L.league ? 'L' : '') : '';
  if (['match', 'kickoff', 'count', 'fulltime', 'mvp', 'champ'].includes(b.type)) return JSON.stringify(m) + (b.type === 'champ' ? TND_winner(S) : '');
  if (b.type === 'path') return JSON.stringify([m[0].name, m[0].logo, m[1].name, m[1].logo, (S.team1.holo || {}).path, (S.team2.holo || {}).path]);
  if (b.type === 'xi') { const t = S['team' + (b.team === '2' ? 2 : 1)]; return JSON.stringify([t.name, t.formation, t.xi, (t.holo || {}).staff, m.map(x => x.logo)]); }
  if (b.type === 'refs') return JSON.stringify([m.map(x => x.name + x.logo), TND_dt(S.team1), TND_dt(S.team2)]);
  return '';
}

// ── Dibujo de cada bloque ──
// Colores de la tanda: además de principal/oscuro/acento se derivan las transparencias y los tonos del fondo,
// así una paleta nueva cambia toda la tanda (no quedan restos del verde/amarillo original)
function TND_hex(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return isNaN(n) ? [0, 0, 0] : [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function TND_vars(g) {
  const A = TND_hex(g.acc), M = TND_hex(g.main), D = TND_hex(g.dark);
  const mix = (c, k, t = [0, 0, 0]) => c.map((v, i) => Math.round(v * (1 - k) + t[i] * k));
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  const deep = mix(D, .5), lite = mix(M, .25, [255, 255, 255]);
  const out = [['--main', g.main], ['--dark', g.dark], ['--acc', g.acc], ['--tb1', hex(mix(M, .3))], ['--tb2', hex(mix(D, .35))], ['--mA45', rgba(lite, .45)], ['--dd92', rgba(D, .92)]];
  for (const a of ['16', '25', '3', '35', '4', '5', '8', '9']) out.push(['--a' + a, rgba(A, '.' + a)]);
  for (const a of ['75', '85', '88', '95']) out.push(['--dp' + a, rgba(deep, '.' + a)]);
  return out;
}
// Instagram y WhatsApp con su ícono real (auspiciadores)
const TND_soc = (b, cls = 'soc') => (b.ig || b.wa) ? `<div class="${cls}">${b.ig ? `<span><img class="ic" src="icons/instagram.png" alt="Instagram">${TND_esc(b.ig)}</span>` : ''}${b.wa ? `<span><img class="ic" src="icons/whatsapp.png" alt="WhatsApp">${TND_esc(b.wa)}</span>` : ''}</div>` : '';
const TND_img = (src, cls = '') => src ? `<img class="${cls}" src="${TND_esc(src)}" alt="">` : '';
const TND_kf = new Set();
function TND_rotKF(n) {   // animación de rotación para n ofertas
  const k = 'tnrot' + n; if (TND_kf.has(k)) return k; TND_kf.add(k);
  const p = 100 / n, st = document.createElement('style');
  st.textContent = `@keyframes ${k} { 0% { opacity:0; transform:translateY(40px); } ${(p * .12).toFixed(2)}%,${(p * .9).toFixed(2)}% { opacity:1; transform:none; } ${p.toFixed(2)}%,100% { opacity:0; transform:translateY(-40px); } }`;
  document.head.appendChild(st); return k;
}
function TND_render(b, S, L) {
  const e = TND_esc, br = TND_br, img = TND_img, m = S ? TND_match(S, L) : [{}, {}];
  const S1 = S || { team1: {}, team2: {} };
  switch (b.type) {
    case 'match': return `<div class="comp">${e(b.comp)}</div><div class="ph">${e(b.phase)}</div>
      <div class="vsrow"><div class="tm l">${img(m[0].logo)}<b>${e(m[0].name)}</b></div><div class="vs">VS</div><div class="tm r">${img(m[1].logo)}<b>${e(m[1].name)}</b></div></div>
      <div class="info"><span>🏟️ ${e(b.venue)}</span><span>📅 ${e(b.date)}</span><span>🕒 ${e(b.time)}</span></div>`;
    case 'path': {
      const col = n => { const t = S1['team' + n] || {}, rows = ((t.holo || {}).path || []).filter(r => (r.rival || '').trim() || r.gf !== '' && r.gf != null && r.gf !== '');
        const st = typeof holoStats === 'function' ? holoStats(rows) : null;
        const res = r => { const a = +r.gf, c = +r.gc; if (r.gf === '' || r.gc === '') return ['', '']; if (a > c) return ['G', 'w']; if (a < c) return ['P', 'l']; return r.pen ? ['PEN', 'p'] : ['E', 'd']; };
        return `<div class="pc${rows.length > 4 ? ' many' : ''}"><div class="ph2">${img(m[n - 1].logo)}<b>${e(m[n - 1].name)}</b></div>
          ${rows.length ? rows.map((r, i) => { const [tx, cl] = res(r); return `<div class="pr" style="animation-delay:${.6 + i * .15 + (n - 1) * .1}s"><span class="rd">${e(r.round)}</span><span class="rv">${e(r.rival)}</span><span class="sc">${e(r.gf)} - ${e(r.gc)}${r.pen ? ` <small>(${e(r.pen)})</small>` : ''}</span><span class="rs ${cl}">${tx}</span></div>`; }).join('') : '<div class="pr none">Sin resultados cargados</div>'}
          ${st && rows.length ? `<div class="pst"><span><b>${st.gf}</b> goles a favor</span><span><b>${st.gc}</b> en contra</span><span><b>${st.vallas}</b> vallas invictas</span></div>` : ''}</div>`; };
      return `<div class="lead">${e(b.title)}</div><div class="pcs">${col(1)}${col(2)}</div>`;
    }
    case 'xi': {
      const n = b.team === '2' ? 2 : 1, t = S1['team' + n] || {}, X = typeof xiLines === 'function' && t.xi ? xiLines(t) : {}, rows = [];
      (typeof XI_KEYS !== 'undefined' ? XI_KEYS : []).forEach(k => (X[k] || []).forEach(p => { if (p.name) rows.push([p.num, p.name, XI_POS[k]]); }));
      const dt = TND_dt(t), K = TND_KIT[m[n - 1].kit] || TND_KIT.qui;
      return `<div class="side" style="--k1:${K[0]};--k2:${K[1]}">${img(m[n - 1].logo)}<b>${e(m[n - 1].name)}</b><div class="fm">${e(t.formation || '')}</div>${dt ? `<div class="dt"><small>DIRECTOR TÉCNICO</small>${e(dt)}</div>` : ''}</div>
        <div class="lst"><div class="lead">${e(b.title)}</div>${rows.length ? `<div class="pls">${rows.map((r, i) => `<div class="pl" style="animation-delay:${.5 + i * .07}s"><i style="background:${K[0]};color:${K[1]}">${e(r[0])}</i><span>${e(r[1])}</span><small>${e(r[2])}</small></div>`).join('')}</div>` : '<div class="none">Formación por confirmar</div>'}</div>`;
    }
    case 'refs': {
      const R = [['ÁRBITRO CENTRAL', b.ref], ['ASISTENTE 1', b.a1], ['ASISTENTE 2', b.a2], ['CUARTO ÁRBITRO', b.fourth]];
      return `<div class="lead">${e(b.title)}</div><div class="terna">${R.map(([r, n], i) => `<div class="rf" style="animation-delay:${.4 + i * .12}s"><span>🧑‍⚖️</span><small>${r}</small><b>${e(n || '—')}</b></div>`).join('')}</div>
        <div class="dts">${[1, 2].map(n => `<div class="dtc">${img(m[n - 1].logo)}<div><small>DIRECTOR TÉCNICO · ${e(m[n - 1].name)}</small><b>${e(TND_dt(S1['team' + n] || {}) || '—')}</b></div></div>`).join('')}</div>`;
    }
    case 'count': return `<div class="ttl2">${e(b.title)}</div><div class="clk">${String(Math.max(1, +b.mins || 5)).padStart(2, '0')}:00</div>
      <div class="vsm"><div class="tmc">${img(m[0].logo)}<span>${e(m[0].name)}</span></div><i>VS</i><div class="tmc">${img(m[1].logo)}<span>${e(m[1].name)}</span></div></div><div class="sub">${e(b.sub)}</div>`;
    case 'kickoff': return `<div class="flash"></div>${img(m[0].logo, 'k1')}${img(m[1].logo, 'k2')}<div class="ttl2">${e(b.title)}</div><div class="sub">${e(b.sub)}</div>`;
    case 'fulltime': {
      const F = TND_final(S1, L), w = F.w - 1;
      return `<div class="ttl2">${e(b.title)}</div>
        <div class="row3"><div class="tm${w === 0 ? ' win' : ''}">${img(m[0].logo)}<b>${e(m[0].name)}</b></div><div class="num">${e(m[0].score)}<span>-</span>${e(m[1].score)}</div><div class="tm${w === 1 ? ' win' : ''}">${img(m[1].logo)}<b>${e(m[1].name)}</b></div></div>
        ${F.pen ? `<div class="pens">Penales: ${m[0].pens} - ${m[1].pens}</div>` : ''}<div class="sub">${e(b.sub)}</div>`;
    }
    case 'mvp': {
      const n = b.team === '2' ? 2 : 1, K = TND_KIT[m[n - 1].kit] || TND_KIT.qui;
      return `<div class="stars">${'★'.repeat(5).split('').map((x, i) => `<i style="animation-delay:${.8 + i * .12}s">★</i>`).join('')}</div><div class="ttl2">${e(b.title)}</div>
        <div class="card2"><div class="ph3">${b.photo ? img(b.photo) : `<svg viewBox="0 0 200 200"><path d="M50 30 L80 18 Q100 34 120 18 L150 30 L182 62 L158 86 L148 76 L148 186 L52 186 L52 76 L42 86 L18 62 Z" fill="${K[0]}" stroke="${K[2]}" stroke-width="5"/><text x="100" y="140" text-anchor="middle" font-family="Poppins,Arial" font-weight="800" font-size="72" fill="${K[1]}">${e(b.num)}</text></svg>`}</div>
        <div class="who">${img(m[n - 1].logo)}<b>${e(b.player)}</b><small>${b.num ? '#' + e(b.num) + ' · ' : ''}${e(m[n - 1].name)}</small>${b.note ? `<em>${e(b.note)}</em>` : ''}</div></div>`;
    }
    case 'champ': return '';   // el overlay muestra su banner de campeón mientras este bloque está al aire
    case 'credits': {
      const ls = TND_lines(b.lines).map(l => l.split('|').map(x => x.trim()));
      const R = TND_roll(b);
      return `${img(b.logo, 'clogo')}<div class="roll" style="--rd:-${R.dist}px;animation-duration:${R.secs}s"><div class="ct2">${e(b.title)}</div>${ls.map(l => `<div class="cr"><small>${e(l[0] || '')}</small><b>${e(l[1] || '')}</b></div>`).join('')}</div>`;
    }
    case 'bye': return `${img(b.logo, 'blogo')}<div class="ttl2">${e(b.title)}</div><div class="sub">${e(b.sub)}</div>
      <div class="ct">${b.ig ? `<div><img class="ic" src="icons/instagram.png" alt="Instagram">${e(b.ig)}</div>` : ''}${b.wa ? `<div><img class="ic" src="icons/whatsapp.png" alt="WhatsApp">${e(b.wa)}</div>` : ''}</div>`;
    case 'open': return `<div class="bar b1" style="background:${b.c1}"></div><div class="bar b2" style="background:${b.c2}"></div>${b.logo2 ? `<div class="logos2">${img(b.logo || (L && L.league))}${img(b.logo2)}</div>` : img(b.logo || (L && L.league), 'logo')}
      <div class="ttl">${[...(b.title || '')].map((c, i) => `<span style="animation-delay:${.6 + i * .05}s">${c === ' ' ? '&nbsp;' : e(c)}</span>`).join('')}</div>
      <div class="sub">${e(b.sub)}</div><div class="shine"></div>`;
    case 'res': {
      const col = (x, k) => `<div class="col"><small>${e(b.gl)}</small>${x.goals.length ? x.goals.slice(0, 5).map(g => `<div class="gl">⚽ ${e(g)}</div>`).join('') + (x.goals.length > 5 ? `<div class="gl">+${x.goals.length - 5} más</div>` : '') : '<div class="gl none">Sin goles</div>'}
        <small>${e(b.cl)}</small><div class="crd"><span><i class="y"></i><b>${x.yellow}</b> ${x.yellow === 1 ? 'amarilla' : 'amarillas'}</span><span><i class="r"></i><b>${x.red}</b> ${x.red === 1 ? 'roja' : 'rojas'}</span></div></div>`;
      return `<div class="card"><div class="hd">${e(b.head)}</div>
        <div class="sc"><div class="tm">${img(m[0].logo)}<b>${e(m[0].name)}</b></div><div class="num"><i>${e(m[0].score)}</i><span> - </span><i>${e(m[1].score)}</i>${S && TND_final(S, L).pen ? `<div class="pn">Penales ${m[0].pens} - ${m[1].pens}</div>` : ''}</div><div class="tm">${img(m[1].logo)}<b>${e(m[1].name)}</b></div></div>
        <div class="det">${col(m[0])}${col(m[1])}</div></div>`;
    }
    case 'pres': return `<div class="lead">${e(b.lead)}</div>
      <div class="spn" style="background:${b.card}"><div class="ico${b.logo ? ' img' : ''}" style="${b.logo ? '' : `background:linear-gradient(135deg,${b.icol},#00000088)`}">${b.logo ? img(b.logo) : e(b.icon)}</div><div class="nm" style="color:${b.col}">${br(b.name)}<small>${e(b.slogan)}</small></div></div>
      <div class="info">${e(b.info)}</div>${TND_soc(b)}`;
    case 'avA': return `<div class="pic" style="background:radial-gradient(circle at 40% 35%,#ffffff55,${b.circ} 70%)">${b.img ? img(b.img) : `<span>${e(b.icon)}</span>`}</div>
      <div class="brand">${e(b.brand)}</div><div class="h">${br(b.head)}</div><div class="d">${e(b.desc)}</div>
      ${b.price ? `<div class="tag" style="background:${b.tag}"><small>${e(b.pTop)}</small><b>${e(b.price)}</b><small>${e(b.pBot)}</small></div>` : ''}
      <div class="bot" style="background:${b.bar}">${b.phone ? `<span>${e(b.phone)}</span>` : ''}${b.addr ? `<span>${e(b.addr)}</span>` : ''}${b.ig ? `<span><img class="ic" src="icons/instagram.png" alt="Instagram">${e(b.ig)}</span>` : ''}${b.wa ? `<span><img class="ic" src="icons/whatsapp.png" alt="WhatsApp">${e(b.wa)}</span>` : ''}</div>`;
    case 'avB': {
      const of = TND_lines(b.offers).map(l => l.split('|').map(x => x.trim())), n = Math.max(1, of.length), k = TND_rotKF(n);
      const parts = (b.ticker || '').split('·').map(x => x.trim()).filter(Boolean);
      return `<div class="lft" style="background:linear-gradient(180deg,${b.col},${b.col2})"><div class="ico">${b.logo ? img(b.logo) : e(b.icon)}</div><div class="nm">${br(b.name)}<small>${e(b.slogan)}</small></div>
        <div class="rot">${of.map((o, i) => `<div style="animation:${k} ${n * 3}s ${i * 3}s infinite">${e(o[0] || '')}<b>${e(o[1] || '')}</b>${e(o[2] || '')}</div>`).join('')}</div></div>
        <div class="btm" style="background:linear-gradient(180deg,${b.col2},#00000099)"><div class="tk" style="animation-duration:${Math.max(12, (b.ticker || '').length * .22)}s">${parts.map(e).join(' <span>★</span> ')}</div><div class="ph">${b.contact ? `<span>${e(b.contact)}</span>` : ''}${b.ig ? `<span><img class="ic" src="icons/instagram.png" alt="Instagram">${e(b.ig)}</span>` : ''}${b.wa ? `<span><img class="ic" src="icons/whatsapp.png" alt="WhatsApp">${e(b.wa)}</span>` : ''}</div></div>
        <div class="live">● EN VIVO</div>`;
    }
    case 'avC': {
      const it = (b.items || []).slice(0, 9);
      return `<div class="lead"><small>${e(b.small)}</small>${e(b.title)}</div>
        <div class="grid${it.length > 6 ? ' small' : ''}" style="grid-template-columns:repeat(${Math.min(3, Math.max(1, it.length))},1fr)">${it.map((w, i) => `<div class="lg" style="animation-delay:${.3 + i * .15}s, ${1.2 + i * .2}s">${w.img ? img(w.img) : `<span>${e(w.icon)}</span>`}<b>${e(w.name)}</b><small>${e(w.cat)}</small>${TND_soc(w, 'soc2')}</div>`).join('')}</div>`;
    }
    case 'vArfa': case 'vPva': { const u = TND_clipSrc(b); return `<video class="clipv" muted playsinline preload="auto" data-src="${u}" src="${TND_src(u)}"></video>`; }
    case 'promo': return `<div class="q">${e(b.q1)} <em>${e(b.q2)}</em></div>
      <ul>${TND_lines(b.items).map((l, i) => `<li style="animation-delay:${.8 + i * .2}s">${e(l)}</li>`).join('')}</ul>
      ${TND_media(b) === 'video' ? `<div class="mock vid"><video muted playsinline preload="auto"></video><video muted playsinline preload="auto"></video><div class="rec">● EN VIVO</div></div>`
        : TND_media(b) === 'photo' && b.img ? `<div class="mock photo">${img(b.img)}</div>` : `<div class="mock"><div class="pitch"></div><div class="mb"><i class="y">${L && L.league ? `<img src="${e(L.league)}" alt="" style="height:30px">` : 'LIGA'}</i><i>${e(m[0].abbr)}</i><i class="y">${e(m[0].score)} - ${e(m[1].score)}</i><i>${e(m[1].abbr)}</i><i class="d">45:00</i></div><div class="rec">● EN VIVO</div><div class="pl">⚽</div></div>`}
      <div class="ct">${b.ig ? `<div><img class="ic" src="icons/instagram.png" alt="Instagram">${e(b.ig)}</div>` : ''}${b.wa ? `<div><img class="ic" src="icons/whatsapp.png" alt="WhatsApp">${e(b.wa)}</div>` : ''}</div>`;
    case 'tor': return `<div class="lead"><small>${e(b.small)}</small>${e(b.title)}</div>
      <div class="fxs">${(b.items || []).slice(0, 4).map((f, i) => `<div class="fx" style="animation-delay:${.3 + i * .2}s"><div class="dt">${e(f.date)}<small>${e(f.time)}</small></div><div class="t">${e(f.home)}</div><div class="vs">VS</div><div class="t r">${e(f.away)}</div></div>`).join('')}</div>
      <div class="msg">${e(b.msg)}</div>`;
    case 'close': return `${img(m[0].logo, 'lg l1')}${img(m[1].logo, 'lg l2')}
      <div class="ring"><svg viewBox="0 0 420 420"><circle cx="210" cy="210" r="190" fill="rgba(4,22,10,.85)" stroke="rgba(255,255,255,.15)" stroke-width="20"/><circle class="arc" cx="210" cy="210" r="190" fill="none" stroke="var(--acc)" stroke-width="20" stroke-linecap="round" stroke-dasharray="1193.8" stroke-dashoffset="0"/></svg><div class="n">${Math.max(1, +b.secs || 10)}</div></div>
      <div class="ttl"><small>${e(b.small)}</small>${e(b.title)}</div>`;
  }
  return '';
}
// Franja inferior: escudos y nombres completos con el marcador del momento
function TND_strip(T, S, L) {
  const m = TND_match(S, L), P = T.profiles[T._prof] || {}, mid = T._prof === 'ini' ? 'vs' : `${TND_esc(m[0].score)} – ${TND_esc(m[1].score)}`;
  const tm = x => `<span class="tmc">${TND_img(x.logo)}<span>${TND_esc(x.name)}</span></span>`;   // escudo arriba, nombre abajo
  return `<div class="t">${TND_esc(P.stripT || '')}</div><div class="s">${tm(m[0])}<b>${mid}</b>${tm(m[1])}</div>`;
}

// Textos largos: se achican solos hasta caber (mide el texto real, sin afectar las animaciones)
const TND_FIT = { open: [['.ttl', 1780], ['.sub', 1780]], res: [['.hd', 1260], ['.num', 470], ['.tm b', 400], ['.gl', 560], ['.crd', 560]], pres: [['.lead', 1800], ['.spn .nm', 560], ['.spn .nm small', 560], ['.info', 1800], ['.soc', 1700]],
  avA: [['.brand', 900], ['.h', 920], ['.d', 900], ['.tag b', 280], ['.bot', 1840]], avB: [['.lft .nm', 390], ['.lft .nm small', 390], ['.rot div', 360], ['.btm .ph', 1440]],
  avC: [['.lead', 1700], ['.lg b', 400], ['.lg small', 400], ['.lg .soc2', 400]], promo: [['.q', 1000, 330], ['li', 960], ['.ct div', 560]], tor: [['.lead', 1700], ['.fx .t', 500], ['.fx .dt', 220], ['.msg', 1800]], close: [['.ttl', 1800]], strip: [['.s .tmc > span', 420]],
  match: [['.comp', 1700], ['.ph', 1700], ['.tm b', 600], ['.info', 1700]], path: [['.lead', 1700], ['.ph2 b', 620], ['.pr .rv', 300]], xi: [['.side b', 520], ['.dt', 520], ['.lst .lead', 1000]],
  refs: [['.lead', 1700], ['.rf b', 360], ['.dtc b', 600], ['.dtc small', 600]], count: [['.ttl2', 1700], ['.vsm .tmc span', 640], ['.sub', 1700]], kickoff: [['.ttl2', 1780], ['.sub', 1700]],
  fulltime: [['.ttl2', 1700], ['.tm b', 520], ['.num', 520], ['.sub', 1700]], mvp: [['.ttl2', 1700], ['.who b', 760], ['.who small', 760], ['.who em', 760]], bye: [['.ttl2', 1760], ['.sub', 1700], ['.ct div', 560]] };
function TND_fit(e, ty) {
  ty = ty || (e.className.match(/k-(\w+)/) || [])[1]; if (!TND_FIT[ty]) return;
  for (const [sel, max, maxH] of TND_FIT[ty]) e.querySelectorAll(sel).forEach(x => {
    if (maxH) {   // texto que se corta en varias líneas: se achica solo si pasa del alto disponible
      x.style.fontSize = ''; let fs = parseFloat(getComputedStyle(x).fontSize); const min = fs * .4;
      while (x.offsetHeight > maxH && fs > min) { fs *= .94; x.style.fontSize = fs + 'px'; }
      return;
    }
    x.style.fontSize = ''; x.style.whiteSpace = 'nowrap'; x.style.width = 'max-content';
    let fs = parseFloat(getComputedStyle(x).fontSize); const min = fs * .4;
    while (x.offsetWidth > max && fs > min) { fs *= .94; x.style.fontSize = fs + 'px'; }
    x.style.whiteSpace = ''; x.style.width = '';
  });
}

// ── Secuencia: qué bloque corresponde en un instante (igual en todos los equipos conectados) ──
// ctl = S.tanda = { on, mode:'manual'|'auto', cur:<id de bloque>, at:<ms inicio> }
// la cortina de salida dura exactamente sus segundos de cuenta regresiva; el resto, su duración
// Créditos: el texto sube a velocidad fija (px/s) y el bloque dura lo necesario para que pasen todos
const TND_RSPD = { mlenta: 55, lenta: 75, normal: 100, rapida: 140 };
function TND_roll(b) {
  const n = TND_lines(b.lines).length, dist = 1080 + 150 + n * 132;   // desde abajo hasta que sale el último crédito por arriba
  const secs = Math.round(dist / (TND_RSPD[b.speed] || TND_RSPD.lenta) * 10) / 10;
  return { dist, secs, need: Math.ceil(secs) + 1 };
}
const TND_secs = b => b.type === 'credits' ? Math.max(Math.round(+b.dur || 8), TND_roll(b).need) : TND_VTYPES.includes(b.type) ? (TND_CLIPS[b.clip] || TND_CLIPS[TND_BASE[b.type].clip] || 5) : b.type === 'close' ? Math.max(1, Math.round(+b.secs || 10)) : b.type === 'count' ? Math.max(1, Math.round(+b.mins || 5)) * 60 : Math.max(2, Math.round(+b.dur || 8));
const TND_segDur = b => TND_secs(b) * 1000;
function TND_plan(T, c, now) {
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
const TND_fmt = sec => { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
const TND_parseTime = v => { v = String(v || '').trim(); const m = v.match(/^(\d+)\s*[:.]\s*(\d{1,2})$/); if (m) return +m[1] * 60 + +m[2]; const n = parseFloat(v.replace(',', '.')); return isFinite(n) ? Math.round(n) : NaN; };
// Suma de los bloques incluidos (☑): bloques + cortina de salida por separado
function TND_total(T) {
  let blocks = 0, close = 0, count = 0, n = 0;
  (T.blocks || []).forEach(b => { if (!b.on) return; n++; if (b.type === 'close') close += TND_secs(b); else if (b.type === 'count') count += TND_secs(b); else blocks += TND_secs(b); });
  return { blocks, close, count, total: blocks + close + count, n };
}
// Más tiempo para autopromoción, presentado por y muro de auspiciadores
const TND_PRIO = { promo: 1.6, pres: 1.6, avC: 1.6 };
// Mínimo por tipo para que la animación de cada bloque alcance a verse completa
const TND_MIN = { open: 5, res: 6, pres: 6, avA: 7, avB: 9, avC: 7, promo: 7, tor: 6, match: 6, path: 7, xi: 8, refs: 6, kickoff: 4, fulltime: 5, mvp: 6, champ: 8, credits: 8, bye: 5 };
const TND_minOf = b => b.type === 'credits' ? Math.max(TND_MIN.credits, TND_roll(b).need) : (TND_MIN[b.type] || 5);
const TND_weight = b => TND_BASE[b.type].dur * (TND_PRIO[b.type] || 1);
// Reparte "total" segundos entre los bloques incluidos (sin la cortina de salida y sin los que tienen candado 🔒).
// Proporcional a un peso fijo por tipo (no se acumula al repetir), respeta mínimos y suma exacto.
// Devuelve { ok, durs: {id: seg}, min, msg }
function TND_distribute(T, total) {
  total = Math.round(+total);
  const inc = T.blocks.filter(b => b.on && b.type !== 'close' && b.type !== 'count');
  const fixedT = b => b.lock || TND_VTYPES.includes(b.type);   // los videos duran lo que dura el video
  const locked = inc.filter(fixedT), free = inc.filter(b => !fixedT(b));
  const fixed = locked.reduce((a, b) => a + TND_secs(b), 0);
  const minFree = free.reduce((a, b) => a + TND_minOf(b), 0);
  if (!free.length) return { ok: false, msg: 'No hay bloques para repartir: todos los incluidos tienen candado 🔒 o no hay bloques marcados ☑.' };
  if (!(total > 0)) return { ok: false, msg: 'Escribe un tiempo válido (por ejemplo 2:00).' };
  if (fixed + minFree > total) return { ok: false, min: fixed + minFree, msg: `El tiempo no alcanza: con estos bloques el mínimo es ${TND_fmt(fixed + minFree)} (para que cada animación se vea completa).` };
  let avail = total - fixed, pool = free.slice(), out = {};
  // mínimos: el bloque que quedaría bajo su mínimo se fija en el mínimo y se vuelve a repartir el resto
  for (let guard = 0; guard < 50; guard++) {
    const W = pool.reduce((a, b) => a + TND_weight(b), 0);
    const low = pool.filter(b => avail * TND_weight(b) / W < TND_minOf(b));
    if (!low.length) { pool.forEach(b => out[b.id] = avail * TND_weight(b) / W); break; }
    low.forEach(b => { out[b.id] = TND_minOf(b); avail -= out[b.id]; }); pool = pool.filter(b => !low.includes(b));
    if (!pool.length) break;
  }
  // segundos enteros con suma exacta: la diferencia va a los de mayor fracción (prioridad a los destacados)
  const ids = Object.keys(out), floor = {}; let sum = 0;
  ids.forEach(id => { floor[id] = Math.floor(out[id] + 1e-9); sum += floor[id]; });
  let rest = total - fixed - sum;
  const byId = Object.fromEntries(T.blocks.map(b => [b.id, b]));
  ids.sort((a, b) => (out[b] - floor[b]) - (out[a] - floor[a]) || (TND_PRIO[byId[b].type] || 1) - (TND_PRIO[byId[a].type] || 1));
  for (let k = 0; rest > 0; k = (k + 1) % ids.length) { floor[ids[k]]++; rest--; }
  return { ok: true, durs: floor };
}

// Reproduce los videos de la pantalla inclinada en secuencia y bucle (dos reproductores alternados: sin cortes negros)
function TND_vid(e, play) {
  const cv = e && e.querySelector('video.clipv');
  if (cv) {   // video a pantalla completa: parte desde el inicio cada vez que sale al aire
    if (!play) { cv.pause(); cv._go = 0; return; }
    const t0 = performance.now(), my = cv._go = (cv._go || 0) + 1;
    const go = () => {
      if (cv._go !== my || cv._went === my) return; cv._went = my;
      try { cv.currentTime = 0; } catch (x) {}
      cv.play().catch(() => {});
      TND_MEDIA.last = { clip: (cv.dataset.src || '').split('/').pop().replace('.mp4', ''), ms: Math.round(performance.now() - t0) };
    };
    if (cv.readyState >= 2) go();   // primer cuadro listo: parte en 0 ms (sin pantallazo negro)
    else { cv.addEventListener('loadeddata', go, { once: true }); setTimeout(go, 1500); }   // espera como máximo 1,5 s
    return;
  }
  const box = e && e.querySelector('.mock.vid'); if (!box) return;
  const vs = box.querySelectorAll('video'), list = TND_VIDEOS;
  if (!play) { vs.forEach(v => v.pause()); return; }
  if (!box._init) {
    box._init = true; box._k = 0;
    TND_setV(vs[0], list[0]); TND_setV(vs[1], list[1 % list.length]); vs[0].classList.add('show');
    vs.forEach((v, j) => v.addEventListener('ended', () => {
      const nxt = vs[1 - j]; box._k = (box._k + 1) % list.length;
      nxt.currentTime = 0; nxt.play().catch(() => {}); nxt.classList.add('show'); v.classList.remove('show');
      setTimeout(() => { TND_setV(v, list[(box._k + 1) % list.length]); v.load(); }, 400);   // deja listo el siguiente
    }));
  }
  const cur = box.querySelector('video.show') || vs[0]; cur.play().catch(() => {});
}
