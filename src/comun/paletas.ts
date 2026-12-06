// =====================================================================================
// Paletas de colores: ARFA (la original) + 20 incluidas + las que guarde el usuario.
// Aplicar una paleta cambia los colores del marcador y de toda la tanda (incluidos los colores
// de bloque que seguían la paleta anterior).
// =====================================================================================

interface Paleta { n: string; main: Color; dark: Color; accent: Color; pre?: boolean }

const PALETTES: readonly Paleta[] = ([
  ['ARFA', '#0E4F22', '#082812', '#F9DF19'], ['Azul real y oro', '#1B3F93', '#0B1D4A', '#F2C230'], ['Rojo fuego', '#B3141C', '#5E0A0E', '#FFD23F'],
  ['Noche neón', '#1A1446', '#0A0722', '#00F0FF'], ['Morado imperial', '#4B1D8F', '#22093F', '#FFB627'], ['Esmeralda', '#00875A', '#003D29', '#FFFFFF'],
  ['Atardecer', '#D9480F', '#6B1F05', '#FFE066'], ['Caribe', '#00838F', '#003840', '#FFD166'], ['Grafito y lima', '#2B2F36', '#121417', '#B6FF3B'],
  ['Vino y dorado', '#7A1230', '#3A0716', '#F4C95D'], ['Celeste cielo', '#1E88E5', '#0D3C70', '#FFE14D'], ['Bosque y naranja', '#1F5130', '#0C2414', '#FF8C2B'],
  ['Negro y oro', '#1C1C1C', '#0A0A0A', '#D4AF37'], ['Fucsia eléctrico', '#C2185B', '#5C0A2B', '#00E5FF'], ['Océano', '#0B3C5D', '#041C2C', '#3DDCFF'],
  ['Chile', '#D52B1E', '#0039A6', '#FFFFFF'], ['Verde lima', '#2E7D32', '#123617', '#E6FF00'], ['Púrpura y turquesa', '#5B2C83', '#2A1240', '#2DE1C2'],
  ['Acero y rojo', '#37474F', '#1A2327', '#FF3D3D'], ['Café y crema', '#6D4C41', '#3E2723', '#FFCC80'], ['Cobalto y naranja', '#0047AB', '#001F4D', '#FF8F1F']
] as const).map(([n, main, dark, accent]) => ({ n, main, dark, accent, pre: true }));
const PALETAS_PROPIAS_MAX = 20;

class Paletas {
  /** Incluidas + propias del usuario. */
  static todas(S: Estado): Paleta[] { return PALETTES.concat((S.palettes || []).map(p => Object.assign({}, p, { pre: false }))); }
  static mismoColor(a: unknown, b: unknown): boolean { return String(a || '').toLowerCase() === String(b || '').toLowerCase(); }
  static esActual(S: Estado, p: Paleta): boolean {
    return Paletas.mismoColor(p.main, S.colors.main) && Paletas.mismoColor(p.dark, S.colors.dark) && Paletas.mismoColor(p.accent, S.colors.accent);
  }
  /**
   * Aplica la paleta al estado y a la tanda. Los colores de la paleta anterior se reemplazan por los nuevos
   * también dentro de los bloques de la tanda. Devuelve true si la tanda cambió (hay que publicarla).
   */
  static aplicar(S: Estado, T: Tanda | null, p: Paleta): boolean {
    const old = Object.assign({}, S.colors), map: Record<string, Color> = {};
    const put = (o: unknown, n: Color) => { if (o) map[String(o).toLowerCase()] = n; };
    put(old.main, p.main); put(old.dark, p.dark); put(old.accent, p.accent);
    S.colors = { main: p.main, dark: p.dark, accent: p.accent }; S.palette = p.n;
    if (!T) return false;
    put(T.g.main, p.main); put(T.g.dark, p.dark); put(T.g.acc, p.accent);
    T.g.main = p.main; T.g.dark = p.dark; T.g.acc = p.accent;
    const fix = (b: BloqueTanda) => {
      for (const f of (TND_TYPES[b.type] || { f: [] }).f) {
        const v = b[f[0]];
        if (f[2] === 'color' && v && map[String(v).toLowerCase()]) b[f[0]] = map[String(v).toLowerCase()];
      }
    };
    for (const k in T.profiles) (T.profiles[k as PerfilTanda].blocks || []).forEach(fix);
    (T.blocks || []).forEach(fix);
    return true;
  }
  /** Guarda los colores actuales como paleta propia. Devuelve el nombre final, o un error. */
  static guardarActual(S: Estado, nombre: string): { ok: true; n: string } | { ok: false; msg: string } {
    let n = nombre.trim().toLocaleUpperCase('es-CL').slice(0, 24);
    if (!n) return { ok: false, msg: 'Escribe un nombre para la paleta' };
    if (PALETTES.some(p => p.n.toLocaleUpperCase('es-CL') === n)) n += ' (PROPIA)';
    const pals = (S.palettes || []).filter(p => p.n !== n);
    if (pals.length >= PALETAS_PROPIAS_MAX) return { ok: false, msg: 'Puedes guardar hasta 20 paletas propias' };
    pals.push({ n, main: S.colors.main, dark: S.colors.dark, accent: S.colors.accent }); S.palettes = pals; S.palette = n;
    return { ok: true, n };
  }
  static borrar(S: Estado, nombre: string): void { S.palettes = (S.palettes || []).filter(x => x.n !== nombre); }
}
