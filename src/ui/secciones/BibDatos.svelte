<!-- Sección "Datos": solo el marcado. La lógica sigue en src/panel/ (se conecta por los id y data-*). -->
<div class="hint" style="margin-top:0">Escribe un dato una sola vez y úsalo en cualquier texto poniéndolo entre llaves, por ejemplo <code>Contáctanos: {'{'}whatsapp{'}'}</code>. Si cambias el valor aquí, se actualiza solo en todos los bloques de la tanda y textos que lo usan. Al escribir <code>{'{'}</code> en un texto aparece la lista.</div>
<div id="bibDatos" class="bibdatos"></div>
<div class="row bibadd"><input id="bibK" placeholder="nombre (ej. whatsapp)" maxlength="24"><input id="bibV" placeholder="valor (ej. +56 9 1234 5678)" maxlength="200" class="grow"><button id="bibAdd" class="go">＋ Agregar dato</button></div>
