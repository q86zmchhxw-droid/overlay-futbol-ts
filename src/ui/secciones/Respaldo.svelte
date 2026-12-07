<!-- Sección "Respaldo": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div class="row"><button id="bkDown" class="go grow">⬇ Descargar respaldo</button></div>
<label>Restaurar desde un archivo de respaldo</label>
<input type="file" id="bkFile" accept=".json,application/json">
<div class="row" style="margin-top:8px"><button id="bkRestore" class="warn grow" disabled>Restaurar respaldo</button></div>
<div class="impbox">
  <label>📥 Importar datos de la versión actual (la de tus transmisiones)</label>
  <div class="hint" style="margin-top:0">Busca en este navegador lo que guardó la versión original del marcador y lo <b>copia</b> aquí: equipos, planteles, formaciones, holograma, textos, logos, paletas y tandas. La versión original no se modifica.</div>
  <div id="impList" class="implist"></div>
  <div class="row" style="margin-top:6px"><button id="impScan">🔍 Buscar datos de la versión actual</button></div>
</div>
<div class="hint" id="bkInfo">El respaldo guarda marcador, cronómetro, textos, colores, logos (incluidos los subidos), goleadores, penales y la biblioteca de formaciones. Además, cada cambio queda copiado en este navegador y se recupera solo si el servidor pierde los datos de la sala.</div>
