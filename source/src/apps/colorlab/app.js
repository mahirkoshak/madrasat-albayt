/* ============================================================
   مختبر الألوان (Colour lab): mixing paint and mixing light, by experiment.
   Pages (each is a route): home · mix (free mixing) · predict / predict-<n> (guess, then mix) · match / match-<id>
   (make this colour) · wheel (the colour wheel) · light (mixing coloured light) · book (my colours notebook)
   Learning design (research):
   - hands-on experimenting first: children learn mixing by doing it, and younger ones simply enjoy mixing; start with
     two primaries, then let more of one colour show how the mix shifts (NSTA, NAEYC, Hirshhorn mini art lessons)
   - predict → observe → explain: say what will happen, mix, then the reason in one line (the classic colour-mixing lesson)
   - the vocabulary of the art lessons: primary, secondary and tertiary colours, tints (with white) and shades (with black),
     complementary colours opposite on the wheel, warm and cool
   - light is different: red + green light = yellow, all three = white (additive), while paint gets darker as colours
     are added (subtractive); shown side by side because the two are often confused
   - visible progress: a notebook of discovered colours with their recipes
   Paint mixing: ordinary RGB averaging turns blue + yellow into grey, unlike real paint. Hues are mixed in the RYB colour
   cube (Gossett & Chen 2004, "Paint inspired color mixing and compositing"), then white and black are mixed in OKLab,
   so tints and shades look right and every mix is the same on every device.
   ============================================================ */
const D0 = APPDATA.colorlab;
const $ = id => document.getElementById(id);
const esc = HS.esc;
const M = () => $('cMain');
const NS = 'colorlab';
const ar = n => HS.toAr(n);
const R = sub => 'app-colorlab' + (sub ? '-' + sub : '');
const D = () => { const d = HS.data(NS); d.found = d.found || {}; d.match = d.match || {}; d.pred = d.pred || {}; d.light = d.light || {}; return d; };

/* ---------- colour maths ---------- */
const PC = { r: [228, 32, 44], y: [255, 214, 0], b: [20, 82, 196], w: [255, 255, 255], k: [34, 34, 38] };
const CUBE = { '100': PC.r, '010': PC.y, '001': PC.b, '110': [255, 132, 0], '011': [34, 156, 62], '101': [122, 42, 150], '111': [104, 64, 38], '000': [255, 255, 255] };
const s3 = t => t * t * (3 - 2 * t);
function rybMix(r, y, b) {
  r = s3(r); y = s3(y); b = s3(b);
  const out = [0, 0, 0];
  for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) {
    const w = (i ? r : 1 - r) * (j ? y : 1 - y) * (k ? b : 1 - b); if (!w) continue;
    const c = CUBE['' + i + j + k]; for (let n = 0; n < 3; n++) out[n] += w * c[n];
  }
  return out;
}
const toLin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const toS = l => Math.round(255 * Math.min(1, Math.max(0, l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055)));
function lab(rgb) {
  const [r, g, b] = rgb.map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
function rgbOf(L) {
  const l = (L[0] + 0.3963377774 * L[1] + 0.2158037573 * L[2]) ** 3, m = (L[0] - 0.1055613458 * L[1] - 0.0638541728 * L[2]) ** 3, s = (L[0] - 0.0894841775 * L[1] - 1.2914855480 * L[2]) ** 3;
  return [toS(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), toS(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), toS(-0.0041960863 * l - 0.7034186147 * m + 1.7076926715 * s)];
}
/** the colour of a mix: rec = { r, y, b, w, k } in drops */
function mix(rec) {
  const r = rec.r || 0, y = rec.y || 0, b = rec.b || 0, w = rec.w || 0, k = rec.k || 0, c = r + y + b;
  const parts = [];
  if (c) { const m = Math.max(r, y, b); parts.push([lab(rybMix(r / m, y / m, b / m)), c]); }
  if (w) parts.push([lab(PC.w), w * 0.9]);
  if (k) parts.push([lab(PC.k), k * 1.6]);   // black is strong: a little darkens a lot
  if (!parts.length) return null;
  const tot = parts.reduce((a, p) => a + p[1], 0), L = [0, 0, 0];
  parts.forEach(([v, n]) => { for (let i = 0; i < 3; i++) L[i] += v[i] * n / tot; });
  return rgbOf(L);
}
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const dist = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const COL = D0.C.map(c => ({ ...c, rgb: mix(c.rec) }));
const CO = Object.fromEntries(COL.map(c => [c.id, c]));
const PN = Object.fromEntries(D0.PAINTS.map(p => [p.id, p]));
/** the nearest named colour; lightness counts less than hue, so a darker grey is still «رمادي» and not a dull blue */
const distN = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot((p[0] - q[0]) * 0.6, (p[1] - q[1]) * 1.3, (p[2] - q[2]) * 1.3); };
function nameOf(rgb) { let best = null, bd = 9; COL.forEach(c => { const d = distN(rgb, c.rgb); if (d < bd) { bd = d; best = c; } }); return { c: best, d: bd }; }
const recOf = drops => drops.reduce((a, p) => (a[p] = (a[p] || 0) + 1, a), {});

/* ---------- small pieces ---------- */
const say = t => HS.speak([[t, 'ar']]);
const spk = t => `<button type="button" class="c-spk" data-say="${esc(t)}" aria-label="استمع">🔊</button>`;
const sw = (rgb, cls = '') => `<span class="c-sw ${cls}" style="--c:${rgb ? hex(rgb) : 'transparent'}"></span>`;
/** a recipe: one drop per paint with its count (×٣), not the drop repeated */
const dots = rec => Object.entries(rec).map(([p, n]) => `<span class="c-drop" title="${PN[p].ar}"><i class="c-dot" style="--c:${hex(PC[p])}"></i>${n > 1 ? `<b>×${ar(n)}</b>` : ''}</span>`).join('<span class="c-plus">+</span>');
const recText = rec => Object.entries(rec).map(([p, n]) => (n === 1 ? 'قطرة ' : n === 2 ? 'قطرتان ' : ar(n) + ' قطرات ') + PN[p].ar).join(' + ');
const art = (id, em, cls = '') => HS.hasArt(id) ? HS.art(id, { small: true, fb: em, cls: 'hs-pic ' + cls }) : `<span class="c-em ${cls}">${em}</span>`;
const pots = (only) => `<div class="c-pots" role="group" aria-label="ألوان الرسم">${D0.PAINTS.filter(p => !only || only.includes(p.id)).map(p =>
  `<button type="button" class="c-pot" data-add="${p.id}" aria-label="قطرة ${p.ar}"><span class="c-blob" style="--c:${hex(PC[p.id])}"></span><b>${p.ar}</b><span class="c-n" data-n="${p.id}"></span></button>`).join('')}</div>`;
const bowl = (id = 'cBowl', empty = 'الوعاء فارغ') => `<div class="c-bowl" id="${id}"><div class="c-paint"></div><span class="c-empty">${empty}</span></div>`;
function paintBowl(el, rgb, from) {
  if (!el) return;
  el.classList.toggle('full', !!rgb);
  const p = el.querySelector('.c-paint');
  p.style.setProperty('--c', rgb ? hex(rgb) : 'transparent');
  if (from && rgb) { p.style.setProperty('--from', hex(from)); el.classList.remove('stir'); void el.offsetWidth; el.classList.add('stir'); }
}
/** a drop flies from the pot to the bowl */
function dropFly(btn, to, rgb) {
  if (!btn || !to || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = btn.querySelector('.c-blob').getBoundingClientRect(), b = to.getBoundingClientRect();
  const d = document.createElement('i'); d.setAttribute('aria-hidden', 'true');
  d.style.cssText = `position:fixed;z-index:60;width:24px;height:24px;border-radius:50% 50% 50% 0;transform-origin:center;pointer-events:none;box-shadow:inset -3px -3px 0 rgba(0,0,0,.15);background:${hex(rgb)}`;
  d.style.left = (a.left + a.width / 2 - 12) + 'px'; d.style.top = (a.top + a.height / 2 - 12) + 'px';
  document.body.appendChild(d);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height * 0.45 - (a.top + a.height / 2);
  d.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${dx / 2}px,${dy - 60}px) scale(1.1)`, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(.5)` }],
    { duration: 420, easing: 'cubic-bezier(.4,0,.6,1)' }).onfinish = () => d.remove();
}
function discover(c) {
  const d = D(); if (d.found[c.id]) return false;
  d.found[c.id] = Date.now(); HS.addStars(1); HS.save(); HS.fx('win');
  return true;
}
const foundN = () => Object.keys(D().found).length;

/* ---------- home ---------- */
const ACTS = [
  { id: 'mix', em: '🎨', art: 'dict-paint', t: 'نخلط بحرّية', s: 'قطرة من هنا وقطرة من هناك: ماذا يصير؟' },
  { id: 'predict', em: '🤔', art: 'dict-mix', t: 'توقّع ثم اخلط', s: 'نخمّن اللون أولًا، ثم نخلط ونرى' },
  { id: 'match', em: '🎯', art: 'goal-flag', t: 'طابق اللون', s: 'نصنع لونًا مثل اللون المطلوب' },
  { id: 'wheel', em: '🌈', art: 'dict-rainbow', t: 'عجلة الألوان', s: 'الأساسية والثانوية والمتقابلة والدافئة' },
  { id: 'light', em: '💡', art: 'dict-lamp', t: 'ألوان الضوء', s: 'الضوء يُخلط بطريقة أخرى!' }];
function home() {
  const n = foundN(), N = COL.length;
  M().innerHTML = `<section class="c-hero">${art('dict-artist', '👩‍🎨', 'c-hero-art')}<div><h1>مختبر الألوان</h1><p>${esc(D0.SAY.intro)} ${spk(D0.SAY.intro)}</p>
      <button type="button" class="c-prog" data-go="book"><span class="c-bar"><i style="width:${Math.round(100 * n / N)}%"></i></span><b>دفتر ألواني: ${ar(n)} من ${ar(N)} لونًا</b></button></div></section>
    <div class="c-acts">${ACTS.map(a => `<button type="button" class="c-act" data-go="${a.id}">${art(a.art, a.em, 'c-act-art')}<b>${a.t}</b><small>${a.s}</small></button>`).join('')}</div>
    <h2 class="c-h2">الألوان الأساسية ${spk(D0.SAY.primary)}</h2>
    <p class="c-note">${esc(D0.SAY.primary)}</p>
    <div class="c-prim">${['red', 'yellow', 'blue'].map(id => `<span>${sw(CO[id].rgb, 'big')}<b>${CO[id].ar}</b></span>`).join('')}</div>`;
}

/* ---------- free mixing ---------- */
let drops = [];
function mixPage() {
  drops = [];
  M().innerHTML = `<h1 class="c-h1">نخلط بحرّية ${spk(D0.SAY.mix)}</h1>
    <div class="c-lab">
      <div class="c-side">${bowl()}<div class="c-name" id="cName" aria-live="polite"></div>
        <div class="c-tools"><button type="button" class="c-btn ghost" data-act="undo">↩️ تراجع</button><button type="button" class="c-btn ghost" data-act="clear">🧽 أفرغ الوعاء</button></div></div>
      <div class="c-side">${pots()}<div class="c-rec" id="cRec"></div>
        <button type="button" class="c-book-link" data-go="book">📒 دفتر ألواني: <b id="cFound">${ar(foundN())}</b> من ${ar(COL.length)}</button></div>
    </div>`;
  mixShow();
}
function mixShow(prev) {
  const rec = recOf(drops), rgb = mix(rec);
  paintBowl($('cBowl'), rgb, prev);
  D0.PAINTS.forEach(p => { const e = ROOT.querySelector(`[data-n="${p.id}"]`); if (e) e.textContent = rec[p.id] ? ar(rec[p.id]) : ''; });
  $('cRec').innerHTML = drops.length ? dots(rec) : '';
  const nm = $('cName');
  if (!rgb) { nm.innerHTML = `<span class="c-muted">نضيف قطرة من أحد الألوان</span>`; return; }
  const { c, d } = nameOf(rgb);
  if (d < 0.03) {
    const isNew = discover(c);
    nm.innerHTML = `<b>${c.ar}</b> <small>${D0.KIND[c.kind]}</small> ${spk(c.ar + '. ' + c.why)}${isNew ? `<span class="c-new">✨ لون جديد في دفترك!</span>` : ''}`;
    if (isNew) { say(D0.SAY.found + ' ' + c.ar); $('cFound').textContent = ar(foundN()); } else say(c.ar);
  } else nm.innerHTML = d < 0.09 ? `قريب من <b>${c.ar}</b>` : `لون جديد من صنعنا!`;
}

/* ---------- predict, then mix ---------- */
let G = null;
function predictHome() {
  const P = D().pred;
  M().innerHTML = `<h1 class="c-h1">توقّع ثم اخلط ${spk(D0.SAY.predict)}</h1><p class="c-note">نرى لونين، نتوقّع ماذا يصنعان، ثم نخلطهما ونرى هل أصبنا.</p>
    <div class="c-stages">${D0.PREDICT.map((s, i) => `<button type="button" class="c-stage" data-go="predict-${i + 1}"><span class="c-stage-n">${ar(i + 1)}</span>
      <b>${s.name}</b><span class="c-stars" aria-label="${ar(P[i] || 0)} من ٣ نجوم">${'★'.repeat(P[i] || 0)}<u>${'★'.repeat(3 - (P[i] || 0))}</u></span>
      <span class="c-stage-ex">${s.q.slice(0, 2).map(q => `<span>${dots(recOf(q))}</span>`).join('')}</span></button>`).join('')}</div>`;
}
function predictStart(n) {
  const st = D0.PREDICT[n - 1]; if (!st) return predictHome();
  G = { n, qs: HS.shuffle(st.q.slice()), i: 0, ok: 0 };
  predictQ();
}
function predictQ() {
  const q = G.qs[G.i], rec = recOf(q), rgb = mix(rec), ans = nameOf(rgb).c;
  // two wrong answers: one of the same kind (another secondary colour…), one of a different kind
  const near = COL.filter(c => c.id !== ans.id && dist(c.rgb, ans.rgb) > 0.12);
  const same = HS.shuffle(near.filter(c => c.kind === ans.kind)), other = HS.shuffle(near.filter(c => c.kind !== ans.kind));
  const opts = HS.shuffle([ans, same[0] || other[1], other[0]]);
  G.q = { rec, rgb, ans, first: true };
  M().innerHTML = `<div class="c-card"><div class="c-top"><span>${ar(G.i + 1)} / ${ar(G.qs.length)}</span><b>${D0.PREDICT[G.n - 1].name}</b></div>
    <h2 class="c-q">ماذا سيصير اللون إذا خلطنا: ${spk(D0.SAY.predict + ' ' + recText(rec))}</h2>
    <div class="c-eq">${Object.entries(rec).map(([p, k]) => `<span class="c-in">${sw(PC[p], 'mid')}<b>${k > 1 ? (k === 2 ? 'قطرتان' : ar(k)) + ' ' : ''}${PN[p].ar}</b></span>`).join('<span class="c-op">+</span>')}<span class="c-op">=</span>${bowl('cPB', '<b class="c-qm">؟</b>')}</div>
    <div class="c-opts" role="group" aria-label="الاختيارات">${opts.map(c => `<button type="button" class="c-opt" data-pick="${c.id}">${sw(c.rgb, 'mid')}<b>${c.ar}</b></button>`).join('')}</div>
    <div id="cFb" aria-live="polite"></div></div>`;
}
function predictPick(id, btn) {
  const q = G.q, good = id === q.ans.id;
  btn.classList.add(good ? 'ok' : 'no'); btn.disabled = true;
  if (!good) { HS.fx('no'); if (q.first) { q.first = false; } $('cFb').innerHTML = `<p class="c-fb no">ليس هذا. نجرّب مرة أخرى!</p>`; return; }
  if (q.first) { G.ok++; HS.addStars(1); }
  HS.fx('ok'); ROOT.querySelectorAll('.c-opt').forEach(b => b.disabled = true);
  const first = Object.keys(q.rec)[0];
  paintBowl($('cPB'), PC[first]); setTimeout(() => paintBowl($('cPB'), q.rgb, PC[first]), 250);
  discover(q.ans);
  const last = G.i + 1 >= G.qs.length;
  $('cFb').innerHTML = `<div class="c-fb ok"><b>${HS.one(['أحسنت!', 'رائع!', 'ممتاز!'])}</b> ${esc(q.ans.why)} ${spk(q.ans.why)}
    <div class="c-row"><button type="button" class="c-btn" data-act="pnext">${last ? 'النتيجة' : 'التالي'} ⬅️</button></div></div>`;
  say(q.ans.ar + '. ' + q.ans.why);
}
function predictEnd() {
  const n = G.qs.length, st = G.ok === n ? 3 : G.ok >= n - 1 ? 2 : 1, P = D().pred;
  if (st > (P[G.n - 1] || 0)) { P[G.n - 1] = st; HS.save(); }
  HS.markPractice(); HS.fx('win'); if (st === 3 && HS.party) HS.party();
  const next = G.n < D0.PREDICT.length ? G.n + 1 : 0;
  M().innerHTML = `<div class="c-card c-end">${HS.kidCheer()}<h2>${st === 3 ? 'كل التوقّعات صحيحة!' : 'أحسنت!'}</h2>
    <p class="c-big-stars">${'★'.repeat(st)}<u>${'★'.repeat(3 - st)}</u></p><p>${ar(G.ok)} من ${ar(n)} من أوّل محاولة</p>
    <div class="c-row"><button type="button" class="c-btn ghost" data-go="predict-${G.n}">🔁 مرة أخرى</button>
    ${next ? `<button type="button" class="c-btn" data-go="predict-${next}">المرحلة التالية ⬅️</button>` : `<button type="button" class="c-btn" data-go="match">نطابق الألوان ⬅️</button>`}</div></div>`;
}

/* ---------- match the colour ---------- */
function matchHome() {
  const S = D().match, nextId = D0.MATCH.find(id => !S[id]) || D0.MATCH[0];
  M().innerHTML = `<h1 class="c-h1">طابق اللون ${spk(D0.SAY.match)}</h1><p class="c-note">${esc(D0.SAY.match)} كلما قلّت القطرات زادت النجوم.</p>
    <button type="button" class="c-btn" data-go="match-${nextId}">ابدأ: ${CO[nextId].ar} ⬅️</button>
    <div class="c-targets">${D0.MATCH.map(id => { const c = CO[id], s = S[id] || 0; return `<button type="button" class="c-target${s ? ' done' : ''}" data-go="match-${id}">${sw(c.rgb, 'mid')}<b>${c.ar}</b>
      <span class="c-stars">${'★'.repeat(s)}<u>${'★'.repeat(3 - s)}</u></span></button>`; }).join('')}</div>`;
}
function matchStart(id) {
  const c = CO[id]; if (!c) return matchHome();
  G = { t: c, hint: false, done: false }; drops = [];
  const need = Object.values(c.rec).reduce((a, n) => a + n, 0);
  M().innerHTML = `<div class="c-card"><div class="c-top"><span>${ar(D0.MATCH.indexOf(id) + 1)} / ${ar(D0.MATCH.length)}</span><b>طابق اللون</b></div>
    <div class="c-lab">
      <div class="c-side c-pair"><div class="c-tgt"><span class="c-lbl">المطلوب</span>${sw(c.rgb, 'huge')}<b>${c.ar} ${spk(c.ar)}</b></div>
        <div class="c-tgt"><span class="c-lbl">وعاؤنا</span>${bowl()}</div></div>
      <div class="c-side"><div class="c-meter" id="cMeter" aria-live="polite"><span class="c-bar"><i></i></span><b></b></div>
        ${pots()}<div class="c-rec" id="cRec"></div>
        <div class="c-tools"><button type="button" class="c-btn ghost" data-act="undo">↩️ تراجع</button><button type="button" class="c-btn ghost" data-act="clear">🧽 أفرغ</button>
          <button type="button" class="c-btn ghost" data-act="hint">💡 تلميح</button></div>
        <div id="cHint"></div><div id="cFb" aria-live="polite"></div></div></div></div>`;
  G.need = need; matchShow();
}
function matchShow(prev) {
  const rec = recOf(drops), rgb = mix(rec);
  paintBowl($('cBowl'), rgb, prev);
  D0.PAINTS.forEach(p => { const e = ROOT.querySelector(`[data-n="${p.id}"]`); if (e) e.textContent = rec[p.id] ? ar(rec[p.id]) : ''; });
  $('cRec').innerHTML = drops.length ? dots(rec) : '';
  const m = $('cMeter'), d = rgb ? dist(rgb, G.t.rgb) : 1, pc = rgb ? Math.max(0, Math.round(100 - d * 260)) : 0;
  m.querySelector('i').style.width = pc + '%'; m.className = 'c-meter' + (pc >= 90 ? ' hot' : pc >= 70 ? ' warm' : '');
  m.querySelector('b').textContent = !rgb ? 'نبدأ بقطرة' : d < 0.025 ? 'تطابقا!' : pc >= 80 ? 'قريب جدًّا!' : pc >= 60 ? 'نقترب…' : 'ما زال بعيدًا';
  if (rgb && d < 0.025 && !G.done) matchDone();
}
function matchDone() {
  G.done = true;
  const n = drops.length, st = G.hint ? 1 : n <= G.need + 1 ? 3 : n <= G.need + 4 ? 2 : 1, S = D().match, id = G.t.id;
  if (st > (S[id] || 0)) S[id] = st;
  discover(G.t); HS.addStars(st); HS.markPractice(); HS.save(); HS.fx('win'); if (st === 3 && HS.party) HS.party();
  const next = D0.MATCH[D0.MATCH.indexOf(id) + 1];
  ROOT.querySelectorAll('.c-pot,[data-act]').forEach(b => b.disabled = true);
  $('cFb').innerHTML = `<div class="c-fb ok"><b>${D0.SAY.done}</b> <span class="c-stars big">${'★'.repeat(st)}<u>${'★'.repeat(3 - st)}</u></span>
    <p>${esc(G.t.why)} ${spk(G.t.why)}</p><p class="c-muted">الوصفة: ${dots(G.t.rec)}</p>
    <div class="c-row"><button type="button" class="c-btn ghost" data-go="match-${id}">🔁 مرة أخرى</button>
    ${next ? `<button type="button" class="c-btn" data-go="match-${next}">التالي: ${CO[next].ar} ⬅️</button>` : `<button type="button" class="c-btn" data-go="match">كل الألوان ⬅️</button>`}</div></div>`;
  say(D0.SAY.done + ' ' + G.t.why);
}

/* ---------- the colour wheel ---------- */
const WHEEL = ['yellow', 'yellow-orange', 'orange', 'red-orange', 'red', 'red-violet', 'purple', 'blue-violet', 'blue', 'blue-green', 'green', 'yellow-green'];
const WARM = ['yellow', 'yellow-orange', 'orange', 'red-orange', 'red', 'red-violet'];
let wheelSel = 'red', wheelMode = 'all';
function wheelPage() {
  const segs = WHEEL.map((id, i) => {
    const a0 = (i - 0.5) * 30 - 90, a1 = a0 + 30, rad = a => a * Math.PI / 180, R1 = 150, R0 = 62;
    const p = (r, a) => `${(160 + r * Math.cos(rad(a))).toFixed(1)},${(160 + r * Math.sin(rad(a))).toFixed(1)}`;
    const c = CO[id], lx = 160 + 106 * Math.cos(rad(a0 + 15)), ly = 160 + 106 * Math.sin(rad(a0 + 15));
    return `<g class="c-seg k-${c.kind}${WARM.includes(id) ? ' warm' : ' cool'}" data-seg="${id}" tabindex="0" role="button" aria-label="${c.ar}">
      <path d="M${p(R0, a0)} L${p(R1, a0)} A${R1},${R1} 0 0 1 ${p(R1, a1)} L${p(R0, a1)} A${R0},${R0} 0 0 0 ${p(R0, a0)}Z" fill="${hex(c.rgb)}"/>
      ${c.kind === 'primary' ? `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="7" fill="#fff" stroke="#0003"/>` : c.kind === 'secondary' ? `<rect x="${(lx - 6).toFixed(1)}" y="${(ly - 6).toFixed(1)}" width="12" height="12" rx="2" fill="#fff" stroke="#0003"/>` : ''}</g>`;
  }).join('');
  M().innerHTML = `<h1 class="c-h1">عجلة الألوان ${spk(D0.SAY.wheel)}</h1>
    <div class="c-chips" role="group" aria-label="ماذا نُظهر؟">${[['all', 'الكل'], ['primary', 'الأساسية ●'], ['secondary', 'الثانوية ■'], ['tertiary', 'الثلاثية'], ['complement', 'المتقابلة'], ['warm', 'الدافئة'], ['cool', 'الباردة']]
      .map(([k, t]) => `<button type="button" class="c-chip${wheelMode === k ? ' on' : ''}" data-wmode="${k}" aria-pressed="${wheelMode === k}">${t}</button>`).join('')}</div>
    <div class="c-wheel-wrap"><svg class="c-wheel m-${wheelMode}" viewBox="0 0 320 320" role="group" aria-label="عجلة الألوان">${segs}<g id="cWLine"></g></svg>
      <div class="c-winfo" id="cWInfo" aria-live="polite"></div></div>`;
  wheelInfo();
}
function wheelInfo() {
  const c = CO[wheelSel], i = WHEEL.indexOf(wheelSel), op = CO[WHEEL[(i + 6) % 12]];
  ROOT.querySelectorAll('.c-seg').forEach(g => { g.classList.toggle('sel', g.dataset.seg === wheelSel); g.classList.toggle('opp', wheelMode === 'complement' && g.dataset.seg === op.id); });
  const ang = a => ((a * 30 - 90) * Math.PI / 180), P = a => [160 + 106 * Math.cos(ang(a)), 160 + 106 * Math.sin(ang(a))];
  const [x1, y1] = P(i), [x2, y2] = P(i + 6);
  $('cWLine').innerHTML = wheelMode === 'complement' ? `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="5" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#333" stroke-width="2" stroke-dasharray="5 5"/>` : '';
  const mixed = mix(Object.entries(c.rec).concat(Object.entries(op.rec)).reduce((a, [p, n]) => (a[p] = (a[p] || 0) + n, a), {}));
  const modeLine = { primary: D0.SAY.primary, secondary: D0.SAY.secondary, tertiary: D0.SAY.tertiary, complement: D0.SAY.complement, warm: D0.SAY.warm, cool: D0.SAY.cool }[wheelMode];
  $('cWInfo').innerHTML = `<div class="c-wsel">${sw(c.rgb, 'big')}<div><b>${c.ar}</b> ${spk(c.ar + '. ' + c.why)}<small>${D0.KIND[c.kind]} · ${WARM.includes(c.id) ? 'دافئ' : 'بارد'}</small>
      ${c.kind !== 'primary' ? `<span class="c-recline">${dots(c.rec)}</span>` : ''}</div></div>
    ${wheelMode === 'complement' ? `<div class="c-comp">${sw(c.rgb, 'mid')}<span class="c-op">+</span>${sw(op.rgb, 'mid')}<span class="c-op">=</span>${sw(mixed, 'mid')}
      <p>يقابله <b>${op.ar}</b>. نتيجة خلطهما: <b>${nameOf(mixed).d < 0.12 ? nameOf(mixed).c.ar : 'بنّي'}</b>.</p></div>` : ''}
    ${modeLine ? `<p class="c-note">${esc(modeLine)} ${spk(modeLine)}</p>` : '<p class="c-note">نلمس أيّ لون في العجلة لنعرف اسمه ومن أين جاء.</p>'}`;
}

/* ---------- light ---------- */
const LIGHTS = [{ id: 'r', ar: 'أحمر', c: '#ff0000' }, { id: 'g', ar: 'أخضر', c: '#00ff00' }, { id: 'b', ar: 'أزرق', c: '#0000ff' }];
let LS = null;
function lightPage() {
  LS = LS || { on: { r: true, g: true, b: true }, pos: { r: [24, 28], g: [76, 28], b: [50, 76] } };   // apart at first: the child moves them together
  const L = D().light;
  M().innerHTML = `<h1 class="c-h1">ألوان الضوء ${spk(D0.SAY.light)}</h1>
    <div class="c-lab"><div class="c-side"><div class="c-lstage" id="cStage">${LIGHTS.map(l => `<div class="c-beam" data-beam="${l.id}" style="--c:${l.c}" role="img" aria-label="ضوء ${l.ar}"></div>`).join('')}</div>
      <div class="c-switches">${LIGHTS.map(l => `<button type="button" class="c-switch" data-light="${l.id}" style="--c:${l.c}" aria-pressed="${LS.on[l.id]}"><span class="c-led"></span>${l.ar}</button>`).join('')}</div></div>
    <div class="c-side"><p class="c-note">${esc(D0.SAY.light)}</p><h2 class="c-h2">نصنع بالضوء:</h2>
      <div class="c-goals">${D0.LIGHT.map(g => `<div class="c-goal${L[g.id] ? ' done' : ''}" data-goal="${g.id}"><span class="c-gsw" style="--c:${{ Y: '#ffff00', C: '#00ffff', M: '#ff00ff', W: '#ffffff' }[g.id]}"></span><b>${g.ar}</b><span class="c-chk">${L[g.id] ? '✅' : ''}</span></div>`).join('')}</div>
      <div id="cLFb" aria-live="polite"></div>
      <div class="c-pixels"><div class="c-px" aria-hidden="true">${'<i></i><i></i><i></i>'.repeat(12)}</div><p>${esc(D0.SAY.screen)} ${spk(D0.SAY.screen)}</p></div></div></div>`;
  lightDraw();
}
function lightDraw() {
  LIGHTS.forEach(l => { const e = ROOT.querySelector(`[data-beam="${l.id}"]`); e.style.left = LS.pos[l.id][0] + '%'; e.style.top = LS.pos[l.id][1] + '%'; e.classList.toggle('off', !LS.on[l.id]); });
  ROOT.querySelectorAll('[data-light]').forEach(b => b.setAttribute('aria-pressed', LS.on[b.dataset.light]));
  // which mixes can be seen: sample the stage for points lit by exactly these lights
  const seen = new Set(), rr = 22;   // beam radius in % of the stage width (stage is square)
  for (let x = 2; x < 100; x += 3) for (let y = 2; y < 100; y += 3) {
    const k = LIGHTS.filter(l => LS.on[l.id] && Math.hypot(x - LS.pos[l.id][0], y - LS.pos[l.id][1]) < rr).map(l => l.id).join('');
    if (k.length > 1) seen.add(k);
  }
  const L = D(), newOnes = D0.LIGHT.filter(g => seen.has(g.on) && !L.light[g.id]);
  newOnes.forEach(g => { L.light[g.id] = Date.now(); HS.addStars(1); });
  if (newOnes.length) {
    HS.save(); HS.fx('win'); const g = newOnes[newOnes.length - 1];
    ROOT.querySelectorAll('.c-goal').forEach(e => { if (L.light[e.dataset.goal]) { e.classList.add('done'); e.querySelector('.c-chk').textContent = '✅'; } });
    $('cLFb').innerHTML = `<div class="c-fb ok"><b>صنعنا ضوءًا ${g.ar}!</b> ${esc(g.why)} ${spk(g.why)}</div>`; say(g.why);
    if (D0.LIGHT.every(x => L.light[x.id]) && HS.party) HS.party();
  }
}
function lightDrag(e) {
  const b = e.target.closest('.c-beam'); if (!b || b.classList.contains('off')) return;
  const st = $('cStage'), id = b.dataset.beam; e.preventDefault(); b.setPointerCapture(e.pointerId);
  const move = ev => { const r = st.getBoundingClientRect(); LS.pos[id] = [Math.max(8, Math.min(92, (ev.clientX - r.left) / r.width * 100)), Math.max(8, Math.min(92, (ev.clientY - r.top) / r.height * 100))]; lightDraw(); };
  const up = () => { b.removeEventListener('pointermove', move); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); };
  b.addEventListener('pointermove', move); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
}

/* ---------- my colours notebook ---------- */
function book() {
  const F = D().found, groups = ['primary', 'secondary', 'tertiary', 'tint', 'shade', 'neutral'];
  const label = { primary: 'الألوان الأساسية', secondary: 'الألوان الثانوية', tertiary: 'الألوان الثلاثية', tint: 'ألوان فاتحة (مع الأبيض)', shade: 'ألوان غامقة (مع الأسود)', neutral: 'ألوان محايدة' };
  M().innerHTML = `<h1 class="c-h1">دفتر ألواني</h1><p class="c-note">اكتشفنا ${ar(foundN())} من ${ar(COL.length)} لونًا. نخلط في المختبر لنملأ الدفتر.</p>
    ${groups.map(g => `<h2 class="c-h2">${label[g]}</h2><div class="c-bookg">${COL.filter(c => c.kind === g).map(c => F[c.id]
      ? `<button type="button" class="c-bk" data-info="${c.id}">${sw(c.rgb, 'mid')}<b>${c.ar}</b><span class="c-recline">${dots(c.rec)}</span></button>`
      : `<div class="c-bk locked">${sw(null, 'mid q')}<b>؟</b><small>لم نكتشفه بعد</small></div>`).join('')}</div>`).join('')}
    <div class="c-row"><button type="button" class="c-btn" data-go="mix">🎨 إلى المختبر</button></div>`;
}

/* ---------- routing and events ---------- */
function show(sub) {
  HS.stopSpeak(); G = null;
  let m;
  if (!sub) home();
  else if (sub === 'mix') mixPage();
  else if (sub === 'predict') predictHome();
  else if ((m = /^predict-(\d)$/.exec(sub))) predictStart(+m[1]);
  else if (sub === 'match') matchHome();
  else if ((m = /^match-([\w-]+)$/.exec(sub))) matchStart(m[1]);
  else if (sub === 'wheel') wheelPage();
  else if (sub === 'light') lightPage();
  else if (sub === 'book') book();
  else home();
}
const TITLES = { mix: 'نخلط بحرّية', predict: 'توقّع ثم اخلط', match: 'طابق اللون', wheel: 'عجلة الألوان', light: 'ألوان الضوء', book: 'دفتر ألواني' };
function chainFor(sub) {
  let m;
  if (!sub) return [];
  if ((m = /^predict-(\d)$/.exec(sub)) && D0.PREDICT[m[1] - 1]) return [{ route: R('predict'), title: TITLES.predict }, { route: R(sub), title: D0.PREDICT[m[1] - 1].name, focus: true }];
  if ((m = /^match-([\w-]+)$/.exec(sub)) && CO[m[1]]) return [{ route: R('match'), title: TITLES.match }, { route: R(sub), title: CO[m[1]].ar, focus: true }];
  if (TITLES[sub]) return [{ route: R(sub), title: TITLES[sub], focus: sub === 'mix' || sub === 'light' }];
  return [];
}
ROOT.addEventListener('click', e => {
  const t = e.target.closest('button,[data-seg]'); if (!t || t.disabled) return;
  const ds = t.dataset;
  if (ds.say) { HS.speak([[ds.say, 'ar']]); return; }
  if (ds.go) { HS.fx('tap'); HS.nav.go(R(ds.go)); return; }
  if (ds.add) {
    const prev = mix(recOf(drops)); drops.push(ds.add); HS.fx('tap');
    dropFly(t, $('cBowl'), PC[ds.add]);
    setTimeout(() => (G && G.t ? matchShow : mixShow)(prev || PC[ds.add]), 300);
    return;
  }
  if (ds.act === 'undo') { drops.pop(); (G && G.t ? matchShow : mixShow)(); return; }
  if (ds.act === 'clear') { drops = []; (G && G.t ? matchShow : mixShow)(); return; }
  if (ds.act === 'hint' && G && G.t) { G.hint = true; $('cHint').innerHTML = `<p class="c-hint">💡 الوصفة: ${dots(G.t.rec)}</p>`; say(recText(G.t.rec)); return; }
  if (ds.pick && G) { predictPick(ds.pick, t); return; }
  if (ds.act === 'pnext' && G) { G.i++; if (G.i >= G.qs.length) predictEnd(); else predictQ(); return; }
  if (ds.wmode) { wheelMode = ds.wmode; HS.fx('tap'); wheelPage(); return; }
  if (ds.seg) { wheelSel = ds.seg; HS.fx('tap'); wheelInfo(); say(CO[ds.seg].ar); return; }
  if (ds.light) { LS.on[ds.light] = !LS.on[ds.light]; HS.fx('tap'); lightDraw(); return; }
  if (ds.info) { const c = CO[ds.info]; HS.toast(`${c.ar}: ${recText(c.rec)}`); say(c.ar + '. ' + c.why); return; }
});
ROOT.addEventListener('keydown', e => { const g = e.target.closest('[data-seg]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); wheelSel = g.dataset.seg; wheelInfo(); say(CO[wheelSel].ar); } });
ROOT.addEventListener('pointerdown', e => { if (e.target.closest('.c-beam')) lightDrag(e); });

APPS.colorlab = {
  open(sub) { show(sub || ''); window.scrollTo(0, 0); },
  nav: chainFor,
  close() { HS.stopSpeak(); G = null; drops = []; },
  /** for the site-wide games page (#games) */
  games: () => [
    { route: R('mix'), title: 'نخلط بحرّية', em: '🎨', art: 'dict-paint', sub: 'نكتشف ألوانًا جديدة', type: 'extra' },
    ...D0.PREDICT.map((s, i) => ({ route: R('predict-' + (i + 1)), title: 'توقّع ثم اخلط: ' + s.name, em: '🤔', art: 'dict-mix', sub: 'نخمّن ثم نخلط', type: 'extra', stars: D().pred[i] || 0 })),
    { route: R('match'), title: 'طابق اللون', em: '🎯', art: 'goal-flag', sub: ar(D0.MATCH.length) + ' لونًا نصنعها', type: 'extra' },
    { route: R('wheel'), title: 'عجلة الألوان', em: '🌈', art: 'dict-rainbow', sub: 'الأساسية والمتقابلة', type: 'extra' },
    { route: R('light'), title: 'ألوان الضوء', em: '💡', art: 'dict-lamp', sub: 'أحمر وأخضر وأزرق', type: 'extra' }],
  /** for checks: the mixer itself */
  _mix: mix, _name: nameOf
};
