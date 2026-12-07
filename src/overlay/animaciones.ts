// Animaciones de tarjeta y gol, y el reloj del marcador.
// Todos los archivos del overlay comparten el mismo ámbito global (se cargan en orden en overlay.html).
let cardTimer: ReturnType<typeof setTimeout> | undefined;
function playCard(ev: { team: number; type: string }) {
  const n = $('cardNote'), t = ev.team === 2 ? S!.team2 : S!.team1;
  n.classList.toggle('red', ev.type === 'red');
  $('cardTxt').textContent = ev.type === 'red' ? 'TARJETA ROJA' : 'TARJETA AMARILLA';
  $('cardTeam').textContent = '· ' + t.name;
  n.classList.remove('hidden', 'play'); void n.offsetWidth; n.classList.add('play');
  clearTimeout(cardTimer); cardTimer = setTimeout(() => { n.classList.add('hidden'); n.classList.remove('play'); }, 4900);
}

let goalTimer: ReturnType<typeof setTimeout> | undefined;
function playGoal(team: number) {
  const t = team === 2 ? S!.team2 : S!.team1, g = $('goal');
  $('goalLogo').src = teamLogo(S, L, team === 2 ? 2 : 1);
  $('goalName').textContent = t.name;
  g.classList.remove('hidden', 'play'); void g.offsetWidth; g.classList.add('play');
  clearTimeout(goalTimer); goalTimer = setTimeout(() => { g.classList.add('hidden'); g.classList.remove('play'); }, 5800);
}
function tick() {
  if (S) { const v = fmtClock(clockMs(S!.clock)), c = $('clock'); if (c.textContent !== v) c.textContent = v; }   // solo cuando cambia el segundo
  requestAnimationFrame(tick);
}
