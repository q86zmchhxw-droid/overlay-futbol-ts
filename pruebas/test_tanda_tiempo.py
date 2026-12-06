import asyncio, random, re, time
src=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'test2.py')).read().split('async def main')[0]
src=src.replace('    except Exception as e: print("DELIVER ERR", str(e)[:300])','    except Exception as e: ERRS.append("DELIVER "+str(e)[:200])')
ERRS=[]; exec(src)
from playwright.async_api import async_playwright
random.seed(11)
U='http://localhost:8766'; RES=[]
def ok(n,c,x=''):
    c=bool(c); RES.append(c); print(('OK   ' if c else 'FALLA')+' '+n+(('  -> '+str(x)[:220]) if x and not c else ''))
ROWS="""()=>[...document.querySelectorAll('#tdList .bl')].map(r=>{const t=r.querySelector('.nm small').textContent; return {on:r.querySelector('input').checked, type:t.split(' · ')[0], s:+(t.match(/(\\d+) s/)||[0,0])[1], lock:t.includes('fijo')}})"""
def secs(t): m=re.match(r'(\d+):(\d\d)',t); return int(m[1])*60+int(m[2])
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        A=await b.new_context(viewport={'width':1400,'height':2600}); await setup(A)
        B=await b.new_context(viewport={'width':1920,'height':1080}); await setup(B)
        ov=await B.new_page(); ov.on('pageerror',lambda e:ERRS.append('OV '+str(e))); await ov.goto(U+'/overlay.html?sala=lab31')
        cp=await A.new_page(); cp.on('pageerror',lambda e:ERRS.append('CP '+str(e))); cp.on('dialog',lambda d:(ERRS.append('DIALOG'),asyncio.ensure_future(d.dismiss())))
        await cp.goto(U+'/control.html?sala=lab31&tdlegacy'); await cp.wait_for_timeout(3000)
        rows=await cp.evaluate(ROWS); tot=await cp.inner_text('#tdTotal')
        exp=sum(r['s'] for r in rows if r['on'])
        ok('Indicador: duración total = suma de los bloques incluidos', secs(tot.split(': ')[1])==exp, (tot,exp))
        ok('Indicador detalla bloques + cortina de salida', 'cortina de salida 0:10' in await cp.inner_text('#tdTotTxt'), await cp.inner_text('#tdTotTxt'))
        # asistente
        await cp.click('#tdDistBtn'); await cp.wait_for_timeout(200)
        ok('Al activar el reparto pregunta por la cortina de salida', await cp.is_visible('#tdCloseQ') and 'cortina de salida' in await cp.inner_text('#tdCloseQ'))
        await cp.click('#tdDist [data-tdt="120"]'); await cp.click('#tdDist [data-tdc="15"]'); await cp.wait_for_timeout(200)
        ok('Muestra el total con la cortina sumada (2:00 + 0:15 = 2:15)', 'Total de la tanda: 2:15' in await cp.inner_text('#tdDistSum'), await cp.inner_text('#tdDistSum'))
        await cp.click('#tdDistOk'); await cp.wait_for_timeout(600)
        rows=await cp.evaluate(ROWS); bl=[r for r in rows if r['on'] and r['type']!='Cortina de salida']; cl=[r for r in rows if r['type']=='Cortina de salida']
        ok('Los bloques suman exactamente 2:00', sum(r['s'] for r in bl)==120, [r['s'] for r in rows])
        ok('La cortina de salida queda con 15 s', cl[0]['s']==15)
        ok('Indicador muestra 2:15', '2:15' in await cp.inner_text('#tdTotal'))
        d={r['type']:r['s'] for r in rows}
        ok('Autopromoción recibe el mayor tiempo', d['Autopromoción']==max(r['s'] for r in bl), d)
        ok('Presentado por ≥ aviso pantalla completa', d['Presentado por']>=d['Aviso pantalla completa'], d)
        ok('Muro de auspiciadores > marco en L', d['Muro de auspiciadores']>d['Aviso marco en L'], d)
        ok('La duración llega al overlay (cortina de 15 s)', await ov.evaluate("document.querySelector('#tb-8 .n').textContent")=='15')
        # deshacer
        await cp.click('#tdToast button'); await cp.wait_for_timeout(500)
        rows2=await cp.evaluate(ROWS); ok('Deshacer devuelve las duraciones anteriores', [r['s'] for r in rows2]==[r['s'] for r in await cp.evaluate(ROWS)] and sum(r['s'] for r in rows2 if r['on'] and r['type']!='Cortina de salida')==exp-10, [r['s'] for r in rows2])
        # tiempo insuficiente
        await cp.click('#tdDistBtn'); await cp.fill('#tdTotIn','0:45'); await cp.wait_for_timeout(200)
        ok('Tiempo insuficiente: avisa el mínimo y no deja aplicar', 'mínimo' in await cp.inner_text('#tdDistSum') and await cp.is_disabled('#tdDistOk'), await cp.inner_text('#tdDistSum'))
        await cp.click('#tdDistNo')
        # candado
        await cp.click('#tdk [data-tds="ed"]'); await cp.select_option('#tdSel','3'); await cp.fill('#tdDur','20'); await cp.click('#tdk [data-tds="ctl"]')
        await cp.locator('#tdList .bl').nth(3).locator('.lk').click(); await cp.wait_for_timeout(300)
        await cp.click('#tdDistBtn'); await cp.fill('#tdTotIn','2:30'); await cp.click('#tdDist [data-tdc="10"]'); await cp.click('#tdDistOk'); await cp.wait_for_timeout(500)
        rows=await cp.evaluate(ROWS)
        ok('Bloque con 🔒 conserva su duración (20 s)', rows[3]['s']==20 and rows[3]['lock'], rows[3])
        ok('Con candado igual suma 2:30', sum(r['s'] for r in rows if r['on'] and r['type']!='Cortina de salida')==150, [r['s'] for r in rows])
        await cp.locator('#tdList .bl').nth(3).locator('.lk').click(); await cp.wait_for_timeout(200)
        # mantener total
        await cp.click('#tdDistBtn'); await cp.click('#tdDist [data-tdt="180"]'); await cp.check('#tdKeep'); await cp.click('#tdDistOk'); await cp.wait_for_timeout(500)
        S=lambda rows:sum(r['s'] for r in rows if r['on'] and r['type']!='Cortina de salida')
        ok('Mantener total: aplicado 3:00', S(await cp.evaluate(ROWS))==180)
        await cp.locator('#tdList .bl').nth(4).locator('input').uncheck(); await cp.wait_for_timeout(500)
        ok('Mantener total: al desmarcar un bloque sigue en 3:00', S(await cp.evaluate(ROWS))==180, [r['s'] for r in await cp.evaluate(ROWS)])
        await cp.click('#tdNew'); await cp.click('#tdTpl [data-t="b0"]'); await cp.wait_for_timeout(600); await cp.click('#tdk [data-tds="ctl"]')
        ok('Mantener total: al agregar un bloque sigue en 3:00', S(await cp.evaluate(ROWS))==180)
        n=await cp.locator('#tdList .bl').count(); r=cp.locator('#tdList .bl').nth(n-1)
        await r.locator('.del').click(); await r.locator('.yes').click(); await cp.wait_for_timeout(600)
        ok('Mantener total: al eliminar un bloque sigue en 3:00', S(await cp.evaluate(ROWS))==180)
        ok('Indicador avisa "total fijo"', 'total fijo' in await cp.inner_text('#tdTotTxt'))
        await cp.locator('#tdList .bl').nth(4).locator('input').check(); await cp.wait_for_timeout(300)
        # repartos aleatorios
        bad=[]
        for k in range(25):
            tot=random.randint(30,420)
            await cp.click('#tdDistBtn') if not await cp.is_visible('#tdDist') else None
            await cp.fill('#tdTotIn', f'{tot//60}:{tot%60:02d}'); await cp.wait_for_timeout(80)
            msg=await cp.inner_text('#tdDistSum')
            if await cp.is_disabled('#tdDistOk'):
                if 'mínimo' not in msg: bad.append((tot,msg))
                continue
            await cp.click('#tdDistOk'); await cp.wait_for_timeout(250)
            rows=await cp.evaluate(ROWS)
            if S(rows)!=tot: bad.append((tot,S(rows)))
            mins={'Cortina de entrada':5,'Resumen del partido':6,'Presentado por':6,'Aviso pantalla completa':7,'Aviso marco en L':9,'Muro de auspiciadores':7,'Autopromoción':7,'Próximos partidos':6}
            low=[r for r in rows if r['on'] and r['type'] in mins and r['s']<mins[r['type']]]
            if low: bad.append((tot,'bajo mínimo',low))
        ok('25 totales al azar: suma exacta o aviso de mínimo, sin bajar de los mínimos', not bad, bad[:3])
        # reproducción automática: el indicador coincide con lo que se ve en el overlay
        await cp.click('#tdDistBtn') if not await cp.is_visible('#tdDist') else None
        await cp.click('#tdDist [data-tdt="60"]'); await cp.uncheck('#tdKeep'); await cp.click('#tdDistOk'); await cp.wait_for_timeout(500)
        rows=await cp.evaluate(ROWS)
        await cp.click('[data-tdmode="auto"]'); await cp.click('#tdPw'); await cp.wait_for_timeout(8200)
        t=await cp.inner_text('#tdTotal'); txt=await cp.inner_text('#tdTotTxt'); el=secs(t.split('▶ ')[1]); all_=secs(t.split(' de ')[1])
        ok('En automático: "transcurrido de total" y "quedan"', all_==S(rows)+10 and 7<=el<=9 and 'quedan' in txt and secs(txt.split('quedan ')[1])==all_-el, (t,txt))
        acc=0; exp_type=None
        for r in rows:
            if not r['on']: continue
            if el < acc + r['s']: exp_type=r['type']; break
            acc+=r['s']
        on=await ov.evaluate("(document.querySelector('#tblocks .blk.on')||{}).className||''")
        names={'Cortina de entrada':'open','Resumen del partido':'res','Presentado por':'pres','Aviso pantalla completa':'avA','Aviso marco en L':'avB','Muro de auspiciadores':'avC','Autopromoción':'promo','Próximos partidos':'tor'}
        ok('El overlay muestra el bloque que corresponde a ese tiempo', names.get(exp_type,'?') in on, (el,exp_type,on))
        w=await cp.evaluate("parseFloat(document.querySelector('#tdProgAll i').style.width)")
        ok('Barra de avance de toda la tanda', abs(w-el/all_*100)<6, (w,el,all_))
        await cp.click('#tdPw'); await cp.wait_for_timeout(1200); await cp.click('[data-tdmode="manual"]')
        # cuenta regresiva exacta
        await cp.click('#tdk [data-tds="ed"]'); await cp.select_option('#tdSel','8'); await cp.fill('#tdFields [data-tdp="secs"]','4'); await cp.wait_for_timeout(800)
        await cp.click('#tdView'); await ov.wait_for_timeout(900)
        first=await ov.evaluate("document.querySelector('#tb-8 .n').textContent")
        t0=time.time()
        while time.time()-t0<9:
            if await ov.evaluate("document.getElementById('tanda').classList.contains('off')"): break
            await ov.wait_for_timeout(100)
        dur=time.time()-t0+0.9
        ok('Cortina de salida: cuenta desde 4 y dura 4 s', first=='4' and 3.6<=dur<=5.4, (first,round(dur,2)))
        await cp.click('.tabs [data-tab="tanda"]'); await cp.click('#tdk [data-tds="ctl"]'); await cp.click('#tdDistBtn'); await cp.click('#tdDist [data-tdt="120"]'); await cp.click('#tdDist [data-tdc="10"]')
        await cp.locator('#tdk').screenshot(path='/home/claude/ov/tanda_tiempo.png')
        ERRS[:]=[e for e in ERRS if 'detached' not in e]
        ok('Sin errores', not ERRS, ERRS[:3])
        await b.close()
    print(f'\n{sum(RES)}/{len(RES)} pruebas OK')
asyncio.run(main())
