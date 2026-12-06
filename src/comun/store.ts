// =====================================================================================
// Store: el único dueño de los datos del partido.
//   · Todo el código puede LEER (config, vivo, logos, planteles, tanda).
//   · Para CAMBIAR algo se usa store.cambiar(...) o un método con nombre (sumarGol, ponerDato…).
//   · Cada cambio sigue siempre el mismo camino: revisa el bloqueo → guarda en el navegador →
//     envía a OBS → avisa a las pantallas que dependen de ese grupo de datos.
// Bloqueo "Partido en curso": mientras está activo, la configuración del partido (equipos,
// logos, textos, colores…) no se puede cambiar sin quitar antes el candado.
// =====================================================================================

type GrupoDatos = 'config' | 'vivo' | 'logos' | 'planteles' | 'tanda';
type Oyente = (g: GrupoDatos) => void;
interface OpcionesStore {
  /** Envío a OBS de cada grupo (lo hace la Conexion). */
  enviar?: (g: GrupoDatos) => void;
  /** Guardado en este navegador. */
  guardar?: () => void;
  /** Se llama cuando un cambio se rechaza por el bloqueo. */
  bloqueado?: (motivo: string) => void;
}

class Store {
  S: Estado;
  L: Logos;
  R: Planteles = {};
  T: Tanda | null = null;
  private readonly oyentes = new Map<GrupoDatos | '*', Set<Oyente>>();
  private firmaConfig: string;
  private permiso = 0;   // > 0: cambios de configuración permitidos aunque esté bloqueado (después de confirmar)

  constructor(S?: Partial<Estado> | null, L?: Partial<Logos> | null, private readonly o: OpcionesStore = {}) {
    this.S = withDefaults(S);
    this.L = Object.assign({}, DEFAULT_LOGOS, L || {}) as Logos;
    this.firmaConfig = Store.firma(this.S);
  }

  // ---------- lectura ----------
  get config(): ConfigPartido { return configDe(this.S); }
  get vivo(): EstadoVivo { return vivoDe(this.S); }
  get bloqueado(): boolean { return !!(this.S.lock && this.S.lock.on); }

  /** Firma de la configuración del partido (para saber si cambió). */
  static firma(S: Estado): string {
    const c: Record<string, unknown> = {};
    for (const k of CLAVES_CONFIG) c[k] = S[k];
    for (const t of ['team1', 'team2'] as const) for (const k of CLAVES_EQUIPO_CONFIG) c[t + '.' + k] = S[t][k];
    return JSON.stringify(c);
  }

  // ---------- avisos ----------
  /** Llama a f cuando cambia el grupo indicado ('*' = cualquiera). Devuelve una función para dejar de escuchar. */
  alCambiar(g: GrupoDatos | '*', f: Oyente): () => void {
    let s = this.oyentes.get(g); if (!s) this.oyentes.set(g, s = new Set());
    s.add(f); return () => s!.delete(f);
  }
  private avisar(g: GrupoDatos) {
    for (const k of [g, '*'] as const) (this.oyentes.get(k) || new Set<Oyente>()).forEach(f => { try { f(g); } catch (e) { console.error(e); } });
  }

  // ---------- cambios ----------
  /**
   * Revisa un cambio ya hecho sobre S (código heredado que modifica S directamente).
   * Si cambió la configuración del partido estando bloqueado, la deshace y devuelve false.
   */
  revisar(antes?: Estado): boolean {
    const f = Store.firma(this.S);
    if (f !== this.firmaConfig && this.bloqueado && !this.permiso) {
      if (antes) this.restaurarConfig(antes);
      else this.restaurarConfigDesdeFirma();
      this.o.bloqueado && this.o.bloqueado('Partido en curso: la configuración está bloqueada. Toca el candado 🔒 para cambiarla.');
      return false;
    }
    this.firmaConfig = Store.firma(this.S);
    return true;
  }
  private restaurarConfig(antes: Estado) { Store.restaurarConfig(this.S, antes); }
  /** Vuelve la configuración del partido de S a la de "antes" (lo en vivo no se toca). */
  static restaurarConfig(S: Estado, antes: Estado): void {
    for (const k of CLAVES_CONFIG) (S as unknown as Record<string, unknown>)[k] = structuredClone(antes[k]);
    for (const t of ['team1', 'team2'] as const) for (const k of CLAVES_EQUIPO_CONFIG) (S[t] as unknown as Record<string, unknown>)[k] = structuredClone(antes[t][k]);
  }
  private restaurarConfigDesdeFirma() {
    const c = JSON.parse(this.firmaConfig) as Record<string, unknown>;
    for (const k of CLAVES_CONFIG) (this.S as unknown as Record<string, unknown>)[k] = c[k];
    for (const t of ['team1', 'team2'] as const) for (const k of CLAVES_EQUIPO_CONFIG) (this.S[t] as unknown as Record<string, unknown>)[k] = c[t + '.' + k];
  }
  /**
   * Cambia el estado con una "receta". Respeta el bloqueo, guarda, envía y avisa.
   * Devuelve false si el cambio se rechazó por el bloqueo.
   */
  cambiar(receta: (S: Estado) => void): boolean {
    const antes = structuredClone(this.S), f0 = this.firmaConfig;
    receta(this.S);
    if (!this.revisar(antes)) return false;
    const grupos: GrupoDatos[] = [f0 !== this.firmaConfig ? 'config' : 'vivo'];
    if (grupos[0] === 'config' && JSON.stringify(vivoSinConfig(antes)) !== JSON.stringify(vivoSinConfig(this.S))) grupos.push('vivo');
    this.o.guardar && this.o.guardar();
    this.o.enviar && this.o.enviar('vivo');   // el estado completo viaja en un solo mensaje (/state)
    grupos.forEach(g => this.avisar(g));
    return true;
  }
  /** Ejecuta cambios de configuración aunque el partido esté bloqueado (el usuario ya confirmó). */
  conPermiso<T>(f: () => T): T { this.permiso++; try { return f(); } finally { this.permiso--; } }

  // ---------- bloqueo "Partido en curso" ----------
  bloquear(on: boolean): void {
    this.conPermiso(() => this.cambiar(S => { S.lock = { on }; }));
  }

  // ---------- métodos con nombre (ejemplos del camino único) ----------
  cambiarNombreEquipo(lado: Lado, nombre: string): boolean { return this.cambiar(S => { S[lado === 1 ? 'team1' : 'team2'].name = nombre.toLocaleUpperCase('es-CL'); }); }
  sumarGol(lado: Lado, delta = 1): boolean { return this.cambiar(S => { const t = S[lado === 1 ? 'team1' : 'team2']; t.score = Math.max(0, (t.score || 0) + delta); }); }
  ponerDato(clave: string, valor: string): { ok: boolean; msg?: string; clave?: string } {
    let r: { ok: boolean; msg?: string; clave?: string } = { ok: false };
    const ok = this.cambiar(S => { r = BibliotecaRecursos.ponerDato(S, clave, valor); });
    return ok ? r : { ok: false, msg: 'Partido en curso: quita el candado para cambiar la biblioteca' };
  }
  /** Texto con las {llaves} reemplazadas por sus valores. */
  expandir(texto: unknown): string { return BibliotecaRecursos.expandir(texto, this.S); }

  // ---------- otros grupos ----------
  cambiarLogos(receta: (L: Logos) => void): boolean {
    if (this.bloqueado && !this.permiso) { this.o.bloqueado && this.o.bloqueado('Partido en curso: los logos están bloqueados. Toca el candado 🔒 para cambiarlos.'); return false; }
    receta(this.L); this.o.guardar && this.o.guardar(); this.o.enviar && this.o.enviar('logos'); this.avisar('logos'); return true;
  }
  cambiarPlanteles(receta: (R: Planteles) => void): void { receta(this.R); this.o.guardar && this.o.guardar(); this.o.enviar && this.o.enviar('planteles'); this.avisar('planteles'); }
  cambiarTanda(receta: (T: Tanda) => void): void { if (!this.T) return; receta(this.T); this.o.guardar && this.o.guardar(); this.o.enviar && this.o.enviar('tanda'); this.avisar('tanda'); }

  /** Llegó un estado nuevo desde otro equipo (no se reenvía ni se revisa el bloqueo: ya lo revisó quien lo cambió). */
  recibir(g: GrupoDatos, dato: Estado | Logos | Planteles | Tanda | null): void {
    if (g === 'config' || g === 'vivo') { this.S = dato as Estado; this.firmaConfig = Store.firma(this.S); this.avisar('vivo'); this.avisar('config'); }
    else if (g === 'logos') { this.L = dato as Logos; this.avisar('logos'); }
    else if (g === 'planteles') { this.R = (dato as Planteles) || {}; this.avisar('planteles'); }
    else if (g === 'tanda') { this.T = dato as Tanda | null; this.avisar('tanda'); }
  }
}
/** Estado sin la configuración (para comparar solo lo "en vivo"). */
function vivoSinConfig(S: Estado): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  for (const k of Object.keys(S) as (keyof Estado)[]) if (!(CLAVES_CONFIG as readonly string[]).includes(k) && k !== 'team1' && k !== 'team2') o[k] = S[k];
  for (const t of ['team1', 'team2'] as const) o[t] = { score: S[t].score, yellow: S[t].yellow, red: S[t].red, goals: S[t].goals };
  return o;
}
