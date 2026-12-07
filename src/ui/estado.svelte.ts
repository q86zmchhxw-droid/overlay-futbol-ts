// =====================================================================================
// Estado de la interfaz del panel (solo este dispositivo): pestaña abierta, secciones
// plegadas, vistas previas y modo noche/día. Es reactivo: al cambiarlo, Svelte actualiza
// la pantalla sola. El código heredado de src/panel/ lo usa a través de window.PVA_UI.
// =====================================================================================

/** Lo que se guarda en este navegador (clave pva2_ui_v1, mismo formato que antes de Svelte). */
export interface EstadoUI {
  /** Pestaña abierta ('all' = todas a la vez, lo usan las pruebas). */
  tab: string;
  /** Secciones: false = plegada. Si no está, está abierta. */
  secs: Record<string, boolean>;
  /** Vista previa en vivo / pre-visualización: false = oculta. */
  pv?: boolean;
  pv2?: boolean;
  /** Ancho elegido para cada ventana de vista previa (px). */
  pvw1?: number;
  pvw2?: number;
  /** Datos de otras secciones (perfil de tanda abierto, escuchar música aquí…). */
  [otro: string]: unknown;
}

const CLAVE_UI = 'pva2_ui_v1';
const CLAVE_TEMA = 'pva2_tema';

function cargarUI(): EstadoUI {
  let u: Partial<EstadoUI> | null = null;
  try { u = JSON.parse(localStorage.getItem(CLAVE_UI) ?? 'null'); } catch { /* dato dañado: se parte de cero */ }
  if (!u || typeof u !== 'object') u = {};
  return { ...u, tab: typeof u.tab === 'string' && u.tab ? u.tab : 'pre', secs: u.secs && typeof u.secs === 'object' ? u.secs : {} };
}

export const ui: EstadoUI = $state(cargarUI());

export function guardarUI(): void {
  try { localStorage.setItem(CLAVE_UI, JSON.stringify($state.snapshot(ui))); } catch { /* sin espacio o bloqueado */ }
}

// ---- modo noche / día ----
export type Tema = 'noche' | 'dia';
function temaGuardado(): Tema {
  try { return localStorage.getItem(CLAVE_TEMA) === 'dia' ? 'dia' : 'noche'; } catch { return 'noche'; }
}
export const apariencia: { tema: Tema } = $state({ tema: temaGuardado() });

export function cambiarTema(): void {
  apariencia.tema = apariencia.tema === 'dia' ? 'noche' : 'dia';
  try { localStorage.setItem(CLAVE_TEMA, apariencia.tema); } catch { /* sin acceso */ }
}

/** Aplica el tema a la página (las variables de color están en estilos/panel.css). */
export function aplicarTema(t: Tema): void {
  if (t === 'dia') document.documentElement.dataset.tema = 'dia';
  else delete document.documentElement.dataset.tema;
}

// ---- vistas previas: la dirección la pone la sala (src/panel/sala.ts) ----
export const vistas: { 1: string; 2: string } = $state({ 1: '', 2: '' });
