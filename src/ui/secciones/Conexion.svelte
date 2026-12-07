<!-- Sección "Conexión con OBS": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div id="cxk">
      <div class="cxrow"><b>Servidores</b><span id="cxBr"></span></div>
      <div class="cxrow"><b>Overlay de OBS</b><span id="cxObs">⚪ sin datos todavía</span></div>
      <div class="cxrow"><b>Último cambio</b><span id="cxAck">—</span></div>
      <div class="cxrow"><b>Retardo de avisos</b><span id="cxLat">— (aparece al hacer el primer cambio)</span></div>
      <div class="cxrow"><b>Música en OBS</b><span id="cxMus">—</span></div>
      <div class="cxrow"><b>Videos en OBS</b><span id="cxVid">—</span></div>
      <div class="cxrow"><b>Preparación al aire</b><span id="cxPrep">—</span></div>
      <div class="cxrow"><b>Cortes de conexión</b><span id="cxCut">—</span></div>
      <div class="cxrow"><b>Guardado en disco de OBS</b><span id="cxDisk">—</span><button id="cxPurge" class="sm">🗑 Borrar y volver a descargar</button></div>
      <div class="row" style="margin-top:8px"><button id="cxResend">🔄 Reenviar todo a OBS</button>
      <span class="hint" style="margin:0">Vuelve a enviar marcador, logos, planteles y tanda. Úsalo si en OBS ves algo distinto a lo que muestra este panel.</span></div>
      <div class="hint">Cada cambio sale por tres servidores a la vez; si uno se cae, los otros siguen funcionando. El overlay de OBS deja la música y los videos descargados de antemano (y guardados en el disco de ese computador), así al salir al aire no depende de la red. El overlay de OBS confirma cada cambio que aplica y, cada 3 minutos, vuelve a pedir todos los datos por seguridad.</div>
    </div>
