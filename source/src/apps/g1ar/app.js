/* ============================================================
   لغتي – الصف الأول (Grade 1 Arabic), audio first: a child who cannot read yet can do every page by listening and tapping.
   Follows the textbook's lesson steps for each letter, in the book's order (م ب ل د ن ر):
     know  – the letter and its shapes (أول / وسط / آخر / منفصل), tap to hear its sounds
     hear  – short and long sounds (مَ مُ مِ / ما مو مي): hear one, pick it
     where – picture words: is the letter at the start, middle or end?
     read  – the lesson's family text, every word tappable, the letter coloured
     write – trace the letter with a finger over a dotted outline
     pattern – the lesson's language pattern (هذا/هذه، أنا، هو/هي، أنتَ/أنتِ، أنا/نحن، الحرف الناقص)
     find  – إنجازاتي: which pictures have the letter in their name?
   Unit review (التقويم): the first letter of a picture word, and build a word from its letters.
   Routes: app-g1ar · app-g1ar-<letter> · app-g1ar-<letter>-<step> · app-g1ar-review-first · app-g1ar-review-build
   ============================================================ */
const D0 = APPDATA.g1ar;
const U = D0.units[0];
const SAY = D0.SAY;
const $ = id => document.getElementById(id);
const esc = HS.esc;
const ar = n => HS.toAr(n);
const M = () => $('gMain');
const NS = 'g1ar';
const R = sub => 'app-g1ar' + (sub ? '-' + sub : '');
const D = () => { const d = HS.data(NS); d.done = d.done || {}; return d; };
const LET = Object.fromEntries(U.letters.map(L => [L.id, L]));
const STEPS = [
  ['know', 'أَتَعَرَّفُ الْحَرْفَ', '👀'], ['hear', 'أَسْمَعُ وَأَخْتارُ', '👂'], ['where', 'أَيْنَ الْحَرْفُ؟', '🔎'],
  ['read', 'أَقْرَأُ مَعَ الْأُسْرَةِ', '📖'], ['write', 'أَكْتُبُ الْحَرْفَ', '✍️'], ['pattern', 'أُحاكي', '🗣️'], ['find', 'إِنْجازاتي', '🏅']];
const STEP = Object.fromEntries(STEPS.map(s => [s[0], s]));
const say = (...t) => HS.speak(t.filter(Boolean).map(x => [x, 'ar']));
const bare = s => s.replace(/[ً-ْٰ]/g, '').replace(/[أإآ]/g, 'ا');
/** a letter's four shapes; د and ر do not join the letter after them */
const forms = L => L.join ? [['أَوَّل', L.ch + 'ـ'], ['وَسَط', 'ـ' + L.ch + 'ـ'], ['آخِر', 'ـ' + L.ch], ['مُنْفَصِل', L.ch]]
  : [['أَوَّل', L.ch], ['وَسَط', 'ـ' + L.ch], ['آخِر', 'ـ' + L.ch], ['مُنْفَصِل', L.ch]];
/** colour every copy of the letter (with its marks) inside a word */
const mark = (w, ch) => esc(w).replace(new RegExp(ch + '[ً-ْٰ]*', 'g'), m => `<b class="g-hl">${m}</b>`);
const pic = (o, big) => `<span class="g-pic${big ? ' big' : ''}" aria-hidden="true">${HS.art(o.pic, { fb: o.em, small: !big })}</span>`;
const stars = n => '⭐'.repeat(n) + '<span class="g-off">' + '⭐'.repeat(3 - n) + '</span>';
const back = to => `<button class="g-back" data-go="${to}" aria-label="رجوع">→</button>`;
const head = (title, to, L) => `<header class="g-head">${back(to)}<h1>${L ? `<span class="g-ch">${L.ch}</span>` : ''}${title}</h1><button class="g-ear" data-again aria-label="اسمع التعليمات">🔊</button></header>`;
let G = null;           // the activity being played
let again = null;       // what the 🔊 button repeats

function finish(key, score, of) {
  const n = score >= of ? 3 : score >= Math.ceil(of * 0.6) ? 2 : 1;
  const d = D(); if ((d.done[key] || 0) < n) d.done[key] = n;
  HS.addStars(n); HS.markPractice(); HS.save(); HS.fx('win'); if (n === 3) HS.party();
  const [l] = key.split('-'), L = LET[l], i = STEPS.findIndex(s => s[0] === key.split('-')[1]), nx = STEPS[i + 1];
  M().innerHTML = `<section class="g-end">${HS.kidCheer()}<div class="g-stars">${stars(n)}</div><h2>${SAY.good}</h2>
    <p>${ar(score)} مِنْ ${ar(of)}</p><div class="g-row">
    <button class="g-btn" data-go="${key}">🔁 مَرَّةً أُخْرى</button>
    ${L && nx ? `<button class="g-btn main" data-go="${l}-${nx[0]}">${nx[2]} ${nx[1]}</button>` : ''}
    <button class="g-btn" data-go="${L ? l : ''}">${L ? 'دُروسُ الْحَرْفِ ' + L.ch : 'الْوَحْدَةُ'}</button></div></section>`;
  say(SAY.good);
}

/* ---------- pages ---------- */
function home() {
  const d = D();
  const card = L => { const n = STEPS.filter(s => d.done[L.id + '-' + s[0]]).length;
    return `<button class="g-let" data-go="${L.id}"><span class="g-big">${L.ch}</span><small>${ar(n)} / ${ar(STEPS.length)}</small><i style="--p:${n / STEPS.length}"></i></button>`; };
  M().innerHTML = `<header class="g-head"><button class="g-back" data-nav="s-g1-ar" aria-label="رجوع">→</button><h1>${U.em} الْوَحْدَةُ ١: ${U.name}</h1><button class="g-ear" data-again aria-label="اسمع">🔊</button></header>
    <p class="g-intro">${U.intro}</p>
    <div class="g-family">${U.family.map(([e, n]) => `<button class="g-mem" data-say="${esc(n)}"><span>${e}</span><small>${n}</small></button>`).join('')}</div>
    <h2 class="g-h2">حُروفُ الْوَحْدَةِ</h2><div class="g-lets">${U.letters.map(card).join('')}</div>
    <h2 class="g-h2">التَّقْويمُ</h2><div class="g-row">
      <button class="g-btn main" data-go="review-first">🔤 بِأَيِّ حَرْفٍ تَبْدَأُ؟ ${d.done['review-first'] ? stars(d.done['review-first']) : ''}</button>
      <button class="g-btn main" data-go="review-build">🧩 أُرَكِّبُ الْكَلِمَةَ ${d.done['review-build'] ? stars(d.done['review-build']) : ''}</button></div>
    <p class="g-note">📘 مِنْ كِتابِ لُغَتي لِلصَّفِّ الْأَوَّلِ، الْفَصْلُ الدِّراسِيُّ الْأَوَّلُ (الصَّفَحاتُ ${U.pages}). قَبْلَ الْحُروفِ: أَلْعابُ الِاسْتِعْدادِ في <button class="g-link" data-nav="app-kg">أَلْعابِ الرَّوْضَةِ</button>.</p>`;
  again = () => say(SAY.hello, U.intro); again();
}
function letterPage(L) {
  const d = D();
  M().innerHTML = head('حَرْفُ ' + L.name, '', L) + `<div class="g-steps">${STEPS.map(([k, t, e], i) => `<button class="g-step" data-go="${L.id}-${k}">
      <span class="g-n">${ar(i + 1)}</span><span class="g-e">${e}</span><b>${t}</b>${d.done[L.id + '-' + k] ? `<span class="g-st">${stars(d.done[L.id + '-' + k])}</span>` : ''}</button>`).join('')}</div>`;
  again = () => say('حَرْفُ ' + L.name); again();
}

function know(L) {
  const s = D0.sounds(L.ch);
  M().innerHTML = head(STEP.know[1], L.id, L) + `<div class="g-hero"><button class="g-giant" data-say="${esc(s.map(x => x.s).join('، '))}">${L.ch}</button></div>
    <h2 class="g-h2">أَشْكالُ الْحَرْفِ</h2><div class="g-forms">${forms(L).map(([n, f], i) => { const w = L.words.find(x => x.pos === Math.min(i + 1, 3)) || L.words[0];
      return `<button class="g-form" data-say="${esc(w.w)}"><span class="g-f">${f}</span><small>${n}</small>${pic(w)}<span class="g-w">${mark(w.w, L.ch)}</span></button>`; }).join('')}</div>
    <h2 class="g-h2">أَصْواتُ الْحَرْفِ</h2><div class="g-sounds">${s.map(x => `<button class="g-snd ${x.long ? 'long' : ''}" data-say="${esc(x.s)}">${x.s}<small>${x.long ? 'طَويل' : 'قَصير'}</small></button>`).join('')}</div>
    <div class="g-row"><button class="g-btn main" data-done="know">✅ عَرَفْتُ الْحَرْفَ</button></div>`;
  again = () => say(SAY.know); again();
}

/* hear: 6 rounds, a sound is played, three cards to pick from */
function hear(L) {
  const all = D0.sounds(L.ch);
  G = { k: 'hear', L, i: 0, ok: 0, qs: HS.shuffle(all), all };
  hearQ();
}
function hearQ() {
  const q = G.qs[G.i], opts = HS.shuffle([q, ...HS.shuffle(G.all.filter(x => x !== q)).slice(0, 2)]);
  G.ans = q.s; G.tries = 0;
  M().innerHTML = head(STEP.hear[1], G.L.id, G.L) + prog() + `<div class="g-hero"><button class="g-play" data-play aria-label="اسمع الصوت">🔊</button></div>
    <div class="g-opts">${opts.map(o => `<button class="g-opt g-snd" data-pick="${esc(o.s)}">${o.s}</button>`).join('')}</div>`;
  again = () => say(G.ans); say(G.i ? null : SAY.hear, G.ans);
}
const prog = () => `<div class="g-prog" aria-label="السؤال ${ar(G.i + 1)} من ${ar(G.qs.length)}">${G.qs.map((_, i) => `<i class="${i < G.i ? 'on' : i === G.i ? 'now' : ''}"></i>`).join('')}</div>`;

/* where: is the letter first, middle or last? */
function where(L) { G = { k: 'where', L, i: 0, ok: 0, qs: HS.shuffle(L.words) }; whereQ(); }
function whereQ() {
  const w = G.qs[G.i]; G.ans = String(w.pos); G.tries = 0;
  M().innerHTML = head(STEP.where[1], G.L.id, G.L) + prog() + `<button class="g-card" data-say="${esc(w.w)}">${pic(w, true)}<span class="g-word">${esc(w.w)}</span></button>
    <div class="g-opts three">${[['1', SAY.p1, 'أَوَّل'], ['2', SAY.p2, 'وَسَط'], ['3', SAY.p3, 'آخِر']].map(([v, t, n]) => `<button class="g-opt g-pos" data-pick="${v}" data-say2="${esc(t)}"><span class="g-bar p${v}"><i></i><i></i><i></i></span>${n}</button>`).join('')}</div>`;
  again = () => say(SAY.where, w.w); G.i ? say(w.w) : again();
}

/* read: the lesson's text */
function read(L) {
  const words = L.text.t.split(/\s+/);
  M().innerHTML = head(STEP.read[1], L.id, L) + `<div class="g-text" dir="rtl">${L.text.by ? `<p class="g-by">يَقولُ ${L.text.by}:</p>` : ''}
    <p>${words.map(w => `<button class="g-tw" data-say="${esc(w.replace(/[.،:؟!]/g, ''))}">${mark(w, L.ch)}</button>`).join(' ')}</p></div>
    <div class="g-row"><button class="g-btn" data-say="${esc(L.text.t)}">🔊 اسْمَعِ النَّصَّ كُلَّهُ</button><button class="g-btn main" data-done="read">✅ قَرَأْتُ</button></div>
    <p class="g-note">الْحَرْفُ ${L.ch} مُلَوَّنٌ في الْكَلِماتِ. الْمِسْ كَلِمَةً لِتَسْمَعَها.</p>`;
  again = () => say(SAY.read); say(SAY.read, L.text.t);
}

/* write: trace over a dotted letter; checked by how much of the letter the finger covered */
function write(L) {
  G = { k: 'write', L, rounds: [L.ch, ...forms(L).slice(0, 3).map(f => f[1])].filter((x, i, a) => a.indexOf(x) === i), i: 0, ok: 0 };
  G.qs = G.rounds; writeQ();
}
function writeQ() {
  const f = G.rounds[G.i];
  M().innerHTML = head(STEP.write[1], G.L.id, G.L) + prog() + `<div class="g-pad"><canvas id="gGuide" width="600" height="420"></canvas><canvas id="gInk" width="600" height="420" aria-label="لوحة الكتابة"></canvas></div>
    <div class="g-row"><button class="g-btn" data-clear>🧽 أَمْسَحُ</button><button class="g-btn main" data-check>✅ انْتَهَيْتُ</button></div>`;
  const g = $('gGuide').getContext('2d'), mask = document.createElement('canvas'); mask.width = 600; mask.height = 420;
  const m = mask.getContext('2d'), font = '700 300px "Noto Naskh Arabic","Amiri",serif';
  for (const c of [g, m]) { c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; }
  g.setLineDash([10, 12]); g.lineWidth = 5; g.strokeStyle = '#8a6fd1'; g.strokeText(f, 300, 200);
  m.fillText(f, 300, 200); m.lineWidth = 10; m.strokeText(f, 300, 200);
  G.mask = m.getImageData(0, 0, 600, 420).data; G.drawn = false;
  inkSetup($('gInk'));
  again = () => say(SAY.write); G.i ? null : again();
}
function inkSetup(cv) {
  const c = cv.getContext('2d'); c.lineCap = c.lineJoin = 'round'; c.lineWidth = 30; c.strokeStyle = '#e8590c';
  let on = false;
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', e => { on = true; cv.setPointerCapture(e.pointerId); const [x, y] = pt(e); c.beginPath(); c.moveTo(x, y); c.lineTo(x + .1, y); c.stroke(); G.drawn = true; });
  cv.addEventListener('pointermove', e => { if (!on) return; const [x, y] = pt(e); c.lineTo(x, y); c.stroke(); });
  const up = () => { on = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
/** share of the letter covered, and share of ink that is near the letter */
function inkScore() {
  const ink = $('gInk').getContext('2d').getImageData(0, 0, 600, 420).data, mk = G.mask;
  let L = 0, cov = 0, inkN = 0, near = 0;
  for (let i = 3; i < mk.length; i += 4 * 3) {
    const isL = mk[i] > 60, isI = ink[i] > 60;
    if (isL) { L++; if (isI) cov++; }
    if (isI) { inkN++; if (isL || nearMask(i)) near++; }
  }
  return { cover: L ? cov / L : 0, inside: inkN ? near / inkN : 0 };
}
function nearMask(i) { const p = (i - 3) / 4, x = p % 600, y = (p / 600) | 0, mk = G.mask;
  for (const [dx, dy] of [[24, 0], [-24, 0], [0, 24], [0, -24]]) { const X = x + dx, Y = y + dy; if (X >= 0 && X < 600 && Y >= 0 && Y < 420 && mk[(Y * 600 + X) * 4 + 3] > 60) return true; }
  return false; }

/* pattern: the lesson's أحاكي */
function pattern(L) { G = { k: 'pattern', L, i: 0, ok: 0, qs: HS.shuffle(L.pattern.items) }; patternQ(); }
function patternQ() {
  const P = G.L.pattern, it = G.qs[G.i]; G.tries = 0;
  if (P.fill) {
    const word = it[1], hole = word.replace(/ر[ً-ْ]*/, m => '<b class="g-hole">؟</b>');
    G.ans = 'ر'; G.full = word;
    M().innerHTML = head(P.name, G.L.id, G.L) + prog() + `<button class="g-card" data-say="${esc(word)}">${pic({ pic: it[3], em: it[0] }, true)}<span class="g-word">${hole}</span></button>
      <div class="g-opts three">${HS.shuffle(['ر', 'د', 'ن']).map(o => `<button class="g-opt g-snd" data-pick="${o}">${o}</button>`).join('')}</div>`;
    again = () => say(P.how, word); G.i ? say(word) : again(); return;
  }
  G.ans = P.o[it[2]]; G.full = it[1].replace('___', G.ans);
  M().innerHTML = head(P.name, G.L.id, G.L) + prog() + `<div class="g-card"><span class="g-pic big">${it[0]}</span><span class="g-sent">${esc(it[1]).replace('___', '<b class="g-hole">…</b>')}</span></div>
    <div class="g-opts">${P.o.map(o => `<button class="g-opt g-wd" data-pick="${esc(o)}">${o}</button>`).join('')}</div>`;
  again = () => say(P.how); if (!G.i) again();
}

/* find (إنجازاتي): tap every picture whose name has the letter */
function find(L) {
  const others = U.letters.filter(x => x !== L).flatMap(x => x.words).filter(w => !bare(w.w).includes(L.ch));
  const yes = HS.shuffle(L.words).slice(0, 5), no = HS.shuffle(others.filter((w, i, a) => a.findIndex(z => z.w === w.w) === i)).slice(0, 4);
  G = { k: 'find', L, items: HS.shuffle([...yes.map(w => ({ ...w, ok: true })), ...no.map(w => ({ ...w, ok: false }))]), got: 0, need: yes.length, miss: 0 };
  M().innerHTML = head(STEP.find[1], L.id, L) + `<p class="g-ask">الْمِسِ الصُّوَرَ الَّتي في اسْمِها حَرْفُ ${L.ch}</p>
    <div class="g-grid">${G.items.map((w, i) => `<button class="g-tile" data-find="${i}">${pic(w)}<small>${esc(w.w)}</small></button>`).join('')}</div>`;
  again = () => say('الْمِسِ الصُّوَرَ الَّتي في اسْمِها حَرْفُ ' + L.name); again();
}

/* review: first letter, and build a word */
function reviewFirst() {
  G = { k: 'first', i: 0, ok: 0, qs: HS.shuffle(U.review.first).slice(0, 8) }; firstQ();
}
function firstQ() {
  const [w, em, p, l] = G.qs[G.i]; G.ans = l; G.tries = 0;
  const opts = HS.shuffle([l, ...HS.shuffle(U.letters.map(x => x.id).filter(x => x !== l)).slice(0, 2)]);
  M().innerHTML = head('بِأَيِّ حَرْفٍ تَبْدَأُ؟', '', null) + prog() + `<button class="g-card" data-say="${esc(w)}">${pic({ pic: p, em }, true)}</button>
    <div class="g-opts three">${opts.map(o => `<button class="g-opt g-snd" data-pick="${o}">${LET[o].ch}</button>`).join('')}</div>`;
  again = () => say(SAY.first, w); G.i ? say(w) : again();
}
function reviewBuild() { G = { k: 'build', i: 0, ok: 0, qs: HS.shuffle(U.review.build) }; buildQ(); }
function buildQ() {
  const [w, em, p] = G.qs[G.i], ls = [...w]; G.ans = w; G.have = []; G.tries = 0;
  M().innerHTML = head('أُرَكِّبُ الْكَلِمَةَ', '', null) + prog() + `<button class="g-card" data-say="${esc(w)}">${pic({ pic: p, em }, true)}</button>
    <div class="g-slots" dir="rtl">${ls.map(() => '<span class="g-slot"></span>').join('')}</div>
    <div class="g-opts">${HS.shuffle(ls.map((c, i) => [c, i])).map(([c, i]) => `<button class="g-opt g-snd" data-tile="${i}" data-ch="${c}">${c}</button>`).join('')}</div>
    <p class="g-word g-made" id="gMade"></p>`;
  again = () => say(SAY.build, w); G.i ? say(w) : again();
}

/* ---------- answers ---------- */
const KEY = () => G.k === 'first' ? 'review-first' : G.k === 'build' ? 'review-build' : G.L.id + '-' + G.k;
function next() {
  G.i++;
  if (G.i >= G.qs.length) return finish(KEY(), G.ok, G.qs.length);
  ({ hear: hearQ, where: whereQ, pattern: patternQ, first: firstQ, build: buildQ, write: writeQ })[G.k]();
}
function pick(v, btn) {
  if (!G || G.lock) return;
  if (v === G.ans) {
    if (!G.tries) G.ok++;
    btn.classList.add('ok'); HS.fx('ok'); G.lock = true;
    const extra = G.k === 'pattern' ? G.full : G.k === 'where' ? SAY['p' + v] : G.k === 'first' ? null : null;
    if (G.k === 'pattern' && G.L.pattern.fill) { const h = M().querySelector('.g-hole'); if (h) { h.textContent = 'ر'; h.classList.add('ok'); } }
    else if (G.k === 'pattern') { const h = M().querySelector('.g-hole'); if (h) { h.textContent = G.ans; h.classList.add('ok'); } }
    if (G.k === 'where') { const wEl = M().querySelector('.g-word'); if (wEl) wEl.innerHTML = mark(G.qs[G.i].w, G.L.ch); }
    say(SAY.good, extra);
    setTimeout(() => { G.lock = false; next(); }, extra ? 1900 : 1100);
  } else {
    G.tries++; btn.classList.add('no'); btn.disabled = true; HS.fx('no');
    say(SAY.again, G.k === 'where' ? null : null); setTimeout(again, 900);
  }
}

function show(sub) {
  HS.stopSpeak(); G = null;
  const m = /^(\w)(?:-(\w+))?$/.exec(sub || '');
  if (!sub) return home();
  if (sub === 'review-first') return reviewFirst();
  if (sub === 'review-build') return reviewBuild();
  const L = m && LET[m[1]];
  if (!L) return home();
  if (!m[2]) return letterPage(L);
  ({ know, hear, where, read, write, pattern, find }[m[2]] || letterPage)(L);
}
function chainFor(sub) {
  if (!sub) return [];
  if (/^review/.test(sub)) return [{ route: R(sub), title: sub === 'review-first' ? 'بأي حرف تبدأ؟' : 'أركّب الكلمة', focus: true }];
  const m = /^(\w)(?:-(\w+))?$/.exec(sub), L = m && LET[m[1]];
  if (!L) return [];
  const c = [{ route: R(L.id), title: 'حرف ' + L.ch }];
  if (m[2] && STEP[m[2]]) c.push({ route: R(sub), title: STEP[m[2]][1], focus: true });
  return c;
}

ROOT.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || t.disabled) return;
  const ds = t.dataset;
  if (ds.go !== undefined) { HS.fx('tap'); HS.nav.go(R(ds.go)); return; }
  if ('again' in ds) { again && again(); return; }
  if ('play' in ds) { G && say(G.ans); return; }
  if (ds.pick !== undefined) { pick(ds.pick, t); return; }
  if (ds.done) { const L = LET[(location.hash.match(/app-g1ar-(\w)/) || [])[1]]; if (L) finish(L.id + '-' + ds.done, 1, 1); return; }
  if ('clear' in ds) { const c = $('gInk'); c.getContext('2d').clearRect(0, 0, c.width, c.height); G.drawn = false; return; }
  if ('check' in ds && G && G.k === 'write') {
    const s = inkScore();
    if (s.cover >= 0.55 && s.inside >= 0.7) { if (!G.tries) G.ok++; HS.fx('ok'); say(SAY.good); setTimeout(next, 900); }
    else { G.tries = (G.tries || 0) + 1; HS.fx('no'); say(s.cover < 0.55 ? 'اُكْتُبْ فَوْقَ النِّقاطِ كُلِّها.' : 'اُكْتُبْ فَوْقَ الْخَطِّ.'); }
    return;
  }
  if (ds.find !== undefined && G && G.k === 'find') {
    const w = G.items[+ds.find]; say(w.w);
    if (w.ok) { t.classList.add('ok'); t.disabled = true; G.got++; HS.fx('ok'); t.querySelector('small').innerHTML = mark(w.w, G.L.ch);
      if (G.got >= G.need) setTimeout(() => finish(G.L.id + '-find', Math.max(0, G.need - G.miss), G.need), 1000); }
    else { t.classList.add('no'); t.disabled = true; G.miss++; HS.fx('no'); }
    return;
  }
  if (ds.tile !== undefined && G && G.k === 'build') {
    const want = G.ans[G.have.length];
    if (ds.ch === want) {
      G.have.push(ds.ch); t.disabled = true; t.classList.add('ok'); HS.fx('tap');
      const slots = M().querySelectorAll('.g-slot'); slots[G.have.length - 1].textContent = ds.ch; slots[G.have.length - 1].classList.add('on');
      if (G.have.length === G.ans.length) { $('gMade').textContent = G.ans; if (!G.tries) G.ok++; HS.fx('ok'); say(SAY.good, G.ans); setTimeout(next, 1700); }
    } else { G.tries++; t.classList.add('no'); HS.fx('no'); setTimeout(() => t.classList.remove('no'), 500); }
    return;
  }
  if (ds.say) { HS.speak([[ds.say, 'ar']]); return; }
});

APPS.g1ar = {
  open(sub) { show(sub || ''); window.scrollTo(0, 0); },
  nav: chainFor,
  close() { HS.stopSpeak(); G = null; },
  /** for the site-wide games page (#games) */
  games: () => [
    ...U.letters.flatMap(L => [['hear', '👂'], ['where', '🔎'], ['write', '✍️'], ['find', '🏅']].map(([k, em]) => ({
      route: R(L.id + '-' + k), title: STEP[k][1].replace(/[ً-ْ]/g, '') + ': ' + L.ch, em, sub: 'لغتي · الصف الأول · أسرتي', type: 'game', stars: D().done[L.id + '-' + k] || 0 }))),
    { route: R('review-first'), title: 'بأي حرف تبدأ؟', em: '🔤', sub: 'لغتي · الصف الأول', type: 'game', stars: D().done['review-first'] || 0 },
    { route: R('review-build'), title: 'أركّب الكلمة', em: '🧩', sub: 'لغتي · الصف الأول', type: 'game', stars: D().done['review-build'] || 0 }],
  _ans: () => G && G.ans,
  _score: () => G && G.k === 'write' ? inkScore() : null
};
