// Sala: código, links para OBS y crear sala nueva.
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- sala ----
let room = roomFromUrl();
if (!room) { try { room = localStorage.getItem('pva2_room'); } catch (e) {} }
if (!room) room = randomRoom();
try { localStorage.setItem('pva2_room', room); } catch (e) {}
const qs = new URLSearchParams(location.search); qs.set('sala', room); history.replaceState(null, '', '?' + qs.toString());
const extra = qs.get('broker') ? '&broker=' + encodeURIComponent(qs.get('broker')!) : '';
PVA_UI.ponerVista(1, 'overlay.html?preview&sala=' + room + extra);         // la interfaz Svelte no carga la vista si está oculta
PVA_UI.ponerVista(2, 'overlay.html?preview&pvw&sala=' + room + extra);
// (código, links y sala nueva: src/ui/secciones/Sala.svelte)
