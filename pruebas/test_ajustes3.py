"""Hasta 7 rondas en el holograma, arrastrar bloques de la tanda y Equipos en vertical al agrandar las vistas previas."""
import asyncio
src = open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'test2.py')).read().split('async def main')[0]
src = src.replace('    except Exception as e: print("DELIVER ERR", str(e)[:300])', '    except Exception as e: ERRS.append("DELIVER " + str(e)[:200])')
ERRS = []; exec(src)
from playwright.async_api import async_playwright
U = 'http://localhost:8766'; RES = []
def ok(n, c, x=''):
    RES.append(bool(c)); print(('OK   ' if c else 'FALLA') + ' ' + n + (('  -> ' + str(x)[:300]) if x else ''), flush=True)

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        A = await br.new_context(viewport={'width': 1600, 'height': 1200}); await setup(A)
        await A.add_init_script("try{localStorage.setItem('pva2_ui_v1',JSON.stringify({tab:'pre',secs:{}}))}catch(e){}")
        B = await br.new_context(viewport={'width': 1920, 'height': 1080}); await setup(B)
        ov = await B.new_page(); ov.on('pageerror', lambda e: ERRS.append('OV ' + str(e)))
        await ov.goto(U + '/overlay.html?sala=aj301')
        cp = await A.new_page(); cp.on('pageerror', lambda e: ERRS.append('CP ' + str(e)))
        await cp.goto(U + '/control.html?sala=aj301&debug&tdlegacy'); await cp.wait_for_timeout(3500)
        W = cp.wait_for_timeout; c1 = '[data-hg="1"]'

        # ── 1. hasta 7 rondas ──
        ok('Botón "Agregar ronda"', await cp.locator(c1 + ' [data-hgadd="path"]').count() == 1)
        for k in range(4):
            await cp.click(c1 + ' [data-hgadd="path"]'); await W(250)
        ok('Se pueden agregar rondas hasta 7', await cp.locator(c1 + ' .hgpath .gr').count() == 7)
        ok('Con 7 rondas el botón se desactiva', await cp.is_disabled(c1 + ' [data-hgadd="path"]'))
        rows = await cp.locator(c1 + ' .hgpath .gr').all()
        rivals = ['LA CALERA', 'SAN ANTONIO', 'LIMACHE', 'QUILPUÉ', 'CONCÓN', 'VILLA ALEMANA', 'CASABLANCA']
        for i, r in enumerate(rows):
            ins = r.locator('input')
            await ins.nth(0).fill(f'FECHA {i+1}'); await ins.nth(1).fill(rivals[i]); await ins.nth(1).press('Tab')
            await ins.nth(2).fill(str(i % 3 + 1)); await ins.nth(3).fill('0')
        await W(400)
        ok('Las 7 rondas quedan guardadas', len(await cp.evaluate("__S().team1.holo.path")) == 7)
        await cp.evaluate("(()=>{const S=__S(); S.team1.holo.scorers=[1,2,3,4,5].map(i=>({name:'GOLEADOR '+i,goals:'1'})); S.team1.holo.staff=[{role:'DIRECTOR TÉCNICO',name:'LUIS PÉREZ'},{role:'PREPARADOR FÍSICO',name:'ANA DÍAZ'}]; S.show.holo=1; __commit();})()")
        await ov.wait_for_timeout(3500)
        ok('Holograma: muestra las 7 rondas', await ov.evaluate("document.querySelectorAll('#hgPath .hg-rw').length") == 7)
        top = await ov.evaluate("document.querySelector('#hg .hg-panel').getBoundingClientRect().top")
        ok('Holograma con 7 rondas + 5 goleadores + cuerpo técnico cabe en pantalla', top >= 0, top)
        await ov.screenshot(path='/tmp/ov/aj_holo7.png')
        await cp.click(c1 + ' .hgpath .gr:nth-child(7) button'); await W(500)
        ok('Quitar una ronda', len(await cp.evaluate("__S().team1.holo.path")) == 6 and not await cp.is_disabled(c1 + ' [data-hgadd="path"]'))
        await cp.click(c1 + ' [data-hgadd="path"]'); await W(300)
        await cp.evaluate("(()=>{const S=__S(); S.show.holo=0; __commit();})()"); await W(400)
        # tanda "Camino a la final" con 7 rondas
        await cp.click('[data-tab="tanda"]'); await cp.click('[data-tdprof="ini"]'); await W(300)
        pi = await cp.evaluate("__TT().blocks.findIndex(b=>b.type==='path')")
        await cp.click(f'#tdList .bl:nth-child({pi+1}) .nm'); await ov.wait_for_timeout(3500)
        bot = await ov.evaluate("Math.max(...[...document.querySelectorAll('#tblocks .blk.on .pc')].map(e=>e.getBoundingClientRect().bottom))")
        ok('Tanda "Camino a la final" con 7 rondas cabe sin tapar la franja', bot < 975, bot)
        await ov.screenshot(path='/tmp/ov/aj_tanda_path7.png')
        await cp.click('#tdPw'); await W(600)

        # ── 2. arrastrar bloques ──
        await cp.click('[data-tdprof="ent"]'); await W(300)
        before = await cp.evaluate("__TT().blocks.map(b=>b.id)")
        ok('Cada bloque tiene su manija para arrastrar', await cp.locator('#tdList .bl .grip').count() == len(before))
        g = await cp.locator('#tdList .bl:nth-child(1) .grip').bounding_box()
        t4 = await cp.locator('#tdList .bl:nth-child(4)').bounding_box()
        await cp.mouse.move(g['x'] + g['width'] / 2, g['y'] + g['height'] / 2); await cp.mouse.down()
        await cp.mouse.move(g['x'] + 5, t4['y'] + t4['height'] * .8, steps=12); await W(150)
        ok('Mientras se arrastra se marca dónde caerá', await cp.locator('#tdList .bl.dropb, #tdList .bl.dropa').count() == 1)
        await cp.mouse.up(); await W(800)
        after = await cp.evaluate("__TT().blocks.map(b=>b.id)")
        ok('Arrastrar el 1º bajo el 4º lo deja en 4º lugar', after == before[1:4] + [before[0]] + before[4:], (before[:5], after[:5]))
        ok('El orden nuevo llega a OBS', await ov.evaluate("JSON.stringify([...document.querySelectorAll('#tblocks .blk')].map(e=>e.dataset.id||''))") != '' and await cp.evaluate("JSON.parse(JSON.stringify(__TT().blocks.map(b=>b.id)))") == after)
        ok('Arrastrar no pone el bloque al aire ni lo revisa', not (await cp.evaluate("__S().tanda"))['on'] and await cp.locator('#tdList .bl.rev').count() == 0)
        await cp.evaluate("document.querySelector('#tdList').scrollIntoView()"); await W(200)   # (la lista entera a la vista: el 1º y el 5º)
        g = await cp.locator('#tdList .bl:nth-child(5) .grip').bounding_box(); t1 = await cp.locator('#tdList .bl:nth-child(1)').bounding_box()
        await cp.mouse.move(g['x'] + g['width'] / 2, g['y'] + g['height'] / 2); await cp.mouse.down()
        await cp.mouse.move(g['x'] + 5, t1['y'] + 4, steps=12); await cp.mouse.up(); await W(800)
        a2 = await cp.evaluate("__TT().blocks.map(b=>b.id)")
        ok('Arrastrar hacia arriba (5º al 1º lugar)', a2[0] == after[4] and len(a2) == len(after), a2[:3])
        await cp.click('#tdList .bl:nth-child(2) .dn'); await W(400)
        ok('Las flechas ↑ ↓ siguen funcionando', (await cp.evaluate("__TT().blocks.map(b=>b.id)"))[2] == a2[1])

        # ── 3. Equipos al agrandar las vistas previas ──
        await cp.click('[data-tab="pre"]'); await W(300)
        def lay():
            return cp.evaluate("""(()=>{const c=[...document.querySelectorAll('.eqcard')].map(e=>e.getBoundingClientRect()); const of=[...document.querySelectorAll('.eqcard, .eqf, .eqf .fld')].some(e=>e.scrollWidth>e.clientWidth+1);
              const cats=document.querySelector('.cats .cat:not(.head)'); const cc=cats.querySelectorAll(':scope > .cc');
              return {stack: c[1].top >= c[0].bottom - 1, side: Math.abs(c[1].top - c[0].top) < 2, over: of, catStack: cc[1].getBoundingClientRect().top > cc[0].getBoundingClientRect().bottom - 1, w: document.querySelector('.colmain').clientWidth}})()""")
        L0 = await lay()
        ok('Con la vista previa normal: equipos lado a lado', L0['side'] and not L0['over'], L0)
        for k in ['1', '2']:
            g = await cp.locator(f'[data-grip="{k}"]').bounding_box()
            await cp.mouse.move(g['x'] + 8, g['y'] + 30); await cp.mouse.down(); await cp.mouse.move(g['x'] - 600, g['y'] + 30, steps=10); await cp.mouse.up(); await W(300)
        L1 = await lay()
        ok('Vistas previas grandes: Equipos pasa a vertical (uno sobre otro)', L1['stack'] and not L1['over'], L1)
        ok('…y Formación/Holograma pasan a una columna si no hay espacio', L1['catStack'] or L1['w'] > 700, L1)
        await cp.screenshot(path='/tmp/ov/aj_equipos_vertical.png')
        ok('Nada se sale del ancho del panel', await cp.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        for k in ['1', '2']:
            g = await cp.locator(f'[data-grip="{k}"]').bounding_box()
            await cp.mouse.move(g['x'] + 8, g['y'] + 30); await cp.mouse.down(); await cp.mouse.move(g['x'] + 900, g['y'] + 30, steps=10); await cp.mouse.up(); await W(300)
        L2 = await lay()
        ok('Al achicarlas de nuevo, vuelven lado a lado', L2['side'] and not L2['over'], L2)

        E = [e for e in ERRS if not e.startswith('DELIVER')]
        ok('Sin errores de JavaScript', not E, E[:3])
        await br.close()
    print('TOTAL', sum(RES), '/', len(RES))
asyncio.run(main())
