import re
import asyncio, json
from playwright.async_api import async_playwright
# La CSP del sitio prohíbe "eval", que Playwright usa para wait_for_function con texto: las pruebas normales la omiten.
# test_seguridad.py crea sus contextos con bypass_csp=False para verificar la CSP real.
from playwright.async_api._generated import Browser as _Navegador
if not getattr(_Navegador, '_csp_parche', False):
    _nc_orig = _Navegador.new_context
    async def _nc(self, *a, **k):
        k.setdefault('bypass_csp', True); return await _nc_orig(self, *a, **k)
    _Navegador.new_context = _nc; _Navegador._csp_parche = True
MOCK = r"""
window.__mq_clients=window.__mq_clients||[];
window.mqtt={connect(url,opts){const h={};const c={url,connected:false,down:false,q:[],h,on(ev,f){(h[ev]=h[ev]||[]).push(f);return c},
end(force,cb){c.connected=false;window.__mq_ends=(window.__mq_ends||0)+1;(h.close||[]).forEach(f=>f());cb&&cb();return c},
reconnect(){setTimeout(()=>{if(c.down||window.__mq_off)return;c.connected=true;window.__mq_connects=(window.__mq_connects||0)+1;(h.connect||[]).forEach(f=>f())},50);return c},
subscribe(t){if(!window.__mq_off&&!c.down){if(window.__mq_v2)window.__mq_sub(JSON.stringify(t),url);else window.__mq_sub(JSON.stringify(t))}},
publish(t,p,o,cb){if(window.__mq_off||c.down){c.q.push([t,p,o,cb]);return c}
 if(window.__mq_dropPing&&t.includes('/ping/')){return c}
 Promise.resolve(window.__mq_v2?window.__mq_pub(t,p,!!(o&&o.retain),url):window.__mq_pub(t,p,!!(o&&o.retain))).then(()=>cb&&cb());return c}};
window.__mq_clients.push(c);
const up=()=>{c.connected=true;window.__mq_connects=(window.__mq_connects||0)+1;(h.connect||[]).forEach(f=>f());const q=c.q;c.q=[];q.forEach(a=>c.publish(...a))};
c.__up=up;
let startOff=false;try{startOff=localStorage.getItem('__mq_start_off')==='1'}catch(e){}
if(startOff){window.__mq_off=true;setTimeout(()=>(h.offline||[]).forEach(f=>f()),50)}else setTimeout(()=>{if(!c.down)up()},50);return c;}};
window.__mq_deliver=(t,p,r,url)=>{if(window.__mq_off)return;window.__mq_clients.forEach(c=>{if(!c.down&&(!url||c.url===url))(c.h.message||[]).forEach(f=>f(t,{toString:()=>p},{retain:r}))})};
window.__mq_setOff=v=>{window.__mq_off=v;window.__mq_clients.forEach(c=>{if(v){c.connected=false;(c.h.offline||[]).forEach(f=>f())}else if(!c.down)c.__up()})};
window.__mq_down=(url,v)=>{window.__mq_clients.forEach(c=>{if(c.url!==url)return;c.down=v;if(v){c.connected=false;(c.h.offline||[]).forEach(f=>f())}else if(!window.__mq_off)c.__up()})};"""
def coincide(f, t):
    a, b = f.split('/'), t.split('/')
    for i, x in enumerate(a):
        if x == '#': return True
        if i >= len(b) or (x != '+' and x != b[i]): return False
    return len(a) == len(b)
retained={}; subs=[]; DOWN=set()
async def _entregar(frame,t,p,r,url):
    # una página que se está cerrando o cambiando de dirección no recibe: eso no es un error de la aplicación
    try: await frame.evaluate("([t,p,r,u])=>window.__mq_deliver&&window.__mq_deliver(t,p,r,u)",[t,p,r,url])
    except Exception as e:
        if not re.search(r'detached|has been closed|Execution context was destroyed', str(e)): return e
async def deliver(frame,t,p,r,url=None):
    try:
        e = await _entregar(frame,t,p,r,url)
        if e: raise e
    except Exception as e: print("DELIVER ERR", str(e)[:300])
async def setup(ctx, ui_open=True):
    if ui_open:   # el panel guarda qué secciones están abiertas; las pruebas parten con todo abierto
        await ctx.add_init_script("try{localStorage.setItem('pva2_ui_v1',JSON.stringify({tab:'all',secs:{}}))}catch(e){}")
    await ctx.add_init_script("window.__mq_v2=true")
    await ctx.route('**/mqtt.min.js*', lambda route: route.fulfill(body=MOCK, content_type='application/javascript'))
    async def sub(source, topics, url=''):   # cada servidor (url) tiene sus propios suscriptores y retenidos
        if url in DOWN: return
        ts=json.loads(topics); subs.append((source['frame'],ts,url))
        for f in ts:   # en el orden de la suscripción
            for k, v in list(retained.items()):
                u2, t2 = k.split('|', 1)
                if u2 == url and coincide(f, t2): await deliver(source['frame'],t2,v,True,url)
    async def pub(source,t,p,r,url=''):
        if url in DOWN: return
        if r:
            if p == '': retained.pop(url+'|'+t, None)   # mensaje vacío retenido: borra lo guardado (como un servidor real)
            else: retained[url+'|'+t]=p
        for fr,ts,u in list(subs):
            if u==url and any(coincide(f, t) for f in ts): await deliver(fr,t,p,False,url)
    await ctx.expose_binding('__mq_sub',sub); await ctx.expose_binding('__mq_pub',pub)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        errs=[]
        A=await b.new_context(viewport={'width':1300,'height':1700}); await setup(A)   # "navegador" del panel
        B=await b.new_context(viewport={'width':1920,'height':1080}); await setup(B)   # "OBS"
        ov=await B.new_page(); ov.on('pageerror',lambda e:errs.append('OV '+str(e)))
        await ov.goto('http://localhost:8765/overlay.html?sala=prueba123&preview'); await ov.wait_for_timeout(500)
        cp=await A.new_page(); cp.on('pageerror',lambda e:errs.append('CP '+str(e)))
        await cp.goto('http://localhost:8765/control.html?sala=prueba123'); await cp.wait_for_timeout(2500)
        print('status:',await cp.inner_text('#status'),'| link:',await cp.input_value('#lnkOverlay'))
        await cp.click('#startStop'); await cp.click('[data-adj="60"]'); await cp.fill('[data-f="team1.abbr"]','QLL')
        await cp.wait_for_timeout(1500)
        await cp.click('[data-goal="1"]'); await ov.wait_for_timeout(1800)
        await ov.screenshot(path='/tmp/ov/m_goal.png')
        print('overlay A:',await ov.inner_text('#clock'),await ov.inner_text('#s1'),await ov.inner_text('#s2'), await ov.inner_text('#bug .abbr'), 'goal visible:', await ov.is_visible('#goal'))
        # tercer navegador abre el overlay después: debe tener el estado, sin repetir el gol
        C=await b.new_context(viewport={'width':1920,'height':1080}); await setup(C)
        ov2=await C.new_page(); ov2.on('pageerror',lambda e:errs.append('OV2 '+str(e)))
        await ov2.goto('http://localhost:8765/overlay.html?sala=prueba123&preview'); await ov2.wait_for_timeout(1500)
        print('overlay nuevo:',await ov2.inner_text('#clock'),await ov2.inner_text('#s1'),'goal visible:',await ov2.is_visible('#goal'))
        # segundo panel (celular) toma el estado existente y lo modifica
        D=await b.new_context(viewport={'width':400,'height':800}); await setup(D)
        cp2=await D.new_page(); cp2.on('pageerror',lambda e:errs.append('CP2 '+str(e)))
        await cp2.goto('http://localhost:8765/control.html?sala=prueba123'); await cp2.wait_for_timeout(2500)
        print('panel 2 ve:',await cp2.inner_text('#s1'),await cp2.input_value('[data-f="team1.abbr"]'))
        await cp2.click('#tIntro'); await cp2.click('#tBug'); await ov.wait_for_timeout(2500)
        await ov.screenshot(path='/tmp/ov/m_intro.png')
        print('overlay tras panel 2: intro visible',await ov.is_visible('#intro'),'| panel 1 ve intro on:', 'on' in (await cp.get_attribute('#tIntro','class')))
        sel=await cp.select_option('[data-logo="team2"]','logos/quillota.png'); await ov.wait_for_timeout(500)
        print('logo team2 en overlay:', await ov.get_attribute('#intro .t2 img','src'))
        await cp.click('#tIntro'); await cp.click('#tBug'); await cp.wait_for_timeout(1200)
        await cp.screenshot(path='/tmp/ov/m_panel.png')
        await cp2.screenshot(path='/tmp/ov/m_phone.png', full_page=False)
        nosala=await (await B.new_page()).goto('http://localhost:8765/overlay.html')
        print('errors',errs)
        await b.close()
asyncio.run(main())
