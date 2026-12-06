import asyncio
src=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'test2.py')).read().split('async def main')[0]
src=src.replace('    except Exception as e: print("DELIVER ERR", str(e)[:300])','    except Exception as e: ERRS.append("DELIVER "+str(e)[:200])')
ERRS=[]; exec(src)
from playwright.async_api import async_playwright
U='http://localhost:8766'; RES=[]
def ok(n,c,x=''):
    RES.append(c); print(('OK   ' if c else 'FALLA')+' '+n+(('  -> '+str(x)) if x else ''))
GEO='''()=>{const r=s=>{const e=document.querySelector(s);const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]};
 return {bug:r('#bug .row'),clock:r('#bug .clock'),added:r('#added'),sub:r('#bug .sub'),c1:document.querySelectorAll('#c1 i').length,
  led:getComputedStyle(document.querySelector('#led')).display, cls:document.body.className,
  addedVis:getComputedStyle(document.querySelector('#added')).display!=='none', note:r('#cardNote')}}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        A=await b.new_context(viewport={'width':1500,'height':2600}); await setup(A)
        B=await b.new_context(viewport={'width':1920,'height':1080}); await setup(B)
        ov=await B.new_page(); ov.on('pageerror',lambda e:ERRS.append('OV '+str(e))); await ov.goto(U+'/overlay.html?sala=lab7')
        cp=await A.new_page(); cp.on('pageerror',lambda e:ERRS.append('CP '+str(e))); await cp.goto(U+'/control.html?sala=lab7'); await cp.wait_for_timeout(2500)
        ok('Por defecto: Mediano + Clásica marcados', await cp.get_attribute('[data-bsize="m"]','class')=='on' and await cp.get_attribute('[data-bshape="classic"]','class')=='on')
        ok('Resumen muestra el estilo', 'Mediano clásico' in await cp.inner_text('#sum-marcador'))
        await cp.click('[data-card="1,yellow,1"]'); await cp.click('[data-card="1,red,1"]'); await cp.click('[data-add="3"]')
        await cp.fill('[data-f="subtitle"]','FINAL REGIONAL SUB 17'); await cp.wait_for_timeout(1500)
        base=None; W={}
        for z in ['s','m','l']:
            for f in ['classic','pill','angular']:
                await cp.click(f'[data-bsize="{z}"]'); await cp.click(f'[data-bshape="{f}"]'); await ov.wait_for_timeout(900)
                g=await ov.evaluate(GEO); W[(z,f)]=g
                n=f'{z}/{f}'
                ok(f'{n}: clases aplicadas', f'bug-{z}' in g['cls'] and f'shape-{f}' in g['cls'], g['cls'])
                ok(f'{n}: tarjetas, LED, adición y franja visibles', g['c1']==2 and g['led']!='none' and g['addedVis'] and g['sub'][2]>g['sub'][0])
                ok(f'{n}: adición alineada bajo el crono', abs(g['added'][2]-g['clock'][2])<2 and abs(g['added'][1]-g['bug'][3])<2, (g['added'],g['clock']))
                ok(f'{n}: dentro de la pantalla', g['bug'][2]<1920 and g['bug'][0]>=40)
                await ov.screenshot(path=f'/home/claude/ov/bug_{z}_{f}.png', clip={'x':0,'y':0,'width':1400,'height':300})
        h=lambda z: W[(z,'classic')]['bug'][3]-W[(z,'classic')]['bug'][1]
        ok('Tres tamaños distintos (chico < mediano < grande)', h('s')<h('m')<h('l'), (h('s'),h('m'),h('l')))
        ok('Mediano mantiene el tamaño original (84 px)', abs(h('m')-84)<1)
        ok('Forma cambia las puntas', W[('m','pill')]['cls']!=W[('m','angular')]['cls'])
        # nota de tarjeta bajo el marcador en cada tamaño
        for z in ['s','m','l']:
            await cp.click(f'[data-bsize="{z}"]'); await cp.wait_for_timeout(400)
            await cp.click('[data-card="2,yellow,1"]'); await ov.wait_for_timeout(1200)
            g=await ov.evaluate(GEO)
            ok(f'{z}: aviso de tarjeta no tapa el marcador', g['note'][1]>=g['added'][3]-1, (g['note'][1],g['added'][3]))
            await ov.wait_for_timeout(4500)
        # animación de entrada sigue funcionando con escala
        await cp.click('[data-bsize="l"]'); await cp.click('#tBug', click_count=2) if await cp.query_selector('#tBug') else None
        await cp.click('[data-bsize="m"]'); await cp.click('[data-bshape="classic"]'); await cp.wait_for_timeout(400)
        V=await b.new_context(viewport={'width':1920,'height':1080}); await setup(V)
        vg=await V.new_page(); await vg.goto(U+'/overlay.html?sala=lab7&fondo=verde'); await vg.wait_for_timeout(2000)
        await cp.click('[data-bsize="l"]'); await cp.click('[data-bshape="angular"]'); await vg.wait_for_timeout(1000)
        ok('Modo verde + angular grande sin sombras', 'bug-l' in await vg.evaluate('document.body.className') and await vg.evaluate("getComputedStyle(document.querySelector('#bug')).filter")=='none')
        await vg.screenshot(path='/home/claude/ov/bug_verde.png', clip={'x':0,'y':0,'width':1400,'height':300})
        await cp.reload(); await cp.wait_for_timeout(2000)
        ok('Al recargar el panel conserva la elección', await cp.get_attribute('[data-bsize="l"]','class')=='on' and await cp.get_attribute('[data-bshape="angular"]','class')=='on')
        await cp.click('[data-bsize="m"]'); await cp.click('[data-bshape="classic"]'); await cp.wait_for_timeout(500)
        ERRS[:]=[e for e in ERRS if 'detached' not in e and '__mq_deliver is not a function' not in e and 'context was destroyed' not in e]; ok('Sin errores de JavaScript', not ERRS, ERRS[:3])
        await b.close()
    print(f'\n{sum(RES)}/{len(RES)} pruebas OK')
asyncio.run(main())
