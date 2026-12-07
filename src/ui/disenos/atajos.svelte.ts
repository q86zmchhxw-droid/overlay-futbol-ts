// Atajos de teclado del diseño Compacto. No actúan mientras se escribe en un campo de texto.
// (La barra espaciadora para el reloj ya la maneja la sección Cronómetro en todos los diseños.)
import { panel } from '../panel/contexto.svelte';
import { gol, tocarTecla, tomar, sacarTodo, musicaHablar } from '../panel/acciones';
import { encenderApagar } from '../panel/tanda.svelte';
import { irA } from '../estado.svelte';
import { NAV } from './navegacion';

export const atajos = $state({ ayuda: false });
let escAt = 0;

const GRAFICOS: Record<string, string> = { m: 'tBug', i: 'tIntro', r: 'tResult', e: 'tHalf', p: 'tPens', f: 'tLu1', F: 'tLu2', o: 'tHg1', O: 'tHg2' };

export function tecla(e: KeyboardEvent): void {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const el = document.activeElement as HTMLElement | null;
  if (el && (['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName) || el.isContentEditable)) return;
  const c = panel(); if (!c) return;
  const k = e.key;
  if (k === '?') { atajos.ayuda = !atajos.ayuda; e.preventDefault(); return; }
  if (k === 'Escape') {
    if (atajos.ayuda) { atajos.ayuda = false; return; }
    const t = Date.now();
    if (t - escAt < 2000) { escAt = 0; sacarTodo(); c.toast('Gráficos fuera del aire (queda el marcador)', true); }
    else { escAt = t; c.toast('Esc otra vez para sacar todo del aire'); }
    e.preventDefault(); return;
  }
  const nav = NAV.find(x => String(x.n) === k);
  if (nav) { irA(nav.tab); e.preventDefault(); return; }
  if (k === 'Enter') { if (el && el.tagName === 'BUTTON') return; if (tomar()) e.preventDefault(); return; }
  const lk = k.length === 1 ? (e.shiftKey ? k.toUpperCase() : k.toLowerCase()) : '';
  if (lk === 'g') return void (gol(1), e.preventDefault());
  if (lk === 'h') return void (gol(2), e.preventDefault());
  if (lk === 't') return void (encenderApagar(), e.preventDefault());
  if (lk === 'b') return void (musicaHablar(), e.preventDefault());
  const g = GRAFICOS[lk];
  if (g) { tocarTecla(g); e.preventDefault(); }
}
