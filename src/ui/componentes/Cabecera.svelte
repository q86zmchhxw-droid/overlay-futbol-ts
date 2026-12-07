<!-- Cabecera: guardado, tema, bloqueo "Partido en curso", estado de OBS y de la conexión.
     Los textos de estado los escribe el código heredado (por id). -->
<script lang="ts">
  import BotonTema from './BotonTema.svelte';
</script>

<header>
  <h1>⚽ Panel de control – Marcador</h1>
  <span id="syncSt" class="sy" title="Estado del guardado"></span><BotonTema /><button id="lockBtn" class="lockb" title={'Bloqueo "Partido en curso": protege equipos, logos, textos y colores de cambios por error'}>🔓 Pre-partido editable</button><button id="obsSt" class="obs" title="Estado del overlay de OBS y de los servidores (clic para ver detalles)">⚪ OBS</button><span id="status" class="st">Conectando…</span>
</header>
