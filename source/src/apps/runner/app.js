/* ============================================================
   سباق الأسئلة — a 3D endless runner where the answer is the move.
   The child runs down a three-lane track; each question puts up one gate per answer and the child
   steers through the right one. No enemies, nothing gets hurt: a wrong gate costs a heart and shows
   the right answer, a right gate gives coins and speed. Coins unlock new runners (robot, kid, animals, dinosaurs).
   Questions come from the school units on this site (src/units): the year and subject the child picks.
   three.js and the CC0 models are separate files under assets/3d/, loaded only when a race starts.
   Routes: app-runner (menu) · app-runner-play (the race)
   ============================================================ */
const D0 = APPDATA.runner;
const $ = id => document.getElementById(id);
const esc = HS.esc;
const ar = n => HS.toAr(n);
const NS = 'runner';
const R = sub => 'app-runner' + (sub ? '-' + sub : '');
const BASE = './assets/3d/';
const LANE = 2.3;                       // distance between lanes
const COLORS = [0x2f6fe4, 0x8a4fe0, 0xf08a1c];   // gate colours, left → right: blue, purple, orange
const CSS_COLORS = ['#2f6fe4', '#8a4fe0', '#f08a1c'];
const RUNNER = Object.fromEntries(D0.RUNNERS.map(r => [r.id, r]));
const D = () => {
  const d = HS.data(NS);
  d.coins = d.coins || 0; d.own = d.own || D0.RUNNERS.filter(r => !r.cost).map(r => r.id);
  if (!RUNNER[d.pick]) d.pick = 'robot'; d.races = d.races || 0; d.best = d.best || 0;
  return d;
};
const RUN_EM = { robot: '🤖', kid: '🧒', fox: '🦊', shiba: '🐕', husky: '🐺', deer: '🦌', horse: '🐴', trex: '🦖', trice: '🦕' };

/* ---------- questions: from the units of the chosen year and subject ---------- */
const strip = h => String(h == null ? '' : h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const isLatin = s => /[A-Za-z]/.test(s) && !/[؀-ۿ]/.test(s);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function years() {
  const U = window.UNITS || {};
  return (window.CATALOG || []).filter(y => !y.app && y.subjects).map(y => ({
    id: y.id, name: y.name, em: y.em,
    subjects: y.subjects.map(sb => ({ id: sb.id, name: sb.name, em: sb.em, units: (sb.units || []).filter(u => u.unit && U[u.unit] && !u.soon).map(u => u.unit) }))
      .filter(s => s.units.length && s.units.some(id => pool([id]).length))
  })).filter(y => y.subjects.length);
}
/** a unit question as a race question: {q, opts, ok, lang}; null when it cannot be a gate question */
function asRace(q) {
  if (q.model || q.pic || q.img || q.svg || q.html) return null;
  const text = strip(q.q); if (!text || text.length > 150) return null;
  let opts, ok;
  if ((q.t === 'mcq' || q.t === 'fill') && Array.isArray(q.o) && q.o.length >= 2) {
    const all = q.o.map(strip), right = all[q.a]; if (!right) return null;
    const wrong = shuffle(all.filter((x, i) => i !== q.a && x && x !== right)).slice(0, 2);
    opts = shuffle([right, ...wrong]); ok = opts.indexOf(right);
  } else if (q.t === 'tf') {
    opts = ['صح', 'خطأ']; ok = q.a ? 0 : 1;
  } else if (q.t === 'num' && typeof q.a === 'number' && isFinite(q.a)) {
    const a = q.a, near = a >= 1000 ? [a + 100, a - 100, a + 1000, a - 10] : a >= 20 ? [a + 10, a - 10, a + 1, a - 1] : [a + 1, a - 1, a + 2, a + 3];
    const wrong = shuffle(near.filter(x => x >= 0 && x !== a && Math.round(x) === x)).slice(0, 2);
    if (wrong.length < 2) return null;
    opts = shuffle([a, ...wrong]).map(x => ar(x)); ok = opts.indexOf(ar(a));
  } else return null;
  if (opts.some(o => !o || o.length > 30)) return null;
  return { q: text, opts, ok, lang: isLatin(text) ? 'en' : 'ar', id: q.id };
}
function pool(unitIds) {
  const out = [];
  unitIds.forEach(id => ((window.UNITS[id] || {}).questions || []).forEach(q => { const r = asRace(q); if (r) out.push(r); }));
  return out;
}
function racePool(set) {
  const ys = years(), y = ys.find(x => x.id === set.year) || ys[0]; if (!y) return [];
  const subs = set.subject === 'all' ? y.subjects : y.subjects.filter(s => s.id === set.subject);
  return shuffle(pool((subs.length ? subs : y.subjects).flatMap(s => s.units)));
}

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

/* ---------- 3D: three.js and the models, loaded once ---------- */
let T = null;
async function load3d() {
  if (T) return T;
  const [THREE, L, SK] = await Promise.all([import(BASE + 'lib/three.module.min.js'), import(BASE + 'lib/GLTFLoader.js'), import(BASE + 'lib/SkeletonUtils.js')]);
  T = { THREE, SK, loader: new L.GLTFLoader(), cache: {} };
  return T;
}
const glb = name => T.cache[name] || (T.cache[name] = new Promise((res, rej) => T.loader.load(BASE + 'models/' + name + '.glb', res, undefined, rej)));
/** scale an object to a height and stand it on y = 0, centred */
function fit(obj, h) {
  const { THREE } = T;
  obj.updateMatrixWorld(true);
  let b = new THREE.Box3().setFromObject(obj); const s = h / Math.max(0.001, b.max.y - b.min.y);
  obj.scale.multiplyScalar(s); obj.updateMatrixWorld(true);
  b = new THREE.Box3().setFromObject(obj); const c = b.getCenter(new THREE.Vector3());
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b.min.y;
  const g = new THREE.Group(); g.add(obj); return g;
}
const shadows = (o, cast = true) => o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } });
async function prop(name, h) { const g = await glb(name); const o = fit(g.scene.clone(true), h); shadows(o); return o; }

let V = null;   // the renderer, camera, lights and track (made once)
function view() {
  if (V) return V;
  const { THREE } = T, canvas = $('rnCanvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fd0ff); scene.fog = new THREE.Fog(0x8fd0ff, 45, 120);
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9b77e, 1.25));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
  scene.add(sun, sun.target);
  // desert sand on both sides, a light track with lane lines
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(220, 320), new THREE.MeshLambertMaterial({ color: 0xf1cf8f }));
  sand.rotation.x = -Math.PI / 2; sand.position.y = -0.02; sand.receiveShadow = true; scene.add(sand);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#fff3dc'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fbebd0'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#ffffff'; [256 / 3, 512 / 3].forEach(x => g.fillRect(x - 3, 20, 6, 90));
  g.fillStyle = '#e0b66e'; g.fillRect(0, 0, 8, 256); g.fillRect(248, 0, 8, 256);
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 40); tex.colorSpace = THREE.SRGBColorSpace;
  const track = new THREE.Mesh(new THREE.PlaneGeometry(LANE * 3 + 0.6, 280), new THREE.MeshLambertMaterial({ map: tex }));
  track.rotation.x = -Math.PI / 2; track.receiveShadow = true; scene.add(track);
  V = { renderer, scene, cam, sun, sand, track, tex };
  const size = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 72 : 60; cam.updateProjectionMatrix(); };
  V.size = size; addEventListener('resize', () => { if (G) size(); });
  return V;
}

/** a gate panel's picture: the answer written on a coloured board */
function panelTex(text, color) {
  const { THREE } = T, c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d'), font = getComputedStyle(ROOT).fontFamily || 'sans-serif';
  g.fillStyle = color; g.beginPath(); g.roundRect(6, 6, 500, 244, 40); g.fill();
  g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.stroke();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = isLatin(text) ? 'ltr' : 'rtl';
  let size = 120, lines = [text];
  const fits = () => lines.every(l => g.measureText(l).width < 450) && lines.length * size * 1.15 < 220;
  for (; size > 34; size -= 4) {
    g.font = `800 ${size}px ${font}`; lines = [text]; if (fits()) break;
    const w = text.split(' '); if (w.length > 1) { let best = null; for (let i = 1; i < w.length; i++) { const L = [w.slice(0, i).join(' '), w.slice(i).join(' ')]; const m = Math.max(...L.map(l => g.measureText(l).width)); if (!best || m < best.m) best = { L, m }; } lines = best.L; if (fits()) break; }
  }
  lines.forEach((l, i) => g.fillText(l, 256, 128 + (i - (lines.length - 1) / 2) * size * 1.12));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- one race ---------- */
let G = null, raf = 0;
const say = (t, lang) => { if (D().read) HS.speak([[t, lang || 'ar']]); };
const clipsOf = r => r.animal ? (a => ({ run: a + 'Gallop', jump: a + 'Gallop_Jump', idle: a + 'Idle', yes: a + 'Idle_2', no: a + 'Idle_HitReact_Left', hit: a + 'Idle_HitReact_Right', win: a + 'Eating' }))('AnimalArmature|')
  : r.dino ? (a => ({ run: a + 'Run', jump: a + 'Jump', idle: a + 'Idle', yes: a + 'Jump', no: a + 'Idle', hit: a + 'Idle', win: a + 'Attack' }))('Armature|' + r.dino + '_') : r;

async function start() {
  const d = D(); stop();
  $('rnPlay').hidden = false;
  $('rnLoad').hidden = false; $('rnLoad').textContent = 'جارٍ تجهيز السباق…'; $('rnQ').innerHTML = ''; $('rnMsg').innerHTML = '';
  const qs = racePool({ year: d.year, subject: d.subject });
  if (qs.length < 3) { location.hash = R(); return; }
  try {
    await load3d();
    const r = RUNNER[d.pick] || RUNNER.robot;
    const [hero, coin, crate, rock, flag, ...scen] = await Promise.all([glb(r.file), prop('Coin', 0.75), prop('Cube_Crate', 1.0), prop('Rock_2', 0.9), prop('Goal_Flag', 3.2),
      ...['Tree', 'Tree_Fruit', 'Bush', 'Bush_Fruit', 'Rock_1', 'Plant_Large', 'Tree1', 'Tree3'].map((n, i) => prop(n, [4.2, 4.4, 1.3, 1.3, 1.1, 1.6, 4.8, 3.8][i]))]);
    const clouds = await Promise.all(['Cloud_1', 'Cloud_2', 'Cloud_3'].map(n => prop(n, 2.2)));
    const white = new T.THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xdfeeff, emissiveIntensity: 0.55 });
    clouds.forEach(c => c.traverse(m => { if (m.isMesh) { m.material = white; m.castShadow = false; } }));
    coin.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive = new T.THREE.Color(0x7a4a00); } });
    if (location.hash !== '#' + R('play')) return;    // left while loading
    const { THREE, SK } = T, v = view();
    const world = new THREE.Group(); v.scene.add(world);
    // the runner
    const body = SK.clone(hero.scene); body.rotation.y = Math.PI; const P = fit(body, r.h); shadows(P); world.add(P);   // the models face the camera; turn them to run away from it
    const mixer = new THREE.AnimationMixer(body), find = n => hero.animations.find(a => a.name.toLowerCase() === String(n).toLowerCase());
    const C = clipsOf(r), acts = {};
    Object.entries(C).forEach(([k, n]) => { const cl = typeof n === 'string' && find(n); if (cl) acts[k] = mixer.clipAction(cl); });
    // scenery: trees and bushes on the sand, clouds in the sky; moved ahead as the runner passes them
    const scenery = [];
    for (let i = 0; i < 34; i++) { const o = scen[i % scen.length].clone(true); const side = i % 2 ? 1 : -1; o.position.set(side * (6.5 + Math.random() * 14), 0, -i * 7 - Math.random() * 4); o.rotation.y = Math.random() * 6.3; world.add(o); scenery.push(o); }
    for (let i = 0; i < 10; i++) { const o = clouds[i % 3].clone(true); o.position.set((Math.random() - .5) * 70, 11 + Math.random() * 8, -i * 22); o.scale.multiplyScalar(1.5 + Math.random()); world.add(o); scenery.push(o); o.userData.cloud = 1; }
    G = { r, P, body, mixer, acts, cur: null, world, coin, crate, rock, flag, qs, asked: 0, total: Math.min(D0.PER_RACE, qs.length), right: 0, wrong: [],
      hearts: 3, coins: 0, streak: 0, z: 0, x: 0, lane: 0, y: 0, vy: 0, speed: 9, slow: 0, items: [], parts: [], scenery, phase: 'run', next: 30, q: null, on: true, t: 0, end: false, again: 0 };
    play('run');
    v.size(); $('rnLoad').hidden = true; hud();
    msg('🏁 انطلق!', 1200); say('هيا نلعب!');
    coinsRow(-12); coinsRow(-22);
    raf = requestAnimationFrame(frame);
  } catch (e) {
    console.error(e);
    $('rnLoad').innerHTML = 'تعذّر تحميل السباق. تأكد من الاتصال بالإنترنت ثم جرّب مرة ثانية.<br><button type="button" class="rn-btn" data-go="menu">رجوع</button>';
  }
}
function stop() {
  cancelAnimationFrame(raf); raf = 0;
  if (G) { G.on = false; if (G.world && V) V.scene.remove(G.world); G = null; }
  HS.stopSpeak && HS.stopSpeak();
}
function play(k, once) {
  const a = G.acts[k] || G.acts.run; if (!a || G.cur === a && !once) return;
  if (once) { a.reset(); a.setLoop(T.THREE.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(T.THREE.LoopRepeat);
  a.reset().fadeIn(0.15).play(); if (G.cur && G.cur !== a) G.cur.fadeOut(0.15); G.cur = a;
}
function hud() {
  $('rnHearts').textContent = '❤️'.repeat(G.hearts) + '🤍'.repeat(3 - G.hearts);
  $('rnCoins').textContent = '🪙 ' + ar(G.coins);
  $('rnProg').textContent = '❓ ' + ar(Math.min(G.asked, G.total)) + ' / ' + ar(G.total);
}
let msgT = 0;
function msg(html, ms = 1600, kind = '') { const m = $('rnMsg'); m.className = 'rn-msg on ' + kind; m.innerHTML = html; clearTimeout(msgT); msgT = setTimeout(() => { m.className = 'rn-msg'; }, ms); }

function add(obj, z, lane, kind, extra) { obj.position.x = lane * LANE; obj.position.z = z; G.world.add(obj); const it = Object.assign({ obj, z, lane, kind }, extra); G.items.push(it); return it; }
/** a row of coins in one lane; with all = true, the same row in all three lanes (used while a question is up, so coins never point to a gate) */
function coinsRow(z0, all) { const lanes = all ? [-1, 0, 1] : [Math.floor(Math.random() * 3) - 1];
  lanes.forEach(lane => { for (let i = 0; i < 5; i++) { const c = add(G.coin.clone(true), G.z + z0 - i * 1.6, lane, 'coin'); c.obj.position.y = 0.55; } }); }
function obstacle(z) { const lane = Math.floor(Math.random() * 3) - 1, o = (Math.random() < .5 ? G.crate : G.rock).clone(true); add(o, z, lane, 'block'); }

/** put up the next question: one gate per answer, far enough ahead to read it */
function ask() {
  const q = G.qs[G.asked % G.qs.length]; G.q = q; G.asked++;
  const lanes = q.opts.length === 2 ? [-1, 1] : [-1, 0, 1];
  const read = Math.min(14, 5 + q.q.length / 11 + q.opts.join('').length / 25);
  const z = G.z - Math.max(45, G.speed * read);
  G.gate = { z, lanes, q, parts: [] };
  // coins already on the track must not lead to one gate: clear single-lane coins in the stretch before the gates
  for (let i = G.items.length - 1; i >= 0; i--) { const it = G.items[i]; if (it.kind === 'coin' && it.obj.position.z < G.z - 6) { G.world.remove(it.obj); G.items.splice(i, 1); } }
  lanes.forEach((lane, i) => {
    const { THREE } = T, g = new THREE.Group(), col = COLORS[q.opts.length === 2 ? i * 2 : i];
    const post = new THREE.MeshLambertMaterial({ color: col });
    [-1, 1].forEach(s => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.4, 10), post); p.position.set(s * 1.0, 1.7, 0); p.castShadow = true; g.add(p); });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 1.08), new THREE.MeshBasicMaterial({ map: panelTex(q.opts[i], CSS_COLORS[q.opts.length === 2 ? i * 2 : i]), transparent: true }));
    board.position.set(0, 3.0, 0.02); g.add(board);
    const it = add(g, z, lane, 'gate', { opt: i }); G.gate.parts.push(it);
  });
  if (q.opts.length === 2) { const m = new T.THREE.Mesh(new T.THREE.ConeGeometry(0.5, 1.2, 8), new T.THREE.MeshLambertMaterial({ color: 0xffffff })); m.position.y = 0.6; G.gate.parts.push(add(m, z, 0, 'mid')); }
  const chips = lanes.map((lane, i) => `<span style="--c:${CSS_COLORS[q.opts.length === 2 ? i * 2 : i]}" dir="auto">${esc(q.opts[i])}</span>`).join('');
  $('rnQ').innerHTML = `<div class="rn-qt" dir="auto">${esc(q.q)}</div><div class="rn-opts" dir="ltr">${chips}</div><button type="button" class="rn-say" data-say aria-label="اقرأ السؤال">🔊</button>`;
  $('rnQ').classList.add('on'); hud();
  say(q.q, q.lang);
  G.phase = 'ask';
}
function judge() {
  const gt = G.gate, lane = Math.max(-1, Math.min(1, Math.round(G.x / LANE)));
  const hit = gt.parts.find(p => p.kind === 'gate' && p.lane === lane);
  if (!hit) {                        // the middle lane between two gates: no answer yet, the gates move ahead again
    gt.parts.forEach(p => { p.z -= 34; p.obj.position.z = p.z; }); gt.z -= 34;
    msg('↔️ اختر بوابة: يمين أو يسار', 1800); HS.fx('tap'); return;
  }
  const q = gt.q, ok = hit.opt === q.ok;
  if (ok) {
    G.right++; G.streak++; const bonus = 5 + Math.min(10, (G.streak - 1) * 2); G.coins += bonus;
    G.speed = Math.min(17, G.speed + 0.6); burst(hit.obj.position, 0xffd23f, 26); HS.fx(G.streak >= 3 ? 'combo' : 'ok');
    msg(`✅ أحسنت! +${ar(bonus)} 🪙${G.streak >= 3 ? ` · 🔥 ${ar(G.streak)} متتالية` : ''}`, 1500, 'ok'); jump(true);
  } else {
    G.streak = 0; G.hearts--; G.slow = 1.2; G.wrong.push(q); HS.fx('no'); play('hit', true); setTimeout(() => G && G.on && !G.end && play('run'), 650);
    msg(`الجواب الصحيح: <b dir="auto">${esc(q.opts[q.ok])}</b>`, 2600, 'no');
    if (G.again < 3 && G.qs.length > G.total) { G.qs.splice(G.asked + 2, 0, q); G.total++; G.again++; }   // a missed question comes back once in the same race
  }
  gt.parts.forEach(p => { if (p.kind === 'mid' || p.opt !== q.ok) p.fade = 1; });
  G.gate = null; G.q = null; $('rnQ').classList.remove('on'); hud();
  G.phase = 'run'; G.next = G.z - 22;
  if (G.hearts <= 0) setTimeout(() => finish(false), 900);
  else if (G.asked >= G.total) { G.phase = 'goal'; const f = G.z - 30; [-1, 1].forEach(s => { const o = G.flag.clone(true); add(o, f, s * 1.6, 'flag'); }); G.goalZ = f; }
}
function jump(auto) { if (G.y > 0.01 || G.end) return; G.vy = auto ? 8 : 9.5; play('jump', true); }
function burst(pos, color, n) {
  const { THREE } = T, cols = [color, 0xff6fae, 0x5aa9ff, 0xffffff];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: cols[i % 4] }));
    m.position.set(pos.x + (Math.random() - .5), 2.6 + Math.random(), pos.z); G.world.add(m);
    G.parts.push({ m, v: new THREE.Vector3((Math.random() - .5) * 8, 3 + Math.random() * 6, (Math.random() - .5) * 6), life: 1 + Math.random() * .5 });
  }
}

function frame(t) {
  if (!G || !G.on) return; raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, G.t ? (t - G.t) / 1000 : 0.016); G.t = t;
  step(dt); V.renderer.render(V.scene, V.cam);
}
function step(dt) {
  const g = G, v = V;
  g.mixer.update(dt);
  // move
  if (!g.end) {
    const sp = g.speed * (g.slow > 0 ? 0.55 : 1); g.slow -= dt; g.z -= sp * dt;
  } else g.speed = Math.max(0, g.speed - 14 * dt), g.z -= g.speed * dt;
  g.x += (g.lane * LANE - g.x) * Math.min(1, dt * 12);
  if (g.y > 0 || g.vy > 0) { g.vy -= 26 * dt; g.y += g.vy * dt; if (g.y <= 0) { g.y = 0; g.vy = 0; if (!g.end) play('run'); } }
  g.P.position.set(g.x, g.y, g.z);
  g.P.rotation.y = g.end ? Math.min(Math.PI, g.P.rotation.y + dt * 4) : (g.lane * LANE - g.x) * -0.12;
  // camera, sun and ground follow the runner
  v.cam.position.set(g.x * 0.55, 4.3 + g.y * 0.3, g.z + 7.8); v.cam.lookAt(g.x * 0.3, 1.4, g.z - 9);
  v.sun.position.set(g.x + 8, 18, g.z + 6); v.sun.target.position.set(g.x, 0, g.z - 4);
  v.track.position.z = g.z - 100; v.sand.position.z = g.z - 120; v.tex.offset.y = -(g.z - 100) / 280 * 40 % 1;
  g.scenery.forEach(o => { if (o.position.z > g.z + 12) o.position.z -= o.userData.cloud ? 220 : 238; });
  // what comes next
  if (g.phase === 'run' && g.z <= g.next) {
    if (g.asked < g.total && g.hearts > 0) ask();
  }
  if (g.phase === 'run' || (g.phase === 'ask' && g.gate && g.gate.z < g.z - 34)) {
    if (!g.spawnZ || g.z < g.spawnZ) { g.spawnZ = g.z - 9; const ahead = g.z - 40;
      if (g.phase === 'ask') { if (ahead - 8 > g.gate.z + 20 && Math.random() < .4) coinsRow(-40, true); }     // while a question is up: only even rows across all lanes, none near the gates
      else if (Math.random() < .5) coinsRow(-40); else if (g.z < -40 && Math.random() < .7) obstacle(ahead); }
  }
  if (g.phase === 'ask' && g.gate && g.z <= g.gate.z) judge();
  if (g.phase === 'goal' && g.z <= g.goalZ) { g.phase = 'done'; burst({ x: 0, z: g.z - 2 }, 0xffd23f, 60); finish(true); }
  // items
  for (let i = g.items.length - 1; i >= 0; i--) {
    const it = g.items[i], o = it.obj;
    if (it.kind === 'coin') { o.rotation.y += dt * 4;
      if (Math.abs(o.position.z - g.z) < 0.8 && Math.abs(o.position.x - g.x) < 0.9 && g.y < 1.6) { g.coins++; HS.fx('tap'); hud(); g.world.remove(o); g.items.splice(i, 1); continue; } }
    if (it.kind === 'block' && !it.done && Math.abs(it.z - g.z) < 0.75 && Math.abs(it.lane * LANE - g.x) < 1.0 && g.y < 0.85) {
      it.done = true; g.slow = 1; HS.fx('no'); play('hit', true); setTimeout(() => G && G.on && !G.end && play('run'), 600); msg('💥 اقفز فوق الصناديق والصخور!', 1300); }
    if (it.fade) { it.fade -= dt * 1.5; o.scale.setScalar(Math.max(0.01, it.fade)); }
    if (o.position.z > g.z + 10 || (it.fade != null && it.fade <= 0)) { g.world.remove(o); g.items.splice(i, 1); }
  }
  for (let i = g.parts.length - 1; i >= 0; i--) { const p = g.parts[i]; p.life -= dt; p.v.y -= 14 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += dt * 6;
    if (p.life <= 0) { g.world.remove(p.m); g.parts.splice(i, 1); } }
}
function finish(won) {
  if (!G || G.end) return; G.end = true; $('rnQ').classList.remove('on');
  play(won ? 'win' : 'idle');
  const d = D(), n = G.right / Math.max(1, G.asked), stars = !won ? 1 : n >= 0.9 ? 3 : n >= 0.6 ? 2 : 1;
  const bonus = won ? 20 : 0; G.coins += bonus; d.coins += G.coins; d.races++; d.best = Math.max(d.best, G.right);
  HS.addStars(stars); HS.markPractice(); HS.save(); if (won) { HS.fx('win'); if (stars === 3) HS.party(); }
  const wrong = [...new Map(G.wrong.map(q => [q.q, q])).values()];
  setTimeout(() => {
    if (!G) return;
    $('rnMsg').className = 'rn-msg'; $('rnQ').innerHTML = '';
    $('rnLoad').hidden = false;
    $('rnLoad').innerHTML = `<div class="rn-end">${HS.kidCheer()}<h2>${won ? '🏁 وصلت خط النهاية!' : 'انتهت القلوب، أحسنت المحاولة!'}</h2>
      <div class="rn-stars">${'⭐'.repeat(stars)}<span>${'⭐'.repeat(3 - stars)}</span></div>
      <p>${ar(G.right)} إجابات صحيحة من ${ar(G.asked)} · جمعت ${ar(G.coins)} 🪙${bonus ? ` (منها ${ar(bonus)} مكافأة الوصول)` : ''}</p>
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
    else if (b.dataset.go === 'menu' || b.id === 'rnExit') location.hash = R();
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
  _pool: racePool, _years: years, _state: () => G, _coinLanes: () => G ? G.items.filter(i => i.kind === 'coin' && i.obj.position.z < G.z - 2).map(i => [i.lane, i.obj.position.z]) : [], _judgeLane: l => { if (G) { G.lane = l; G.x = l * LANE; } }
};
