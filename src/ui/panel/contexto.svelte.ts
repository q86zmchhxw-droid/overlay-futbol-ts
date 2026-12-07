// =====================================================================================
// Conexión de los componentes Svelte con el código del panel (src/panel/).
//   · panel(): el contexto (ContextoPanel, ver src/contrato-panel.d.ts) para CAMBIAR cosas: S, commit…
//   · estado(): copia superficial del estado del partido, REACTIVA: cada vez que el panel se
//     redibuja (paint) los componentes que la usan se actualizan solos.
// Los componentes se dibujan antes de que cargue el código del panel (las funciones comunes de js/comun/ ya
// están): mientras tanto estado() es null.
// =====================================================================================

const cambios = $state({ n: 0 });
let ctx: ContextoPanel | null = null;

/** Lo llama el panel al terminar de cargar (src/panel/puente.ts). */
export function conectar(c: ContextoPanel): void { ctx = c; cambios.n++; }
/** Lo llama el panel cada vez que se redibuja. */
export function avisar(): void { cambios.n++; }

/** Contexto del panel (no reactivo: para cambiar el estado y llamar a commit). */
export function panel(): ContextoPanel | null { return ctx; }

// Una "foto" del estado por cada vez que el panel se redibuja, compartida por todos los componentes.
// Es una copia completa: así Svelte nota también los cambios dentro de listas (goles, penales…).
let foto: Estado | null = null, fotoN = -1;
/** Estado del partido, reactivo y de solo lectura (para cambiarlo: cambiar()). Úsalo con $derived(estado()). */
export function estado(): Estado | null {
  const n = cambios.n;
  if (!ctx) return null;
  if (fotoN !== n) { foto = structuredClone($state.snapshot(ctx.S)) as Estado; fotoN = n; }
  return foto;
}
/** Para cualquier otro dato del panel que deba seguir los cambios. */
export function seguir<T>(f: (c: ContextoPanel) => T): T | null {
  void cambios.n;
  return ctx ? f(ctx) : null;
}

/** Cambia el estado y lo envía: alTiro = commit (botones); si no, redibuja y envía agrupado (texto tecla a tecla).
 *  Si f devuelve false no se envía nada. */
export function cambiar(f: (S: Estado, c: ContextoPanel) => void | false, alTiro = true): void {
  const c = ctx; if (!c) return;
  if (f(c.S, c) === false) return;
  if (alTiro) c.commit(); else { c.repintar(); c.publish(); }   // texto tecla a tecla: se agrupa el envío
}

// Para lo que depende de datos que cambian sin redibujar el panel (p. ej. la tanda): se revisa cada 1 s.
const segundo = $state({ n: 0 });
let corriendo = false;
/** Úsalo dentro de un $derived para recalcular cada segundo. */
export function cadaSegundo(): number {
  if (!corriendo) { corriendo = true; setInterval(() => segundo.n++, 1000); }
  return segundo.n;
}
