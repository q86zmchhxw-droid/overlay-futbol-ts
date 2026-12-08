// Aviso de intrusos (OWASP A09/A01): cada cambio que llega por la red trae el dispositivo que lo hizo.
// Si un dispositivo que este panel no conoce cambia la sala en vivo, aparece un aviso: "¿Es tuyo?".
//   · Sí → queda como conocido en este navegador (por sala).
//   · No → se ofrece mover todo a una sala nueva (Sistema → Sala y links).
// Los cambios de otros dispositivos quedan en un registro (los últimos 50) en Sistema → Conexión con OBS.
// Lo guardado que llega al conectar (retenido) solo se anota: puede ser de otro equipo propio de antes.
import { panel } from './contexto.svelte';

export interface CambioAjeno { at: number; dev: string; tema: string; guardado: boolean; n: number }
const TEMAS: Record<string, string> = {
  '/state': 'marcador', '/delta': 'marcador', '/logos': 'logos', '/logoseq': 'logos de equipos',
  '/logostor': 'logos de asociaciones', '/rosters': 'planteles', '/tanda': 'tanda',
};
const MAX = 50;
export const intrusos = $state<{ alerta: CambioAjeno | null; registro: CambioAjeno[] }>({ alerta: null, registro: [] });

const sala = (): string => panel()?.sala ?? '';
const clave = (k: string) => 'pva2_' + k + '_' + sala();
function leer<T>(k: string, def: T): T { try { const v = JSON.parse(localStorage.getItem(clave(k)) || 'null'); return v ?? def; } catch { return def; } }
function guardar(k: string, v: unknown): void { try { localStorage.setItem(clave(k), JSON.stringify(v)); } catch { /* sin espacio: solo en memoria */ } }
let cargado = '';
function cargar(): void { if (cargado === sala()) return; cargado = sala(); intrusos.registro = leer<CambioAjeno[]>('registro', []); }
const conocidos = (): string[] => leer<string[]>('conocidos', []);

/** Lo llama la conexión por cada cambio que no es de este panel. */
export function cambioAjeno(sub: string, dev: string, at: number, guardado: boolean): void {
  if (!sala()) return;
  cargar();
  if (dev && dev === DISPOSITIVO) return;   // otra pestaña de este mismo navegador
  const tema = TEMAS[sub] || sub.slice(1), id = dev || 'desconocido', R = intrusos.registro, u = R[0];
  // los cambios seguidos del mismo dispositivo y tema (cada letra escrita) se juntan en una sola línea
  if (u && u.dev === id && u.tema === tema && u.guardado === guardado && at - u.at < 10000) { u.at = at; u.n++; }
  else { R.unshift({ at: at || Date.now(), dev: id, tema, guardado, n: 1 }); if (R.length > MAX) R.length = MAX; }
  guardar('registro', $state.snapshot(R));
  if (!guardado && !conocidos().includes(id) && !intrusos.alerta) intrusos.alerta = R[0];
}
/** "Sí, es mío": el dispositivo queda como conocido en esta sala. */
export function esMio(): void {
  const a = intrusos.alerta; if (!a) return;
  if (a.dev === 'desconocido') { intrusos.alerta = null; return; }   // sin identificador no se puede recordar: avisará de nuevo
  const c = conocidos(); if (!c.includes(a.dev)) guardar('conocidos', c.concat(a.dev).slice(-20));
  intrusos.alerta = null;
}
export function cerrarAlerta(): void { intrusos.alerta = null; }
/** Olvida los dispositivos conocidos y el registro de esta sala. */
export function olvidarDispositivos(): void {
  try { localStorage.removeItem(clave('conocidos')); localStorage.removeItem(clave('registro')); } catch { /* sin acceso */ }
  intrusos.registro = []; intrusos.alerta = null;
}
/** Nombre corto para mostrar un dispositivo. */
export const nombreDispositivo = (d: string): string => d === 'desconocido' ? 'sin identificar (versión antigua)' : d.slice(0, 4) + '·' + d.slice(4);
