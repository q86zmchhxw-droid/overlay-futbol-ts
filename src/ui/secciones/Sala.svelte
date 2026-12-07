<!-- Sección "Sala y links": código de sala, links para OBS y para el panel, crear sala nueva. -->
<script lang="ts">
  import { seguir } from '../panel/contexto.svelte';
  import BotonConfirmar from '../componentes/BotonConfirmar.svelte';
  const sala = $derived(seguir(c => c.sala) ?? '');
  const qs = new URLSearchParams(location.search);
  const extra = qs.get('broker') ? '&broker=' + encodeURIComponent(qs.get('broker')!) : '';
  const dir = location.href.split('?')[0].replace(/[^/]*$/, '');
  const links = $derived(sala ? { overlay: dir + 'overlay.html?sala=' + sala + extra, panel: dir + 'control.html?sala=' + sala + extra } : { overlay: '', panel: '' });

  let copiado = $state<'' | 'overlay' | 'panel'>('');
  function copiar(k: 'overlay' | 'panel', e: MouseEvent): void {
    const inp = (e.currentTarget as HTMLElement).previousElementSibling as HTMLInputElement; inp.select();
    const listo = () => { copiado = k; setTimeout(() => { if (copiado === k) copiado = ''; }, 1500); };
    (navigator.clipboard ? navigator.clipboard.writeText(inp.value) : Promise.reject()).then(listo)
      .catch(() => { try { document.execCommand('copy'); listo(); } catch (er) { /* sin portapapeles */ } });
  }
  function nueva(): void {
    const r = randomRoom(); try { localStorage.setItem('pva2_room', r); } catch (er) { /* sin acceso */ }
    const q = new URLSearchParams(location.search); q.set('sala', r); location.search = '?' + q.toString();
  }
</script>

<div class="row"><span>Código de sala:</span><span class="room" id="roomCode">{sala}</span></div>
<label>Overlay → pégalo en OBS como Fuente de navegador (1920×1080)</label>
<div class="link"><input type="text" id="lnkOverlay" readonly value={links.overlay}><button data-copy="lnkOverlay" onclick={e => copiar('overlay', e)}>{copiado === 'overlay' ? '¡Copiado!' : 'Copiar'}</button></div>
<label>Panel de control → ábrelo en cualquier navegador, celular o tablet</label>
<div class="link"><input type="text" id="lnkPanel" readonly value={links.panel}><button data-copy="lnkPanel" onclick={e => copiar('panel', e)}>{copiado === 'panel' ? '¡Copiado!' : 'Copiar'}</button></div>
<div class="row" style="margin-top:6px"><BotonConfirmar id="newRoom" class="warn" accion={nueva}>Crear sala nueva</BotonConfirmar>
<span class="hint" style="margin:0">Todos los que abran el panel con este link controlan el mismo marcador. No compartas el link del panel con quien no deba controlarlo.</span></div>
