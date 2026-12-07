<!-- Sección "Cronómetro": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div class="clock" id="clk">00:00</div>
<div class="row">
  <button class="go grow" id="startStop">▶ Iniciar</button>
  <button class="warn" id="resetClk">Reiniciar</button>
</div>
<div class="row">
  <button data-adj="-60">−1 min</button><button data-adj="60">+1 min</button>
  <button data-adj="-1">−1 s</button><button data-adj="1">+1 s</button>
</div>
<div class="row">
  <input type="text" id="setTime" placeholder="mm:ss (ej. 40:00)" style="flex:1">
  <button id="setBtn">Fijar</button>
</div>
<label>Tiempo agregado (cuadro bajo el reloj)</label>
<div class="row">
  <button data-add="1">+1</button><button data-add="2">+2</button><button data-add="3">+3</button><button data-add="4">+4</button><button data-add="5">+5</button>
  <input type="text" id="addIn" placeholder="min" style="width:64px"><button id="addBtn">OK</button>
  <button id="addOff" class="off">Quitar</button>
</div>
<label>Periodo</label>
<div class="row">
  <button data-per="1T">1T</button><button data-per="ET">ENTRETIEMPO</button><button data-per="2T">2T</button>
  <button data-per="FINAL">FINAL</button>
  <input type="text" id="period" style="width:110px">
</div>
<div class="hint">Atajo: barra espaciadora = iniciar/pausar (cuando no estás escribiendo).</div>
