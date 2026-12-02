"""Every unit, every page (home, each lesson, cards, games, tests) opens without a page error and shows its own content."""
import sys; sys.path.insert(0, '.')
from hlp import *
from playwright.sync_api import sync_playwright
from _util import U, CHROME
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(**CHROME); pg = b.new_page(viewport={'width': 1024, 'height': 768})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(U); pg.wait_for_timeout(300); addkid(pg, 'سعد'); pg.wait_for_timeout(2500)
    units = pg.evaluate("Object.keys(UNITS).map(k => [k, UNITS[k].lessons.map(l => l.id), UNITS[k].title])")
    for uid, lessons, title in units:
        for page in ['', *lessons, 'cards', 'play', 'test']:
            r = f'unit-{uid}' + (f'-{page}' if page else '')
            n = len(errs)
            pg.evaluate(f"location.hash='{r}'"); pg.wait_for_timeout(250)
            txt = pg.locator('#app-unit').inner_text()
            if len(errs) > n: bad.append((r, errs[-1][:120]))
            elif title not in txt: bad.append((r, 'wrong unit shown'))
    print('units', len(units)); [print('FAIL', *x) for x in bad]
    b.close()
print('PASS' if not bad else f'{len(bad)} FAILED'); sys.exit(1 if bad else 0)
