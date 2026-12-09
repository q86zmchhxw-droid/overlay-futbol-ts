"""Partidos con asociaciones y equipos: catálogo inicial (una vez por sala), biblioteca agrupada por asociación,
partido DEFAULT, tipo de torneo, elegir equipo (nombre + abreviatura + logo), logos con iniciales, editar un partido
que no está activo (equipos, colores, holograma, formación por partido) y abreviaturas de hasta 8 letras."""
import asyncio, os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'test2.py')).read().split('async def main')[0]
src=src.replace('    except Exception as e: print("DELIVER ERR", str(e)[:300])','    except Exception as e: ERRS.append("DELIVER "+str(e)[:200])')
ERRS=[]; exec(src)
from playwright.async_api import async_playwright
U='http://localhost:8766'; RES=[]
CAT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'datos','catalogo.json')
def ok(n,c,x=''):
    RES.append(c); print(('OK   ' if c else 'FALLA')+' '+n+(('  -> '+str(x)) if x else ''))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        A=await b.new_context(viewport={'width':1300,'height':2800}); await setup(A)
        await A.route('**/datos/catalogo.json', lambda r: r.fulfill(path=CAT))   # (el servidor de pruebas no lo entrega)
        B=await b.new_context(viewport={'width':1920,'height':1080}); await setup(B)
        ov=await B.new_page(); ov.on('pageerror',lambda e:ERRS.append('OV '+str(e))); await ov.goto(U+'/overlay.html?sala=ct01&preview')
        cp=await A.new_page(); cp.on('pageerror',lambda e:ERRS.append('CP '+str(e))); await cp.goto(U+'/control.html?sala=ct01&nolock&debug'); await cp.wait_for_timeout(3500)
        W=cp.wait_for_timeout; E=cp.evaluate; tab=lambda t: cp.click(f'.tabs [data-tab="{t}"]')

        # ---- catálogo inicial ----
        r = await E("[__S().semilla, __L().tor.map(x=>x.n), __L().eq.length, __L().eq.filter(x=>x.a==='s-forestal').length, __L().eq.filter(x=>x.a==='logos/aflp.png').length, __L().eq.filter(x=>x.a==='s-vina').length]")
        ok('Catálogo inicial: Asoc. Forestal y Asoc. Viña del Mar, 16 equipos (9 Forestal, 3 Los Placeres, 4 Viña del Mar)', r == [1, ['Asoc. Forestal', 'Asoc. Viña del Mar'], 16, 9, 3, 4], r)
        ok('Los Placeres se llama "Asoc. Los Placeres" (conserva su logo)', await E("bibTorneos(__L()).find(x=>x.id==='logos/aflp.png').n") == 'Asoc. Los Placeres')

        # ---- biblioteca agrupada ----
        await tab('bib'); await W(400)
        g = await E("[...document.querySelectorAll('#bibLogos [data-bibgrupo]')].map(x=>[x.dataset.bibgrupo, x.querySelectorAll('.it').length])")
        ok('Biblioteca de equipos agrupada por asociación', ['s-forestal', 9] in g and ['logos/aflp.png', 3] in g and ['s-vina', 4] in g, g)
        k = await E("__L().eq.findIndex(x=>x.n==='Las Colinas')")
        await cp.click(f'#bibLogos [data-biblogodel="{k}"]'); await W(800)
        cp2 = await A.new_page(); await cp2.goto(U+'/control.html?sala=ct01&nolock&debug'); await cp2.wait_for_timeout(3000)
        r = await cp2.evaluate("[__S().semilla, __L().eq.length, __L().eq.some(x=>x.n==='Las Colinas')]")
        ok('El catálogo se carga una sola vez: lo borrado no vuelve (otro panel en la sala)', r == [1, 15, False], r)
        await cp2.close()
        ok('Equipo sin imagen: se ven sus iniciales', (await E("document.querySelector('#bibLogos [data-bibgrupo=\"s-forestal\"] img').src")).startswith('data:image/svg+xml;base64,'))
        await cp.fill('#bibLogos [data-bibgrupo="s-vina"] [data-bibnuevo]', 'Deportivo Recreo'); await cp.press('#bibLogos [data-bibgrupo="s-vina"] [data-bibnuevo]', 'Enter'); await W(400)
        ok('Agregar un equipo a una asociación (solo el nombre)', await E("(__L().eq.find(x=>x.n==='Deportivo Recreo')||{}).a") == 's-vina')
        i = await E("__L().eq.findIndex(x=>x.id==='s-tranque-vergara')")
        await cp.fill(f'#bibLogos [data-bibab="{i}"]', 'tranque'); await cp.press(f'#bibLogos [data-bibab="{i}"]', 'Tab'); await W(300)
        ok('Abreviatura en la biblioteca (mayúsculas, hasta 8)', await E("__L().eq.find(x=>x.id==='s-tranque-vergara').ab") == 'TRANQUE')
        j = await E("__L().eq.findIndex(x=>x.n==='Deportivo Recreo')")
        await cp.select_option(f'#bibLogos [data-bibasoc="{j}"]', 's-forestal'); await W(400)
        ok('Cambiar la asociación de un equipo', await E("__L().eq.find(x=>x.n==='Deportivo Recreo').a") == 's-forestal')
        ok('Las bibliotecas no tienen botones Local / Visita / Torneo', await cp.locator('[data-bibuse]').count() == 0)

        # ---- partido DEFAULT y tipo de torneo ----
        await tab('pre'); await W(300)
        ok('Partido DEFAULT: marcado, sin botón Borrar', await E("__S().partidos[0].def") is True and 'DEFAULT' in await cp.inner_text('[data-partido="0"] .pthead') and await cp.locator('[data-partido="0"] [data-ptdel]').count() == 0)
        await cp.select_option('[data-ptliga="0"]', 's-forestal'); await W(300)
        grupos = await cp.eval_on_selector_all('[data-ptequipo="0|1"] optgroup', 'g=>g.map(x=>x.label)')
        ok('Torneo de equipos: la asociación del torneo aparece primero, después las demás', grupos[:1] == ['Asoc. Forestal'] and 'Asoc. Los Placeres' in grupos, grupos)
        await cp.select_option('[data-ptequipo="0|1"]', 's-tranque-vergara'); await cp.select_option('[data-ptequipo="0|2"]', 's-union-miramar'); await W(1500)
        r = await E("[__S().team1.name, __S().team1.abbr, __S().team1.logoId, __S().team2.name, __S().team2.abbr, __S().leagueLogoId]")
        ok('Elegir equipo: se cargan nombre, abreviatura y logo (equipos de distintas asociaciones)', r == ['TRANQUE VERGARA', 'TRANQUE', 's-tranque-vergara', 'Union Miramar', 'UMI', 's-forestal'], r)
        ok('OBS muestra el partido elegido (abreviatura y escudo con iniciales)', 'TRANQUE' in await ov.inner_text('#bug') and (await ov.evaluate("document.querySelector('#bug [data-l=\"team1\"]').src")).startswith('data:image/svg'))
        ok('El partido guarda solo la referencia del logo (no la imagen)', 'data:image' not in await E("JSON.stringify(__S().team1)"))
        await cp.click('#ptNuevo'); await W(400)
        await cp.select_option('[data-pttipo="1"]', 'asoc'); await W(300)
        r = await E("[__S().partidos[1].tipo, __S().partidos[1].datos.leagueLogoId]")
        ok('Torneo de asociaciones: lo organiza ARFA', r == ['asoc', 'logos/arfa.png'], r)
        ops = await cp.eval_on_selector_all('[data-ptequipo="1|1"] option', 'o=>o.map(x=>x.textContent)')
        ok('Torneo de asociaciones: los equipos son las asociaciones (sin ARFA)', 'Asoc. Forestal' in ops and 'ANFA Quillota' in ops and not any('ARFA' in o for o in ops) and 'TRANQUE VERGARA' not in ops, ops)
        await cp.select_option('[data-ptequipo="1|1"]', 's-forestal'); await cp.select_option('[data-ptequipo="1|2"]', 'logos/quillota.png'); await W(400)
        ok('Asociación como equipo: nombre, abreviatura y logo', await E("[__S().partidos[1].datos.team1.name, __S().partidos[1].datos.team1.abbr, __S().partidos[1].datos.team2.abbr]") == ['Asoc. Forestal', 'FOR', 'QUI'])

        # ---- editar un partido que no está activo ----
        await cp.click('[data-pteditar="1"]'); await W(400)
        ok('Editar: el partido 2 queda en edición y las secciones lo dicen en su título', await cp.locator('[data-partido="1"].editando').count() == 1 and '(sin activar)' in await cp.text_content('section[data-sec="equipos"] .stt') and 'Asoc. Forestal' in await cp.text_content('section[data-sec="colores"] .stt'))
        ok('Equipos muestra los del partido en edición', await cp.input_value('section[data-sec="equipos"] [data-f="team1.name"]') == 'Asoc. Forestal')
        await cp.fill('section[data-sec="equipos"] [data-f="team1.abbr"]', 'FORESTAL'); await W(800)
        r = await E("[__S().partidos[1].datos.team1.abbr, __S().team1.abbr]")
        ok('Abreviatura de 8 letras en el partido en edición; el activo no cambia', r == ['FORESTAL', 'TRANQUE'], r)
        c0 = await E("JSON.stringify(__S().colors)")
        await cp.click('section[data-sec="colores"] [data-pal="2"]'); await W(600)
        r = await E("[JSON.stringify(__S().colors), JSON.stringify(__S().partidos[1].datos.colors)]")
        ok('Colores por partido: la paleta cambia el partido en edición, no el activo', r[0] == c0 and r[1] != c0, r)
        await cp.click('section[data-sec="holograma"] [data-hgpos="right"]'); await cp.click('section[data-sec="formaciones"] [data-lumode="pitch"]'); await W(500)
        r = await E("[__S().holoPos, __S().partidos[1].datos.holoPos, __S().lineupMode, __S().partidos[1].datos.lineupMode]")
        ok('Holograma y formación por partido', r[1] == 'right' and r[3] == 'pitch' and r[0] != 'right' and r[2] != 'pitch', r)
        ok('OBS sigue mostrando el partido activo', 'TRANQUE' in await ov.inner_text('#bug'))

        # ---- activar el partido 2: sus colores llegan al estado, a OBS y a la tanda ----
        col2 = await E("JSON.parse(JSON.stringify(__S().partidos[1].datos.colors))")
        await cp.click('[data-ptactivar="1"]'); await W(1800)
        r = await E("[__S().colors, __S().holoPos, __S().lineupMode, __S().team1.abbr]")
        ok('Activar: el partido 2 trae sus colores, holograma, formación y equipos', r == [col2, 'right', 'pitch', 'FORESTAL'], r)
        ok('La tanda toma los colores del partido activo', await E("TT.g.main.toLowerCase()") == col2['main'].lower())
        ok('OBS: abreviatura larga más chica para que quepa', 'FORESTAL' in await ov.inner_text('#bug') and await ov.evaluate("parseInt(getComputedStyle(document.querySelector('#bug .abbr')).fontSize)") < 40)
        await tab('pre'); await W(200)
        await cp.click('[data-pteditar="0"]'); await W(300)
        ok('Volver a editar el DEFAULT (no activo): sus datos siguen ahí', await cp.input_value('section[data-sec="equipos"] [data-f="team1.name"]') == 'TRANQUE VERGARA')
        ok('El partido activo (2) no tiene botón Borrar; el DEFAULT tampoco', await cp.locator('[data-ptdel]').count() == 0)
        ok('Sin errores de JavaScript', not [e for e in ERRS if not e.startswith('DELIVER')], ERRS[:3])
        await b.close()
    print(f'\n{sum(RES)}/{len(RES)} pruebas OK')
asyncio.run(main())
