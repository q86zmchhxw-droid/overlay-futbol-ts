// Compila la interfaz del panel (Svelte, src/ui/) a un solo archivo: js/ui.js.
// Es un script normal (no módulo) que se carga antes del código heredado del panel.
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte({ compilerOptions: { css: 'injected' } })],
  publicDir: false,
  logLevel: 'warn',
  build: {
    lib: { entry: 'src/ui/main.ts', formats: ['iife'], name: 'PanelUI', fileName: () => 'ui.js' },
    outDir: 'js',
    emptyOutDir: false,
    target: 'es2022',
    sourcemap: true,
  },
});
