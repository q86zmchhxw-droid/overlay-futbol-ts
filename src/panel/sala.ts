// Sala: código, links para OBS y crear sala nueva.
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- sala ----
let room = roomFromUrl();
if (!room) { try { room = localStorage.getItem('pva2_room'); } catch (e) {} }
if (!room) room = randomRoom();
try { localStorage.setItem('pva2_room', room); } catch (e) {}
const qs = new URLSearchParams(location.search); qs.set('sala', room); history.replaceState(null, '', '?' + qs.toString());
const dir = location.href.split('?')[0].replace(/[^/]*$/, '');
const extra = qs.get('broker') ? '&broker=' + encodeURIComponent(qs.get('broker')!) : '';
$('roomCode').textContent = room;
$('lnkOverlay').value = dir + 'overlay.html?sala=' + room + extra;
$('lnkPanel').value = dir + 'control.html?sala=' + room + extra;
PVA_UI.ponerVista(1, 'overlay.html?preview&sala=' + room + extra);         // la interfaz Svelte no carga la vista si está oculta
PVA_UI.ponerVista(2, 'overlay.html?preview&pvw&sala=' + room + extra);
document.querySelectorAll<ElementoUI>('[data-copy]').forEach(b => b.onclick = () => {
  const inp = $(b.dataset.copy!); inp.select();
  (navigator.clipboard ? navigator.clipboard.writeText(inp.value) : Promise.reject()).then(() => { b.textContent = '¡Copiado!'; setTimeout(() => b.textContent = 'Copiar', 1500); })
    .catch(() => { try { document.execCommand('copy'); b.textContent = '¡Copiado!'; } catch (e) {} });
});
$('newRoom').onclick = e => confirmClick((e.currentTarget as ElementoUI), () => {
  const r = randomRoom(); try { localStorage.setItem('pva2_room', r); } catch (er) {}
  qs.set('sala', r); location.search = '?' + qs.toString();
});
