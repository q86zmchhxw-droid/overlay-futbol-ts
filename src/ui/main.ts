// Arranque de la interfaz del panel en Svelte.
// Se carga como script normal ANTES del código heredado (js/comun/*, js/panel.js): dibuja la
// página completa en el acto, así ese código encuentra todos los elementos por su id.
import { mount, flushSync } from 'svelte';
import App from './App.svelte';
import { ui, guardarUI, vistas } from './estado.svelte';

window.PVA_UI = {
  estado: ui,
  guardar: guardarUI,
  ponerVista(n, url) { vistas[n] = url; flushSync(); },
};

mount(App, { target: document.body, anchor: document.currentScript ?? undefined });
flushSync();
