<!-- Sección "Holograma (camino a la final)": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div class="optbar">
  <div class="opt"><span class="ol">Estilo</span><div class="seg"><button id="hgGlass">Translúcido (OBS)</button><button id="hgSolid">Sólido (chroma key)</button></div></div>
  <div class="opt"><span class="ol">Posición</span><div class="seg"><button data-hgpos="left">◧ Izquierda</button><button data-hgpos="center">▣ Centro</button><button data-hgpos="right">◨ Derecha</button></div></div>
  <div class="opt"><span class="ol">Jugador 3D a un costado</span><div class="seg"><button id="hpOn">🧍 Mostrar</button><button id="hpOff">No mostrar</button></div><span id="hpStat" class="hpstat"></span></div>
</div>
<div class="opt hgord"><span class="ol">Orden de las filas en pantalla</span><div id="hgRowsCfg"></div></div>
<div class="cats" id="hgCats">
  <div class="cat head"><div class="cc" data-hg="1"><b class="hgname"></b></div><div class="cc" data-hg="2"><b class="hgname"></b></div></div>
  <div class="cat" data-hgrow="path"><div class="cath">Rondas y rivales (hasta 7)</div>
    <div class="cc" data-hg="1"><span class="ctn" data-n="1"></span><div class="hghead"><span style="width:110px">Ronda</span><span style="flex:1">Rival</span><span style="width:50px">GF</span><span style="width:50px">GC</span><span style="width:70px">Penales</span><span style="width:38px"></span></div><div class="hgpath"></div><button data-hgadd="path" class="addb">+ Agregar ronda</button></div>
    <div class="cc" data-hg="2"><span class="ctn" data-n="2"></span><div class="hghead"><span style="width:110px">Ronda</span><span style="flex:1">Rival</span><span style="width:50px">GF</span><span style="width:50px">GC</span><span style="width:70px">Penales</span><span style="width:38px"></span></div><div class="hgpath"></div><button data-hgadd="path" class="addb">+ Agregar ronda</button></div>
  </div>
  <div class="cat" data-hgrow="scorers"><div class="cath">Goleadores (hasta 5)</div>
    <div class="cc" data-hg="1"><span class="ctn" data-n="1"></span><div class="hgscorers"></div><button data-hgadd="scorers" class="addb">+ Agregar goleador</button></div>
    <div class="cc" data-hg="2"><span class="ctn" data-n="2"></span><div class="hgscorers"></div><button data-hgadd="scorers" class="addb">+ Agregar goleador</button></div>
  </div>
  <div class="cat" data-hgrow="staff"><div class="cath">Cuerpo técnico</div>
    <div class="cc" data-hg="1"><span class="ctn" data-n="1"></span><textarea class="cttext" rows="4" placeholder="Pega la lista, una persona por línea:&#10;Director Técnico: Juan Pérez&#10;Pedro Soto - Preparador Físico&#10;Kinesiólogo Luis Rojas"></textarea><div class="hgstaff"></div><button data-hgadd="staff" class="addb">+ Agregar integrante</button><div class="libr"><button data-ctsave>💾 Guardar</button><select data-ctlib></select><button data-ctload>Cargar</button></div></div>
    <div class="cc" data-hg="2"><span class="ctn" data-n="2"></span><textarea class="cttext" rows="4" placeholder="Pega la lista, una persona por línea:&#10;Director Técnico: Juan Pérez&#10;Pedro Soto - Preparador Físico&#10;Kinesiólogo Luis Rojas"></textarea><div class="hgstaff"></div><button data-hgadd="staff" class="addb">+ Agregar integrante</button><div class="libr"><button data-ctsave>💾 Guardar</button><select data-ctlib></select><button data-ctload>Cargar</button></div></div>
  </div>
</div>
<div class="hint">El jugador 3D aparece en el espacio libre junto al holograma, con la camiseta y el escudo del equipo (según "Camiseta de los hinchas"). GF y GC son los goles del equipo y del rival; en "Penales" escribe el resultado de la tanda (ej. 4-3) solo si se definió así. Cuerpo técnico: pega la lista (una persona por línea); el cargo se detecta solo si viene en la línea (también DT, PF, AT, PA, Kine) y si no, lo eliges. Los goleadores se eligen de la formación. Con "Orden de las filas" eliges qué va arriba y qué abajo, y puedes ocultar una fila.</div>
