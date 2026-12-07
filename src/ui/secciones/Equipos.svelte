<!-- Sección "Equipos": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div class="eqgrid">
  <div class="eqcard">
    <div class="eqlogo"><img id="eqL1" alt=""><span>LOCAL</span></div>
    <div class="eqf">
      <div class="fld"><label>Nombre</label><input type="text" data-f="team1.name"></div>
      <div class="fld ab"><label>Abreviatura</label><input type="text" data-f="team1.abbr" maxlength="5"></div>
      <div class="fld"><label>Logo</label><select data-logo="team1"></select></div>
      <div class="fld ab"><label>Otro logo</label><label class="upbtn">📁 Subir<input type="file" accept="image/*" data-up="team1"></label></div>
    </div>
  </div>
  <button id="swap" class="eqswap" title="Intercambiar local / visita">⇄<span>Intercambiar</span></button>
  <div class="eqcard">
    <div class="eqlogo"><img id="eqL2" alt=""><span>VISITA</span></div>
    <div class="eqf">
      <div class="fld"><label>Nombre</label><input type="text" data-f="team2.name"></div>
      <div class="fld ab"><label>Abreviatura</label><input type="text" data-f="team2.abbr" maxlength="5"></div>
      <div class="fld"><label>Logo</label><select data-logo="team2"></select></div>
      <div class="fld ab"><label>Otro logo</label><label class="upbtn">📁 Subir<input type="file" accept="image/*" data-up="team2"></label></div>
    </div>
  </div>
</div>
