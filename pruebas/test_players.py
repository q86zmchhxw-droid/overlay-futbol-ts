import asyncio
src=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'test2.py')).read().split('async def main')[0]
src=src.replace('    except Exception as e: print("DELIVER ERR", str(e)[:300])','    except Exception as e: ERRS.append("DELIVER "+str(e)[:200])')
ERRS=[]; exec(src)
from playwright.async_api import async_playwright
U='http://localhost:8766'; RES=[]
def ok(n,c,x=''):
    RES.append(c); print(('OK   ' if c else 'FALLA')+' '+n+(('  -> '+str(x)) if x else ''))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        A=await b.new_context(viewport={'width':1300,'height':2400}); await setup(A)
        B=await b.new_context(viewport={'width':1920,'height':1080}); await setup(B)
        ov=await B.new_page(); ov.on('pageerror',lambda e:ERRS.append('OV '+str(e)))
        await ov.goto(U+'/overlay.html?sala=jug01&preview')
        cp=await A.new_page(); cp.on('pageerror',lambda e:ERRS.append('CP '+str(e)))
        await cp.goto(U+'/control.html?sala=jug01'); await cp.wait_for_timeout(2500)
        cases=[('1 Juan Pérez','1','JUAN PÉREZ'),('#7 Diego Soto','7','DIEGO SOTO'),('N°10 Matías Rojas (C)','10','MATÍAS ROJAS (C)'),('4.- Pedro Díaz','4','PEDRO DÍAZ'),
               ('Luis Vera 5','5','LUIS VERA'),('Ana Paz (11)','11','ANA PAZ'),('Tomás Gil - 9','9','TOMÁS GIL'),('Sin Numero','','SIN NUMERO'),('8) Raúl Peña','8','RAÚL PEÑA')]
        got=await cp.evaluate('l=>l.map(x=>{const r=parseRoster(x).starters[0];return [r.num,r.name]})',[c[0] for c in cases])
        for c,g in zip(cases,got): ok('Detecta número: '+c[0], g==[c[1],c[2]], g)
        txt='1 Juan Pérez\nDiego Soto\nLuis Vera 5\nSUPLENTES\nPedro Díaz\n12 Raúl Peña'
        await cp.fill('#ro1',txt); await cp.press('#ro1','Tab'); await cp.wait_for_timeout(400)
        nums=await cp.eval_on_selector_all('#plst1 .num','es=>es.map(e=>e.value)')
        ok('Un casillero por jugador (titulares y suplentes)', nums==['1','','5','','12'], nums)
        ok('Encabezado Plantel (lista única)', [x.split(' ·')[0] for x in await cp.eval_on_selector_all('#plst1 .ph','es=>es.map(e=>e.textContent)')]==['Plantel'])
        await cp.locator('#plst1 .num').nth(1).fill('2x'); await cp.wait_for_timeout(300)
        ok('Escribir número en casillero vacío (solo dígitos)', await cp.locator('#plst1 .num').nth(1).input_value()=='2')
        ok('La lista de texto se actualiza', (await cp.input_value('#ro1')).split('\n')[1]=='2 DIEGO SOTO', await cp.input_value('#ro1'))
        await cp.locator('#plst1 .num').nth(3).fill('15'); await cp.locator('#plst1 .nm').nth(3).fill('pedro díaz soto'); await cp.locator('#plst1 .nm').nth(3).press('Tab'); await cp.wait_for_timeout(300)
        ok('Editar nombre de suplente', '15 PEDRO DÍAZ SOTO' in await cp.input_value('#ro1'))
        await cp.locator('#plst1 .num').nth(0).fill(''); await cp.wait_for_timeout(200); await cp.click('h1'); await cp.wait_for_timeout(300)
        ok('Borrar número deja casillero vacío', (await cp.input_value('#ro1')).split('\n')[0]=='JUAN PÉREZ' and await cp.locator('#plst1 .num').nth(0).input_value()=='')
        for i,nm in enumerate(['JUAN PÉREZ','DIEGO SOTO','LUIS VERA']):
            sel=cp.locator('#xi1 .xr select').nth(i); await sel.select_option(await sel.evaluate('(e,nm)=>[...e.options].find(o=>o.textContent.includes(nm)).value',nm))
        await cp.locator('#xi1 .xr .num').nth(0).fill(''); await cp.wait_for_timeout(200)
        for nm in ['PEDRO DÍAZ SOTO','RAÚL PEÑA']:
            await cp.click('[data-sbadd="1"]'); sel=cp.locator('#sb1 .xr select').last; await sel.select_option(await sel.evaluate('(e,nm)=>[...e.options].find(o=>o.textContent.includes(nm)).value',nm))
        await cp.click('h1'); await cp.click('#tLu1', click_count=2); await ov.wait_for_timeout(2000)
        ns=await ov.eval_on_selector_all('#luList .pl .n','es=>es.map(e=>e.textContent)')
        ok('Overlay: casillero de número por jugador', ns==['','2','5'], ns)
        ok('Overlay: suplentes con número', '15 PEDRO DÍAZ SOTO' in await ov.inner_text('#luSubs'))
        await ov.screenshot(path='/home/claude/ov/p_lineup.png')
        await cp.locator('#plst1').screenshot(path='/home/claude/ov/p_panel.png')
        ok('Sin errores de JavaScript', not ERRS, ERRS[:3])
        await b.close()
    print(f'\n{sum(RES)}/{len(RES)} pruebas OK')
asyncio.run(main())
