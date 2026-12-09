<!-- Fila Global de la pestaña Tanda: lo que usan todas las tandas. No es una tanda ni sale al aire.
     Datos ({variables} para los textos), Imágenes (los bloques solo las nombran: bimg:id) y Videos. -->
<script lang="ts">
  import Seccion from '../../componentes/Seccion.svelte';
  import BibDatos from '../BibDatos.svelte';
  import BibImagenes from '../BibImagenes.svelte';
  import BibVideos from '../BibVideos.svelte';
</script>

<Seccion clave="bibdatos" titulo="Datos ({'{'}variables{'}'} para los textos)" clase="wide"><BibDatos /></Seccion>
<Seccion clave="bibimgs" titulo="Imágenes" clase="wide"><BibImagenes /></Seccion>
<Seccion clave="bibvideos" titulo="Videos" clase="wide"><BibVideos /></Seccion>
