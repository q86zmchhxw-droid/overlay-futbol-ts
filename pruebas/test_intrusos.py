"""Correcciones OWASP (20261207-12): aviso de intrusos y registro de cambios (A09), sala débil y mover todo a una
sala nueva (A07), ?broker solo hacia servidores conocidos o locales, CSP y direcciones de imágenes acotadas (A02),
aviso de errores del panel (A10), llave de GitHub que por omisión no queda guardada (A04) y origen de lib3d (A03)."""
import asyncio, os, json, time, re, hashlib
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test2.py')).read().split('async def main')[0]
src = src.replace('    except Exception as e: print("DELIVER ERR", str(e)[:300])', '    except Exception as e: ERRS.append("DELIVER " + str(e)[:200])')
ERRS = []; exec(src)
from playwright.async_api import async_playwright
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
U = 'http://localhost:8766'; RES = []
SALA = 'intru001'
def ok(n, c, x=''):
    RES.append(bool(c)); print(('OK   ' if c else 'FALLA') + ' ' + n + (('  -> ' + str(x)[:300]) if x else ''), flush=True)

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        A = await br.new_context(viewport={'width': 1500, 'height': 1000}); await setup(A)
        B = await br.new_context(viewport={'width': 1500, 'height': 1000}); await setup(B)   # otro dispositivo
        X = await br.new_context(viewport={'width': 800, 'height': 600}); await setup(X)     # el "atacante"
        cp = await A.new_page(); cp.on('pageerror', lambda e: ERRS.append('CP ' + str(e)))
        await cp.goto(U + f'/control.html?sala={SALA}&nolock&debug'); await cp.wait_for_timeout(3000)
        await cp.evaluate("PVA_UI.estado.tab='all'; PVA_UI.guardar()"); await cp.wait_for_timeout(300)
        W = cp.wait_for_timeout
        x = await X.new_page(); await x.goto(U + '/overlay.html?sala=otra01'); await x.wait_for_timeout(1500)
        servidores = await x.evaluate('BROKERS'); base = await x.evaluate('TOPIC_BASE') + SALA
        n = [0]
        async def publicar(tema, obj, dev=None, retener=True, sala=None):
            n[0] += 1
            m = {'sentAt': int(time.time() * 1000) + 1000, 'from': 'ajeno', 'mid': f'aj:{n[0]}'}
            if dev: m['dev'] = dev
            raw = json.dumps(dict(m, **obj))
            for u in servidores: await x.evaluate('([t,p,r,u]) => window.__mq_pub(t,p,r,u)', [(sala or base) + tema, raw, retener, u])
        S = await cp.evaluate('JSON.parse(JSON.stringify(__S()))')
        mi = await cp.evaluate('DISPOSITIVO')
        ok('Cada navegador tiene un identificador propio que se mantiene', re.fullmatch(r'[a-z0-9]{8}', mi) and await cp.evaluate("localStorage.getItem('pva2_dispositivo')") == mi)
        ok('Sin aviso mientras solo cambia este panel', await cp.locator('#avisoIntruso').count() == 0)

        # ---- un dispositivo desconocido cambia la sala en vivo ----
        S['team1']['name'] = 'INTRUSO'
        await publicar('/state', {'state': S}, dev='zzzz9999'); await W(1200)
        txt = await cp.inner_text('#avisoIntruso') if await cp.locator('#avisoIntruso').count() else ''
        ok('Aviso: otro dispositivo cambió el marcador (con su identificador y la hora)', 'zzzz·9999' in txt and 'marcador' in txt, txt)
        await cp.click('#intrusoSi'); await W(400)
        S['team1']['name'] = 'INTRUSO 2'
        await publicar('/state', {'state': S}, dev='zzzz9999'); await W(1000)
        ok('"Sí, es mío": ese dispositivo ya no avisa de nuevo', await cp.locator('#avisoIntruso').count() == 0)
        await publicar('/tanda', {'tanda': None}, dev=None, retener=False); await W(1000)
        txt = await cp.inner_text('#avisoIntruso') if await cp.locator('#avisoIntruso').count() else ''
        ok('Un cambio sin identificador (versión antigua o falsificado) también avisa', 'sin identificar' in txt and 'tanda' in txt, txt)
        await cp.click('#intrusoSi'); await W(300)
        await publicar('/tanda', {'tanda': None}, dev=None, retener=False); await W(1000)
        ok('…y "Sí" no lo deja como conocido (sin identificador no se puede reconocer)', await cp.locator('#avisoIntruso').count() == 1)
        await cp.click('#avisoIntruso .dsx'); await W(300)

        # ---- registro ----
        await cp.click('#cxReg summary'); await W(300)
        reg = await cp.inner_text('#cxReg')
        ok('Registro de cambios de otros dispositivos (Sistema → Conexión)', 'zzzz·9999 · marcador' in reg and 'sin identificar' in reg and '(2)' in reg, reg[:200])
        ok('El registro queda guardado en este navegador (por sala)', len(await cp.evaluate(f"JSON.parse(localStorage.getItem('pva2_registro_{SALA}'))")) == 2)

        # ---- otra pestaña de este mismo navegador: no es ajena ----
        cp2 = await A.new_page(); await cp2.goto(U + f'/control.html?sala={SALA}&nolock&debug'); await cp2.wait_for_timeout(3000)
        await cp2.fill('[data-f="team2.name"]', 'MISMO NAVEGADOR'); await cp2.wait_for_timeout(1500)
        ok('Otra pestaña de este mismo navegador no avisa', await cp.locator('#avisoIntruso').count() == 0 and 'MISMO NAVEGADOR' in (await cp.input_value('[data-f="team2.name"]')).upper())
        await cp2.close()

        # ---- otro dispositivo real (otro navegador) ----
        cb = await B.new_page(); await cb.goto(U + f'/control.html?sala={SALA}&nolock&debug'); await cb.wait_for_timeout(3000)
        ok('Lo guardado antes por otros (al abrir) no avisa: solo se anota', await cb.locator('#avisoIntruso').count() == 0)
        await cb.fill('[data-f="team2.name"]', 'DESDE EL CELULAR'); await cb.wait_for_timeout(1500)
        txt = await cp.inner_text('#avisoIntruso') if await cp.locator('#avisoIntruso').count() else ''
        dev_b = await cb.evaluate('DISPOSITIVO')
        ok('Un cambio desde otro navegador avisa en este panel', (dev_b[:4] + '·' + dev_b[4:]) in txt, txt)
        await cp.click('#intrusoSi'); await W(300)
        await cb.close()

        # ---- sala débil y mover todo a una sala nueva ----
        ok('Sala de 8 caracteres: sin aviso de código débil', await cp.locator('#salaDebil').count() == 0)
        cd = await A.new_page(); await cd.goto(U + '/control.html?sala=abcd&nolock&debug'); await cd.wait_for_timeout(2500)
        ok('Sala de 4 caracteres: avisa que el código es fácil de adivinar', await cd.locator('#salaDebil').count() == 1)
        await cd.close()
        await cp.fill('[data-f="team1.name"]', 'ANTES DE MOVER'); await W(1200)
        eq0 = await cp.evaluate('__L().tor.length'); vieja = await cp.inner_text('#roomCode')
        await cp.click('#moverSala'); await W(300); await cp.click('#dlgSi'); await cp.wait_for_timeout(4500)
        nueva = await cp.inner_text('#roomCode')
        ok('Mover: código nuevo de 8 caracteres y la página abre la sala nueva', re.fullmatch(r'[a-z0-9]{8}', nueva) and nueva != vieja and ('sala=' + nueva) in cp.url, nueva)
        ok('Mover: se llevan marcador y bibliotecas', (await cp.input_value('[data-f="team1.name"]')).upper() == 'ANTES DE MOVER' and await cp.evaluate('__L().tor.length') == eq0)
        ov = await B.new_page(); await ov.goto(U + f'/overlay.html?sala={nueva}&preview'); await ov.wait_for_timeout(2500)
        ok('Mover: el overlay con el link nuevo recibe los datos', 'ANTES DE MOVER' in (await ov.evaluate('document.body.textContent')).upper())
        ok('Mover: la mudanza se usa una sola vez', await cp.evaluate("sessionStorage.getItem('pva2_mudanza')") is None)
        await ov.close()

        # ---- ?broker solo hacia servidores conocidos o locales; CSP; direcciones de imágenes ----
        q = await A.new_page(); await q.goto(U + '/overlay.html?sala=brk001&preview&broker=wss://malo.example.com/mqtt'); await q.wait_for_timeout(500)
        conocidos = await q.evaluate('BROKERS_CONOCIDOS')
        ok('?broker= hacia un servidor ajeno se ignora (usa los públicos de siempre)', await q.evaluate('BROKERS') == await q.evaluate('SERVIDORES_PUBLICOS'))
        await q.goto(U + '/overlay.html?sala=brk001&preview&broker=ws://localhost:8890/mqtt'); await q.wait_for_timeout(300)
        ok('?broker= local (pruebas) sí se acepta', await q.evaluate('BROKERS') == ['ws://localhost:8890/mqtt'])
        await q.goto(U + '/overlay.html?sala=brk001&preview&brokers=' + conocidos[1] + ',wss://malo.example.com/mqtt'); await q.wait_for_timeout(300)
        ok('?brokers= se queda solo con los conocidos', await q.evaluate('BROKERS') == [conocidos[1]])
        ok('Imágenes: no se aceptan direcciones https de otros sitios', await q.evaluate("urlSegura('https://malo.example.com/x.png') === '' && urlSegura('logos/aflp.png') === 'logos/aflp.png' && urlSegura('blob:https://x/1') !== ''"))
        await q.close()
        for pag in ['control.html', 'overlay.html']:
            csp = re.search(r'content="(default-src[^"]*)"', open(os.path.join(RAIZ, pag)).read()).group(1)
            ok(f'CSP de {pag}: solo los servidores conocidos y sin imágenes externas', 'wss:;' not in csp and ' wss: ' not in csp and 'wss://broker.emqx.io:8084' in csp and 'https:;' not in csp and "img-src 'self' data: blob:;" in csp)

        # ---- errores del panel ----
        await cp.evaluate("setTimeout(() => { throw new Error('falla de prueba en el panel'); })"); await W(500)
        ok('Un error inesperado del panel se avisa en pantalla', 'Error en el panel: falla de prueba' in (await cp.text_content('#toast') or ''))

        # ---- llave de GitHub ----
        await cp.click('[data-tdabrir="global"]'); await W(300)   # (Videos está en Tanda → Global)
        await cp.evaluate("document.querySelector('.bibgh').open = true"); await W(200)
        await cp.fill('#ghRepo', 'usuario/repo'); await cp.fill('#ghTok', 'github_pat_prueba'); await cp.click('#ghSave'); await W(300)
        ok('Llave de GitHub: por omisión NO queda guardada en el navegador', await cp.evaluate("localStorage.getItem('pva2_gh_token') || localStorage.getItem('gh_token')") is None and 'mientras esta página' in await cp.inner_text('#ghSt'))
        await cp.fill('#ghTok', 'github_pat_prueba'); await cp.check('#ghRec'); await cp.click('#ghSave'); await W(300)
        ok('Con "Recordar" sí queda guardada', 'guardada en este navegador' in await cp.inner_text('#ghSt') and await cp.evaluate("Almacen.leerTexto('gh_token')") == 'github_pat_prueba')
        await cp.click('#ghOlvidar'); await W(300)
        ok('"Olvidar llave" la borra', await cp.evaluate("Almacen.leerTexto('gh_token')") in (None, '') and 'Sin llave' in await cp.inner_text('#ghSt'))

        # ---- origen de lib3d (three.js r160 verificado) ----
        SUMAS = {'three.module.min.js': '3e690ac7d180b0aadf0891bea39eec643e29e2d3e75c99b18689518665f69ba6',
                 'GLTFLoader.js': '95704824dd747f9c6c114931414a932575348dd4c496351f7639aa2afe3ec360',
                 'BufferGeometryUtils.js': 'b724892ed90fe1bddddf8d23bd68d6975a738805f55c82fe488098a5d8040352'}
        malas = [f for f, h in SUMAS.items() if hashlib.sha256(open(os.path.join(RAIZ, 'lib3d', f), 'rb').read()).hexdigest() != h]
        ok('lib3d: los archivos de three.js coinciden con lo verificado (lib3d/ORIGEN.md)', not malas, malas)

        pe = [e for e in ERRS if not e.startswith('DELIVER') and 'falla de prueba en el panel' not in e]
        ok('Sin errores en las páginas', not pe, pe[:3])
        await br.close()
    print(f'\nRESUMEN {sum(RES)}/{len(RES)}')
asyncio.run(main())
