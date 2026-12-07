<!-- Sección "Goleadores (se muestran en Resultado y Entretiempo)": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div class="two">
  <div><b id="gn1"></b><div class="ghead"><span class="gmin">Minuto</span><span class="gname">Jugador</span><span class="gdel"></span></div><div id="gList1" class="glist"></div><button data-gadd="1">+ Agregar gol</button></div>
  <div><b id="gn2"></b><div class="ghead"><span class="gmin">Minuto</span><span class="gname">Jugador</span><span class="gdel"></span></div><div id="gList2" class="glist"></div><button data-gadd="2">+ Agregar gol</button></div>
</div>
<div class="hint">Al presionar "¡GOL!" se agrega solo con el minuto del cronómetro; después elige o escribe el jugador. La lista de jugadores sale de la formación cargada.</div>
<datalist id="dl1"></datalist><datalist id="dl2"></datalist>
