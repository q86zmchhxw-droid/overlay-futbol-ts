<!-- Sección "Formaciones": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div class="optbar">
  <div class="opt"><span class="ol">Vista en pantalla</span><div class="seg"><button data-lumode="list">☰ Lista (N°, nombre, posición)</button><button data-lumode="pitch">⚽ Cancha (line up)</button></div></div>
  <div class="opt"><span class="ol">Hinchas</span><div class="seg"><button id="fansTg">🙌 Hinchas animados</button></div></div>
</div>
<div class="cats">
  <div class="cat head"><div class="cc"><b id="fn1"></b></div><div class="cc"><b id="fn2"></b></div></div>
  <div class="cat"><div class="cath">1 · Plantel (nómina)</div>
    <div class="cc"><span class="ctn" data-n="1"></span><textarea id="ro1" rows="8" placeholder="1 Juan Pérez - Arquero&#10;2 Diego Soto - Defensa&#10;8 Luis Vera - Mediocampo&#10;10 Matías Rojas (C) - Delantero&#10;12 Pedro Díaz - Arquero"></textarea><span class="hint" id="rc1" style="margin:0"></span><div class="plist" id="plst1"></div></div>
    <div class="cc"><span class="ctn" data-n="2"></span><textarea id="ro2" rows="8" placeholder="1 Juan Pérez - Arquero&#10;2 Diego Soto - Defensa&#10;8 Luis Vera - Mediocampo&#10;10 Matías Rojas (C) - Delantero&#10;12 Pedro Díaz - Arquero"></textarea><span class="hint" id="rc2" style="margin:0"></span><div class="plist" id="plst2"></div></div>
  </div>
  <div class="cat"><div class="cath">Camiseta de los hinchas</div>
    <div class="cc"><span class="ctn" data-n="1"></span><select data-kit="1"><option value="qui">ANFA Quillota (azul y amarillo)</option><option value="aflp">Los Placeres (amarillo y verde)</option></select></div>
    <div class="cc"><span class="ctn" data-n="2"></span><select data-kit="2"><option value="qui">ANFA Quillota (azul y amarillo)</option><option value="aflp">Los Placeres (amarillo y verde)</option></select></div>
  </div>
  <div class="cat"><div class="cath">2 · Once titular <small style="font-weight:600;letter-spacing:0;text-transform:none;color:var(--muted)">· 💾 Guardar / Cargar: plantel, once y suplentes del equipo</small></div>
    <div class="cc"><span class="ctn" data-n="1"></span><div class="libr xilib" title="Guarda o carga el plantel, el once y los suplentes de este equipo"><button data-lsave="1">💾 Guardar</button><select data-llib="1"></select><button data-lload="1">Cargar</button></div><div class="seg sm"><span class="ol">Esquema</span><button data-form="1,4-3-3">4-3-3</button><button data-form="1,4-4-2">4-4-2</button></div><div class="xi" id="xi1"></div></div>
    <div class="cc"><span class="ctn" data-n="2"></span><div class="libr xilib" title="Guarda o carga el plantel, el once y los suplentes de este equipo"><button data-lsave="2">💾 Guardar</button><select data-llib="2"></select><button data-lload="2">Cargar</button></div><div class="seg sm"><span class="ol">Esquema</span><button data-form="2,4-3-3">4-3-3</button><button data-form="2,4-4-2">4-4-2</button></div><div class="xi" id="xi2"></div></div>
  </div>
  <div class="cat"><div class="cath">3 · Suplentes</div>
    <div class="cc"><span class="ctn" data-n="1"></span><div class="xi" id="sb1"></div><button data-sbadd="1" class="addb">+ Agregar suplente</button></div>
    <div class="cc"><span class="ctn" data-n="2"></span><div class="xi" id="sb2"></div><button data-sbadd="2" class="addb">+ Agregar suplente</button></div>
  </div>
</div>
<div class="hint"><b>1 · Plantel:</b> pega la nómina, un jugador por línea con número, nombre y (opcional) posición, por ejemplo "10 Juan Pérez - Delantero" (sirve copiar desde WhatsApp o Excel). Esta lista es solo para cargar los datos: no decide quién juega. <b>2 · Once titular:</b> elige el esquema y llena cada puesto eligiendo al jugador del plantel; el número y el nombre se completan solos y los puedes corregir. La posición la da el puesto. <b>Hinchas:</b> con "🙌 Hinchas animados" activo, al mostrar la formación aparecen 6 hinchas del equipo a los costados, con la camiseta elegida. <b>3 · Suplentes:</b> agrégalos a mano desde el plantel. "Guardar" deja el plantel, el once y los suplentes en la biblioteca con el nombre del equipo para reutilizarlos en otro partido o dispositivo.</div>
