// Compila el TypeScript y arma la carpeta "publicar/" que se sube a GitHub Pages.
// Uso: node herramientas/compilar.mjs        (solo compila a js/)
//      node herramientas/compilar.mjs --dist (compila y arma publicar/)
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, rmSync, cpSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const local = join(RAIZ, 'node_modules', '.bin', 'tsc');
const tsc = existsSync(local) ? local : 'tsc';

rmSync(join(RAIZ, 'js'), { recursive: true, force: true });
rmSync(join(RAIZ, '.build'), { recursive: true, force: true });
// primero lo común (genera los tipos .d.ts que usan el panel y el overlay), después todo
execFileSync(tsc, ['-b', 'src/comun'], { cwd: RAIZ, stdio: 'inherit' });
execFileSync(tsc, ['-b'], { cwd: RAIZ, stdio: 'inherit' });

// El código heredado (marcado con @ts-nocheck) se escribió para modo no estricto:
// se quita el "use strict" que agrega TypeScript (se deja la línea vacía para no mover los mapas de código).
const jsFiles = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? jsFiles(join(d, e.name)) : e.name.endsWith('.js') ? [join(d, e.name)] : []);
for (const p of jsFiles(join(RAIZ, 'js'))) {
  const s = readFileSync(p, 'utf8');
  if (s.startsWith('"use strict";\n// @ts-nocheck')) writeFileSync(p, s.replace('"use strict";', ''));
}

// Panel y overlay: el código está dividido en un archivo por sección (src/panel, src/overlay) pero en el
// navegador corre como un solo bloque, igual que la versión original (las funciones se pueden usar antes
// de su declaración). Se unen en el orden de orden.json.
for (const x of ['panel', 'overlay']) {
  const orden = JSON.parse(readFileSync(join(RAIZ, 'src', x, 'orden.json'), 'utf8'));
  const partes = orden.map(n => {
    const c = readFileSync(join(RAIZ, 'js', x, n + '.js'), 'utf8')
      .replace(/^\s*"use strict";\s*\n/, '').replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n');
    return `// ===== ${x}/${n} =====\n` + c;
  });
  writeFileSync(join(RAIZ, 'js', x + '.js'), '// Generado por herramientas/compilar.mjs a partir de src/' + x + '/ (no editar)\n{\n' + partes.join('\n') + '}\n');
}

// Interfaz del panel en Svelte (src/ui/ → js/ui.js). Antes se revisan sus tipos con svelte-check
// (va en herramientas/revisar-svelte/ porque necesita TypeScript 6; el resto del proyecto usa TypeScript 7).
const chequeo = join(RAIZ, 'herramientas', 'revisar-svelte', 'node_modules', 'svelte-check', 'bin', 'svelte-check');
for (const w of ['src/ui', 'src/ui-overlay']) {
  if (existsSync(chequeo)) execFileSync(process.execPath, [chequeo, '--workspace', w, '--tsconfig', './tsconfig.json', '--fail-on-warnings', '--output', 'human'], { cwd: RAIZ, stdio: ['ignore', 'inherit', 'inherit'] });
}
if (!existsSync(chequeo)) console.log('Aviso: revisión de tipos de Svelte omitida (falta: npm install --prefix herramientas/revisar-svelte)');
const { build } = await import('vite');
await build({ configFile: join(RAIZ, 'vite.config.mjs'), root: RAIZ });   // panel → js/ui.js
// overlay de OBS → js/overlay-ui.js (OBS usa un Chrome integrado más antiguo: se compila para Chrome 103)
await build({ configFile: join(RAIZ, 'vite.config.mjs'), root: RAIZ, build: { target: 'chrome103', lib: { entry: 'src/ui-overlay/main.ts', formats: ['iife'], name: 'OverlayUI', fileName: () => 'overlay-ui.js' } } });

if (process.argv.includes('--dist')) {
  const D = join(RAIZ, 'publicar');
  rmSync(D, { recursive: true, force: true }); mkdirSync(D);
  for (const x of readdirSync(RAIZ)) {
    if (/\.(html|css)$/.test(x) || ['sw.js', 'js', 'estilos', 'icons', 'logos', 'musica', 'videos', 'lib3d', 'vendor'].includes(x)) cpSync(join(RAIZ, x), join(D, x), { recursive: true });
  }
  writeFileSync(join(D, '.nojekyll'), '');
  console.log('Listo: publicar/');
}
