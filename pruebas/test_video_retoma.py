"""Si OBS se recarga a mitad de un bloque de video de la tanda, el video sigue en el segundo que corresponde."""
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
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        A = await br.new_context(viewport={'width': 1400, 'height': 1000}); await setup(A)
        B = await br.new_context(viewport={'width': 1920, 'height': 1080}); await setup(B)
        cp = await A.new_page(); cp.on('pageerror', lambda e: ERRS.append('CP ' + str(e)))
        await cp.goto(U + '/control.html?sala=vr01&nolock&debug'); await cp.wait_for_timeout(3000)
        # bloque de video (dura 5 s) al aire desde hace 2 s (modo manual)
        bid = await cp.evaluate("""() => { const T = __TT(), b = T.profiles.ent.blocks[0]; b.type = 'vArfa'; b.clip = 'arfa-verde'; b.on = true; tdPublish(true);
            const S = __S(); S.tanda = { on: true, mode: 'manual', cur: b.id, at: Date.now() - 2000, run: Date.now() - 2000, prof: 'ent' }; __commit(); return b.id; }""")
        await cp.wait_for_timeout(200)
        ov = await B.new_page(); ov.on('pageerror', lambda e: ERRS.append('OV ' + str(e)))
        await ov.goto(U + '/overlay.html?sala=vr01')
        await ov.wait_for_function("() => { const v = document.querySelector('#tblocks .blk.on video.clipv'); return v && !v.paused && v.currentTime > 0; }", timeout=8000)
        await ov.wait_for_timeout(300)   # "OBS se recargó": abre con el bloque ya al aire
        t = await ov.evaluate("(() => { const v = document.querySelector('#tblocks .blk.on video.clipv'); return v ? [v.currentTime, v.duration, v.paused, (window.__t0 || 0)] : null; })()")
        transcurrido = await cp.evaluate("(Date.now() - __S().tanda.at) / 1000")
        ok('El video del bloque al aire retoma donde iba (no desde 0)', t is not None and t[0] >= 2 and abs(t[0] - transcurrido) < 1.2, [t, transcurrido])
        # cambio normal de bloque: el video parte desde el inicio
        await cp.evaluate("""() => { const S = __S(); S.tanda = Object.assign({}, S.tanda, { on: false }); __commit(); }"""); await cp.wait_for_timeout(4000)
        await cp.evaluate("""() => { const S = __S(); S.tanda = Object.assign({}, S.tanda, { on: true, at: Date.now(), run: Date.now() }); __commit(); }"""); await ov.wait_for_timeout(1500)
        t2 = await ov.evaluate("(() => { const v = document.querySelector('#tblocks .blk.on video.clipv'); return v ? [v.currentTime, v.paused, !!document.querySelector('#tanda:not(.off)')] : null; })()")
        ok('Al salir al aire normalmente, el video parte desde el inicio', t2 is not None and t2[0] < 3 and not t2[1], t2)
        pe = [e for e in ERRS if not e.startswith('DELIVER')]
        ok('Sin errores en las páginas', not pe, pe[:3])
        await br.close()
    print(f'\nRESUMEN {sum(RES)}/{len(RES)}')
asyncio.run(main())
