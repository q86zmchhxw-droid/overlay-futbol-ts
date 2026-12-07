"""Guardado local del panel: sin espacio en el navegador se borran copias de salas antiguas; si aun así no cabe, avisa.
Las bibliotecas de logos no se repiten en la copia de cada sala."""
import asyncio, os, json, time
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test2.py')).read().split('async def main')[0]
src = src.replace('    except Exception as e: print("DELIVER ERR", str(e)[:300])', '    except Exception as e: ERRS.append("DELIVER " + str(e)[:200])')
ERRS = []; exec(src)
from playwright.async_api import async_playwright
U = 'http://localhost:8766'; RES = []
def ok(n, c, x=''):
    RES.append(bool(c)); print(('OK   ' if c else 'FALLA') + ' ' + n + (('  -> ' + str(x)[:300]) if x else ''), flush=True)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        A = await br.new_context(viewport={'width': 1400, 'height': 1000}); await setup(A)
        viejo = int((time.time() - 90 * 86400) * 1000)
        # 7 salas viejas (90 días) y 1 reciente guardadas antes de abrir el panel
        sem = {f'pva2_bk_vieja{i}': json.dumps({'savedAt': viejo + i, 'state': {}}) for i in range(7)}
        sem['pva2_bk_reciente'] = json.dumps({'savedAt': int(time.time() * 1000), 'state': {}})
        await A.add_init_script(f"try{{ if (!sessionStorage.getItem('sem')) {{ const d = {json.dumps(sem)}; for (const k in d) localStorage.setItem(k, d[k]); sessionStorage.setItem('sem', '1'); }} }}catch(e){{}}")
        cp = await A.new_page(); cp.on('pageerror', lambda e: ERRS.append('CP ' + str(e)))
        await cp.goto(U + '/control.html?sala=gu01&nolock&debug'); await cp.wait_for_timeout(3000)
        claves = await cp.evaluate("Object.keys(localStorage).filter(k => k.startsWith('pva2_bk_')).sort()")
        ok('Al abrir se borran las salas sin uso hace más de 60 días (quedan las 5 más recientes)', 'pva2_bk_reciente' in claves and 'pva2_bk_gu01' in claves and len([k for k in claves if 'vieja' in k]) == 4, claves)
        await cp.evaluate("flushAll()"); await cp.wait_for_timeout(300)
        copia = await cp.evaluate("JSON.parse(localStorage.getItem('pva2_bk_gu01'))")
        ok('La copia de la sala no repite las bibliotecas de logos', 'logosEquipos' not in copia and 'state' in copia and isinstance(await cp.evaluate("JSON.parse(localStorage.getItem('pva2_logos_equipos2'))"), list))
        # llenar el almacenamiento con copias de otras salas hasta que no quepa nada más
        await cp.evaluate("""() => { const relleno = 'x'.repeat(400000); let i = 0;
            try { for (; i < 100; i++) localStorage.setItem('pva2_bk_relleno' + i, JSON.stringify({ savedAt: 1000 + i, state: {}, r: relleno })); } catch (e) {}
            window.__rellenos = i; }""")
        n0 = await cp.evaluate("Object.keys(localStorage).filter(k => k.startsWith('pva2_bk_relleno')).length")
        await cp.evaluate("__S().subtitle = 'y'.repeat(300000); flushAll()"); await cp.wait_for_timeout(500)
        n1 = await cp.evaluate("Object.keys(localStorage).filter(k => k.startsWith('pva2_bk_relleno')).length")
        guardado = await cp.evaluate("(JSON.parse(localStorage.getItem('pva2_bk_gu01')) || {state: {}}).state.subtitle?.length || 0")
        ok('Sin espacio: se borran copias de salas antiguas y la sala actual sí se guarda', n1 < n0 and guardado == 300000, (n0, n1, guardado))
        # sin nada que borrar: avisa
        await cp.evaluate("""() => { for (const k of Object.keys(localStorage)) if (k.startsWith('pva2_bk_') && k !== 'pva2_bk_gu01') localStorage.removeItem(k);
            const r = 'z'.repeat(400000); try { for (let i = 0; i < 100; i++) localStorage.setItem('otro_' + i, r); } catch (e) {} }""")
        await cp.evaluate("__S().subtitle = 'w'.repeat(900000); flushAll()"); await cp.wait_for_timeout(500)
        ok('Si aun así no cabe, el panel avisa (no falla en silencio)', 'sin espacio' in (await cp.evaluate("document.getElementById('toast')?.textContent || ''")))
        await cp.evaluate("for (const k of Object.keys(localStorage)) if (k.startsWith('otro_')) localStorage.removeItem(k)")
        pe = [e for e in ERRS if not e.startswith('DELIVER')]
        ok('Sin errores en la página', not pe, pe[:3])
        await br.close()
    print(f'\nRESUMEN {sum(RES)}/{len(RES)}')
asyncio.run(main())
