"""Kid wayfinding: the dock, the one-row header with its place switcher, the neighbours strip and the unit sections.
- the dock (home · my lessons · games · gifts) is on every menu page and hidden in a game
- the header shows Back and the page's name; tapping the name lists the other units of the subject, the subjects
  of the grade and the grades, and a tap there opens that page (moving between courses without going back)
- grade and subject pages start with a row of their neighbours
- a unit has four big sections; the lesson numbers and the word cards appear inside «الدروس»"""
import json
from hlp import *
from playwright.sync_api import sync_playwright
from _util import U, CHROME, OUT, FIX
st = json.loads(open(FIX / 'state.json').read()); st['profiles'][0]['grade'] = 'g4'
with sync_playwright() as p:
    b = p.chromium.launch(**CHROME)
    for w in (390, 1280):
        pg = b.new_page(viewport={'width': w, 'height': 860}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(U); pg.evaluate("s=>localStorage.setItem('hs-v2',s)", json.dumps(st, ensure_ascii=False)); pg.reload(); pg.wait_for_timeout(400)
        go = lambda r: (pg.evaluate(f"HS.nav.go('{r}')"), pg.wait_for_timeout(300))
        dock = lambda: pg.evaluate("(()=>{const d=document.getElementById('dock');return d&&!d.hidden?[...d.querySelectorAll('.dk')].map(a=>a.dataset.nav+(a.classList.contains('on')?'*':'')):null})()")
        go('home'); d = dock(); print(w, 'dock at home', d); assert d and d[0] == 'home*' and 'y-g4' in d and 'games' in d and 'shop' in d
        go('unit-g4math1-l1'); d = dock(); assert 'y-g4*' in d, d
        go('games'); assert 'games*' in dock()
        go('unit-g4math1-play-speed'); assert dock() is None, 'no dock in a game'
        go('unit-g4math1'); assert dock()
        # the header: Back + the place
        assert pg.locator('#appbar .gb-back').is_visible() and pg.locator('#appbar .gb-place').is_visible()
        # the place switcher: units of the subject, subjects of the grade, grades; a tap moves there
        pg.click('#appbar .gb-place'); pg.wait_for_timeout(250)
        units = pg.locator('#swSheet .sw-unit').count(); cur = pg.locator('#swSheet .sw-unit.cur').inner_text()
        print(w, 'switcher units', units, '| current:', cur.split('\n')[0]); assert units >= 6 and 'القيمة المنزلية' in cur
        assert pg.locator('#swSheet .sw-chip', has_text='العلوم').count() and pg.locator('#swSheet .sw-grades .sw-chip').count() >= 5
        if w == 390: pg.screenshot(path=OUT + '/way-switcher.png')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(150); assert not pg.locator('#swSheet').count(), 'Esc closes'
        pg.click('#appbar .gb-place'); pg.wait_for_timeout(200); pg.locator('#swSheet .sw-unit', has_text='الجمع والطرح').click(); pg.wait_for_timeout(300)
        assert pg.evaluate('location.hash') == '#unit-g4math2', pg.evaluate('location.hash')
        pg.click('#appbar .gb-place'); pg.wait_for_timeout(200); pg.locator('#swSheet .sw-chip', has_text='العلوم').click(); pg.wait_for_timeout(300)
        assert pg.evaluate('location.hash') == '#s-g4-sci'
        # neighbours strip on a subject page
        strip = pg.evaluate("[...document.querySelectorAll('.p-strip .p-sc')].map(b=>b.dataset.nav+(b.classList.contains('on')?'*':''))")
        print(w, 'subject strip', strip); assert 's-g4-sci*' in strip and 's-g4-math' in strip
        # unit sections
        go('unit-g4math1'); tabs = pg.evaluate("[...document.querySelectorAll('#uTabs .tab')].map(a=>a.textContent.trim())")
        print(w, 'unit sections', tabs); assert len(tabs) == 4
        assert pg.locator('#uLessons').is_hidden()
        pg.click('#uTabs .tab-learn'); pg.wait_for_timeout(300)
        assert pg.evaluate('location.hash') == '#unit-g4math1-l1' and pg.locator('#uLessons .u-ls').count() == 8   # 7 lessons + cards
        sec(pg, 'l3'); assert pg.evaluate('location.hash') == '#unit-g4math1-l3' and pg.locator('#uLessons .u-ls.on').inner_text().strip().endswith('٣')
        assert pg.locator('#uTabs .tab-learn.on').count() == 1
        # nothing hides behind the dock at the end of a page
        go('s-g4-math'); pg.evaluate('window.scrollTo(0,1e6)'); pg.wait_for_timeout(150)
        gap = pg.evaluate("(()=>{const c=[...document.querySelectorAll('#pView .p-card')].pop().getBoundingClientRect(),d=document.querySelector('#dock ul').getBoundingClientRect();return Math.round(d.top-c.bottom)})()")
        print(w, 'last card to dock gap', gap); assert gap >= 0
        assert not errs, errs
        pg.close()
print('wayfinding ok')
