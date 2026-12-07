<!-- Sección "Videos": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div class="hint" style="margin-top:0">Videos propios (comerciales, presentaciones) para la tanda: agrega el bloque <b>📚 Video de la Biblioteca</b> y elige el video. Se suben a tu repositorio de GitHub; OBS los descarga y guarda solo. Recomendado: MP4 (H.264), 1080p, sin audio, menos de 40 MB.</div>
<div id="bibVids" class="bibvids"></div>
<div class="row"><label class="filebtn">＋ Subir video<input type="file" id="bibVidUp" accept="video/mp4,video/webm" hidden></label><span id="bibVidSt" class="hint" style="margin:0"></span></div>
<details class="bibgh"><summary>🔑 Conexión con GitHub (para subir videos)</summary>
  <div class="hint">Se necesita una llave de acceso de GitHub limitada a este repositorio, con permiso <b>Contents: Read and write</b> (GitHub → Settings → Developer settings → Fine-grained tokens). Queda guardada solo en este navegador.</div>
  <div class="row"><input id="ghRepo" placeholder="usuario/repositorio" class="grow"><input id="ghTok" type="password" placeholder="llave (github_pat_…)" class="grow"><button id="ghSave">Guardar</button></div>
  <div id="ghSt" class="hint"></div>
</details>
