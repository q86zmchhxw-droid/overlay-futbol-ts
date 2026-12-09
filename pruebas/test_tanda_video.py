import asyncio
src=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'test2.py')).read().split('async def main')[0]
src=src.replace('    except Exception as e: print("DELIVER ERR", str(e)[:300])','    except Exception as e: ERRS.append("DELIVER "+str(e)[:200])')
ERRS=[]; exec(src)
SEEK="""async()=>{const v=document.querySelector('.k-promo video.show');
 for(let i=0;i<60;i++){ if(v.readyState>=4 && v.buffered.length && v.buffered.end(v.buffered.length-1)>=v.duration-0.05) break; await new Promise(r=>setTimeout(r,100)); }
 v.currentTime=v.duration-0.4; }"""
from playwright.async_api import async_playwright
U='http://localhost:8767'; RES=[]
def ok(n,c,x=''):
    c=bool(c); RES.append(c); print(('OK   ' if c else 'FALLA')+' '+n+(('  -> '+str(x)[:220]) if x and not c else ''))
VS="""()=>{const b=[...document.querySelectorAll('#tblocks .blk')].find(x=>x.classList.contains('k-promo')); const vs=[...b.querySelectorAll('video')];
 return {n:vs.length, vis:vs.map(v=>v.classList.contains('show')), src:vs.map(v=>(v.dataset.src||v.currentSrc||v.src).split('/').pop()), t:vs.map(v=>+v.currentTime.toFixed(2)), paused:vs.map(v=>v.paused), muted:vs.map(v=>v.muted),
   tf:getComputedStyle(b.querySelector('.mock')).transform, on:b.classList.contains('on')}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        A=await b.new_context(viewport={'width':1400,'height':2600}); await setup(A)
        B=await b.new_context(viewport={'width':1920,'height':1080}); await setup(B)
        ov=await B.new_page(); ov.on('pageerror',lambda e:ERRS.append('OV '+str(e))); await ov.goto(U+'/overlay.html?sala=lab41')
        cp=await A.new_page(); cp.on('pageerror',lambda e:ERRS.append('CP '+str(e))); await cp.goto(U+'/control.html?sala=lab41&tdlegacy'); await cp.wait_for_timeout(3000)
        for f in ['promo1.mp4','promo2.mp4']:
            r=await ov.evaluate(f"fetch('videos/{f}').then(r=>r.blob()).then(b=>b.size)"); ok(f'Video {f} disponible y liviano ({r//1024} KB)', 0<r<3_000_000, r)
        await cp.click('#tdk [data-tds="ed"]'); await cp.select_option('#tdSel','6'); await cp.wait_for_timeout(300)
        opts=await cp.evaluate("[...document.querySelectorAll('#tdFields select[data-tdp=media] option')].map(o=>o.value)")
        ok('Selector "Pantalla inclinada": dibujo, video y foto', opts==['draw','video','photo'], opts)
        ok('Por defecto: video', await cp.input_value('#tdFields select[data-tdp=media]')=='video')
        await cp.click('#tdView'); await ov.wait_for_timeout(2500)
        s=await ov.evaluate(VS)
        ok('Al aire: 2 reproductores, el primero visible con la repetición 1', s['n']==2 and s['vis']==[True,False] and s['src'][0]=='promo1.mp4' and s['src'][1]=='promo2.mp4', s)
        await ov.wait_for_timeout(1500); s2=await ov.evaluate(VS)
        ok('El video avanza (se está reproduciendo) y sin sonido', s2['t'][0]>s['t'][0]+0.8 and not s2['paused'][0] and all(s2['muted']), (s['t'],s2['t']))
        tf_video=s2['tf']; await ov.screenshot(path='/tmp/ov/promo_video1.png')
        await ov.evaluate(SEEK); await ov.wait_for_timeout(1500)
        s=await ov.evaluate(VS)
        ok('Al terminar la repetición 1 sigue la 2', s['vis']==[False,True] and not s['paused'][1] and s['src'][1]=='promo2.mp4', s)
        await ov.screenshot(path='/tmp/ov/promo_video2.png')
        await ov.wait_for_timeout(800); s=await ov.evaluate(VS)
        ok('Mientras tanto deja lista la repetición 1 en el otro reproductor', s['src'][0]=='promo1.mp4', s)
        await ov.evaluate(SEEK); await ov.wait_for_timeout(1500)
        s=await ov.evaluate(VS)
        ok('Al terminar la 2 vuelve a la 1 (bucle)', s['vis']==[True,False] and s['src'][0]=='promo1.mp4' and not s['paused'][0], s)
        for k in range(2):
            await ov.evaluate(SEEK); await ov.wait_for_timeout(1300)
        s=await ov.evaluate(VS); ok('Sigue alternando sin detenerse (4 cambios)', s['vis']==[True,False] and not s['paused'][0], s)
        # otro bloque: se pausa
        await cp.click('#tdk [data-tds="ctl"]'); await cp.locator('#tdList .bl').nth(2).locator('.nm').click(); await ov.wait_for_timeout(1500)
        s=await ov.evaluate(VS); ok('Fuera del bloque los videos se pausan (no gastan recursos)', all(s['paused']), s)
        # dibujo
        await cp.click('#tdk [data-tds="ed"]'); await cp.select_option('#tdSel','6'); await cp.select_option('#tdFields select[data-tdp=media]','draw'); await cp.wait_for_timeout(900)
        await cp.click('#tdView'); await ov.wait_for_timeout(2500)
        s=await ov.evaluate(VS); draw=await ov.evaluate("!!document.querySelector('#tb-6 .mock .pitch') && document.querySelector('#tb-6 .mock .mb').textContent")
        ok('Opción dibujo: vuelve la cancha con el marcador', s['n']==0 and draw and '0 - 0' in draw, draw)
        ok('Mismo ángulo en dibujo y en video', s['tf']==tf_video, (s['tf'],tf_video))
        await ov.screenshot(path='/tmp/ov/promo_dibujo.png')
        # foto
        await cp.click('.tabs [data-tab="bib"]'); await cp.wait_for_timeout(300); await cp.set_input_files('#bibImgUp','/tmp/test_logo.png'); await cp.wait_for_timeout(1500); await cp.click('.tabs [data-tab="tanda"]'); await cp.wait_for_timeout(300)   # (las imágenes se suben en Biblioteca)
        await cp.locator('#tdFields [data-tdp="img"] .bibpk').click(); await cp.wait_for_timeout(300); await cp.locator('.bibpick img').first.click(); await cp.wait_for_timeout(1500)
        await cp.select_option('#tdFields select[data-tdp=media]','photo'); await ov.wait_for_timeout(1500)
        ok('Opción foto: muestra la imagen subida', await ov.evaluate("!!document.querySelector('#tb-6 .mock.photo img')"))
        await cp.select_option('#tdFields select[data-tdp=media]','video'); await ov.wait_for_timeout(1800)
        s=await ov.evaluate(VS); ok('Volver a video reanuda la reproducción', s['n']==2 and not s['paused'][0], s)
        # apagar la tanda pausa
        await cp.click('#tdk [data-tds="ctl"]'); await cp.click('#tdPw'); await ov.wait_for_timeout(1300)
        s=await ov.evaluate(VS); ok('Apagar la tanda pausa los videos', all(s['paused']))
        ERRS[:]=[e for e in ERRS if 'detached' not in e]
        ok('Sin errores', not ERRS, ERRS[:3])
        await b.close()
    print(f'\n{sum(RES)}/{len(RES)} pruebas OK')
asyncio.run(main())
