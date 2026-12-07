<!-- Sección "Tanda comercial de entretiempo": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div id="tdk">
      <div class="tdprofs" id="tdProfs"></div>
      <div class="tdtabs"><button data-tds="ctl" class="on">📺 Control</button><button data-tds="ed">✏️ Editar bloques</button><button data-tds="gen">⚙️ General</button></div>
      <div class="tdpane on" id="tdp-ctl">
        <button id="tdPw">⏻ TANDA APAGADA — encender</button>
        <div class="tdgrp">
          <div class="tdl">Modo</div>
          <div class="tdseg"><button data-tdmode="manual">✋ Manual</button><button data-tdmode="auto">▶ Automático</button></div>
        </div>
        <div class="tdgrp">
          <div class="tdl">Avance</div>
          <div id="tdTime"><div class="tdtl"><b id="tdTotal">⏱ 0:00</b><span id="tdTotTxt"></span></div>
            <div class="tdpl"><span>Toda la tanda</span><div id="tdProgAll" title="Avance de toda la tanda"><i></i></div></div>
            <div class="tdpl"><span>Bloque actual</span><div id="tdProg" title="Avance del bloque actual"><i></i></div></div>
          </div>
          <div class="tdnav"><button id="tdPrev">◀ Anterior</button><button id="tdNext">Siguiente ▶</button></div>
        </div>
        <div class="tdgrp">
          <div class="tdl">Tiempo</div>
          <button id="tdDistBtn">⏱ Asignar tiempo total y repartirlo</button>
        <div id="tdDist">
          <div class="tdl">1 · Tiempo para los bloques (sin la cortina de salida)</div>
          <div class="row"><button data-tdt="60">1:00</button><button data-tdt="90">1:30</button><button data-tdt="120">2:00</button><button data-tdt="180">3:00</button><button data-tdt="300">5:00</button><input type="text" id="tdTotIn" placeholder="m:ss" style="width:90px"></div>
          <div class="tdl">2 · Cortina de salida</div>
          <div id="tdCloseQ"><div class="tdq">¿Cuántos segundos de cuenta regresiva tendrá la cortina de salida? Se suman al total.</div>
          <div class="row"><button data-tdc="5">5 s</button><button data-tdc="10">10 s</button><button data-tdc="15">15 s</button><input type="number" id="tdCloseIn" min="1" max="60" style="width:80px"> <span>segundos</span></div></div>
          <div id="tdCloseNo" class="hint">No hay una cortina de salida incluida (☑) en la tanda.</div>
          <div id="tdDistSum"></div>
          <label class="tdchk"><input type="checkbox" id="tdKeep"> Mantener el total al agregar, quitar o desmarcar bloques</label>
          <div class="hint">Reparto proporcional. <b>Autopromoción, Presentado por y Muro de auspiciadores reciben más tiempo.</b> Los bloques con 🔒 conservan su duración. Cada bloque recibe al menos lo necesario para que su animación se vea completa.</div>
          <div class="row"><button id="tdDistOk" class="go">✔ Aplicar reparto</button><button id="tdDistNo">Cancelar</button></div>
        </div>
        </div>
        <div class="tdl tdsep">Bloques · clic en el nombre: con la tanda apagada se revisa solo en la Pre-visualización; encendida, sale al aire · ☑ = incluido en el modo automático</div>
        <div id="tdList"></div>
        <button id="tdNew">＋ Nuevo bloque desde plantilla</button>
        <div id="tdTpl"></div>
      </div>
      <div class="tdpane" id="tdp-ed">
        <div class="tdf"><label>Bloque a editar</label><select id="tdSel"></select></div>
        <div class="row"><button id="tdView">👁 Poner al aire</button><button id="tdDup">⧉ Duplicar</button><button id="tdDel" class="warn">🗑 Eliminar</button><button id="tdSaveTpl">💾 Guardar como plantilla</button><select id="tdCopyTo" title="Copiar este bloque a otro perfil"></select></div>
        <div class="tdcols"><div class="tdf"><label>Nombre en la lista</label><input type="text" id="tdLabel"></div><div class="tdf"><label>Duración en modo automático (seg)</label><input type="number" id="tdDur" min="2" max="120"></div></div>
        <div id="tdSync" class="hint"></div>
        <div id="tdFields"></div>
      </div>
      <div class="tdpane" id="tdp-gen">
        <div class="tdl">Colores de la tanda</div>
        <div class="row"><div class="tdf"><label>Principal</label><input type="color" data-tdg="main"></div><div class="tdf"><label>Oscuro</label><input type="color" data-tdg="dark"></div><div class="tdf"><label>Acento</label><input type="color" data-tdg="acc"></div></div>
        <div class="tdf"><label>Marca de agua del fondo</label><div id="tdWm"></div></div>
        <div class="tdl">Franja inferior con el marcador</div>
        <div class="row"><button id="tdStrip">Mostrar franja</button></div>
        <div class="tdf"><label id="tdStripLbl">Texto de la franja</label><input type="text" data-tdg="stripT"></div>
        <div class="hint">El marcador, los nombres y los escudos de la franja se toman automáticamente del marcador global: <b id="tdScore"></b></div>
        <div class="tdl">Final</div>
        <div class="row"><button id="tdEnd">Apagar sola al terminar la cuenta regresiva</button></div>
        <div class="tdl">Ejemplo</div>
        <div class="row"><button id="tdReset" class="warn">↺ Restablecer todos los bloques al ejemplo</button></div>
      </div>
      <div id="tdToast"><span></span><!-- svelte-ignore a11y_consider_explicit_label (el texto lo pone src/panel/seccion-tanda.ts) --><button></button></div>
    </div>
