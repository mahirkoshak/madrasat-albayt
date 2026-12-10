"""سباق الأسئلة (3D runner): the menu, the question pool, a race that steers through the right gates to the
finish line, and buying a runner with the coins. Serves dist/ over http (the 3D files load as modules)."""
import functools, http.server, pathlib, socketserver, threading
from playwright.sync_api import sync_playwright
DIST = pathlib.Path(__file__).resolve().parent.parent / 'dist'
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(DIST)); H.log_message = lambda *a: None
srv = socketserver.TCPServer(('127.0.0.1', 0), H); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
STEER = "(()=>{const g=APPS.runner._state(); if(!g) return null; if(!g.end) g.speed=Math.max(g.speed,60); if(g.gate){const w=g.gate.parts.find(p=>p.kind==='gate'&&p.opt===g.gate.q.ok); if(w) g.lane=w.lane;} return {phase:g.phase,asked:g.asked,total:g.total,right:g.right,hearts:g.hearts,end:g.end}})()"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1100, 'height': 700}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(f'http://127.0.0.1:{port}/index.html#app-runner'); pg.wait_for_timeout(1200)
    # every year in the menu has enough gate questions, and each one has its right answer among the gates
    for y in pg.evaluate("APPS.runner._years().map(y=>y.id)"):
        qs = pg.evaluate(f"APPS.runner._pool({{year:'{y}',subject:'all'}})")
        assert len(qs) >= 10, (y, len(qs))
        assert all(0 <= q['ok'] < len(q['opts']) and len(set(q['opts'])) == len(q['opts']) for q in qs), y
    pg.click('.rn-start'); pg.wait_for_function("APPS.runner._state() && document.getElementById('rnLoad').hidden", timeout=60000)
    st = None
    for i in range(5000):
        st = pg.evaluate(STEER)
        if st and st['phase'] == 'ask':   # while a question is up, coins never favour one lane (they would point to a gate)
            rows = {}
            for lane, z in pg.evaluate("APPS.runner._coinLanes()"): rows.setdefault(round(z, 1), set()).add(lane)
            assert all(len(l) == 3 for l in rows.values()), rows
        if st is None or st['end']: break
        pg.wait_for_timeout(100)
    assert st and st['end'] and st['right'] == st['asked'] == st['total'] and st['hearts'] == 3, st
    pg.wait_for_selector('.rn-end', timeout=8000)
    coins = pg.evaluate("HS.data('runner').coins"); assert coins >= 60, coins
    pg.click('[data-go="menu"]'); pg.wait_for_selector('.rn-runners')
    pg.evaluate("HS.data('runner').coins = 200"); pg.click('[data-runner="shiba"]'); pg.click('[data-runner="fox"]')   # 200 coins: shiba (250) stays locked, fox (150) is bought
    assert 'shiba' not in pg.evaluate("HS.data('runner').own") and pg.evaluate("HS.data('runner').coins") == 50
    assert 'fox' in pg.evaluate("HS.data('runner').own") and pg.evaluate("HS.data('runner').pick") == 'fox'
    assert not errs, errs
    print('PASS', st, 'coins', coins); b.close()
srv.shutdown()
