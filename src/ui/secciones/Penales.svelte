<!-- Sección "Penales": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div class="row"><span>Diseño en pantalla:</span><button data-pstyle="duel">⚔️ Duelo central</button><button data-pstyle="bar">📺 Barra inferior TV</button></div>
<div class="pens">
  <div class="prow"><img id="pl1" alt=""><b id="pn1" class="pname"></b><div class="pdots" id="pdots1"></div><span class="pcnt" id="pcnt1">0</span>
    <button class="go" data-pen="1,g">✓ Gol</button><button class="warn" data-pen="1,m">✕ Falló</button><button data-undo="1">↶</button></div>
  <div class="prow"><img id="pl2" alt=""><b id="pn2" class="pname"></b><div class="pdots" id="pdots2"></div><span class="pcnt" id="pcnt2">0</span>
    <button class="go" data-pen="2,g">✓ Gol</button><button class="warn" data-pen="2,m">✕ Falló</button><button data-undo="2">↶</button></div>
</div>
<div class="row" style="margin-top:12px">
  <button id="penSlot">+ Agregar posición</button>
  <button id="penReset" class="warn">Reiniciar penales</button>
  <button id="penShow" class="grow">Mostrar / ocultar penales</button>
</div>
<div class="hint">"✓ Gol" y "✕ Falló" marcan el siguiente lanzamiento. También puedes hacer clic en un círculo para cambiarlo (vacío → gol → falló → vacío). Si se completan las posiciones, se agrega una nueva automáticamente.</div>
