// Penales.
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- penales ----
function penSlots() { const P = S.pens; return Math.max(P.slots || 5, P.t1.length, P.t2.length); }
function fitSlots() { const P = S.pens; P.slots = Math.max(P.slots || 5, P.t1.length, P.t2.length); }
document.querySelectorAll<ElementoUI>('[data-pen]').forEach(b => b.onclick = () => {
  const [n, v] = b.dataset.pen!.split(','); const arr = S.pens['t' + n];
  arr.push(v); fitSlots(); commit();
});
document.querySelectorAll<ElementoUI>('[data-undo]').forEach(b => b.onclick = () => { S.pens['t' + b.dataset.undo].pop(); commit(); });
document.addEventListener('click', e => {
  const d = (e.target as ElementoUI).closest<ElementoUI>('[data-dot]'); if (!d) return;
  const [n, i] = d.dataset.dot!.split(',').map(Number); const arr = S.pens['t' + n];
  if (i > arr.length) return toast('Marca primero los lanzamientos anteriores');
  if (i === arr.length) arr.push('g');
  else if (arr[i] === 'g') arr[i] = 'm';
  else if (i === arr.length - 1) arr.pop();
  else arr[i] = 'g';
  fitSlots(); commit();
});
$('penSlot').onclick = () => { S.pens.slots = penSlots() + 1; commit(); };
$('penReset').onclick = e => confirmClick((e.currentTarget as ElementoUI), () => { S.pens = { t1: [], t2: [], slots: 5 }; commit(); });
$('penShow').onclick = () => { S.show.pens = !S.show.pens; commit(); };
document.querySelectorAll<ElementoUI>('[data-add]').forEach(b => b.onclick = () => { S.added = Number(b.dataset.add); commit(); });
$('addBtn').onclick = () => {
  const v = parseInt($('addIn').value, 10);
  if (!(v >= 0 && v <= 30)) return toast('Escribe los minutos agregados (0 a 30)');
  S.added = v; $('addIn').value = ''; commit();
};
$('addOff').onclick = () => { S.added = 0; commit(); };
