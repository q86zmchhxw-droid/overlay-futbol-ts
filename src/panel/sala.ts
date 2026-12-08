// Sala: código, links para OBS y crear sala nueva.
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- sala ----
let room = roomFromUrl();
if (!room) { try { room = localStorage.getItem('pva2_room'); } catch (e) {} }
if (!room) room = randomRoom();
try { localStorage.setItem('pva2_room', room); } catch (e) {}
const qs = new URLSearchParams(location.search); qs.set('sala', room); history.replaceState(null, '', '?' + qs.toString());
const red = paramsRed(CREDENCIALES_PRIVADO);   // las vistas previas usan los mismos servidores (y usuario) que el panel
PVA_UI.ponerVista(1, 'overlay.html?preview&sala=' + room + red.q + red.h);         // la interfaz Svelte no carga la vista si está oculta
PVA_UI.ponerVista(2, 'overlay.html?preview&pvw&sala=' + room + red.q + red.h);
// (código, links y sala nueva: src/ui/secciones/Sala.svelte)
