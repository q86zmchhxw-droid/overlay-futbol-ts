<!-- Sección "Música de fondo": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div id="muk">
      <div id="muSt" class="must">⚪ Esperando noticias del overlay de OBS…</div>
      <div id="muNet" class="munet"><span id="muNetObs">⚪ OBS: sin datos</span><span id="muNetMe"></span><span id="muNetOrd"></span></div>
      <div class="mucols">
        <div id="muTrks"></div>
        <div class="muctl">
          <div class="museg" id="muModes"><button data-mumode="loop">🔁 Loop sin fin</button><button data-mumode="full">🏁 Completo con final</button></div>
          <div class="row mubig"><button id="muPlay">▶ Reproducir</button><button id="muDuck" title="Baja la música al 25 % mientras hablas">🎙 Bajar para hablar</button></div>
          <div id="muMeter" title="Nivel de la música que sale por OBS (dBFS), como el mezclador de audio de OBS"><canvas id="muCv"></canvas><div class="mmrow"><span id="muDb">-inf dB</span><span id="muMeterSt"></span></div></div>
          <div id="muProg"><span id="muLp"></span><i></i></div>
          <div id="muMarks"><span class="mk" id="muA" title="Inicio del loop"><i></i><b></b></span><span class="mk" id="muB" title="Final del loop"><i></i><b></b></span></div>
          <div id="muTm"><span id="muNow">0:00</span><span id="muInfo"></span><span id="muEnd">0:00</span></div>
          <div class="row muvol"><span>Volumen</span><input type="range" id="muVol" min="0" max="100" value="80"><b id="muVolV">80%</b></div>
          <div class="mutd">
            <label class="tdchk"><input type="checkbox" id="muAuto"> 🔗 Música automática con la tanda</label>
            <div class="row" id="muAutoRow"><span>Desvanecer al final</span><span class="museg2" id="muFade"><button data-mufade="2">2 s</button><button data-mufade="4">4 s</button><button data-mufade="6">6 s</button><button data-mufade="8">8 s</button></span></div>
            <div class="hint" style="margin-top:4px">Al encender la tanda suena el tema marcado con ★ de ese perfil, y se desvanece en los últimos segundos de la tanda (en modo manual, durante la cortina de salida) o al apagarla. Toca ★ en un tema para elegirlo para su perfil.</div>
          </div>
          <label class="tdchk"><input type="checkbox" id="muNp"> Mostrar "Ahora suena" en pantalla</label>
          <label class="tdchk"><input type="checkbox" id="muMon"> 🎧 Escuchar aquí también (en este equipo)</label>
          <div class="hint"><b>El sonido sale del overlay de OBS</b>, igual que los gráficos. En la fuente de navegador de OBS activa <b>"Controlar audio mediante OBS"</b> para mezclarlo con tu micrófono. Este panel queda en silencio para que no se escuche doble (activa "Escuchar aquí" si quieres oírla en este equipo). El medidor muestra el nivel con el volumen y "Bajar para hablar" aplicados: <b style="color:#4cff4c">verde</b> hasta −20 dB, <b style="color:#ffff4c">amarillo</b> hasta −9 dB y <b style="color:#ff4c4c">rojo</b> cerca de 0 dB (saturación).<br><br>
          <b>Loop sin fin:</b> toca la intro una vez y luego repite la parte entre los triángulos amarillos, sin cortes. <b>Completo con final:</b> toca el tema entero y termina con su cierre; si lo eliges mientras suena el loop, sigue desde donde va.<br>
          Música de Pixabay: uso gratis, también comercial, sin obligación de dar crédito.</div>
        </div>
      </div>
    </div>
