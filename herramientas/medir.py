"""Mide el peso y la velocidad del panel y del overlay como en un celular de gama media.
Uso: python3 herramientas/medir.py [puerto_web=8766] [puerto_broker=8883]
Necesita el sitio servido en el puerto web y un broker MQTT por WebSocket (ws://localhost:puerto_broker).
Condiciones: CPU 4 veces más lenta y red 4G lenta (150 ms, 1,6 Mbps). Cada medición se repite 3 veces (mediana)."""
import asyncio, json, sys, statistics
from playwright.async_api import async_playwright
WEB = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
BRK = int(sys.argv[2]) if len(sys.argv) > 2 else 8883
U = f'http://localhost:{WEB}'; B = f'ws://localhost:{BRK}/mqtt'

async def una(br, pagina, sala, esperar):
    ctx = await br.new_context(viewport={'width': 412, 'height': 915}, is_mobile=True, has_touch=True, bypass_csp=True, service_workers='block')
    pg = await ctx.new_page(); cdp = await ctx.new_cdp_session(pg)
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', {'cacheDisabled': True})
    await cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 150, 'downloadThroughput': 1.6e6 / 8, 'uploadThroughput': 0.75e6 / 8})
    await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    bytes_ = [0]
    cdp.on('Network.loadingFinished', lambda e: bytes_.__setitem__(0, bytes_[0] + e['encodedDataLength']))
    await pg.goto(f'{U}/{pagina}?sala={sala}&broker={B}&nolock', wait_until='load')
    await pg.wait_for_function(esperar, timeout=60000, polling=100)
    t = await pg.evaluate('performance.now()')
    nav = await pg.evaluate("(()=>{const n=performance.getEntriesByType('navigation')[0];return {dcl:n.domContentLoadedEventEnd,load:n.loadEventEnd}})()")
    js = await pg.evaluate("performance.getEntriesByType('resource').filter(r=>r.initiatorType==='script').reduce((a,r)=>a+r.decodedBodySize,0)")
    await pg.wait_for_timeout(3000)
    await cdp.send('HeapProfiler.collectGarbage')
    heap = (await cdp.send('Runtime.getHeapUsage'))['usedSize']
    await ctx.close()
    return {'listo_ms': t, 'dcl_ms': nav['dcl'], 'load_ms': nav['load'], 'bytes_red': bytes_[0], 'js_bytes': js, 'heap': heap}

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        res = {}
        for nombre, pagina, esperar in [
            ('panel', 'control.html', "document.querySelector('#status.ok') !== null"),
            ('overlay', 'overlay.html', "document.querySelector('#bug') && getComputedStyle(document.querySelector('#bug')).display !== 'none' && window.__listoMedir !== false"),
        ]:
            xs = [await una(br, pagina, f'medir{i}', esperar) for i in range(3)]
            res[nombre] = {k: statistics.median(x[k] for x in xs) for k in xs[0]}
        await br.close()
    for n, r in res.items():
        print(f"{n:8s} listo {r['listo_ms']/1000:5.2f} s · DOMContentLoaded {r['dcl_ms']/1000:5.2f} s · load {r['load_ms']/1000:5.2f} s · red {r['bytes_red']/1024:6.0f} KB · JS {r['js_bytes']/1024:6.0f} KB · memoria JS {r['heap']/1048576:5.1f} MB")
    print(json.dumps(res))

asyncio.run(main())
