"""عالم الألعاب (src/apps/play3d): every 3D game loads, its first right answer counts, and the zoo and the food-chain
valley play to the end. Serves dist/ over http (three.js and the models load as files)."""
import functools, http.server, pathlib, socketserver, threading
from playwright.sync_api import sync_playwright
DIST = pathlib.Path(__file__).resolve().parent.parent / 'dist'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(DIST))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
# one step of a driver that always picks the right answer; returns the game's progress
DRIVE = {
  'island': """(()=>{const E=APPS.play3d._E(); const I=E.I,P=I.hero.P.position; I.fast=4; let tx,tz;
     if(I.stones&&!I.judged){const s=I.stones[I.q.ok]; tx=s.x; tz=s.z;} else if(I.at>=I.n){tx=0;tz=-I.at*24-2;} else {tx=(I.bridges.at(-1)||{x:0}).x; tz=-I.at*24;}
     const dx=tx-P.x,dz=tz-P.z,l=Math.hypot(dx,dz); E.joy.x=l>0.3?dx/l:0; E.joy.y=l>0.3?dz/l:0; return E.right})()""",
  'robots': """(()=>{const E=APPS.play3d._E(),B=E.B; const b=document.querySelector('#p3Ans button[data-ans="'+(B.q?B.q.ok:-1)+'"]'); if(b) b.click();
     if(B.energy>=3){const f=B.pads.findIndex(p=>!p.tower); if(f>=0) E.g.tap({pad:f},E);} return E.right})()""",
  'kart': """(()=>{const E=APPS.play3d._E(),K=E.K; if(K.cur){const it=K.cur.items.find(o=>o.i===K.cur.q.ok); K.lane=Math.round(it.d/2.6);} return E.right})()""",
  'valley': """(()=>{const E=APPS.play3d._E(),V=E.V; if(V.items&&!V.busy){const j=V.items.findIndex(o=>o.i===V.at&&!o.placed); if(j>=0) E.g.tap({j},E);} return E.end?99:E.right})()""",
  'zoo': """(()=>{const E=APPS.play3d._E(),Z=E.Z; const i=Z.blocks.findIndex(b=>b.ok); if(i>=0&&!Z.busy) E.g.tap({i},E); return E.end?99:Z.n})()""",
}
GOAL = {'island': 1, 'robots': 2, 'kart': 1, 'valley': 99, 'zoo': 99}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1100, 'height': 700}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(f'http://127.0.0.1:{port}/index.html#app-play3d'); pg.wait_for_selector('.p3-game')
    assert pg.locator('.p3-game').count() == 6, 'the hub lists the runner and the five games'
    for g, goal in GOAL.items():
        pg.evaluate(f"location.hash='app-play3d-{g}'"); pg.wait_for_selector('.p3-start'); pg.click('.p3-start')
        pg.wait_for_function("APPS.play3d._E() && document.getElementById('p3Load').hidden", timeout=90000)
        got = 0
        for i in range(2500):
            got = pg.evaluate(DRIVE[g])
            if got >= goal: break
            pg.wait_for_timeout(120)
        assert got >= goal, (g, got)
        print('ok', g, got, flush=True)
        pg.evaluate("location.hash='app-play3d'"); pg.wait_for_selector('.p3-game')
    assert pg.evaluate("HS.data('runner').coins") > 0
    assert not errs, errs
    print('PASS'); b.close()
srv.shutdown()
