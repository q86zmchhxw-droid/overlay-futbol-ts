"""Versión TypeScript: convive con la versión original sin tocar sus datos guardados."""
import asyncio, os, json
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test2.py')).read().split('async def main')[0]
src = src.replace('    except Exception as e: print("DELIVER ERR", str(e)[:300])', '    except Exception as e: ERRS.append("DELIVER " + str(e)[:200])')
ERRS = []; exec(src)
from playwright.async_api import async_playwright
U = 'http://localhost:8766'; RES = []; RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def ok(n, c, x=''):
    RES.append(bool(c)); print(('OK   ' if c else 'FALLA') + ' ' + n + (('  -> ' + str(x)[:300]) if x else ''), flush=True)
async def main():
    js = os.listdir(os.path.join(RAIZ, 'js')) + os.listdir(os.path.join(RAIZ, 'js', 'comun'))
    ok('Compilación: se generan los 5 archivos', all(f + '.js' in js for f in ['constantes', 'modelo', 'conexion', 'tanda', 'musica', 'panel', 'overlay']), js)
    leg = [f for f in ['tanda', 'musica', 'panel', 'overlay'] if open(os.path.join(RAIZ, 'js', ('comun' if f in ('tanda','musica') else ''), f + '.js')).read().find('@ts-nocheck') >= 0 and open(os.path.join(RAIZ, 'js', ('comun' if f in ('constantes','modelo','conexion','tanda','musica') else ''), f + '.js')).read().lstrip().startswith('"use strict"')]
    ok('El código heredado no queda en modo estricto (mismo comportamiento que antes)', not leg, leg)
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        A = await br.new_context(viewport={'width': 1400, 'height': 900}); await setup(A)
        pg = await A.new_page(); pg.on('pageerror', lambda e: ERRS.append('CP ' + str(e)))
        # datos "de la versión original" guardados en el mismo navegador
        await pg.goto(U + '/index.html')
        ORIG = {'ofb_room': 'SALAORIG', 'ofb_bk_SALAORIG': json.dumps({'S': {'team1': {'name': 'EQUIPO ORIGINAL'}}}), 'ofb_ui_v1': '{"tab":"tanda"}', 'pvaPurge': '123'}
        await pg.evaluate("o=>{for(const k in o) localStorage.setItem(k,o[k])}", ORIG)
        await pg.goto(U + '/control.html?debug'); await pg.wait_for_timeout(3000)
        await pg.evaluate("(()=>{const S=__S(); S.team1.name='EQUIPO TS'; __commit();})()"); await pg.wait_for_timeout(800)
        now = await pg.evaluate("o=>Object.fromEntries(Object.keys(o).map(k=>[k,localStorage.getItem(k)]))", ORIG)
        ok('Los datos guardados de la versión original quedan intactos', now == ORIG, now)
        room = await pg.evaluate("localStorage.getItem('pva2_room')")
        ok('La versión nueva usa su propia sala (no controla la transmisión real)', room and room != 'SALAORIG', room)
        bk = await pg.evaluate("localStorage.getItem('pva2_bk_'+localStorage.getItem('pva2_room'))")
        ok('La versión nueva guarda sus datos con nombres propios (pva2_)', bk and 'EQUIPO TS' in bk)
        ok('Versión mostrada coincide (sin aviso de caché antigua)', await pg.evaluate("!/Versión antigua en caché/.test(document.body.innerText)"))
        E = [e for e in ERRS if not e.startswith('DELIVER')]
        ok('Sin errores de JavaScript', not E, E[:3])
        await br.close()
    print('TOTAL', sum(RES), '/', len(RES))
asyncio.run(main())
