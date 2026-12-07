// Copia local de la música en este panel, en silencio: alimenta el medidor y permite "Escuchar aquí".
// Sigue el mismo estado que el overlay de OBS, así que mide exactamente lo que suena allá.
import { ui } from '../estado.svelte';
import { panel } from './contexto.svelte';

let motor: MotorMusica | null = null;
export function motorMusica(): MotorMusica {
  if (!motor) {
    motor = MusicEngine({ muted: !ui.muMon, now: () => panel()?.ahora() ?? Date.now() });
    (window as Window & { MUE?: MotorMusica }).MUE = motor;   // (las pruebas lo leen)
  }
  return motor;
}
