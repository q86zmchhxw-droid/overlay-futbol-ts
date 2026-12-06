// @ts-nocheck — código heredado; se tipa por etapas (ver PLAN.md)
// Sección Marcador: goles, tarjetas.
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- marcador ----
document.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => {
  const [t, d] = b.dataset.sc.split(',').map(Number); const team = S['team' + t];
  team.score = Math.max(0, team.score + d); commit();
});
document.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => {
  const t = Number(b.dataset.goal); S['team' + t].score++; S.goal = { team: t, id: Date.now() };
  (S['team' + t].goals = S['team' + t].goals || []).push({ min: String(Math.max(1, Math.floor(clockMs(S.clock) / 60000)))   /* el minuto que muestra el cronómetro (12:30 → 12') */, name: '' });
  commit();
});
