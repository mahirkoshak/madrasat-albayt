"""Place-value tables must read like the number they show: the biggest place on the left, the ones on the right.
On an Arabic (right-to-left) page a table is drawn from the right unless it says dir="ltr", which reverses the number
(this happened in g4math1 and g5math1). Every unit table that names places must carry dir="ltr", and a number cut
into periods with | must sit in a left-to-right span."""
import pathlib, re, sys
U = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'units'
PLACES = ('آحاد', 'الآحاد', 'عشرات', 'مئات', 'الألوف', 'الملايين', 'أجزاء العشرة')
bad = []
for f in sorted(U.glob('*.js')):
    s = f.read_text(encoding='utf-8')
    for t in re.findall(r'<table.*?</table>', s, re.S):
        if any(p in t for p in PLACES) and 'dir="ltr"' not in t.split('>')[0]: bad.append((f.name, 'table', t[:80]))
    for m in re.finditer(r'[٠-٩]{1,3}(?: \| [٠-٩]{3})+(?![٠-٩])', s):
        if 'dir="ltr"' not in s[max(0, m.start() - 60):m.start()]: bad.append((f.name, 'periods', m.group(0)))
print('problems:', bad or 'none'); sys.exit(1 if bad else 0)
