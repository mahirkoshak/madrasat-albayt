/* ============================================================
   سباق الأسئلة — a 3D endless runner where the answer is the move.
   The child runs down a three-lane desert road; each question puts up one glowing gate per answer and the child
   steers through the right one. Nothing is hurt: a wrong gate costs a heart and shows the right answer,
   a right gate gives coins, speed and the combo flame (×2…×5 coins). Between questions: coins, crates and fences to jump,
   and power-ups (🧲 magnet, ⭐ double coins, ❤️ heart or 🛡️ shield). Coins unlock new runners.
   Questions come from the school units (HS.G3), three.js and the CC0 models from assets/3d/.
   Routes: app-runner (menu) · app-runner-play (the race)
   ============================================================ */
const D0 = APPDATA.runner;
const G3 = HS.G3;
const $ = id => document.getElementById(id);
const esc = HS.esc;
const ar = n => HS.toAr(n);
const R = sub => 'app-runner' + (sub ? '-' + sub : '');
const LANE = 2.3;
const COLORS = [0x2f6fe4, 0x8a4fe0, 0xf08a1c];   // gate colours, left → right: blue, purple, orange (never green)
const CSS_COLORS = ['#2f6fe4', '#8a4fe0', '#f08a1c'];
const RUNNER = Object.fromEntries(D0.RUNNERS.map(r => [r.id, r]));
const D = () => G3.wallet();
const RUN_EM = G3.EM;
const years = () => G3.years(), racePool = set => G3.racePool(set);
const POWER = { magnet: ['🧲', 'مغناطيس', 8, 0x5aa9ff, 'Gem_Blue'], double: ['⭐', 'عملات مضاعفة', 8, 0xffd23f, 'Star'], heart: ['❤️', 'قلب', 0, 0xff6fae, 'Heart'] };

/* ---------- menu ---------- */
function menu() {
  const d = D(), ys = years();
  if (!d.year || !ys.some(y => y.id === d.year)) { const g = HS.gradeOf(HS.current()); d.year = (ys.find(y => y.id === g) || ys.find(y => y.id === 'g4') || ys[0] || {}).id; }
  const y = ys.find(x => x.id === d.year) || ys[0];
  if (!d.subject || (d.subject !== 'all' && !(y && y.subjects.some(s => s.id === d.subject)))) d.subject = 'all';
  if (d.read == null) d.read = ['g1', 'g2', 'g3'].includes(d.year);
  const n = y ? racePool({ year: d.year, subject: d.subject }).length : 0;
  const chip = (on, attr, label) => `<button type="button" class="rn-chip${on ? ' on' : ''}" ${attr} aria-pressed="${on}">${label}</button>`;
  $('rnMenu').innerHTML = `
    <header class="rn-top"><div class="rn-title"><span class="rn-logo" aria-hidden="true">🏃</span><div><h1>سباق الأسئلة</h1>
      <p>اركض في عالم ثلاثي الأبعاد، واعبر البوابة التي عليها الجواب الصحيح.</p></div></div>
      <div class="rn-purse" aria-label="عملات السباق">🪙 <b>${ar(d.coins)}</b></div></header>
    <section class="rn-sec"><h2>من أي صف؟</h2><div class="rn-chips">${ys.map(x => chip(x.id === d.year, `data-year="${x.id}"`, `${esc(x.em)} ${esc(x.name)}`)).join('')}</div></section>
    ${y ? `<section class="rn-sec"><h2>أي مادة؟</h2><div class="rn-chips">${chip(d.subject === 'all', 'data-sub="all"', '🎲 كل المواد')}${y.subjects.map(s => chip(s.id === d.subject, `data-sub="${s.id}"`, `${esc(s.em)} ${esc(s.name)}`)).join('')}</div>
      <p class="rn-note">${HS.count(n, ['سؤال', 'سؤالان', 'أسئلة', 'سؤالًا'])} جاهزة لهذا الاختيار. كل سباق ${ar(D0.PER_RACE)} أسئلة.</p></section>` : ''}
    <section class="rn-sec"><h2>اختر عدّاءك</h2><div class="rn-runners">${D0.RUNNERS.map(r => {
      const own = d.own.includes(r.id), on = r.id === d.pick, can = d.coins >= r.cost;
      return `<button type="button" class="rn-run${on ? ' on' : ''}${own ? '' : ' locked'}" data-runner="${r.id}" aria-pressed="${on}">
        <span class="rn-run-em" aria-hidden="true">${RUN_EM[r.id] || '🏃'}</span><b>${esc(r.name)}</b>
        <small>${own ? (on ? 'مختار ✓' : 'اضغط لاختياره') : `🔒 ${ar(r.cost)} 🪙${can ? ' · اضغط للشراء' : ''}`}</small></button>`; }).join('')}</div></section>
    <section class="rn-sec rn-go">
      <label class="rn-read"><input type="checkbox" id="rnRead" ${d.read ? 'checked' : ''}> 🔊 اقرأ لي الأسئلة بصوت</label>
      <button type="button" class="rn-start" data-go="play" ${n < 3 ? 'disabled' : ''}>🏁 ابدأ السباق</button>
      <p class="rn-how">⬅️ ➡️ لتغيير المسار · ⬆️ أو المسافة للقفز · على الجوال: اسحب بإصبعك أو استخدم الأزرار</p>
      <p><button type="button" class="rn-link" data-nav="app-play3d">🎮 ألعاب ثلاثية الأبعاد أخرى</button></p></section>`;
}
function menuClick(e) {
  const d = D(), b = e.target.closest('button'); if (!b) return;
  if (b.dataset.nav) { HS.fx('tap'); location.hash = b.dataset.nav; return; }
  if (b.dataset.year) { d.year = b.dataset.year; d.subject = 'all'; d.read = ['g1', 'g2', 'g3'].includes(d.year); }
  else if (b.dataset.sub) d.subject = b.dataset.sub;
  else if (b.dataset.runner) {
    const r = RUNNER[b.dataset.runner];
    if (d.own.includes(r.id)) d.pick = r.id;
    else if (d.coins >= r.cost) { d.coins -= r.cost; d.own.push(r.id); d.pick = r.id; HS.fx('win'); HS.toast(`🎉 صار ${esc(r.name)} من عدّائيك!`); }
    else { HS.fx('no'); HS.toast(`تحتاج ${ar(r.cost - d.coins)} 🪙 أخرى. اجمعها في السباق!`); return; }
  } else if (b.dataset.go === 'play') { HS.fx('tap'); location.hash = R('play'); return; }
  else return;
  HS.fx('tap'); HS.save(); menu();
}


/* ---------- the world (made once, kept between races) ---------- */
let V = null;
function view() {
  if (V) return V;
  const { THREE } = G3.T, canvas = $('rnCanvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  G3.tune(renderer); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
  const sky = G3.sky(scene, { near: 55, far: 170 });
  scene.add(new THREE.HemisphereLight(0xe8f4ff, 0xd9b77e, 1.15));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.3); sun.castShadow = true;
  sun.shadow.mapSize.set(G3.hq() ? 2048 : 1024, G3.hq() ? 2048 : 1024); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 }); sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);
  // sand all around, with soft dunes far on each side
  const sandTex = G3.sand(); sandTex.repeat.set(30, 40);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(260, 340), new THREE.MeshLambertMaterial({ map: sandTex }));
  sand.rotation.x = -Math.PI / 2; sand.position.y = -0.03; sand.receiveShadow = true; scene.add(sand);
  const dunes = [-1, 1].map(side => {
    const g = new THREE.PlaneGeometry(90, 340, 30, 60); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), edge = Math.min(1, Math.max(0, (Math.abs(x + 45 * side) - 8) / 38)); p.setY(i, (Math.sin(z * .06 + x * .09) * 1.6 + Math.sin(z * .021) * 2.2 + 3.8) * edge * edge * 1.6); }
    g.computeVertexNormals(); const t = G3.sand('#efc883', '#e1b16a'); t.repeat.set(12, 40);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t })); m.position.x = side * 52; m.receiveShadow = true; scene.add(m); return m;
  });
  // the road: warm stone, white lane lines, orange kerbs
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 512, 0); grd.addColorStop(0, '#f6e3c0'); grd.addColorStop(.5, '#fff4dd'); grd.addColorStop(1, '#f6e3c0');
  g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(160,120,70,${Math.random() * .08})`; g.fillRect(Math.random() * 512, Math.random() * 512, 3, 3); }
  g.strokeStyle = 'rgba(190,150,100,.25)'; g.lineWidth = 2; for (let y = 0; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = '#ffffff'; [512 / 3, 1024 / 3].forEach(x => { g.fillRect(x - 5, 40, 10, 180); g.fillRect(x - 5, 296, 10, 180); });
  for (let y = 0; y < 512; y += 64) { g.fillStyle = (y / 64) % 2 ? '#ffffff' : '#f08a1c'; g.fillRect(0, y, 18, 64); g.fillRect(494, y, 18, 64); }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 36); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const track = new THREE.Mesh(new THREE.PlaneGeometry(LANE * 3 + 1.1, 300), new THREE.MeshLambertMaterial({ map: tex }));
  track.rotation.x = -Math.PI / 2; track.receiveShadow = true; scene.add(track);
  V = { renderer, scene, cam, sun, sand, sandTex, dunes, track, tex, sky };
  V.size = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (V.post) V.post.size(w, h); };
  addEventListener('resize', () => { if (G) V.size(); });
  return V;
}

/* ---------- one race ---------- */
let G = null, raf = 0, HUD = null;
const say = (t, lang) => { if (D().read) HS.speak([[t, lang || 'ar']]); };
async function start() {
  const d = D(); stop();
  $('rnPlay').hidden = false; $('rnLoad').hidden = false; $('rnLoad').textContent = 'جارٍ تجهيز السباق…'; $('rnQ').innerHTML = ''; $('rnQ').className = 'rn-q'; $('rnMsg').innerHTML = '';
  const qs = racePool({ year: d.year, subject: d.subject });
  if (qs.length < 3) { location.hash = R(); return; }
  try {
    await G3.load(); const { THREE } = G3.T, v = view();
    if (!v.post) v.post = await G3.post(v.renderer, v.scene, v.cam);
    const r = RUNNER[d.pick] || RUNNER.robot;
    const glow = (o, color, k = 0.5) => { o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive = new THREE.Color(color); m.material.emissiveIntensity = k; } }); return o; };
    const [hero, coin, crate, rock, fence, flag, gem, star, heart, ...scen] = await Promise.all([G3.hero(), G3.prop('Coin', 0.75), G3.prop('Cube_Crate', 1.0), G3.prop('Rock_2', 0.9), G3.prop('Fence_Middle', 0.9), G3.prop('Goal_Flag', 3.4),
      G3.prop('Gem_Blue', 0.9), G3.prop('Star', 0.9), G3.prop('Heart', 0.8),
      ...['PalmTree_1', 'PalmTree_2', 'PalmTree_1', 'Bush_Fruit', 'Rock_1', 'Tree_Fruit', 'Plant_Large', 'Rock_Moss_1'].map((n, i) => G3.prop(n, [5.6, 5, 6.2, 1.3, 1.1, 4.4, 1.6, 1.0][i]))]);
    const clouds = await Promise.all(['Cloud_1', 'Cloud_2', 'Cloud_3'].map(n => G3.prop(n, 2.4)));
    if (location.hash !== '#' + R('play')) return;
    glow(coin, 0x8a5a00, 0.55); glow(gem, 0x2a6fd8, 0.9); glow(star, 0xb88a00, 0.8); glow(heart, 0xc0306a, 0.7);
    const white = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xe8f2ff, emissiveIntensity: 0.6 });
    clouds.forEach(c => c.traverse(m => { if (m.isMesh) { m.material = white; m.castShadow = false; } }));
    const world = new THREE.Group(); v.scene.add(world);
    world.add(hero.P);
    const scenery = [];
    for (let i = 0; i < 44; i++) { const o = scen[i % scen.length].clone(true), side = i % 2 ? 1 : -1; o.position.set(side * (6.6 + Math.random() * 16), 0, -i * 6 - Math.random() * 4); o.rotation.y = Math.random() * 6.3; world.add(o); scenery.push(o); }
    for (let i = 0; i < 12; i++) { const o = clouds[i % 3].clone(true); o.position.set((Math.random() - .5) * 90, 14 + Math.random() * 10, -i * 20); o.scale.multiplyScalar(1.6 + Math.random() * 1.4); o.userData.cloud = 1; world.add(o); scenery.push(o); }
    const sparks = G3.sparks(world);
    G = { r, hero, P: hero.P, world, sparks, coin, crate, rock, fence, flag, power: { magnet: gem, double: star, heart }, qs, asked: 0, total: Math.min(D0.PER_RACE, qs.length), right: 0, wrong: [], log: [],
      hearts: 3, coins: 0, streak: 0, best: 0, z: 0, x: 0, lane: 0, y: 0, vy: 0, base: 9, speed: 9, slow: 0, shake: 0, items: [], scenery, phase: 'wait', next: 34, q: null, on: true, t: 0, end: false, again: 0,
      fx: { magnet: 0, double: 0, shield: 0 }, nextPower: 70 };
    G.bubble = new THREE.Mesh(new THREE.SphereGeometry(r.h * 0.75, 20, 14), new THREE.MeshBasicMaterial({ color: 0x5aa9ff, transparent: true, opacity: .22, depthWrite: false }));
    G.bubble.position.y = r.h * 0.5; G.bubble.visible = false; hero.P.add(G.bubble);
    hero.play('idle');
    if (!HUD) HUD = G3.hud($('rnPlay'));
    v.size(); $('rnLoad').hidden = true; hud();
    coinsRow(-14); coinsRow(-26);
    raf = requestAnimationFrame(frame);
    G3.countdown($('rnPlay'), () => { if (!G) return; G.phase = 'run'; G.hero.play('run'); say('هيا نلعب!'); });
  } catch (e) {
    console.error(e);
    $('rnLoad').innerHTML = 'تعذّر تحميل السباق. تأكد من الاتصال بالإنترنت ثم جرّب مرة ثانية.<br><button type="button" class="rn-btn" data-go="menu">رجوع</button>';
  }
}
function stop() {
  cancelAnimationFrame(raf); raf = 0;
  if (G) { G.on = false; if (G.world && V) V.scene.remove(G.world); G = null; }
  document.querySelectorAll('#rnPlay .g3-count, #rnPlay .g3-pop').forEach(e => e.remove());
  HS.stopSpeak && HS.stopSpeak();
}
const play = (k, once) => G.hero.play(k, once);
const mult = () => Math.min(5, Math.max(1, G.streak)) * (G.fx.double > 0 ? 2 : 1);
function hud() {
  const fx = Object.entries(G.fx).filter(([k, t]) => t > 0).map(([k, t]) => k === 'shield' ? '🛡️' : `${POWER[k][0]} ${ar(Math.ceil(t))}`);
  HUD.set({ hearts: G.hearts, max: 3, coins: G.coins, total: G.total, log: G.log, combo: G.streak,
    chips: [`🏃 ${ar(Math.round(-G.z))} م`, ...fx] });
}
let msgT = 0;
function msg(html, ms = 1600, kind = '') { const m = $('rnMsg'); m.className = 'rn-msg on ' + kind; m.innerHTML = html; clearTimeout(msgT); msgT = setTimeout(() => { m.className = 'rn-msg'; }, ms); }
const pop = (html, at, cls) => G3.pop(html, at, V.cam, $('rnPlay'), cls);

function add(obj, z, lane, kind, extra) { obj.position.x = lane * LANE; obj.position.z = z; G.world.add(obj); const it = Object.assign({ obj, z, lane, kind }, extra); G.items.push(it); return it; }
/** a row of coins in one lane; with all = true, the same row in all three lanes (while a question is up, so coins never point to a gate) */
function coinsRow(z0, all) { const lanes = all ? [-1, 0, 1] : [Math.floor(Math.random() * 3) - 1];
  lanes.forEach(lane => { for (let i = 0; i < 5; i++) { const c = add(G.coin.clone(true), G.z + z0 - i * 1.6, lane, 'coin'); c.obj.position.y = 0.6; } }); }
/** crates and rocks to jump, a low fence across one lane, or crates in two lanes to steer round */
function obstacle(z) {
  const k = Math.random(), lane = Math.floor(Math.random() * 3) - 1;
  if (k < 0.25) { const lanes = G3.shuffle([-1, 0, 1]).slice(0, 2); lanes.forEach(l => add(G.crate.clone(true), z, l, 'block')); }
  else if (k < 0.5) { const f = G.fence.clone(true); f.scale.x = 1.6; add(f, z, lane, 'block'); }
  else add((Math.random() < .5 ? G.crate : G.rock).clone(true), z, lane, 'block');
}
function powerUp(z) {
  const kind = G.hearts < 3 && Math.random() < .35 ? 'heart' : Math.random() < .5 ? 'magnet' : 'double';
  const it = add(G.power[kind].clone(true), z, Math.floor(Math.random() * 3) - 1, 'power', { power: kind }); it.obj.position.y = 0.9;
}

/** a glowing arch per answer, far enough ahead to read the question */
function gateArch(text, color, css) {
  const { THREE } = G3.T, g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: .4, metalness: .1 });
  [-1, 1].forEach(s => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 3.6, 12), mat); p.position.set(s * 1.02, 1.8, 0); p.castShadow = true; g.add(p);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), mat); cap.position.set(s * 1.02, 3.65, 0); g.add(cap); });
  const board = G3.sign(text, css, 2.2, 1.1); board.position.set(0, 3.05, 0.04); g.add(board);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.4), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .35, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03; g.add(floor);
  g.userData = { mat, board, floor }; return g;
}
function ask() {
  const q = G.qs[G.asked % G.qs.length]; G.q = q; G.asked++;
  const n = q.opts.length, lanes = n === 2 ? [-1, 1] : [-1, 0, 1], cols = n === 2 ? [0, 2] : [0, 1, 2];
  const read = Math.min(14, 5 + q.q.length / 11 + q.opts.join('').length / 25), dist = Math.max(48, G.speed * read);
  const z = G.z - dist;
  G.gate = { z, dist, lanes, q, parts: [] };
  // coins already on the road must not lead to one gate
  for (let i = G.items.length - 1; i >= 0; i--) { const it = G.items[i]; if ((it.kind === 'coin' || it.kind === 'power' || it.kind === 'block') && it.obj.position.z < G.z - 6) { G.world.remove(it.obj); G.items.splice(i, 1); } }
  lanes.forEach((lane, i) => G.gate.parts.push(add(gateArch(q.opts[i], COLORS[cols[i]], CSS_COLORS[cols[i]]), z, lane, 'gate', { opt: i })));
  if (n === 2) { const m = new G3.T.THREE.Mesh(new G3.T.THREE.ConeGeometry(0.5, 1.2, 8), new G3.T.THREE.MeshLambertMaterial({ color: 0xffffff })); m.position.y = 0.6; G.gate.parts.push(add(m, z, 0, 'mid')); }
  const chips = lanes.map((lane, i) => `<span style="--c:${CSS_COLORS[cols[i]]}" dir="auto">${esc(q.opts[i])}</span>`).join('');
  $('rnQ').innerHTML = `<div class="rn-qt" dir="auto">${esc(q.q)}</div><div class="rn-opts" dir="ltr">${chips}</div><div class="rn-meter"><i></i></div><button type="button" class="rn-say" data-say aria-label="اقرأ السؤال">🔊</button>`;
  $('rnQ').classList.add('on'); hud();
  say(q.q, q.lang);
  G.phase = 'ask';
}
function judge() {
  const gt = G.gate, lane = Math.max(-1, Math.min(1, Math.round(G.x / LANE)));
  const hit = gt.parts.find(p => p.kind === 'gate' && p.lane === lane);
  if (!hit) {                         // the middle lane between two gates: the gates move ahead again
    gt.parts.forEach(p => { p.z -= 34; p.obj.position.z = p.z; }); gt.z -= 34;
    msg('↔️ اختر بوابة: يمين أو يسار', 1800); HS.fx('tap'); return;
  }
  const q = gt.q, ok = hit.opt === q.ok, at = hit.obj.position.clone().setY(2.6);
  if (ok) {
    G.right++; G.streak++; G.best = Math.max(G.best, G.streak); G.log.push(true);
    const bonus = 5 * mult(); G.coins += bonus;
    G.base = Math.min(15, G.base + 0.45); G.sparks.burst(at, 46, [CSS_COLORS[0], 0xffd23f, 0xffffff, 0xff6fae], 7);
    hit.obj.userData.mat.emissiveIntensity = 2.2; hit.flash = 1;
    HS.fx(G.streak >= 3 ? 'combo' : 'ok'); pop(`+${ar(bonus)} 🪙`, at);
    msg(`✅ أحسنت!${G.streak >= 2 ? ` 🔥 ×${ar(Math.min(5, G.streak))}` : ''}`, 1300, 'ok'); jump(true);
  } else {
    G.streak = 0; G.hearts--; G.slow = 1.2; G.shake = .45; G.wrong.push(q); G.log.push(false); HS.fx('no'); play('hit', true);
    setTimeout(() => G && G.on && !G.end && play('run'), 650);
    G.sparks.burst(at, 16, [0xff6fae, 0xffffff], 4); pop('💔', at, 'bad');
    msg(`الجواب الصحيح: <b dir="auto">${esc(q.opts[q.ok])}</b>`, 2600, 'no');
    if (G.again < 3 && G.qs.length > G.total) { G.qs.splice(G.asked + 2, 0, q); G.total++; G.again++; }   // a missed question comes back once in the same race
  }
  gt.parts.forEach(p => { if (p.kind === 'mid' || p.opt !== q.ok) p.fade = 1; else if (!ok) p.obj.userData.mat.emissiveIntensity = 1.2; });
  G.gate = null; G.q = null; $('rnQ').classList.remove('on'); hud();
  G.phase = 'run'; G.next = G.z - 24;
  if (G.hearts <= 0) setTimeout(() => finish(false), 900);
  else if (G.asked >= G.total) { G.phase = 'goal'; const f = G.z - 34; [-1, 1].forEach(s => add(G.flag.clone(true), f, s * 1.7, 'flag')); G.goalZ = f; }
}
function jump(auto) { if (G.y > 0.01 || G.end || G.phase === 'wait') return; G.vy = auto ? 8 : 9.8; play('jump', true); }

function frame(t) {
  if (!G || !G.on) return; raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, G.t ? (t - G.t) / 1000 : 0.016); G.t = t;
  step(dt); V.post.render();
}
function step(dt) {
  const g = G, v = V;
  g.hero.mixer.update(dt); g.sparks.update(dt);
  const moving = g.phase !== 'wait';
  if (!g.end && moving) {
    g.speed += (g.base + Math.min(2, -g.z / 900) - g.speed) * Math.min(1, dt * 2);
    const sp = g.speed * (g.slow > 0 ? 0.55 : 1); g.slow -= dt; g.z -= sp * dt;
    for (const k in g.fx) if (k !== 'shield' && g.fx[k] > 0) { g.fx[k] -= dt; if (g.fx[k] <= 0) hud(); }
  } else if (g.end) { g.speed = Math.max(0, g.speed - 14 * dt); g.z -= g.speed * dt; }
  g.x += (g.lane * LANE - g.x) * Math.min(1, dt * 12);
  if (g.y > 0 || g.vy > 0) { g.vy -= 26 * dt; g.y += g.vy * dt; if (g.y <= 0) { g.y = 0; g.vy = 0; if (!g.end) { play('run'); for (let i = 0; i < 6; i++) g.sparks.trail(g.P.position.clone().setY(.1), 0xe8c98e, .5, .5); } } }
  g.P.position.set(g.x, g.y, g.z);
  g.P.rotation.y = g.end ? Math.min(Math.PI, g.P.rotation.y + dt * 4) : (g.lane * LANE - g.x) * -0.12;
  if (moving && !g.end && g.y === 0 && Math.random() < .5) g.sparks.trail(g.P.position.clone().add(new G3.T.THREE.Vector3(0, .1, .4)), 0xf3d49a, .32, .4, new G3.T.THREE.Vector3((Math.random() - .5), Math.random() * .6, 2));
  if (g.fx.magnet > 0 && Math.random() < .3) g.sparks.trail(g.P.position.clone().setY(1), 0x5aa9ff, .35, .6);
  g.bubble.visible = !!g.fx.shield; if (g.fx.shield) g.bubble.rotation.y += dt;
  // camera: a little wider and lower when fast, shakes on a hit
  const fast = Math.max(0, (g.speed - 10) / 6);
  v.cam.fov = (v.cam.aspect < 1 ? 74 : 60) + fast * 8; v.cam.updateProjectionMatrix();
  g.shake = Math.max(0, g.shake - dt); const sh = g.shake * 0.5;
  v.cam.position.set(g.x * 0.55 + (Math.random() - .5) * sh, 4.2 - fast * .3 + g.y * 0.3 + (Math.random() - .5) * sh, g.z + 7.6);
  v.cam.lookAt(g.x * 0.3, 1.4, g.z - 9);
  v.sky.position.copy(v.cam.position);
  v.sun.position.set(g.x + 10, 20, g.z + 6); v.sun.target.position.set(g.x, 0, g.z - 4);
  v.track.position.z = g.z - 110; v.tex.offset.y = -(g.z - 110) / 300 * 36 % 1;
  v.sand.position.z = g.z - 130; v.sandTex.offset.y = (-(g.z - 130) / 340 * 40) % 1;
  v.dunes.forEach(d => d.position.z = g.z - 130);
  $('rnPlay').style.setProperty('--speed', Math.min(1, Math.max(0, (g.speed - 11) / 5)).toFixed(2));
  g.scenery.forEach(o => { if (o.position.z > g.z + 12) o.position.z -= o.userData.cloud ? 240 : 264; });
  // what comes next
  if (g.phase === 'run' && g.z <= g.next && g.asked < g.total && g.hearts > 0) ask();
  if (g.phase === 'run' || g.phase === 'ask') {
    if (!g.spawnZ || g.z < g.spawnZ) { g.spawnZ = g.z - 9; const ahead = g.z - 42;
      if (g.phase === 'ask') { if (ahead - 8 > g.gate.z + 20 && Math.random() < .4) coinsRow(-42, true); }   // while a question is up: even rows across all lanes only
      else if (g.z < g.nextPowerZ || (g.nextPowerZ == null && -g.z > g.nextPower)) { g.nextPowerZ = g.z - 140 - Math.random() * 80; powerUp(ahead); }
      else if (Math.random() < .5) coinsRow(-42); else if (g.z < -40 && Math.random() < .75) obstacle(ahead); }
  }
  if (g.phase === 'ask' && g.gate) {
    const left = (g.z - g.gate.z) / g.gate.dist, m = document.querySelector('#rnQ .rn-meter i'); if (m) m.style.width = (Math.max(0, Math.min(1, 1 - left)) * 100) + '%';
    if (g.z <= g.gate.z) judge();
  }
  if (g.phase === 'goal' && g.z <= g.goalZ) { g.phase = 'done'; g.sparks.burst(g.P.position.clone().setY(2.5), 90, [0xffd23f, 0xff6fae, 0x5aa9ff, 0xffffff], 9); finish(true); }
  // items
  const T3 = G3.T.THREE;
  for (let i = g.items.length - 1; i >= 0; i--) {
    const it = g.items[i], o = it.obj, dz = o.position.z - g.z, dx = o.position.x - g.x;
    if (it.kind === 'coin') {
      o.rotation.y += dt * 4;
      if (g.fx.magnet > 0 && dz < 0 && dz > -14) { o.position.x += (g.x - o.position.x) * Math.min(1, dt * 6); o.position.z += (g.z - o.position.z) * Math.min(1, dt * 3); o.position.y += (g.y + .8 - o.position.y) * dt * 4; }
      if (Math.abs(o.position.z - g.z) < 0.8 && Math.abs(o.position.x - g.x) < 0.9 && Math.abs(o.position.y - g.y) < 1.6) {
        const c = g.fx.double > 0 ? 2 : 1; g.coins += c;   /* the combo multiplies the gate bonus, ⭐ doubles every coin */ HS.fx('tap'); g.sparks.burst(o.position, 6, [0xffd23f, 0xffffff], 2.5); if (c > 1) pop(`+${ar(c)}`, o.position.clone().setY(1.5)); hud(); g.world.remove(o); g.items.splice(i, 1); continue; }
    }
    if (it.kind === 'power') {
      o.rotation.y += dt * 2.5; o.position.y = 0.9 + Math.sin(g.t / 250) * .2; if (Math.random() < .2) g.sparks.trail(o.position, POWER[it.power][3], .3, .5);
      if (Math.abs(dz) < 0.9 && Math.abs(dx) < 1 && g.y < 1.8) {
        const p = it.power;
        if (p === 'heart') { if (g.hearts < 3) { g.hearts++; pop('❤️ +١', o.position.clone().setY(1.8)); } else { g.fx.shield = 1; pop('🛡️', o.position.clone().setY(1.8)); } }
        else { g.fx[p] = POWER[p][2]; pop(`${POWER[p][0]} ${POWER[p][1]}`, o.position.clone().setY(1.8)); }
        HS.fx('combo'); g.sparks.burst(o.position, 30, [POWER[p][3], 0xffffff], 5); hud(); g.world.remove(o); g.items.splice(i, 1); continue;
      }
    }
    if (it.kind === 'block' && !it.done && Math.abs(dz) < 0.75 && Math.abs(dx) < 1.0 && g.y < 0.85) {
      it.done = true;
      if (g.fx.shield) { g.fx.shield = 0; g.sparks.burst(o.position.clone().setY(1), 24, [0x5aa9ff, 0xffffff], 5); pop('🛡️', o.position.clone().setY(1.6)); g.world.remove(o); g.items.splice(i, 1); hud(); continue; }
      g.slow = 1; g.shake = .3; g.streak = Math.max(0, g.streak - 1); HS.fx('no'); play('hit', true); setTimeout(() => G && G.on && !G.end && play('run'), 600); msg('💥 اقفز فوقها! ⬆️', 1100); hud();
    }
    if (it.kind === 'gate') { const u = o.userData; if (u.mat && !it.fade && !it.flash) u.mat.emissiveIntensity = 0.35 + Math.max(0, 1 - Math.abs(dz) / 22) * 0.8 + Math.sin(g.t / 160) * .1; if (it.flash) { it.flash -= dt; u.mat.emissiveIntensity = 0.5 + it.flash * 2; if (it.flash <= 0) it.flash = 0; } }
    if (it.fade) { it.fade -= dt * 1.5; o.scale.setScalar(Math.max(0.01, it.fade)); }
    if (o.position.z > g.z + 10 || (it.fade != null && it.fade <= 0)) { g.world.remove(o); g.items.splice(i, 1); }
  }
}
function finish(won) {
  if (!G || G.end) return; G.end = true; $('rnQ').classList.remove('on');
  play(won ? 'win' : 'idle');
  const d = D(), n = G.right / Math.max(1, G.asked), stars = !won ? 1 : n >= 0.9 ? 3 : n >= 0.6 ? 2 : 1;
  const bonus = won ? 20 : 0; G.coins += bonus; d.coins += G.coins; d.races++; d.best = Math.max(d.best, G.right);
  const dist = Math.round(-G.z), newBest = dist > (d.far || 0); if (won) d.far = Math.max(d.far || 0, dist);
  HS.addStars(stars); HS.markPractice(); HS.save(); if (won) { HS.fx('win'); if (stars === 3) HS.party(); }
  const wrong = [...new Map(G.wrong.map(q => [q.q, q])).values()];
  setTimeout(() => {
    if (!G) return;
    $('rnMsg').className = 'rn-msg'; $('rnQ').innerHTML = '';
    $('rnLoad').hidden = false;
    $('rnLoad').innerHTML = `<div class="rn-end">${HS.kidCheer()}<h2>${won ? '🏁 وصلت خط النهاية!' : 'انتهت القلوب، أحسنت المحاولة!'}</h2>
      <div class="rn-stars">${'⭐'.repeat(stars)}<span>${'⭐'.repeat(3 - stars)}</span></div>
      <div class="rn-res"><div><b>${ar(G.right)}/${ar(G.asked)}</b><small>إجابات صحيحة</small></div><div><b>${ar(G.coins)} 🪙</b><small>عملات${bonus ? ' مع مكافأة الوصول' : ''}</small></div>
        <div><b>🔥 ×${ar(Math.min(5, G.best))}</b><small>أطول سلسلة</small></div><div><b>${ar(dist)} م</b><small>${won && newBest ? '🏆 أطول مسافة لك!' : 'المسافة'}</small></div></div>
      ${wrong.length ? `<div class="rn-review"><b>نراجع معًا:</b>${wrong.slice(0, 4).map(q => `<p><span dir="auto">${esc(q.q)}</span><br>✔️ <b dir="auto">${esc(q.opts[q.ok])}</b></p>`).join('')}</div>` : ''}
      <div class="rn-row"><button type="button" class="rn-btn main" data-go="again">🔁 سباق جديد</button><button type="button" class="rn-btn" data-go="menu">🏪 العدّاؤون والإعدادات</button></div></div>`;
    say(won ? 'أحسنت!' : 'حاول مرة ثانية');
  }, won ? 2200 : 1200);
}

/* ---------- controls ---------- */
function key(e) {
  if (!G || G.end || $('rnPlay').hidden) return;
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') G.lane = Math.max(-1, G.lane - 1);
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') G.lane = Math.min(1, G.lane + 1);
  else if (k === 'ArrowUp' || k === ' ' || k === 'w' || k === 'W') jump();
  else if (k === 'Escape') { location.hash = R(); return; }
  else return;
  e.preventDefault();
}
let sw = null;
function bind() {
  addEventListener('keydown', key);
  const pl = $('rnPlay');
  pl.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; sw = { x: e.clientX, y: e.clientY }; });
  pl.addEventListener('pointerup', e => {
    if (!sw || !G || G.end) return sw = null; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    if (Math.abs(dx) > Math.abs(dy)) G.lane = Math.max(-1, Math.min(1, G.lane + (dx > 0 ? 1 : -1))); else if (dy < 0) jump();
  });
  pl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k && G && !G.end) { if (b.dataset.k === 'jump') jump(); else G.lane = Math.max(-1, Math.min(1, G.lane + (b.dataset.k === 'right' ? 1 : -1))); }
    else if (b.dataset.say != null && G && G.q) HS.speak([[G.q.q, G.q.lang]]);
    else if (b.dataset.go === 'again') { HS.fx('tap'); start(); }
    else if (b.dataset.go === 'menu' || b.dataset.exit != null) location.hash = R();
  });
  $('rnMenu').addEventListener('click', menuClick);
  $('rnMenu').addEventListener('change', e => { if (e.target.id === 'rnRead') { D().read = e.target.checked; HS.save(); } });
}
bind();

function show(sub) {
  if (sub === 'play') { $('rnMenu').hidden = true; start(); }
  else { stop(); $('rnPlay').hidden = true; $('rnMenu').hidden = false; menu(); window.scrollTo(0, 0); }
}
APPS.runner = {
  open(sub) { show(sub || ''); },
  close() { stop(); $('rnPlay').hidden = true; },
  games: () => [{ route: R(), title: 'سباق الأسئلة ثلاثي الأبعاد', em: '🏃', sub: 'اعبر بوابة الجواب الصحيح', type: 'extra' }],
  /** for checks */
  _pool: racePool, _years: years, _state: () => G, _coinLanes: () => G ? G.items.filter(i => i.kind === 'coin' && i.obj.position.z < G.z - 2).map(i => [i.lane, i.obj.position.z]) : []
};
