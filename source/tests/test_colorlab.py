"""Colour lab (#app-colorlab): paint mixing gives the right colours, every activity runs, nothing overflows"""
import sys; sys.path.insert(0, '.')
from hlp import *
from playwright.sync_api import sync_playwright
from _util import U, CHROME
bad = []
def check(what, ok, info=''):
    print(('ok  ' if ok else 'FAIL'), what, info)
    if not ok: bad.append(what)
with sync_playwright() as p:
    b = p.chromium.launch(**CHROME); pg = b.new_page(viewport={'width': 1180, 'height': 740}, has_touch=True)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(U); pg.wait_for_timeout(300); addkid(pg, 'سارة'); pg.wait_for_timeout(2500)
    name = lambda rec: pg.evaluate(f"APPS.colorlab._name(APPS.colorlab._mix({rec})).c.ar")
    for rec, want in [("{y:1,b:1}", 'أخضر'), ("{r:1,y:1}", 'برتقالي'), ("{r:1,b:1}", 'بنفسجي'), ("{r:1,y:1,b:1}", 'بنّي'), ("{r:1,w:2}", 'وردي'),
                      ("{w:1,k:1}", 'رمادي'), ("{b:2,k:1}", 'كحلي'), ("{y:4,b:4}", 'أخضر'), ("{y:2,b:1}", 'أصفر مخضرّ')]:
        check(f'mix {rec} → {want}', name(rec) == want, name(rec))
    # free mixing discovers a colour into the notebook
    pg.evaluate("location.hash='app-colorlab-mix'"); pg.wait_for_timeout(600)
    pg.click('[data-add="y"]'); pg.wait_for_timeout(400); pg.click('[data-add="b"]'); pg.wait_for_timeout(700)
    check('mixing yellow and blue names green', 'أخضر' in pg.inner_text('#cName'), pg.inner_text('#cName'))
    check('green is in the notebook', pg.evaluate("!!HS.data('colorlab').found.green"))
    pg.click('[data-act="undo"]'); pg.wait_for_timeout(400)
    check('undo leaves yellow', 'أصفر' in pg.inner_text('#cName'))
    # predict: a whole stage, always picking the right answer
    pg.evaluate("location.hash='app-colorlab-predict-1'"); pg.wait_for_timeout(600)
    for i in range(3):
        pg.evaluate("""(()=>{const t=document.querySelector('.c-eq');})()""")
        ok = pg.evaluate("""(()=>{const q=[...document.querySelectorAll('.c-opt')];for(const b of q){b.click(); if(document.querySelector('[data-act=pnext]')) return true;} return false})()""")
        pg.wait_for_timeout(500); pg.click('[data-act=pnext]'); pg.wait_for_timeout(500)
    check('predict stage ends with stars', pg.locator('.c-end').count() == 1)
    # match: orange from red + yellow
    pg.evaluate("location.hash='app-colorlab-match-orange'"); pg.wait_for_timeout(600)
    pg.click('[data-add="r"]'); pg.wait_for_timeout(400); pg.click('[data-add="y"]'); pg.wait_for_timeout(800)
    check('matching orange is recognised', 'تطابق' in pg.inner_text('#cFb'))
    check('three stars for two drops', pg.evaluate("HS.data('colorlab').match.orange") == 3)
    # wheel: complementary mode shows the opposite colour
    pg.evaluate("location.hash='app-colorlab-wheel'"); pg.wait_for_timeout(600)
    pg.click('[data-wmode="complement"]'); pg.wait_for_timeout(300); pg.locator('[data-seg="red"]').click(); pg.wait_for_timeout(300)
    check('red is opposite green', 'أخضر' in pg.inner_text('#cWInfo'), pg.inner_text('#cWInfo')[:80])
    # light: drag red onto green → yellow
    pg.evaluate("location.hash='app-colorlab-light'"); pg.wait_for_timeout(600)
    st = pg.locator('#cStage').bounding_box(); r = pg.locator('[data-beam="r"]').bounding_box()
    pg.mouse.move(r['x'] + r['width'] / 2, r['y'] + r['height'] / 2); pg.mouse.down()
    pg.mouse.move(st['x'] + st['width'] * .6, st['y'] + st['height'] * .3, steps=8); pg.mouse.up(); pg.wait_for_timeout(500)
    check('red and green light make yellow', pg.evaluate("!!HS.data('colorlab').light.Y"))
    for r in ['app-colorlab', 'app-colorlab-mix', 'app-colorlab-predict-2', 'app-colorlab-match-navy', 'app-colorlab-wheel', 'app-colorlab-light', 'app-colorlab-book']:
        for w, h in [(1180, 740), (820, 1100), (390, 800)]:
            pg.set_viewport_size({'width': w, 'height': h}); pg.evaluate(f"location.hash='{r}'"); pg.wait_for_timeout(350)
            if pg.evaluate('document.documentElement.scrollWidth') > w + 1: check(f'no sideways scroll {r} {w}', False)
            if w > 800 and 'book' not in r and r != 'app-colorlab' and 'match' not in r:
                H = pg.evaluate("document.documentElement.scrollHeight")
                check(f'fits {r} {w}x{h}', H <= h + 60, H)
    check('no page errors', not errs, errs[:2])
    b.close()
sys.exit(1 if bad else 0)
