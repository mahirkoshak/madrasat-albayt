/* ============================================================
   عالم الألعاب ثلاثية الأبعاد — the 3D games hub and the engine they share.
   Each game is in its own file here (island.js, robots.js, kart.js, valley.js, zoo.js) and sets GAMES.<id>.
   The answer is part of the play (a stone to step on, a pad to drive over, a creature to place), and nothing is killed:
   robots get fixed, animals come to live in the zoo. Coins and runners are shared with سباق الأسئلة (HS.G3.wallet).
   Routes: app-play3d (all games) · app-play3d-<game> (choose year, subject, runner) · app-play3d-<game>-play
   A game: { name, em, sub, how, kind: 'quiz' | 'kg' | 'chains', hero: bool, total, build(E), step(dt, E), key?(k, E), tap?(hit, E), pad?: [[k, label]], joy?: bool }
   ============================================================ */
const D0 = APPDATA.play3d;
const G3 = HS.G3;
const GAMES = {};
const $ = id => document.getElementById(id);
const esc = HS.esc;
const ar = n => HS.toAr(n);
const R = sub => 'app-play3d' + (sub ? '-' + sub : '');
const COL = D0.COLORS, HEX = COL.map(c => parseInt(c.slice(1), 16));
const setOf = id => { const d = HS.data('play3d'); d.sets = d.sets || {}; return d.sets[id] || (d.sets[id] = {}); };

/* ---------- menus ---------- */
function hub() {
  const w = G3.wallet();
  const tile = id => {
    if (id === 'runner') return `<button type="button" class="p3-game" data-nav="app-runner"><span class="p3-gem" aria-hidden="true">🏃</span><b>سباق الأسئلة</b><small>اركض واعبر بوابة الجواب الصحيح</small></button>`;
    const g = GAMES[id]; if (!g) return '';
    const best = (setOf(id).best || 0);
    return `<button type="button" class="p3-game" data-nav="${R(id)}"><span class="p3-gem" aria-hidden="true">${g.em}</span><b>${esc(g.name)}</b><small>${esc(g.sub)}</small>${best ? `<i class="p3-best">⭐ ${ar(best)}</i>` : ''}</button>`;
  };
  $('p3Menu').innerHTML = `<header class="p3-top"><div class="p3-title"><span class="p3-logo" aria-hidden="true">🎮</span><div><h1>عالم الألعاب</h1>
      <p>ألعاب ثلاثية الأبعاد تحلّ فيها أسئلة دروسك وأنت تلعب. العملات والعدّاؤون مشتركة بين كل الألعاب.</p></div></div>
      <div class="p3-purse" aria-label="العملات">🪙 <b>${ar(w.coins)}</b></div></header>
    <div class="p3-games">${D0.ORDER.map(tile).join('')}</div>`;
}
function setup(id) {
  const g = GAMES[id], s = setOf(id), w = G3.wallet();
  const chip = (on, attr, label) => `<button type="button" class="p3-chip${on ? ' on' : ''}" ${attr} aria-pressed="${on}">${label}</button>`;
  let body = '', can = true;
  if (g.kind === 'quiz') {
    const ys = G3.years();
    if (!s.year || !ys.some(y => y.id === s.year)) s.year = G3.defaultYear();
    const y = ys.find(x => x.id === s.year) || ys[0];
    if (!s.subject || (s.subject !== 'all' && !y.subjects.some(x => x.id === s.subject))) s.subject = 'all';
    const n = G3.racePool({ year: s.year, subject: s.subject }, g.maxLen).length; can = n >= 3;
    body = `<section class="p3-sec"><h2>من أي صف؟</h2><div class="p3-chips">${ys.map(x => chip(x.id === s.year, `data-year="${x.id}"`, `${esc(x.em)} ${esc(x.name)}`)).join('')}</div></section>
      <section class="p3-sec"><h2>أي مادة؟</h2><div class="p3-chips">${chip(s.subject === 'all', 'data-sub="all"', '🎲 كل المواد')}${y.subjects.map(x => chip(x.id === s.subject, `data-sub="${x.id}"`, `${esc(x.em)} ${esc(x.name)}`)).join('')}</div>
      <p class="p3-note">${HS.count(n, ['سؤال', 'سؤالان', 'أسئلة', 'سؤالًا'])} جاهزة لهذا الاختيار.</p></section>`;
  } else if (g.options) body = g.options(s, chip);
  if (s.read == null) s.read = g.kind === 'kg' || ['g1', 'g2', 'g3'].includes(s.year);
  const runners = g.hero ? `<section class="p3-sec"><h2>اختر شخصيتك</h2><div class="p3-runners">${G3.runners().map(r => {
    const own = w.own.includes(r.id), on = r.id === w.pick;
    return `<button type="button" class="p3-run${on ? ' on' : ''}${own ? '' : ' locked'}" data-runner="${r.id}" aria-pressed="${on}"><span aria-hidden="true">${G3.EM[r.id] || '🙂'}</span><b>${esc(r.name)}</b>
      <small>${own ? (on ? 'مختار ✓' : 'اختره') : `🔒 ${ar(r.cost)} 🪙`}</small></button>`; }).join('')}</div></section>` : '';
  $('p3Menu').innerHTML = `<header class="p3-top"><div class="p3-title"><span class="p3-logo" aria-hidden="true">${g.em}</span><div><h1>${esc(g.name)}</h1><p>${esc(g.desc)}</p></div></div>
      <div class="p3-purse">🪙 <b>${ar(w.coins)}</b></div></header>${body}${runners}
    <section class="p3-sec p3-go">${g.kind === 'kg' ? '' : `<label class="p3-read"><input type="checkbox" id="p3Read" ${s.read ? 'checked' : ''}> 🔊 اقرأ لي الأسئلة بصوت</label>`}
      <button type="button" class="p3-start" data-go="${id}" ${can ? '' : 'disabled'}>▶️ ابدأ اللعب</button><p class="p3-how">${esc(g.how)}</p>
      <p><button type="button" class="p3-link" data-nav="${R()}">↩ كل الألعاب</button></p></section>`;
}
function menuClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.nav) { HS.fx('tap'); location.hash = b.dataset.nav; return; }
  const id = CUR.menu, s = id && setOf(id), w = G3.wallet();
  if (b.dataset.go) { HS.fx('tap'); location.hash = R(b.dataset.go + '-play'); return; }
  if (b.dataset.year) { s.year = b.dataset.year; s.subject = 'all'; s.read = ['g1', 'g2', 'g3'].includes(s.year); }
  else if (b.dataset.sub) s.subject = b.dataset.sub;
  else if (b.dataset.opt) s[b.dataset.opt] = b.dataset.val;
  else if (b.dataset.runner) {
    const r = G3.runners().find(x => x.id === b.dataset.runner);
    if (w.own.includes(r.id)) w.pick = r.id;
    else if (w.coins >= r.cost) { w.coins -= r.cost; w.own.push(r.id); w.pick = r.id; HS.fx('win'); HS.toast(`🎉 صار ${esc(r.name)} من شخصياتك!`); }
    else { HS.fx('no'); HS.toast(`تحتاج ${ar(r.cost - w.coins)} 🪙 أخرى. اجمعها في الألعاب!`); return; }
  } else return;
  HS.fx('tap'); HS.save(); setup(id);
}

/* ---------- the engine ---------- */
let V = null, E = null, raf = 0;
const CUR = { menu: null };
function view() {
  if (V) return V;
  const { THREE } = G3.T, canvas = $('p3Canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  G3.tune(renderer); renderer.outputColorSpace = THREE.SRGBColorSpace;
  V = { renderer, size() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setSize(w, h, false); if (E) { E.cam.aspect = w / h; E.cam.fov = (w < h ? 1.25 : 1) * (E.fov || 55); E.cam.updateProjectionMatrix(); if (E.post) E.post.size(w, h); } } };
  addEventListener('resize', () => E && V.size());
  return V;
}
function newEngine(id, g) {
  const { THREE } = G3.T, s = setOf(id);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
  const sky = G3.sky(scene, { near: g.fogNear || 60, far: g.fogFar || 190 });
  const hemi = new THREE.HemisphereLight(0xe8f4ff, 0xd2b07a, 1.15), sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sun.castShadow = true; const sm = G3.hq() ? 2048 : 1024; sun.shadow.mapSize.set(sm, sm); sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 });
  scene.add(hemi, sun, sun.target);
  const E = { id, g, s, THREE, scene, cam, sun, world: new THREE.Group(), hearts: 3, coins: 0, right: 0, asked: 0, wrong: [], streak: 0, total: g.total || 8,
    keys: new Set(), joy: { x: 0, y: 0 }, t: 0, on: true, end: false, fov: g.fov || 55, timers: [], log: [], sky };
  scene.add(E.world); E.sparks = G3.sparks(E.world);
  if (g.kind === 'quiz') { E.qs = G3.racePool({ year: s.year, subject: s.subject }, g.maxLen); E.total = Math.min(E.total, E.qs.length); E.qi = 0; }
  /** the next question (a missed one comes back once, a few questions later) */
  E.next = () => { const q = E.qs[E.qi % E.qs.length]; E.qi++; E.asked++; hud(); return q; };
  E.missed = q => { E.wrong.push(q); if (!q._again && E.qs.length > E.total) { q._again = 1; E.qs.splice(E.qi + 2, 0, q); E.total++; } };
  E.hud = hud; E.msg = msg; E.say = (t, lang) => { if (s.read || g.kind === 'kg') HS.speak([[t, lang || 'ar']]); };
  E.later = (ms, f) => { const t = setTimeout(() => { if (E.on) f(); }, ms); E.timers.push(t); };
  E.add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); E.world.add(o); return o; };
  E.ground = (color, w = 300, d = 300, tex) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial(tex ? { map: tex } : { color })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; E.world.add(m); return m; };
  /** sand with ripples, repeated every few metres */
  E.sand = (w = 300, d = 300, every = 8, a, b) => { const t = G3.sand(a, b); t.repeat.set(w / every, d / every); return E.ground(0, w, d, t); };
  E.pop = (html, at, cls) => G3.pop(html, at, cam, $('p3Play'), cls);
  E.mat = (color, opt) => new THREE.MeshLambertMaterial(Object.assign({ color }, opt));
  E.box = (w, h, d, color) => G3.shadows(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), E.mat(color)));
  E.cyl = (rt, rb, h, color, seg = 24) => G3.shadows(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), E.mat(color)));
  E.burst = (pos, n = 24, cols = [0xffd23f, 0xff6fae, 0x5aa9ff, 0xffffff], speed = 6) => E.sparks.burst(new THREE.Vector3(pos.x, pos.y == null ? 1.5 : pos.y, pos.z), n, cols, speed);
  E.sunAt = (x, z) => { sun.position.set(x + 10, 22, z + 8); sun.target.position.set(x, 0, z); };
  /** answers as tappable buttons at the bottom (for games where you choose by tapping) */
  E.buttons = (q, onPick) => {
    $('p3Ans').innerHTML = q.opts.map((o, i) => `<button type="button" data-ans="${i}" style="--c:${COL[i % 3]}" dir="auto">${esc(o)}</button>`).join('');
    $('p3Ans').classList.add('on'); E.onAns = onPick;
  };
  E.clearButtons = () => { $('p3Ans').classList.remove('on'); $('p3Ans').innerHTML = ''; E.onAns = null; };
  /** the question card at the top; chips show the answers in the colours of the stones / pads */
  E.card = (q, chips = true, lanes) => {
    const c = q.opts.map((o, i) => `<span style="--c:${COL[lanes ? lanes[i] : i]}" dir="auto">${esc(o)}</span>`).join('');
    $('p3Q').innerHTML = `<div class="p3-qt" dir="auto">${esc(q.q)}</div>${chips ? `<div class="p3-opts" dir="ltr">${c}</div>` : ''}<button type="button" class="p3-say" data-say aria-label="اقرأ السؤال">🔊</button>`;
    $('p3Q').classList.add('on'); E.cardQ = q; E.cardSay = [[q.q, q.lang]]; E.say(q.q, q.lang);
  };
  /** a card with a message instead of a unit question; say is a sentence or HS.speak parts [[text, lang]…] */
  E.cardText = (html, say) => {
    const parts = !say ? null : typeof say === 'string' ? [[say, 'ar']] : say;
    $('p3Q').innerHTML = `<div class="p3-qt">${html}</div>${parts ? '<button type="button" class="p3-say" data-say aria-label="اسمع">🔊</button>' : ''}`; $('p3Q').classList.add('on');
    E.cardQ = null; E.cardSay = parts; if (parts && (s.read || g.kind === 'kg')) HS.speak(parts);
  };
  E.hideCard = () => { $('p3Q').classList.remove('on'); E.cardQ = null; E.cardSay = null; };
  /** right / wrong bookkeeping shared by the games */
  E.good = (pos, text, small) => { E.right++; E.streak++; E.log.push(true); const bonus = small ? 2 : 5 * Math.min(5, E.streak); E.coins += bonus; HS.fx(E.streak >= 3 ? 'combo' : 'ok');
    if (pos) { E.burst(pos, 40, undefined, 7); E.pop(`+${ar(bonus)} 🪙`, new THREE.Vector3(pos.x, (pos.y || 1.5) + 1, pos.z)); }
    msg(`✅ ${text || 'أحسنت!'}${pos ? '' : ` +${ar(bonus)} 🪙`}`, 1500, 'ok'); hud(); };
  E.bad = (q, lose = true) => { E.streak = 0; E.log.push(false); if (lose) E.hearts--; HS.fx('no'); if (q) { E.missed(q); msg(`الجواب الصحيح: <b dir="auto">${esc(q.opts[q.ok])}</b>`, 2600, 'no'); } hud();
    if (E.hearts <= 0) E.later(900, () => finish(false)); };
  E.finish = finish;
  return E;
}
let HUD = null;
function hud() {
  if (!E) return;
  HUD = HUD || G3.hud($('p3Play'));
  const kg = E.g.kind === 'kg' || E.g.noHearts;
  HUD.set({ hearts: kg ? -1 : Math.max(0, E.hearts), max: E.g.maxHearts || 3, coins: E.coins, total: E.total >= 99 ? 0 : E.total, log: E.log, combo: E.streak,
    chips: [E.total >= 99 && innerWidth > 600 ? `${E.g.progEm || '❓'} ${ar(E.asked)}` : null, ...(E.g.chips ? E.g.chips(E) : E.g.extra ? [E.g.extra(E)] : [])] });
}
let msgT = 0;
function msg(html, ms = 1600, kind = '') { const m = $('p3Msg'); m.className = 'p3-msg on ' + kind; m.innerHTML = html; clearTimeout(msgT); msgT = setTimeout(() => { m.className = 'p3-msg'; }, ms); }

async function start(id) {
  const g = GAMES[id]; stop();
  $('p3Menu').hidden = true; $('p3Play').hidden = false; $('p3Load').hidden = false; $('p3Load').textContent = 'جارٍ تجهيز اللعبة…';
  $('p3Q').className = 'p3-q'; $('p3Q').innerHTML = ''; $('p3Msg').className = 'p3-msg'; $('p3Ans').className = 'p3-ans'; $('p3Ans').innerHTML = '';
  $('p3Pad').innerHTML = (g.pad || []).map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join(''); $('p3Joy').hidden = !g.joy;
  try {
    await G3.load(); view();
    E = newEngine(id, g);
    if (g.kind === 'quiz' && E.qs.length < 3) { location.hash = R(id); return; }
    await g.build(E);
    if (location.hash !== '#' + R(id + '-play') || !E) return;
    E.post = await G3.post(V.renderer, E.scene, E.cam);
    V.size(); $('p3Load').hidden = true; hud();
    if (g.countdown) { E.waiting = true; const me = E; G3.countdown($('p3Play'), () => { if (E === me) { E.waiting = false; if (g.ready) g.ready(E); } }); }
    else if (g.ready) g.ready(E);
    raf = requestAnimationFrame(frame);
  } catch (err) {
    console.error(err);
    $('p3Load').innerHTML = 'تعذّر تحميل اللعبة. تأكد من الاتصال بالإنترنت ثم جرّب مرة ثانية.<br><button type="button" class="p3-btn" data-go="menu">رجوع</button>';
  }
}
function stop() {
  cancelAnimationFrame(raf); raf = 0;
  if (E) { E.on = false; E.timers.forEach(clearTimeout); if (E.g.stop) E.g.stop(E); E = null; }
  document.querySelectorAll('#p3Play .g3-count, #p3Play .g3-pop').forEach(e => e.remove());
  HS.stopSpeak && HS.stopSpeak();
}
function frame(t) {
  if (!E || !E.on) return; raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, E.t ? (t - E.t) / 1000 : 0.016); E.t = t;
  E.g.step(dt, E); E.sparks.update(dt); E.sky.position.copy(E.cam.position);
  E.post.render();
}
function finish(won, note) {
  if (!E || E.end) return; E.end = true; E.hideCard(); E.clearButtons();
  const s = E.s, w = G3.wallet(), n = E.right / Math.max(1, E.asked);
  const stars = E.g.kind === 'kg' ? 3 : !won ? 1 : n >= 0.9 ? 3 : n >= 0.6 ? 2 : 1;
  const bonus = won ? 20 : 0; E.coins += bonus; w.coins += E.coins; s.best = Math.max(s.best || 0, stars); s.plays = (s.plays || 0) + 1;
  HS.addStars(stars); HS.markPractice(); HS.save(); if (won) { HS.fx('win'); if (stars === 3) HS.party(); }
  const wrong = [...new Map(E.wrong.map(q => [q.q, q])).values()], me = E;
  E.later(won ? 2000 : 1100, () => {
    $('p3Msg').className = 'p3-msg'; $('p3Load').hidden = false;
    $('p3Load').innerHTML = `<div class="p3-end">${HS.kidCheer()}<h2>${won ? (me.g.winText || '🏁 أحسنت! أنهيت اللعبة') : 'انتهت القلوب، أحسنت المحاولة!'}</h2>
      <div class="p3-stars">${'⭐'.repeat(stars)}<span>${'⭐'.repeat(3 - stars)}</span></div>
      <p>${me.g.kind === 'kg' ? '' : `${ar(me.right)} إجابات صحيحة من ${ar(me.asked)} · `}جمعت ${ar(me.coins)} 🪙</p>${note || ''}
      ${wrong.length ? `<div class="p3-review"><b>نراجع معًا:</b>${wrong.slice(0, 4).map(q => `<p><span dir="auto">${esc(q.q)}</span><br>✔️ <b dir="auto">${esc(q.opts[q.ok])}</b></p>`).join('')}</div>` : ''}
      <div class="p3-row"><button type="button" class="p3-btn main" data-go="again">🔁 العب مرة ثانية</button><button type="button" class="p3-btn" data-go="menu">⚙️ الإعدادات</button><button type="button" class="p3-btn" data-go="hub">🎮 ألعاب أخرى</button></div></div>`;
    E.say(won ? 'أحسنت!' : 'حاول مرة ثانية');
  });
}

/* ---------- input ---------- */
function bind() {
  addEventListener('keydown', e => {
    if (!E || E.end || $('p3Play').hidden) return;
    if (e.key === 'Escape') { location.hash = R(E.id); return; }
    E.keys.add(e.key); if (E.g.key && E.g.key(e.key, E) !== false) e.preventDefault();
    if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault();
  });
  addEventListener('keyup', e => { if (E) E.keys.delete(e.key); });
  const pl = $('p3Play'), joy = $('p3Joy');
  let sw = null, jp = null;
  pl.addEventListener('pointerdown', e => {
    if (!E || E.end) return;
    if (e.target.closest('#p3Joy')) { jp = e.pointerId; joy.setPointerCapture(e.pointerId); moveJoy(e); return; }
    if (e.target.closest('button, .p3-tw, .p3-side')) return;
    sw = { x: e.clientX, y: e.clientY, t: performance.now() };
  });
  pl.addEventListener('pointermove', e => { if (jp === e.pointerId) moveJoy(e); });
  const endJoy = e => { if (jp === e.pointerId) { jp = null; if (E) E.joy.x = E.joy.y = 0; joy.querySelector('i').style.transform = ''; } };
  pl.addEventListener('pointerup', e => {
    endJoy(e); if (!sw || !E || E.end) return sw = null;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 30) { if (E.g.swipe) E.g.swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy < 0 ? 'up' : 'down'), E); return; }
    if (E.g.tap) { // what was tapped in the 3D world
      const { THREE } = G3.T, r = $('p3Canvas').getBoundingClientRect(), ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), E.cam);
      const hits = ray.intersectObjects(E.tapTargets || [], true); let o = hits[0] && hits[0].object;
      while (o && !o.userData.tap) o = o.parent;
      E.g.tap(o ? o.userData.tap : null, E);
    }
  });
  pl.addEventListener('pointercancel', endJoy);
  function moveJoy(e) {
    const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R0 = r.width / 2;
    let x = (e.clientX - cx) / R0, y = (e.clientY - cy) / R0; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    E.joy.x = x; E.joy.y = y; joy.querySelector('i').style.transform = `translate(${x * R0 * 0.55}px, ${y * R0 * 0.55}px)`;
  }
  pl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k && E && !E.end) { E.g.key && E.g.key(b.dataset.k, E); }
    else if (b.dataset.ans != null && E && E.onAns) { const f = E.onAns; f(+b.dataset.ans); }
    else if (b.dataset.say != null && E && E.cardSay) HS.speak(E.cardSay);
    else if (b.dataset.go === 'again' && E) { HS.fx('tap'); start(E.id); }
    else if (b.dataset.go === 'menu' || b.dataset.exit != null) location.hash = R(CUR.menu || '');
    else if (b.dataset.go === 'hub') location.hash = R();
  });
  $('p3Menu').addEventListener('click', menuClick);
  $('p3Menu').addEventListener('change', e => { if (e.target.id === 'p3Read') { setOf(CUR.menu).read = e.target.checked; HS.save(); } });
}
bind();

function show(sub) {
  const m = /^([a-z]+)(-play)?$/.exec(sub || '');
  if (m && GAMES[m[1]] && m[2]) { CUR.menu = m[1]; start(m[1]); return; }
  stop(); $('p3Play').hidden = true; $('p3Menu').hidden = false;
  if (m && GAMES[m[1]]) { CUR.menu = m[1]; setup(m[1]); } else { CUR.menu = null; hub(); }
  window.scrollTo(0, 0);
}
APPS.play3d = {
  open(sub) { show(sub || ''); },
  close() { stop(); $('p3Play').hidden = true; },
  games: () => D0.ORDER.filter(id => GAMES[id]).map(id => ({ route: R(id), title: GAMES[id].name, em: GAMES[id].em, sub: GAMES[id].sub, type: 'extra', stars: setOf(id).best || null })),
  /** for checks */
  _E: () => E, _games: GAMES
};
