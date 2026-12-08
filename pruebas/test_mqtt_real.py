"""Cliente MQTT propio (src/mqtt) contra un servidor MQTT REAL (aedes local por WebSocket), sin el simulado.
Prueba: conexión, sincronización panel → overlay, mensajes retenidos, mensajes grandes y con tildes, paquetes que
llegan partidos o juntos, caída y vuelta del servidor (lo pendiente se reenvía) y end/reconnect.
Necesita aedes: NODE_PATH con aedes, ws y websocket-stream (ver herramientas/broker-local.cjs)."""
import asyncio, os, subprocess, time, json, hashlib
from playwright.async_api import async_playwright
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
U = 'http://localhost:8766'; PUERTO = 8890; BRK = f'ws://localhost:{PUERTO}/mqtt'
RES = []; ERRS = []
def ok(n, c, x=''):
    RES.append(bool(c)); print(('OK   ' if c else 'FALLA') + ' ' + n + (('  -> ' + str(x)[:300]) if x else ''), flush=True)
ENV = dict(os.environ); ENV['NODE_PATH'] = os.pathsep.join(x for x in [ENV.get('NODE_PATH'), '/tmp/broker/node_modules'] if x)
def broker():
    p = subprocess.Popen(['node', os.path.join(RAIZ, 'herramientas', 'broker-local.cjs'), str(PUERTO)], env=ENV, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    for _ in range(50):
        l = p.stdout.readline().decode()
        if 'broker ws' in l: return p
        if p.poll() is not None: return None
    return p

# WebSocket que entrega lo recibido en pedazos de 1 a 40 bytes (partido) o varios mensajes juntos (junto)
PARTIR = """(() => { const NW = WebSocket; const modo = '%s';
  window.WebSocket = class extends NW {
    set onmessage(f) {
      let acc = [], t = 0;
      const soltar = () => { t = 0; const n = acc.reduce((a, x) => a + x.length, 0), r = new Uint8Array(n); let i = 0; for (const x of acc) { r.set(x, i); i += x.length; } acc = []; f({ data: r.buffer }); };
      super.onmessage = e => {
        const d = new Uint8Array(e.data);
        if (modo === 'partido') { let i = 0; while (i < d.length) { const n = 1 + Math.floor(Math.random() * 40); f({ data: d.slice(i, i + n).buffer }); i += n; } }
        else { acc.push(d); if (!t) t = setTimeout(soltar, 30); }
      };
    }
  }; })();"""

async def main():
    pb = broker()
    if not pb:
        print('AVISO prueba omitida: no se pudo iniciar el servidor MQTT local (falta aedes)'); print('\nRESUMEN 0/0'); return
    try:
        async with async_playwright() as p:
            br = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
            A = await br.new_context(viewport={'width': 1400, 'height': 1000}, bypass_csp=True); B = await br.new_context(viewport={'width': 1920, 'height': 1080}, bypass_csp=True)   # (la CSP real solo permite wss:)
            ov = await B.new_page(); ov.on('pageerror', lambda e: ERRS.append('OV ' + str(e)))
            await ov.goto(f'{U}/overlay.html?sala=real1&preview&broker={BRK}'); await ov.wait_for_timeout(500)
            cp = await A.new_page(); cp.on('pageerror', lambda e: ERRS.append('CP ' + str(e)))
            await cp.goto(f'{U}/control.html?sala=real1&nolock&broker={BRK}')
            await cp.wait_for_selector('#status.ok', timeout=15000)
            ok('Conecta a un servidor MQTT real', 'Conectado' in await cp.inner_text('#status'))
            await cp.fill('[data-f="team1.name"]', 'REAL UNO'); await cp.wait_for_timeout(1500)
            ok('Panel → overlay por el servidor real', 'REAL UNO' in (await ov.evaluate('document.body.textContent')).upper())
            await cp.wait_for_function("document.getElementById('syncSt').textContent.includes('Guardado')", timeout=10000)
            ok('El servidor confirma lo enviado (QoS 1): "Guardado"', True)
            ov2 = await B.new_page(); await ov2.goto(f'{U}/overlay.html?sala=real1&preview&broker={BRK}'); await ov2.wait_for_timeout(2500)
            ok('Overlay abierto después recibe lo guardado (retenido)', 'REAL UNO' in (await ov2.evaluate('document.body.textContent')).upper()); await ov2.close()

            # mensajes grandes, con tildes y emoji, directo con el cliente
            r = await cp.evaluate("""(url) => new Promise(res => {
              const a = mqtt.connect(url, { clientId: 'pa' + Math.random(), keepalive: 10, reconnectPeriod: 1000, connectTimeout: 6000, clean: true });
              const b = mqtt.connect(url, { clientId: 'pb' + Math.random(), keepalive: 10, reconnectPeriod: 1000, connectTimeout: 6000, clean: true });
              const grande = 'ñandú ⚽ ' + 'x'.repeat(2500000) + ' fin', chico = 'Peñarol – Águilas 🦅';
              const got = {}; let conf = 0;
              b.on('message', (t, m, pk) => { got[t] = [m.toString(), pk.retain]; if (got['prueba/g'] && got['prueba/c']) fin(); });
              const fin = () => res({ g: got['prueba/g'][0] === grande, c: got['prueba/c'][0] === chico, n: got['prueba/g'][0].length, conf });
              let listos = 0; const ir = () => { if (++listos < 2) return; b.subscribe(['prueba/g', 'prueba/c'], { qos: 1 });
                setTimeout(() => { a.publish('prueba/g', grande, { qos: 1, retain: false }, () => conf++); a.publish('prueba/c', chico, { qos: 0 }, () => conf++); }, 300); };
              a.on('connect', ir); b.on('connect', ir);
              setTimeout(() => res({ timeout: true, got: Object.keys(got), conf }), 20000);
            })""", BRK)
            ok('Mensaje de 2,5 MB y textos con tildes/emoji llegan intactos (y se confirman)', r.get('g') and r.get('c') and r.get('conf') == 2, r)
            r = await cp.evaluate("""(url) => new Promise(res => {
              const a = mqtt.connect(url, { clientId: 'pr' + Math.random(), keepalive: 10, reconnectPeriod: 500, connectTimeout: 6000, clean: true });
              let n = 0; a.on('connect', () => { n++; if (n === 1) a.end(true, () => setTimeout(() => a.reconnect(), 300)); else res({ n, con: a.connected }); });
              setTimeout(() => res({ timeout: true, n }), 8000);
            })""", BRK)
            ok('end + reconnect vuelve a conectar', r.get('n') == 2 and r.get('con'), r)
            r = await cp.evaluate("""(url) => new Promise(res => {
              const o = { keepalive: 10, reconnectPeriod: 500, connectTimeout: 6000, clean: true };
              const a = mqtt.connect(url, { clientId: 'ga' + Math.random(), ...o }), b = mqtt.connect(url, { clientId: 'gb' + Math.random(), ...o });
              let err = '', con = 0, listos = 0;
              b.on('error', e => { err = e.message; }); b.on('message', () => res({ llego: true }));
              b.on('connect', () => { con++; if (con === 1) b.subscribe('prueba/enorme', { qos: 0 }); if (con === 2) setTimeout(() => res({ err, con, sigue: b.connected }), 300); if (++listos === 2) ir(); });
              a.on('connect', () => { if (++listos === 2) ir(); });
              const ir = () => setTimeout(() => a.publish('prueba/enorme', 'x'.repeat(9.5 * 1024 * 1024), { qos: 0 }), 300);
              setTimeout(() => res({ timeout: true, err, con }), 15000);
            })""", BRK)
            ok('Paquete de más de 9 MB: se corta sin juntarlo en memoria y se reconecta', r.get('err') == 'Paquete demasiado grande' and r.get('con') == 2 and r.get('sigue'), r)

            # paquetes partidos y juntos (el servidor y la red pueden cortarlos distinto)
            for modo in ['partido', 'junto']:
                C = await br.new_context(bypass_csp=True); await C.add_init_script(PARTIR % modo)
                cx = await C.new_page(); cx.on('pageerror', lambda e: ERRS.append('CX ' + str(e)))
                await cx.goto(f'{U}/control.html?sala=real1&nolock&broker={BRK}')
                try: await cx.wait_for_selector('#status.ok', timeout=15000)
                except Exception: pass
                await cx.wait_for_timeout(1500)
                nombre = await cx.input_value('[data-f="team1.name"]')
                await cx.fill('[data-f="team2.name"]', 'VISITA ' + modo.upper()); await cx.wait_for_timeout(1500)
                ok(f'Paquetes {modo}s: recibe el estado y sincroniza', nombre.upper() == 'REAL UNO' and ('VISITA ' + modo.upper()) in (await ov.evaluate('document.body.textContent')).upper(), nombre)
                await C.close()

            # el servidor se cae y vuelve: lo cambiado sin conexión llega solo
            pb.kill(); pb.wait()
            await cp.wait_for_function("!document.querySelector('#status.ok')", timeout=20000)
            ok('Se cae el servidor: el panel lo muestra', 'Conectado' not in await cp.inner_text('#status'), await cp.inner_text('#status'))
            await cp.fill('[data-f="team1.name"]', 'SIN SERVIDOR'); await cp.wait_for_timeout(500)
            pb = broker(); t0 = time.time()
            await cp.wait_for_selector('#status.ok', timeout=20000)
            ok('Vuelve el servidor: reconecta solo', True, f'{time.time() - t0:.1f} s')
            await ov.wait_for_function("document.body.textContent.toUpperCase().includes('SIN SERVIDOR')", timeout=20000)
            ok('Lo cambiado sin conexión llega al overlay al volver', True)
            pe = [e for e in ERRS]
            ok('Sin errores en las páginas', not pe, pe[:3])
            await br.close()
    finally:
        if pb: pb.kill()
    print(f'\nRESUMEN {sum(RES)}/{len(RES)}')
asyncio.run(main())
