// Datos que se refrescan solos para los diseños Consola y Táctil (reloj del partido y "ahora").
import { panel } from '../panel/contexto.svelte';

const r = $state({ reloj: '00:00', ahora: Date.now() });
let corriendo = false;
function arrancar(): void {
  if (corriendo) return; corriendo = true;
  setInterval(() => { const c = panel(); if (c) { const v = relojVisible(c.S); r.reloj = v.desc ? v.txt + ' ' + v.desc : v.txt; r.ahora = c.ahora(); } }, 200);
}
/** Reloj del partido ("45:12", o "45:00 +01:23" en el descuento), se actualiza 5 veces por segundo. */
export function relojTexto(): string { arrancar(); return r.reloj; }
/** Hora del panel (corregida con el servidor), 5 veces por segundo. */
export function ahoraVivo(): number { arrancar(); return r.ahora; }
