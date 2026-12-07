<!-- Sección "Sala y links": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div class="row"><span>Código de sala:</span><span class="room" id="roomCode"></span></div>
<label>Overlay → pégalo en OBS como Fuente de navegador (1920×1080)</label>
<div class="link"><input type="text" id="lnkOverlay" readonly><button data-copy="lnkOverlay">Copiar</button></div>
<label>Panel de control → ábrelo en cualquier navegador, celular o tablet</label>
<div class="link"><input type="text" id="lnkPanel" readonly><button data-copy="lnkPanel">Copiar</button></div>
<div class="row" style="margin-top:6px"><button id="newRoom" class="warn">Crear sala nueva</button>
<span class="hint" style="margin:0">Todos los que abran el panel con este link controlan el mismo marcador. No compartas el link del panel con quien no deba controlarlo.</span></div>
