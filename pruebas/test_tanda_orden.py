"""Todas las tandas: escudo ARRIBA de su nombre, y cada escudo corresponde a su equipo (también tras intercambiar local/visita)."""
import asyncio
from playwright.async_api import async_playwright
RES = []
def ok(n, c, x=''): RES.append(bool(c)); print(('OK   ' if c else 'FALLA') + ' ' + n + (('  -> ' + str(x)[:300]) if x and not c else ''))
CHECK = r'''() => {
  // pares escudo + nombre: el nombre es el texto más cercano bajo el escudo, dentro del mismo contenedor
  const out = [], root = document.querySelector('#tblocks .blk') || document.getElementById('strip');
  const scope = document.getElementById('strip').classList.contains('show') ? document.getElementById('strip') : root;
  scope.querySelectorAll('img').forEach(im => {
    const src = im.getAttribute('src') || ''; if (!/quillota|aflp/.test(src)) return;
    const box = im.parentElement, r = im.getBoundingClientRect();
    const nm = [...box.querySelectorAll('b,span')].find(e => e !== im && /QUILLOTA|PLACERES/.test(e.textContent) && !e.querySelector('img'));
    if (!nm) { out.push({ src, sola: true }); return; }
    const q = nm.getBoundingClientRect();
    out.push({ src, name: nm.textContent.trim(), arriba: r.bottom <= q.top + 2, centrado: Math.abs((r.left + r.right) / 2 - (q.left + q.right) / 2) < Math.max(40, q.width / 2) });
  });
  return out;
}'''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width': 1920, 'height': 1080})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/pruebas/galeria.html?t=' + str(id(pg))); await pg.wait_for_timeout(300)
        for sw in (False, True):
            if sw: await pg.evaluate('swap()')
            n = await pg.evaluate('ALL.length')
            for i in range(n):
                nm = await pg.evaluate(f'show({i})'); await pg.wait_for_timeout(3200)
                pairs = await pg.evaluate(CHECK)
                pr = [x for x in pairs if not x.get('sola')]
                if not pr: continue
                good = all(x['arriba'] and x['centrado'] for x in pr)
                match = all(('quillota' in x['src']) == ('QUILLOTA' in x['name']) for x in pr)
                tag = ' (local/visita intercambiados)' if sw else ''
                ok(f'{nm}{tag}: escudo arriba y centrado sobre el nombre', good, pr)
                ok(f'{nm}{tag}: cada escudo junto a su propio equipo', match, pr)
            await pg.evaluate('strip()'); await pg.wait_for_timeout(1200)
            pr = [x for x in await pg.evaluate(CHECK) if not x.get('sola')]
            ok('Franja inferior' + (' (intercambiados)' if sw else '') + ': escudo arriba del nombre y del equipo correcto', len(pr) == 2 and all(x['arriba'] and x['centrado'] for x in pr) and all(('quillota' in x['src']) == ('QUILLOTA' in x['name']) for x in pr), pr)
            await pg.evaluate("document.getElementById('strip').classList.remove('show')")
        gl = await pg.evaluate("(()=>{show(12); return document.querySelector('#tblocks .blk').textContent})()")
        ok("Minuto del gol sin comilla doble (12' y no 12'')", "12' MATÍAS" in gl and "12''" not in gl, gl[:120])
        ok('Sin errores de JavaScript', not errs, errs)
        await b.close()
    print('TOTAL', sum(RES), '/', len(RES))
asyncio.run(main())
