// Arranque del overlay de OBS en Svelte: dibuja todos los gráficos (ocultos) en el acto, antes de que
// cargue el código del overlay (js/overlay.js), que los encuentra por su id y los anima.
import { mount, flushSync } from 'svelte';
import App from './App.svelte';

mount(App, { target: document.body, anchor: document.currentScript ?? undefined });
flushSync();
