// Copia local de la música en este panel, en silencio: alimenta el medidor y permite "Escuchar aquí".
// Sigue el mismo estado que el overlay de OBS, así que mide exactamente lo que suena allá.
// En celulares y tablets NO se descarga ni se decodifica el audio (cada tema ocupa ~50-90 MB de memoria y el
// navegador del teléfono recargaba la página al encender la tanda): solo se hace si se activa "Escuchar aquí".
import { ui } from '../estado.svelte';
import { panel } from './contexto.svelte';

/** Equipo con poca memoria: celular, tablet o pantalla angosta. Se decide al abrir el panel. */
export const EQUIPO_LIVIANO: boolean = (() => {
  try {
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    return innerWidth < 760 || matchMedia('(pointer: coarse)').matches || (mem !== undefined && mem <= 2);
  } catch { return false; }
})();

let motor: MotorMusica | null = null, motorVisual = false;
export function motorMusica(): MotorMusica {
  const visual = EQUIPO_LIVIANO && !ui.muMon;
  if (motor && motorVisual !== visual) { motor.cerrar(); motor = null; }   // "Escuchar aquí" cambió en un celular
  if (!motor) {
    // con la música apagada, el tema (~3 MB) solo se descarga si se escucha aquí: el medidor parte cuando suena
    motor = MusicEngine({ visual, muted: !ui.muMon, now: () => panel()?.ahora() ?? Date.now(), precargar: () => !!ui.muMon });
    motorVisual = visual;
    (window as Window & { MUE?: MotorMusica }).MUE = motor;   // (las pruebas lo leen)
    const c = panel(); if (c && c.S.music) motor.apply(c.S.music, c.ahora());
  }
  return motor;
}
/** ¿El medidor está apagado para ahorrar memoria? */
export const medidorApagado = (): boolean => EQUIPO_LIVIANO && !ui.muMon;
