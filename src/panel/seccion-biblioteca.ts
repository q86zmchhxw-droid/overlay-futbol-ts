// Pestaña Biblioteca: datos con {llaves}, logos, imágenes y videos propios (Etapa 7).
// Tipado (TypeScript estricto). Usa las funciones del panel heredado (S, L, commit, toast…).
// La lógica de datos está en comun/biblioteca.ts (BibliotecaRecursos).

const bibEl = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const bibToast = (m: string, ok = false): void => toast(m, ok);
const bibTT = (): Tanda | null => TT as Tanda | null;
const BIB_LOGOS_MAX = 30, BIB_IMGS_MAX = 12;
type ItemGaleria = { id: string; n: string; src: Url };
const bibLogos = (): ItemGaleria[] => { const l = L as Logos; if (!Array.isArray(l.lib)) l.lib = []; return l.lib as ItemGaleria[]; };
const bibImgs = (): ItemGaleria[] => { const l = L as Logos & { bimg?: ItemGaleria[] }; if (!Array.isArray(l.bimg)) l.bimg = []; return l.bimg; };
const bibVideos = (): Recurso<'video'>[] => (S.bib && S.bib.videos) || [];
const bibNombre = (f: File): string => (f.name || 'Archivo').replace(/\.[^.]+$/, '').slice(0, 30);
/** Cambios de logos e imágenes: respetan el bloqueo "Partido en curso" (salvo que no afecten a lo que está en pantalla). */
function bibLogosCommit(cambiaPantalla: boolean): boolean {
  if (cambiaPantalla && lockOn()) { bibToast('🔒 Partido en curso: toca el candado para cambiar los logos en pantalla'); return false; }
  commitLogos(); bibPaint(); return true;
}

// ---------- pintar ----------
let bibKey = '';
function bibPaint(): void {
  const d = BibliotecaRecursos.datos(S), key = JSON.stringify([d, bibLogos().map(x => x.id + x.n), bibImgs().map(x => x.id + x.n), bibVideos(), (L as Logos).team1, (L as Logos).team2, (L as Logos).league]);
  if (key === bibKey) return; bibKey = key;
  const e = TND_esc;
  // datos
  const ks = Object.keys(d).sort();
  bibEl('bibDatos').innerHTML = ks.length ? ks.map(k => {
    const us = BibliotecaRecursos.usosDeDato(k, S, bibTT());
    return `<div class="dt"><code>{${e(k)}}</code><input data-bibv="${e(k)}" value="${e(d[k])}" maxlength="200"><button class="mini" data-bibcopy="${e(k)}" title="Copiar {${e(k)}}">📋</button><button class="mini warn" data-bibdel="${e(k)}">✕</button>${us.length ? `<small>Se usa en: ${e(us.join(' · '))}</small>` : ''}</div>`;
  }).join('') : '<div class="hint">Aún no hay datos. Agrega por ejemplo <code>whatsapp</code>, <code>instagram</code> o <code>telefono</code>.</div>';
  bibEl('sum-bibdatos').textContent = ks.length + ' datos';
  // logos
  const lt = L as Logos, k1 = logoKey(S, 1), k2 = logoKey(S, 2);
  bibEl('bibLogos').innerHTML = bibLogos().map((x, i) => {
    const us = BibliotecaRecursos.usosDeLogo(x.src, S, lt, bibTT());
    const on = (k: ClaveEquipo | 'league') => lt[k] === x.src ? ' on' : '';
    return `<div class="it"><img src="${e(x.src)}" alt=""><div class="nm">${e(x.n)}</div><div class="us">${us.length ? 'En uso: ' + e(us.join(', ')) : 'Sin usar'}</div>
      <div class="bt"><button data-bibuse="${i}|1" class="${on(k1)}">Local</button><button data-bibuse="${i}|2" class="${on(k2)}">Visita</button><button data-bibuse="${i}|league" class="${on('league')}">Torneo</button><button data-biblogodel="${i}" class="warn">✕</button></div></div>`;
  }).join('') || '<div class="hint">Aún no hay logos en la Biblioteca.</div>';
  bibEl('sum-biblogos').textContent = bibLogos().length + ' logos';
  // imágenes
  bibEl('bibImgs').innerHTML = bibImgs().map((x, i) => {
    const us = BibliotecaRecursos.usosDeLogo(x.src, S, lt, bibTT());
    return `<div class="it"><img src="${e(x.src)}" alt=""><div class="nm">${e(x.n)}</div><div class="us">${us.length ? 'En uso: ' + e(us.join(', ')) : 'Sin usar'}</div><div class="bt"><button data-bibimgdel="${i}" class="warn">✕ Borrar</button></div></div>`;
  }).join('') || '<div class="hint">Aún no hay imágenes en la Biblioteca.</div>';
  bibEl('sum-bibimgs').textContent = bibImgs().length + ' imágenes';
  // videos
  bibEl('bibVids').innerHTML = bibVideos().map((v, i) => `<div class="it">🎬<span><b>${e(v.nombre)}</b><small>${e(v.src)} · ${Math.round(v.dur || 0)} s</small></span><button data-bibviddel="${i}" class="warn mini">✕</button></div>`).join('')
    || '<div class="hint">Aún no hay videos propios.</div>';
  bibEl('sum-bibvideos').textContent = bibVideos().length + ' videos';
}

// ---------- datos ----------
bibEl('bibAdd').onclick = () => {
  const kI = bibEl<HTMLInputElement>('bibK'), vI = bibEl<HTMLInputElement>('bibV');
  if (!kI.value.trim()) { kI.focus(); return bibToast('Escribe un nombre para el dato (ej. whatsapp)'); }
  const r = BibliotecaRecursos.ponerDato(S, kI.value, vI.value);
  if (!r.ok) return bibToast(r.msg || 'No se pudo agregar');
  kI.value = ''; vI.value = ''; commit(); bibPaint(); bibToast(`Dato {${r.clave}} guardado`, true);
};
bibEl('bibDatos').addEventListener('input', ev => {
  const t = ev.target as HTMLInputElement, k = t.dataset.bibv; if (!k) return;
  BibliotecaRecursos.ponerDato(S, k, t.value); publish(false);
});
bibEl('bibDatos').addEventListener('click', ev => {
  const t = ev.target as HTMLElement;
  const c = t.dataset.bibcopy; if (c) { navigator.clipboard && navigator.clipboard.writeText('{' + c + '}').then(() => bibToast(`{${c}} copiado`, true), () => {}); return; }
  const k = t.dataset.bibdel; if (!k) return;
  const us = BibliotecaRecursos.usosDeDato(k, S, bibTT());
  if (us.length && !confirm(`El dato {${k}} se usa en:\n· ${us.join('\n· ')}\n\n¿Borrarlo igual? En esos textos quedará escrito {${k}}.`)) return;
  BibliotecaRecursos.quitarDato(S, k); commit(); bibPaint();
});

// ---------- logos ----------
bibEl('bibLogoUp').addEventListener('change', ev => {
  const inp = ev.target as HTMLInputElement, fs = [...(inp.files || [])]; inp.value = '';
  if (bibLogos().length + fs.length > BIB_LOGOS_MAX) return bibToast(`Máximo ${BIB_LOGOS_MAX} logos en la Biblioteca`);
  fs.forEach(f => tdReadImg(f, (u: string) => { bibLogos().push({ id: 'lg' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: bibNombre(f), src: u }); bibLogosCommit(false); }, 240));
});
bibEl('bibLogos').addEventListener('click', ev => {
  const t = ev.target as HTMLElement, lt = L as Logos;
  if (t.dataset.bibuse) {
    const [i, d] = t.dataset.bibuse.split('|'), x = bibLogos()[+i]; if (!x) return;
    const k: ClaveEquipo | 'league' = d === 'league' ? 'league' : logoKey(S, d === '2' ? 2 : 1);
    if (lt[k] === x.src) return;
    if (lockOn()) return void bibToast('🔒 Partido en curso: toca el candado para cambiar los logos en pantalla');
    lt[k] = x.src; bibLogosCommit(true); bibToast(`${x.n}: ${d === 'league' ? 'logo del torneo' : d === '2' ? 'logo de la visita' : 'logo del local'}`, true);
    return;
  }
  if (t.dataset.biblogodel) {
    const i = +t.dataset.biblogodel, x = bibLogos()[i]; if (!x) return;
    const us = BibliotecaRecursos.usosDeLogo(x.src, S, lt, bibTT());
    if (us.length && !confirm(`El logo "${x.n}" está en uso:\n· ${us.join('\n· ')}\n\nSi lo borras de la Biblioteca, donde ya está puesto se mantiene. ¿Borrarlo de la Biblioteca?`)) return;
    bibLogos().splice(i, 1); bibLogosCommit(false);
  }
});

// ---------- imágenes ----------
bibEl('bibImgUp').addEventListener('change', ev => {
  const inp = ev.target as HTMLInputElement, fs = [...(inp.files || [])]; inp.value = '';
  if (bibImgs().length + fs.length > BIB_IMGS_MAX) return bibToast(`Máximo ${BIB_IMGS_MAX} imágenes en la Biblioteca`);
  fs.forEach(f => tdReadImg(f, (u: string) => { bibImgs().push({ id: 'im' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: bibNombre(f), src: u }); bibLogosCommit(false); }, 640));
});
bibEl('bibImgs').addEventListener('click', ev => {
  const t = ev.target as HTMLElement; if (!t.dataset.bibimgdel) return;
  const i = +t.dataset.bibimgdel, x = bibImgs()[i]; if (!x) return;
  const us = BibliotecaRecursos.usosDeLogo(x.src, S, L as Logos, bibTT());
  if (us.length && !confirm(`La imagen "${x.n}" está en uso:\n· ${us.join('\n· ')}\n\nDonde ya está puesta se mantiene. ¿Borrarla de la Biblioteca?`)) return;
  bibImgs().splice(i, 1); bibLogosCommit(false);
});

/** Selector de imagen de la Biblioteca (botón 📚 en los campos de imagen de la tanda). */
function bibPick(btn: HTMLElement, elegir: (src: Url) => void): void {
  document.querySelectorAll('.bibpick').forEach(x => x.remove());
  const items = [...bibImgs(), ...bibLogos()];
  const box = document.createElement('div'); box.className = 'bibpick';
  box.innerHTML = `<div class="x"><button class="mini">✕</button></div>` + (items.length ? items.map((x, i) => `<img src="${TND_esc(x.src)}" title="${TND_esc(x.n)}" data-bibpk="${i}">`).join('') : '<div class="hint" style="grid-column:1/-1">La Biblioteca no tiene imágenes ni logos todavía.</div>');
  const r = btn.getBoundingClientRect(); box.style.left = Math.max(8, r.left + scrollX - 120) + 'px'; box.style.top = (r.bottom + scrollY + 6) + 'px';
  document.body.appendChild(box);
  box.addEventListener('click', ev => {
    const im = (ev.target as HTMLElement).closest<HTMLElement>('[data-bibpk]');
    if (im) elegir(items[+(im.dataset.bibpk || 0)].src);
    box.remove();
  });
}

// ---------- videos (se suben al repositorio de GitHub) ----------
const GH_DEF_REPO = (() => { const m = location.hostname.match(/^([^.]+)\.github\.io$/), seg = location.pathname.split('/').filter(Boolean)[0]; return m && seg ? m[1] + '/' + seg : ''; })();
function ghPaint(): void {
  const repo = Almacen.leerTexto('gh_repo') || GH_DEF_REPO, tok = Almacen.leerTexto('gh_token');
  const rI = bibEl<HTMLInputElement>('ghRepo'); if (document.activeElement !== rI) rI.value = repo;
  bibEl('ghSt').textContent = tok ? `✔ Llave guardada en este navegador · repositorio ${repo || '(sin definir)'}` : 'Sin llave: no se pueden subir videos desde este navegador.';
}
bibEl('ghSave').onclick = () => {
  const repo = bibEl<HTMLInputElement>('ghRepo').value.trim(), tok = bibEl<HTMLInputElement>('ghTok').value.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return bibToast('Escribe el repositorio como usuario/repositorio');
  Almacen.guardar('gh_repo', repo); if (tok) Almacen.guardar('gh_token', tok);
  bibEl<HTMLInputElement>('ghTok').value = ''; ghPaint(); bibToast('Conexión con GitHub guardada en este navegador', true);
};
/** Duración de un video local (s). */
const bibDuracion = (f: File): Promise<number> => new Promise(res => {
  const v = document.createElement('video'), u = URL.createObjectURL(f);
  v.preload = 'metadata'; v.onloadedmetadata = () => { URL.revokeObjectURL(u); res(v.duration || 0); }; v.onerror = () => { URL.revokeObjectURL(u); res(0); }; v.src = u;
});
const bibBase64 = (f: File): Promise<string> => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = () => rej(fr.error); fr.readAsDataURL(f); });
bibEl('bibVidUp').addEventListener('change', async ev => {
  const inp = ev.target as HTMLInputElement, f = (inp.files || [])[0]; inp.value = ''; if (!f) return;
  const st = bibEl('bibVidSt'), repo = Almacen.leerTexto('gh_repo') || GH_DEF_REPO, tok = Almacen.leerTexto('gh_token');
  if (!tok || !repo) { (bibEl('bibVids').closest('.sbody')!.querySelector('details') as HTMLDetailsElement).open = true; return bibToast('Primero guarda la conexión con GitHub (abajo)'); }
  if (f.size > 45 * 1024 * 1024) return bibToast('El video pesa más de 45 MB: redúcelo (1080p, sin audio) y vuelve a intentar');
  const dur = await bibDuracion(f);
  const nombre = bibNombre(f), id = Date.now().toString(36), archivo = 'videos/usuario/' + BibliotecaRecursos.normalizarClave(nombre).replace(/_/g, '-') + '-' + id + '.mp4';
  st.textContent = '⏳ Subiendo ' + nombre + '…';
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/contents/${archivo}`, {
      method: 'PUT', headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' },
      body: JSON.stringify({ message: 'Biblioteca: video ' + nombre, content: await bibBase64(f) })
    });
    if (!r.ok) throw new Error(r.status === 401 ? 'la llave no es válida' : r.status === 403 || r.status === 404 ? 'la llave no tiene permiso sobre ' + repo : 'GitHub respondió ' + r.status);
    if (!S.bib) S.bib = { datos: {}, videos: [] };
    if (!S.bib.videos) S.bib.videos = [];
    S.bib.videos.push({ id, tipo: 'video', nombre, src: archivo, dur: Math.round(dur * 10) / 10, creado: Date.now() });
    commit(); bibPaint();
    st.textContent = `✔ ${nombre} subido. Estará disponible en 1–2 minutos (GitHub publica el cambio); OBS lo descargará solo.`;
  } catch (e) { st.textContent = '⚠ No se pudo subir: ' + ((e as Error).message || e); }
});
bibEl('bibVids').addEventListener('click', ev => {
  const t = ev.target as HTMLElement; if (!t.dataset.bibviddel) return;
  const i = +t.dataset.bibviddel, v = bibVideos()[i]; if (!v) return;
  const k = 'u_' + v.id, usos: string[] = [];
  const T0 = bibTT(); if (T0) for (const [p, n] of TND_PROFS) (T0.profiles[p].blocks || []).forEach((b, j) => { if (b.type === 'vUser' && b.clip === k) usos.push(`Tanda ${n} · bloque ${j + 1}`); });
  if (!confirm(`¿Quitar "${v.nombre}" de la Biblioteca?${usos.length ? '\n\nSe usa en:\n· ' + usos.join('\n· ') + '\n(esos bloques quedarán sin video)' : ''}\n\nEl archivo queda en tu repositorio de GitHub.`)) return;
  bibVideos().splice(i, 1); commit(); bibPaint();
});

// ---------- sugerencias de {llaves} al escribir en cualquier campo de texto ----------
let bibSugBox: HTMLDivElement | null = null, bibSugFor: Element | null = null;
function bibSugClose(): void { if (bibSugBox) { bibSugBox.remove(); bibSugBox = null; } bibSugFor = null; }
document.addEventListener('input', ev => {
  const t = ev.target as HTMLInputElement | HTMLTextAreaElement;
  if (!t || !('value' in t) || t.type === 'file' || t.closest('#bibDatos, .bibadd')) return bibSugClose();
  const pos = t.selectionStart || 0, antes = t.value.slice(0, pos), m = antes.match(/\{([a-z0-9_]*)$/);
  const d = BibliotecaRecursos.datos(S), ks = m ? Object.keys(d).filter(k => k.startsWith(m[1])).sort() : [];
  if (!m || !ks.length) return bibSugClose();
  bibSugClose();
  const box = bibSugBox = document.createElement('div'); box.className = 'bibsug'; bibSugFor = t;
  box.innerHTML = ks.map(k => `<div data-k="${TND_esc(k)}">{${TND_esc(k)}}<small>${TND_esc(d[k])}</small></div>`).join('');
  const r = t.getBoundingClientRect(); box.style.left = (r.left + scrollX) + 'px'; box.style.top = (r.bottom + scrollY + 4) + 'px';
  document.body.appendChild(box);
  box.addEventListener('mousedown', e2 => {
    e2.preventDefault();
    const it = (e2.target as HTMLElement).closest<HTMLElement>('[data-k]'); if (!it) return;
    const ini = pos - m[0].length, txt = '{' + it.dataset.k + '}';
    t.value = t.value.slice(0, ini) + txt + t.value.slice(pos);
    t.setSelectionRange(ini + txt.length, ini + txt.length);
    t.dispatchEvent(new Event('input', { bubbles: true })); bibSugClose();
  });
});
document.addEventListener('focusout', () => setTimeout(() => { if (document.activeElement !== bibSugFor) bibSugClose(); }, 150));   // solo si el foco salió del campo
setInterval(() => { try { bibPaint(); ghPaint(); } catch (e) { console.error(e); } }, 1000);
