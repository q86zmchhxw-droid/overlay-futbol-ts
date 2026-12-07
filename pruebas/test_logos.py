"""Logos en dos bibliotecas (equipos · asociaciones y torneos), guardadas aparte, con herencia y migración del formato antiguo."""
import asyncio, os, json, base64
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test2.py')).read().split('async def main')[0]
src = src.replace('    except Exception as e: print("DELIVER ERR", str(e)[:300])', '    except Exception as e: ERRS.append("DELIVER " + str(e)[:200])')
ERRS = []; exec(src)
from playwright.async_api import async_playwright
U = 'http://localhost:8766'; RES = []
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
def ok(n, c, x=''):
    RES.append(bool(c)); print(('OK   ' if c else 'FALLA') + ' ' + n + (('  -> ' + str(x)[:300]) if x else ''), flush=True)
def ret(sala, tema):   # último mensaje retenido de un tema (servidor 1)
    for k, v in retained.items():
        if k.endswith(f'/{sala}{tema}'): return json.loads(v)
    return None
PNG = 'data:image/png;base64,' + base64.b64encode(open(os.path.join(RAIZ, 'logos', 'arfa.png'), 'rb').read()).decode()
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        A = await br.new_context(viewport={'width': 1500, 'height': 1100}); await setup(A)
        B = await br.new_context(viewport={'width': 1920, 'height': 1080}); await setup(B)
        ov = await B.new_page(); ov.on('pageerror', lambda e: ERRS.append('OV ' + str(e)))
        await ov.goto(U + '/overlay.html?sala=lg01&preview'); await ov.wait_for_timeout(800)
        cp = await A.new_page(); cp.on('pageerror', lambda e: ERRS.append('CP ' + str(e)))
        await cp.goto(U + '/control.html?sala=lg01&nolock&debug'); await cp.wait_for_timeout(3000)
        W = cp.wait_for_timeout
        bug = lambda: ov.eval_on_selector_all('#bug img', 'es=>es.map(e=>e.getAttribute("src"))')

        # ---- herencia por nombre con los logos incluidos ----
        ok('Equipos: sin elegir nada, cada equipo hereda el logo por su nombre', 'Por su nombre: ANFA Quillota' in await cp.inner_text('[data-lgorg="1"]') and await cp.get_attribute('#eqL1', 'src') == 'logos/quillota.png')
        ok('Torneo: hereda el incluido por omisión (ARFA)', (await ov.get_attribute('#bug .league img', 'src')).endswith('arfa.png'))

        # ---- biblioteca de equipos: subir, nombrar y heredar ----
        await cp.set_input_files('#bibLogoUp', os.path.join(RAIZ, 'logos', 'aflp.png')); await W(1500)
        n0 = await cp.evaluate('__L().eq.length')
        ok('Biblioteca de equipos: sube un logo', n0 == 1 and await cp.evaluate("__L().eq[0].src.startsWith('data:image/')"))
        await cp.fill('[data-bibname="0"]', 'Colo Colo'); await cp.press('[data-bibname="0"]', 'Tab'); await W(500)
        await cp.fill('[data-f="team1.name"]', 'COLO COLO'); await W(1200)
        esc = await cp.evaluate('__L().eq[0].src')
        ok('Al escribir el nombre del equipo, toma solo el logo de la biblioteca con ese nombre', 'Por su nombre: Colo Colo' in await cp.inner_text('[data-lgorg="1"]') and (await bug())[1] == esc)
        # cambiar la imagen en la biblioteca: el equipo la hereda en el panel y en OBS
        await cp.set_input_files('[data-bibrep="0"]', os.path.join(RAIZ, 'logos', 'quillota.png')); await W(1500)
        esc2 = await cp.evaluate('__L().eq[0].src')
        ok('Cambiar la imagen en la biblioteca la cambia en el marcador de OBS (herencia)', esc2 != esc and (await bug())[1] == esc2 and await cp.get_attribute('#eqL1', 'src') == esc2)
        # elegir a mano
        await cp.select_option('[data-logo="team2"]', 'logos/quillota.png'); await W(1000)
        ok('Equipos: también se puede elegir a mano (una asociación que también es equipo)', 'De la biblioteca: ANFA Quillota' in await cp.inner_text('[data-lgorg="2"]') and (await bug())[2].endswith('quillota.png'))
        await cp.click('#swap'); await W(1500)
        ok('Intercambiar: cada equipo se lleva su logo', (await bug())[1].endswith('quillota.png') and (await bug())[2] == esc2)
        await cp.click('#swap'); await W(1200)

        # ---- biblioteca de asociaciones y torneos ----
        await cp.set_input_files('#bibLogoTorUp', os.path.join(RAIZ, 'logos', 'aflp.png')); await W(1500)
        ok('Biblioteca de asociaciones: sube un logo (aparte de la de equipos)', await cp.evaluate('__L().tor.length') == 1 and await cp.evaluate('__L().eq.length') == 1)
        await cp.click('[data-bibuse="0|league"]'); await W(1200)
        t1 = await cp.evaluate('__L().tor[0].src')
        ok('"Usar en el partido" pone ese logo de torneo en OBS', await ov.get_attribute('#bug .league img', 'src') == t1 and 'on' in (await cp.get_attribute('#lgGal .lg:nth-child(4)', 'class')))
        await cp.set_input_files('[data-bibrep="0"] >> nth=1', os.path.join(RAIZ, 'logos', 'arfa.png')); await W(1500)
        t2 = await cp.evaluate('__L().tor[0].src')
        ok('Cambiar la imagen del torneo en la biblioteca la cambia en OBS', t2 != t1 and await ov.get_attribute('#bug .league img', 'src') == t2)

        # ---- guardados en lugares distintos ----
        lg, eq, tor = ret('lg01', '/logos'), ret('lg01', '/logoseq'), ret('lg01', '/logostor')
        ok('Servidores: cada biblioteca va por su propio canal (logos generales sin bibliotecas)', eq and tor and len(eq['items']) == 1 and len(tor['items']) == 1 and lg is not None and 'eq' not in lg['logos'] and 'tor' not in lg['logos'] and 'team1' not in lg['logos'])
        st = ret('lg01', '/state')['state']
        ok('El equipo guarda solo la referencia (no la imagen)', st['team1'].get('logoId', '') == '' and st['team2'].get('logoId') == 'logos/quillota.png' and st.get('leagueLogoId', '').startswith('tor'))
        loc = await cp.evaluate("[JSON.parse(localStorage.getItem('pva2_logos_equipos2')).length, JSON.parse(localStorage.getItem('pva2_logos_torneos')).length, (()=>{const b=JSON.parse(localStorage.getItem('pva2_bk_lg01'));return ['logosEquipos' in b, 'logosTorneos' in b, !!b.logos.eq]})(), (()=>{const r=makeBackup();return [r.logosEquipos.length, r.logosTorneos.length]})()]")
        ok('Este navegador: copia de cada biblioteca por separado (una sola vez, no repetida en la copia de la sala); el respaldo descargable las trae en bloques separados', loc == [1, 1, [False, False, False], [1, 1]], loc)

        # ---- borrar un logo en uso: el equipo vuelve a buscar por nombre ----
        await cp.click('[data-biblogodel="0"]'); await W(300); await cp.click('#dlgSi'); await W(1200)
        ok('Borrar un logo en uso: avisa y el equipo deja de usarlo', await cp.evaluate('__L().eq.length') == 0 and 'Sin logo con este nombre' in await cp.inner_text('[data-lgorg="1"]'))

        # ---- sala nueva: las bibliotecas de este navegador se ofrecen solas ----
        cp2 = await A.new_page(); cp2.on('pageerror', lambda e: ERRS.append('CP2 ' + str(e)))
        await cp2.goto(U + '/control.html?sala=lg02&nolock&debug'); await cp2.wait_for_timeout(3000)
        ok('Sala nueva: trae las bibliotecas guardadas en este navegador', await cp2.evaluate('[__L().eq.length, __L().tor.length]') == [0, 1] and ret('lg02', '/logostor') and len(ret('lg02', '/logostor')['items']) == 1)
        await cp2.close()

        # ---- reglas: los logos de equipos son solo de equipos; las asociaciones también pueden ser equipo, salvo ARFA ----
        grupos = lambda: cp.eval_on_selector('[data-logo="team1"]', 'e=>[...e.querySelectorAll("optgroup")].map(g=>[g.label,[...g.querySelectorAll("option")].map(o=>o.value)])')
        g = await grupos(); vals = [v for _, vs in g for v in vs]; tor0 = await cp.evaluate('__L().tor[0].id')
        ok('Logo de equipo: ofrece las asociaciones que también son equipo (Quillota, AFLP y las propias), nunca ARFA', 'logos/quillota.png' in vals and 'logos/aflp.png' in vals and tor0 in vals and 'logos/arfa.png' not in vals and 'Incluidos' not in [l for l, _ in g], g)
        ok('Biblioteca de equipos: ya no muestra los logos incluidos (son asociaciones)', await cp.locator('#bibLogos .it.pre').count() == 0)
        ok('Biblioteca de asociaciones: ARFA solo como torneo; Quillota y AFLP también como Local / Visita',
           await cp.locator('#bibLogosTor [data-bibuse="p2|1"]').count() == 0 and await cp.locator('#bibLogosTor [data-bibuse="p2|league"]').count() == 1 and await cp.locator('#bibLogosTor [data-bibuse="p0|1"]').count() == 1 and 'solo campeonato' in await cp.inner_text('#bibLogosTor'))
        await cp.set_input_files('#bibLogoUp', os.path.join(RAIZ, 'logos', 'quillota.png')); await W(1500)
        ok('Un logo de equipo nunca sirve como logo del torneo', await cp.evaluate("logoDelTorneo({leagueLogoId: __L().eq[0].id}, __L()).modo === 'omision'") and await cp.evaluate("__L().eq[0].src") not in await cp.eval_on_selector_all('#lgGal .lg img', 'es=>es.map(e=>e.getAttribute("src"))'))
        await cp.click('#bibLogosTor [data-bibuse="0|2"]'); await W(1200)
        ok('Asociación propia como logo de la visita (Local / Visita en la biblioteca de asociaciones)', await cp.evaluate('__S().team2.logoId') == tor0 and (await bug())[2] == await cp.evaluate('__L().tor[0].src'))
        await cp.check('#bibLogosTor [data-bibsolo="0"]'); await W(1200)
        g = await grupos(); vals = [v for _, vs in g for v in vs]
        ok('"Solo campeonato": deja de ofrecerse para equipos y el equipo que la usaba vuelve a la herencia', await cp.evaluate("__L().tor[0].solo") == 'torneo' and tor0 not in vals and await cp.evaluate('__S().team2.logoId || ""') == '' and ret('lg01', '/logostor')['items'][0].get('solo') == 'torneo' and await cp.locator('#bibLogosTor [data-bibuse="0|1"]').count() == 0)
        await cp.uncheck('#bibLogosTor [data-bibsolo="0"]'); await W(800)
        ok('Quitar "Solo campeonato" la vuelve a ofrecer para equipos', 'solo' not in ret('lg01', '/logostor')['items'][0] and tor0 in [v for _, vs in await grupos() for v in vs])

        # ---- versión anterior: la biblioteca de equipos de la sala se vacía (queda copia en este navegador) ----
        brokers = await cp.evaluate('BROKERS'); base = await cp.evaluate('TOPIC_BASE') + 'lgv1'
        antiguo = json.dumps({'sentAt': 1000, 'from': 'viejo', 'mid': 'v:1', 'items': [{'id': 'eqold', 'n': 'Viejo', 'src': PNG}]})
        for u in brokers: retained[u + '|' + base + '/logoseq'] = antiguo
        ov2 = await B.new_page(); await ov2.goto(U + '/overlay.html?sala=lgv1&preview'); await ov2.wait_for_timeout(800)
        cv = await A.new_page(); cv.on('pageerror', lambda e: ERRS.append('CV ' + str(e)))
        await cv.goto(U + '/control.html?sala=lgv1&nolock&debug'); await cv.wait_for_timeout(3500)
        r = ret('lgv1', '/logoseq')
        ok('Biblioteca de equipos de una versión anterior: se vacía en la sala y se publica la nueva (v2)', await cv.evaluate('__L().eq.length') == 0 and r and r.get('v') == 2 and r['items'] == [])
        ok('Lo borrado queda guardado en este navegador por si hay que recuperarlo', await cv.evaluate("JSON.parse(localStorage.getItem('pva2_logos_equipos_borrados')).lgv1.items[0].id") == 'eqold')
        bo = await ov2.eval_on_selector_all('#bug img', 'es=>es.map(e=>(e.getAttribute("src")||"").slice(0,40))')
        ok('El overlay no usa la biblioteca anterior', not any(s.startswith('data:image/png') for s in bo), bo)   # (la visita AFLP toma por nombre la asociación propia 'aflp': correcto)
        await cv.evaluate("applyBackup({state: __S(), logos: {}, logosEquipos: [{id:'eqb', n:'Respaldo viejo', src:'logos/aflp.png'}], logosTorneos: __L().tor}, false)"); await W(500)
        ok('Un respaldo anterior a la separación no trae de vuelta los logos de equipos', await cv.evaluate('__L().eq.length') == 0)
        await cv.evaluate("applyBackup({state: __S(), logos: {}, logosEqV: 2, logosEquipos: [{id:'eqb', n:'Respaldo nuevo', src:'logos/aflp.png'}], logosTorneos: __L().tor}, false)"); await W(500)
        ok('Un respaldo nuevo sí trae su biblioteca de equipos', await cv.evaluate('__L().eq.length') == 1 and await cv.evaluate('makeBackup().logosEqV') == 2)
        await cv.close(); await ov2.close()

        # ---- migración del formato antiguo (copia local de una sala con logos subidos) ----
        viejo = {'app': 'overlay-futbol', 'version': '20261201-01', 'savedAt': 1, 'room': 'lgmig', 'rosters': {}, 'tanda': None,
                 'state': {'team1': {'name': 'SAN LUIS', 'logo': 'team1'}, 'team2': {'name': 'AFLP', 'logo': 'team2'}, 'introSub': 'COPA REGIONAL'},
                 'logos': {'team1': PNG, 'team2': 'logos/aflp.png', 'league': PNG + '#t', 'lib': [{'id': 'v1', 'n': 'Auspiciador', 'src': PNG + '#x'}]}}
        C = await br.new_context(viewport={'width': 1500, 'height': 1100}); await setup(C)
        await C.add_init_script(f"try{{localStorage.setItem('pva2_bk_lgmig', {json.dumps(json.dumps(viejo))})}}catch(e){{}}")
        cm = await C.new_page(); cm.on('pageerror', lambda e: ERRS.append('CM ' + str(e)))
        await cm.goto(U + '/control.html?sala=lgmig&nolock&debug'); await cm.wait_for_timeout(3500)
        m = await cm.evaluate("(()=>{const L=__L(),S=__S();return {eq:L.eq.map(x=>[x.n,x.src.length]),tor:L.tor.map(x=>x.n),t1:S.team1.logoId||'',t2:S.team2.logoId||'',lg:S.leagueLogoId||'',viejos:['team1','team2','league'].filter(k=>k in L),lib:(L.lib||[]).length}})()")
        ok('Migración: el logo subido del equipo pasa a la biblioteca de equipos con su nombre', m['eq'] == [['SAN LUIS', len(PNG)]] and m['t1'] == '' and m['t2'] == '', m)
        ok('Migración: el logo del torneo pasa a la biblioteca de asociaciones', m['tor'] == ['COPA REGIONAL'] and m['lg'].startswith('tor') and not m['viejos'], m)
        ok('Migración: el logo sin uso queda para clasificar', m['lib'] == 1 and await cm.locator('.bibclas .it').count() == 1)
        await cm.click('[data-clas="0|tor"]'); await cm.wait_for_timeout(800)
        ok('Clasificar: "→ Asociaciones" lo mueve a esa biblioteca', await cm.evaluate('[__L().tor.length, (__L().lib||[]).length]') == [2, 0] and await cm.locator('.bibclas').count() == 0)
        await C.close()

        pe = [e for e in ERRS if not e.startswith('DELIVER')]
        ok('Sin errores en la página', not pe, pe[:3])
        await br.close()
    print(f'\nRESUMEN {sum(RES)}/{len(RES)}')
asyncio.run(main())
