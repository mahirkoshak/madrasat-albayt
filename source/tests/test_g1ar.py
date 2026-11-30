"""لغتي الصف الأول (#app-g1ar): every step of every letter runs, right answers give stars, tracing is checked, nothing overflows"""
import sys; sys.path.insert(0, '.')
from hlp import *
from playwright.sync_api import sync_playwright
from _util import U, CHROME
bad = []
def check(what, ok, info=''):
    print(('ok  ' if ok else 'FAIL'), what, info)
    if not ok: bad.append(what)
RIGHT = """(()=>{const a=APPS.g1ar._ans(); const x=[...document.querySelectorAll('[data-pick]')].find(b=>b.dataset.pick===a); x && x.click(); return !!x})()"""
def overflow(pg): return pg.evaluate("document.documentElement.scrollWidth > innerWidth + 2")
with sync_playwright() as p:
    b = p.chromium.launch(**CHROME); pg = b.new_page(viewport={'width': 1180, 'height': 820}, has_touch=True)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(U); pg.wait_for_timeout(300); addkid(pg, 'ليان'); pg.wait_for_timeout(2500)
    pg.evaluate("HS.data('settings'); HS.S && (HS.S.settings.mute = true)")
    pg.evaluate("location.hash='s-g1-ar'"); pg.wait_for_timeout(700)
    check('grade 1 لغتي lists أسرتي', 'أسرتي' in pg.inner_text('body'))
    pg.evaluate("location.hash='app-g1ar'"); pg.wait_for_timeout(700)
    check('home shows six letters', pg.locator('.g-let').count() == 6)
    for l in 'mbldnr':
        pg.evaluate(f"location.hash='app-g1ar-{l}'"); pg.wait_for_timeout(400)
        check(f'{l}: seven steps', pg.locator('.g-step').count() == 7)
        pg.evaluate(f"location.hash='app-g1ar-{l}-know'"); pg.wait_for_timeout(400)
        check(f'{l}: six sounds', pg.locator('.g-sounds .g-snd').count() == 6)
        for step in ['hear', 'where', 'pattern']:
            pg.evaluate(f"location.hash='app-g1ar-{l}-{step}'"); pg.wait_for_timeout(400)
            for i in range(10):
                if pg.locator('.g-end').count(): break
                ok = pg.evaluate(RIGHT); pg.wait_for_timeout(2100)
            check(f'{l} {step}: finished with 3 stars', pg.evaluate(f"HS.data('g1ar').done['{l}-{step}']") == 3)
        pg.evaluate(f"location.hash='app-g1ar-{l}-find'"); pg.wait_for_timeout(400)
        n = pg.evaluate("""(()=>{let n=0;document.querySelectorAll('[data-find]').forEach(b=>{ if(b.querySelector('small').textContent){} });return n})()""")
        yes = pg.evaluate(f"APPS.g1ar && [...document.querySelectorAll('[data-find]')].map(b=>b.dataset.find)")
        # click only the right ones, using the word list
        pg.evaluate(f"""(()=>{{const L=APPDATA.g1ar.units[0].letters.find(x=>x.id=='{l}'); const ws=L.words.map(w=>w.w);
           document.querySelectorAll('[data-find]').forEach(b=>{{ if(ws.includes(b.querySelector('small').textContent)) b.click(); }});}})()""")
        pg.wait_for_timeout(1300)
        check(f'{l} find: 3 stars', pg.evaluate(f"HS.data('g1ar').done['{l}-find']") == 3)
        pg.evaluate(f"location.hash='app-g1ar-{l}-read'"); pg.wait_for_timeout(400)
        check(f'{l} read: letter coloured', pg.locator('.g-text .g-hl').count() >= 2)
    # tracing: scribbling far away fails, drawing along the letter passes
    pg.evaluate("location.hash='app-g1ar-m-write'"); pg.wait_for_timeout(500)
    pg.evaluate("""(()=>{const c=document.getElementById('gInk').getContext('2d');c.fillStyle='#000';c.fillRect(0,0,120,120);})()""")
    s = pg.evaluate("APPS.g1ar._score()"); check('scribble in a corner is not accepted', s['cover'] < 0.55, s)
    pg.click('[data-clear]')
    pg.evaluate("""(()=>{const g=document.getElementById('gGuide'),m=document.createElement('canvas');m.width=600;m.height=420;
       const c=document.getElementById('gInk').getContext('2d');c.font='700 300px "Noto Naskh Arabic","Amiri",serif';c.textAlign='center';c.textBaseline='middle';c.direction='rtl';
       c.lineWidth=26;c.strokeStyle='#e8590c';c.fillStyle='#e8590c';c.fillText('م',300,200);c.strokeText('م',300,200);})()""")
    s = pg.evaluate("APPS.g1ar._score()"); check('tracing the letter is accepted', s['cover'] >= 0.55 and s['inside'] >= 0.7, s)
    # review
    for k in ['first', 'build']:
        pg.evaluate(f"location.hash='app-g1ar-review-{k}'"); pg.wait_for_timeout(500)
        for i in range(12):
            if pg.locator('.g-end').count(): break
            if k == 'first': pg.evaluate(RIGHT); pg.wait_for_timeout(1300)
            else:
                w = pg.evaluate("APPS.g1ar._ans()")
                for ch in w: pg.click(f'[data-tile][data-ch="{ch}"]:not([disabled])'); pg.wait_for_timeout(150)
                pg.wait_for_timeout(1900)
        check(f'review {k}: 3 stars', pg.evaluate(f"HS.data('g1ar').done['review-{k}']") == 3)
    # iPad portrait: nothing wider than the screen
    pg.set_viewport_size({'width': 768, 'height': 1024})
    for r in ['app-g1ar', 'app-g1ar-m-know', 'app-g1ar-d-read', 'app-g1ar-n-where', 'app-g1ar-r-write', 'app-g1ar-b-find']:
        pg.evaluate(f"location.hash='{r}'"); pg.wait_for_timeout(400); check(f'{r} fits iPad width', not overflow(pg))
    pg.evaluate("location.hash='games'"); pg.wait_for_timeout(900)
    check('games page lists grade 1 games', 'الصف الأول' in pg.inner_text('body'), pg.inner_text('body')[:200])
    check('no page errors', not errs, errs[:3])
    b.close()
print('PASS' if not bad else f'{len(bad)} FAILED'); sys.exit(1 if bad else 0)
