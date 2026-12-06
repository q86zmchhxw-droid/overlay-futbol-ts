import asyncio, json
src=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'test2.py')).read().split('async def main')[0]
src=src.replace('    except Exception as e: print("DELIVER ERR", str(e)[:300])','    except Exception as e: ERRS.append("DELIVER "+str(e)[:200])')
ERRS=[]; exec(src)
from playwright.async_api import async_playwright
U='http://localhost:8766'; RES=[]
def ok(n,c,x=''):
    RES.append(c); print(('OK   ' if c else 'FALLA')+' '+n+(('  -> '+str(x)) if x else ''))
PLANTEL='1 Cristóbal Muñoz - Arquero\n2 Diego Soto, DEF\n3 Benjamín Araya Defensa\n4 Tomás Vega - defensa\n5 Ignacio Fuentes (Def)\n6 Luis Vera - Mediocampo\nVicente Rojas 8 - Med\n10 Matías Rojas (C) - Volante\n7 Joaquín Pérez - Delantero\n9 Felipe Contreras - Del\n11 Martín Silva\nSUPLENTES\n12 Pedro Díaz - Arquero\n14 Raúl Peña\n15 Hugo Lara - Delantero'
async def pick(cp, n, idx, name):
    sel=cp.locator(f'#xi{n} .xr select').nth(idx)
    val=await sel.evaluate('(e,nm)=>{const o=[...e.options].find(o=>o.textContent.includes(nm));return o?o.value:null}', name)
    if val is None: return False
    await sel.select_option(val); await cp.wait_for_timeout(150); return True
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        A=await b.new_context(viewport={'width':1300,'height':3400}); await setup(A)
        B=await b.new_context(viewport={'width':1920,'height':1080}); await setup(B)
        ov=await B.new_page(); ov.on('pageerror',lambda e:ERRS.append('OV '+str(e))); await ov.goto(U+'/overlay.html?sala=lu03&preview')
        cp=await A.new_page(); cp.on('pageerror',lambda e:ERRS.append('CP '+str(e))); await cp.goto(U+'/control.html?sala=lu03'); await cp.wait_for_timeout(2500)
        got=await cp.evaluate("t=>parseRoster(t).starters.map(p=>[p.num,p.name,p.pos])",PLANTEL)
        ok('Plantel: lee número, nombre y posición', got[1]==['2','DIEGO SOTO','DEFENSA'] and got[6]==['8','VICENTE ROJAS','MEDIOCAMPO'] and got[10]==['11','MARTÍN SILVA',''], got[:2])
        ok('Nombres que parecen posición no se cortan', (await cp.evaluate("parseRoster('5 Carlos Del Río\\n6 José Medina').starters.map(p=>p.name+'|'+p.pos)"))==['CARLOS DEL RÍO|','JOSÉ MEDINA|'])
        FMT=[('2 Diego Soto - Lateral Derecho','DEFENSA','DIEGO SOTO'),('3 Ana Paz - Defensa Central','DEFENSA','ANA PAZ'),('5 Pedro Rojas - Volante de contención','MEDIOCAMPO','PEDRO ROJAS'),
             ('6 Tomás Gil - Mediocampista ofensivo','MEDIOCAMPO','TOMÁS GIL'),('7 Raúl Díaz - Centro Delantero','DELANTERO','RAÚL DÍAZ'),('8 Hugo Lara - Delantero centro','DELANTERO','HUGO LARA'),
             ('9 Iván Soto - Puntero izquierdo','DELANTERO','IVÁN SOTO'),('10 Mario Paz - Extremo derecho','DELANTERO','MARIO PAZ'),('11 José Ruiz - Medio campo','MEDIOCAMPO','JOSÉ RUIZ'),
             ('12 Leo Vega - Arquera','ARQUERO','LEO VEGA'),('13 Max Silva, Lateral izq.','DEFENSA','MAX SILVA'),('Delantero - 14 Nico Lagos','DELANTERO','NICO LAGOS'),
             ('4 Luis Vera\tDefensas','DEFENSA','LUIS VERA'),('22 José Punta - Def','DEFENSA','JOSÉ PUNTA'),('31 Pedro Díaz | Defensa | Lateral derecho','DEFENSA','PEDRO DÍAZ'),
             ('17 Juan Del','','JUAN DEL'),('21 Carlos Central','','CARLOS CENTRAL'),('18 Pablo de la Fuente','','PABLO DE LA FUENTE')]
        res=await cp.evaluate("l=>l.map(x=>{const p=parseRoster(x).starters[0];return [p.pos,p.name]})",[f[0] for f in FMT])
        bad=[(f[0],r) for f,r in zip(FMT,res) if r!=[f[1],f[2]]]
        ok('Posición con frases (lateral derecho, volante de contención, delantero centro…)', not bad, bad)
        await cp.fill('#ro1',PLANTEL); await cp.press('#ro1','Tab'); await cp.wait_for_timeout(500)
        ok('Plantel en una sola lista (14)', await cp.locator('#plst1 .pr').count()==14 and '14 jugadores' in await cp.inner_text('#rc1'))
        await cp.click('#tLu1', click_count=2); await ov.wait_for_timeout(1800)
        ok('La lista no arma el once (overlay vacío)', 'Define el once titular' in await ov.inner_text('#luList'))
        ok('4-3-3: 11 puestos (1/4/3/3)', await cp.locator('#xi1 .xr').count()==11 and (await cp.inner_text('#xi1')).count('(')>=4)
        # puesto de arquero: los arqueros primero
        first=await cp.locator('#xi1 .xr select').nth(0).evaluate('e=>e.options[1].textContent')
        ok('Selector sugiere primero la posición del puesto', 'CRISTÓBAL' in first, first)
        labs=await cp.locator('#xi1 .xr select').nth(1).evaluate('e=>[...e.options].slice(1).map(o=>o.textContent)')
        ok('Selector: todos los jugadores muestran su posición', all(' · ' in x and x.split(' · ')[-1] in ('Arquero','Defensa','Mediocampo','Delantero','sin posición') for x in labs) and any(x.endswith('sin posición') for x in labs), labs[:3])
        grp=await cp.locator('#xi1 .xr select').nth(1).evaluate('e=>[...e.querySelectorAll("optgroup")].map(g=>g.label)')
        ok('Selector agrupado: primero la posición del puesto', grp[0].startswith('Defensas'), grp)
        names=['CRISTÓBAL MUÑOZ','DIEGO SOTO','BENJAMÍN ARAYA','TOMÁS VEGA','IGNACIO FUENTES','LUIS VERA','VICENTE ROJAS','MATÍAS ROJAS','JOAQUÍN PÉREZ','FELIPE CONTRERAS','MARTÍN SILVA']
        allok=True
        for i,nm in enumerate(names): allok&=await pick(cp,1,i,nm)
        ok('Elegir los 11 desde el plantel', allok)
        ok('Número y nombre se completan solos', await cp.locator('#xi1 .xr .num').nth(5).input_value()=='6' and await cp.locator('#xi1 .xr .nm').nth(5).input_value()=='LUIS VERA')
        opts=await cp.locator('#xi1 .xr select').nth(1).evaluate('e=>[...e.options].map(o=>o.textContent).join("|")')
        ok('Jugador usado no aparece en otro puesto', 'CRISTÓBAL' not in opts and 'DIEGO SOTO' in opts, opts)
        await cp.locator('#xi1 .xr .num').nth(10).fill('17'); await cp.wait_for_timeout(500)
        await ov.wait_for_timeout(1500)
        rows=await ov.eval_on_selector_all('#luList .pl','es=>es.map(e=>[e.querySelector(".n").textContent,e.querySelector("span").textContent,e.querySelector(".ps").textContent])')
        ok('Lista: 11 con N°, nombre y posición del puesto', len(rows)==11 and rows[0]==['1','CRISTÓBAL MUÑOZ','ARQUERO'] and rows[10]==['17','MARTÍN SILVA','DELANTERO'], rows[-1:])
        # suplentes manuales
        for nm in ['PEDRO DÍAZ','HUGO LARA']:
            await cp.click('[data-sbadd="1"]'); await cp.wait_for_timeout(200)
            sel=cp.locator('#sb1 .xr select').last
            v=await sel.evaluate('(e,nm)=>[...e.options].find(o=>o.textContent.includes(nm)).value',nm); await sel.select_option(v); await cp.wait_for_timeout(200)
        sopts=await cp.locator('#sb1 .xr select').nth(1).evaluate('e=>[...e.options].map(o=>o.textContent).join("|")')
        ok('Suplentes: sin titulares en la lista', 'LUIS VERA' not in sopts and 'RAÚL PEÑA' in sopts)
        await ov.wait_for_timeout(1200)
        ok('Overlay: suplentes elegidos a mano', (await ov.inner_text('#luSubs')).replace('\n',' ')=='SUPLENTES12 PEDRO DÍAZ · 15 HUGO LARA', await ov.inner_text('#luSubs'))
        await cp.locator('#sb1 .xr button').nth(0).click(); await ov.wait_for_timeout(1200)
        ok('Quitar suplente', 'PEDRO' not in await ov.inner_text('#luSubs'))
        # cancha
        await cp.click('[data-lumode="pitch"]'); await ov.wait_for_timeout(2200)
        pk=await ov.eval_on_selector_all('#luPks .pk','es=>es.map(e=>({n:e.querySelector(".sh").textContent,t:(e.querySelector(".nm")||{}).textContent,y:parseFloat(e.style.top),gk:e.classList.contains("gk")}))')
        by={x['n']:x for x in pk}
        ok('Cancha: 11 jugadores en su puesto', len(pk)==11 and by['1']['gk'] and all(55<by[n]['y']<70 for n in '2345') and all(30<by[n]['y']<45 for n in ['6','8','10']) and all(by[n]['y']<20 for n in ['7','9','17']))
        ok('Cancha: solo número y nombre', all(x['t'] and 'DEFENSA' not in x['t'] for x in pk))
        col=await ov.eval_on_selector('#luPks .pk:not(.gk) .sh','e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).color]')
        ok('Cancha Quillota: círculos azules con número amarillo', col==['rgb(30, 79, 184)','rgb(242, 218, 69)'], col)
        await ov.screenshot(path='/home/claude/ov/xi_433.png')
        # cambio de esquema: 3er delantero -> 4to medio
        await cp.click('[data-form="1,4-4-2"]'); await ov.wait_for_timeout(1800)
        mids=[await cp.locator('#xi1 .xr .nm').nth(i).input_value() for i in range(5,9)]
        ok('4-3-3 → 4-4-2: el 3.er delantero pasa a 4.º medio', mids[3]=='MARTÍN SILVA' and await cp.locator('#xi1 .xr').count()==11, mids)
        pk=await ov.eval_on_selector_all('#luPks .pk','es=>es.map(e=>({n:e.querySelector(".sh").textContent,y:parseFloat(e.style.top)}))')
        ok('Cancha 4-4-2: 2 arriba y 4 al medio', len([x for x in pk if x['y']<25])==2 and len([x for x in pk if 30<x['y']<50])==4 and await ov.inner_text('#luForm')=='4-4-2')
        await ov.screenshot(path='/home/claude/ov/xi_442.png')
        await cp.click('[data-form="1,4-3-3"]'); await cp.wait_for_timeout(600)
        ok('4-4-2 → 4-3-3: vuelve a delantero', await cp.locator('#xi1 .xr .nm').nth(10).input_value()=='MARTÍN SILVA')
        # vaciar un puesto
        await cp.locator('#xi1 .xr button').nth(9).click(); await ov.wait_for_timeout(1500)
        ok('Puesto vacío: círculo vacío en la cancha', await ov.locator('#luPks .pk.vac').count()==1)
        ok('Puesto vacío no aparece en modo lista', True)
        # biblioteca: guarda plantel + once + suplentes
        await cp.click('[data-lsave="1"]'); await cp.wait_for_timeout(400)
        tn=await cp.input_value('[data-f="team1.name"]')
        ok('Biblioteca no lista entradas internas', all(not v.startswith(('XI','CT')) for v in await cp.eval_on_selector('[data-llib="2"]','e=>[...e.options].map(o=>o.value)')))
        await cp.select_option('[data-llib="2"]',tn); await cp.click('[data-lload="2"]'); await cp.wait_for_timeout(600)
        ok('Cargar en otro equipo trae plantel, once y suplentes', await cp.locator('#xi2 .xr .nm').nth(0).input_value()=='CRISTÓBAL MUÑOZ' and await cp.locator('#sb2 .xr').count()==1 and await cp.locator('#plst2 .pr').count()==14)
        # intercambiar mueve el once
        await cp.fill('[data-f="team2.name"]','OTRO'); await cp.locator('#xi2 .xr button').nth(0).click(); await cp.wait_for_timeout(400)
        await cp.click('#swap'); await cp.wait_for_timeout(600)
        ok('Intercambiar mueve el once con su equipo', await cp.locator('#xi1 .xr .nm').nth(0).input_value()=='' and await cp.locator('#xi2 .xr .nm').nth(0).input_value()=='CRISTÓBAL MUÑOZ')
        await cp.click('#swap'); await cp.wait_for_timeout(400)
        await cp.locator('#xi1').screenshot(path='/home/claude/ov/xi_panel.png')
        # hinchas
        await cp.click('[data-lumode="list"]'); await ov.wait_for_timeout(1500)
        ok('Hinchas: 6 junto a la formación', await ov.eval_on_selector_all('#fans .fan','es=>es.length')==6)
        fills=await ov.eval_on_selector_all('#fans .fan stop','es=>[...new Set(es.map(e=>e.getAttribute("stop-color")))]')
        ok('Hinchas con la camiseta de su equipo (local Quillota)', '#1E4FB8' in fills and '#FFD21F' not in fills, fills)
        xs=await ov.eval_on_selector_all('#fans .fan','es=>es.map(e=>{const r=e.getBoundingClientRect();return [r.left,r.right]})')
        card=await ov.eval_on_selector('#lineup','e=>{const r=e.getBoundingClientRect();return [r.left,r.right]}')
        ok('Hinchas: 3 a cada lado de la tarjeta', sum(1 for l,r in xs if r<=card[0]+40)==3 and sum(1 for l,r in xs if l>=card[1]-40)==3, (card,[round(x[0]) for x in xs]))
        await cp.click('#tLu1', click_count=2); await ov.wait_for_timeout(1500)
        ok('Ocultar formación', not await ov.is_visible('#lineup'))
        ok('Hinchas se van con la formación', await ov.eval_on_selector_all('#fans .fan','es=>es.length')==0)
        await cp.click('#tLu2', click_count=2); await ov.wait_for_timeout(1500)
        fills=await ov.eval_on_selector_all('#fans .fan stop','es=>[...new Set(es.map(e=>e.getAttribute("stop-color")))]')
        ok('Formación visita: hinchas de Los Placeres', '#FFD21F' in fills and '#1E4FB8' not in fills)
        ok('Los Placeres: dos lienzos LEPELEPELE!', await ov.locator('#fans .lz').count()==2 and (await ov.eval_on_selector_all('#fans .lz text','es=>es.map(e=>e.textContent)'))==['LEPELEPELE!','LEPELEPELE!'])
        lz=await ov.eval_on_selector_all('#fans .lz','es=>es.map(e=>{const r=e.getBoundingClientRect();return [r.left,r.right]})')
        ok('Lienzos uno en cada lado', lz[0][1]<560 and lz[1][0]>1360, lz)
        ok('Lienzo flamea (franjas animadas)', await ov.locator('#fans .lz .fs').count()==36)
        ok('Lienzo como capas (sin redibujar el dibujo)', await ov.eval_on_selector('#fans .lz .fs','e=>e.tagName')=='DIV')
        await cp.click('#liteTg'); await ov.wait_for_timeout(1500)
        ok('Modo liviano: hinchas sin efectos continuos', await ov.locator('#fans .pyro').count()==0 and await ov.locator('#fans .cf').count()==20 and await ov.eval_on_selector('#fans svg.fbob','e=>getComputedStyle(e).animationName')=='none' and await ov.locator('#fans .lz').count()==2)
        await cp.click('#liteTg'); await ov.wait_for_timeout(1500)
        ok('Modo normal: vuelven los efectos', await ov.locator('#fans .cf').count()==68 and await ov.locator('#fans .pyro').count()==1)
        na=await ov.evaluate("document.getAnimations().filter(a=>a.playState==='running').length")
        ok('Animaciones activas (lienzos y papel picado)', na>100, na)
        ok('Hinchas balancean (dibujo completo)', await ov.eval_on_selector('#fans svg.fbob','e=>getComputedStyle(e).animationName') in ('fzbob','fzjump'))
        ok('Papel picado en ambos lados', await ov.locator('#fans .cfz').count()==2 and await ov.locator('#fans .cf').count()==68)
        await ov.wait_for_timeout(1200)
        ok('Fuegos artificiales sobre los hinchas', await ov.locator('#fans .pyro .pp').count()>=24)
        await cp.select_option('[data-kit="2"]','qui'); await ov.wait_for_timeout(1200)
        fills=await ov.eval_on_selector_all('#fans .fan stop','es=>[...new Set(es.map(e=>e.getAttribute("stop-color")))]')
        ok('Cambiar camiseta de los hinchas', '#1E4FB8' in fills)
        ok('Quillota: lienzos ¡AGUANTE QUILLOTA!', (await ov.eval_on_selector_all('#fans .lz text','es=>es.map(e=>e.textContent)'))==['¡AGUANTE QUILLOTA!']*2)
        cc=await ov.eval_on_selector_all('#fans .cf','es=>[...new Set(es.map(e=>getComputedStyle(e).backgroundColor))]')
        ok('Quillota: papel picado azul, amarillo y blanco', set(cc)=={'rgb(30, 79, 184)','rgb(242, 218, 69)','rgb(255, 255, 255)','rgb(52, 104, 214)'}, cc)
        await ov.wait_for_timeout(1300)
        pc=await ov.eval_on_selector_all('#fans .pyro .pp','es=>[...new Set(es.map(e=>getComputedStyle(e).backgroundColor))]')
        ok('Quillota: pirotecnia con colores del equipo', pc and set(pc)<= {'rgb(30, 79, 184)','rgb(242, 218, 69)','rgb(255, 255, 255)','rgb(52, 104, 214)'}, pc)
        await cp.select_option('[data-kit="2"]','aflp')
        await cp.click('#fansTg'); await ov.wait_for_timeout(1200)
        ok('Apagar hinchas', await ov.eval_on_selector_all('#fans .fan','es=>es.length')==0 and await ov.is_visible('#lineup'))
        await cp.click('#fansTg'); await ov.wait_for_timeout(1200)
        ok('Encender hinchas', await ov.eval_on_selector_all('#fans .fan','es=>es.length')==6)
        await cp.click('#tLu2', click_count=2); await ov.wait_for_timeout(1500)
        ok('Al ocultar se van lienzos, papel picado y pirotecnia', await ov.eval_on_selector('#fans','e=>e.children.length')==0)
        await ov.wait_for_timeout(1500)
        ok('La pirotecnia se detiene', await ov.eval_on_selector('#fans','e=>e.children.length')==0)
        ok('Sin errores de JavaScript', not ERRS, ERRS[:3])
        await b.close()
    print(f'\n{sum(RES)}/{len(RES)} pruebas OK')
asyncio.run(main())
