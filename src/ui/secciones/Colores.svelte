<!-- Sección "Colores": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div class="ol">Paletas</div>
<div class="palgrid" id="palGrid"></div>
<div class="sep"></div>
<div class="colrow">
  <div class="cpk"><input type="color" data-c="main"><div><b>Principal</b><small>fondos y franjas</small></div></div>
  <div class="cpk"><input type="color" data-c="dark"><div><b>Oscuro</b><small>reloj y franjas</small></div></div>
  <div class="cpk"><input type="color" data-c="accent"><div><b>Acento</b><small>marcador y títulos</small></div></div>
  <div class="palsave"><input type="text" id="palName" maxlength="24" placeholder="Nombre de la paleta"><button id="palSave">💾 Guardar como paleta</button></div>
</div>
<div class="hint">La paleta cambia los colores de todo: marcador, presentación, resultado, entretiempo y la tanda completa. Ajusta los tres colores a mano y guárdalos como una paleta propia para usarla otra vez.</div>
<div class="row" style="margin-top:14px"><button class="warn grow" id="resetAll">Restablecer todo a los valores iniciales</button></div>
