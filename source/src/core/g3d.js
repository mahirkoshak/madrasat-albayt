/* ============================================================
   HS.G3 — shared pieces of the 3D games (سباق الأسئلة in src/apps/runner, عالم الألعاب in src/apps/play3d):
   loading three.js and the CC0 models from assets/3d/, sizing models, gate/sign pictures with Arabic text,
   questions from the school units, the shared coin wallet and the runners a child owns.
   ============================================================ */
(function () {
  const G3 = HS.G3 = {};
  G3.BASE = './assets/3d/';

  /* ---------- questions from the units ---------- */
  const strip = G3.strip = h => String(h == null ? '' : h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const isLatin = G3.isLatin = s => /[A-Za-z]/.test(s) && !/[؀-ۿ]/.test(s);
  const shuffle = G3.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /** a unit question as a game question: {q, opts, ok, lang}; null when it cannot be one (pictures, matching, ordering, long answers) */
  G3.asRace = function (q, maxLen = 30) {
    if (q.model || q.pic || q.img || q.svg || q.html) return null;
    const text = strip(q.q); if (!text || text.length > 150) return null;
    let opts, ok;
    if ((q.t === 'mcq' || q.t === 'fill') && Array.isArray(q.o) && q.o.length >= 2) {
      const all = q.o.map(strip), right = all[q.a]; if (!right) return null;
      const wrong = shuffle(all.filter((x, i) => i !== q.a && x && x !== right)).slice(0, 2);
      opts = shuffle([right, ...wrong]); ok = opts.indexOf(right);
    } else if (q.t === 'tf') { opts = ['صح', 'خطأ']; ok = q.a ? 0 : 1; }
    else if (q.t === 'num' && typeof q.a === 'number' && isFinite(q.a)) {
      const a = q.a, near = a >= 1000 ? [a + 100, a - 100, a + 1000, a - 10] : a >= 20 ? [a + 10, a - 10, a + 1, a - 1] : [a + 1, a - 1, a + 2, a + 3];
      const wrong = shuffle(near.filter(x => x >= 0 && x !== a && Math.round(x) === x)).slice(0, 2);
      if (wrong.length < 2) return null;
      opts = shuffle([a, ...wrong]).map(x => HS.toAr(x)); ok = opts.indexOf(HS.toAr(a));
    } else return null;
    if (opts.some(o => !o || o.length > maxLen)) return null;
    return { q: text, opts, ok, lang: isLatin(text) ? 'en' : 'ar', id: q.id };
  };
  G3.pool = (unitIds, maxLen) => { const out = []; unitIds.forEach(id => ((window.UNITS[id] || {}).questions || []).forEach(q => { const r = G3.asRace(q, maxLen); if (r) out.push(r); })); return out; };
  /** the years and subjects that have game questions */
  G3.years = function () {
    const U = window.UNITS || {};
    return (window.CATALOG || []).filter(y => !y.app && y.subjects).map(y => ({
      id: y.id, name: y.name, em: y.em,
      subjects: y.subjects.map(sb => ({ id: sb.id, name: sb.name, em: sb.em, units: (sb.units || []).filter(u => u.unit && U[u.unit] && !u.soon).map(u => u.unit) }))
        .filter(s => s.units.length && G3.pool(s.units).length)
    })).filter(y => y.subjects.length);
  };
  G3.racePool = function (set, maxLen) {
    const ys = G3.years(), y = ys.find(x => x.id === set.year) || ys[0]; if (!y) return [];
    const subs = set.subject === 'all' ? y.subjects : y.subjects.filter(s => s.id === set.subject);
    return shuffle(G3.pool((subs.length ? subs : y.subjects).flatMap(s => s.units), maxLen));
  };

  /* ---------- the wallet: coins and runners are shared by every 3D game ---------- */
  G3.EM = { robot: '🤖', kid: '🧒', fox: '🦊', shiba: '🐕', husky: '🐺', deer: '🦌', horse: '🐴', trex: '🦖', trice: '🦕' };
  G3.runners = () => (window.APPDATA && APPDATA.runner && APPDATA.runner.RUNNERS) || [];
  G3.wallet = function () {
    const d = HS.data('runner'), R = G3.runners();
    d.coins = d.coins || 0; d.own = d.own || R.filter(r => !r.cost).map(r => r.id);
    if (!R.some(r => r.id === d.pick)) d.pick = 'robot'; d.races = d.races || 0; d.best = d.best || 0;
    return d;
  };
  /** the year a child's games default to: their profile's grade, else grade 4 */
  G3.defaultYear = function () { const ys = G3.years(), g = HS.gradeOf(HS.current()); return (ys.find(y => y.id === g) || ys.find(y => y.id === 'g4') || ys[0] || {}).id; };

  /* ---------- three.js and the models ---------- */
  let T = null;
  G3.load = async function () {
    if (T) return T;
    const B = G3.BASE + 'lib/';
    const [THREE, L, SK] = await Promise.all([import(B + 'three.module.min.js'), import(B + 'GLTFLoader.js'), import(B + 'SkeletonUtils.js')]);
    T = G3.T = { THREE, SK, loader: new L.GLTFLoader(), cache: {} };
    return T;
  };
  G3.glb = name => T.cache[name] || (T.cache[name] = new Promise((res, rej) => T.loader.load(G3.BASE + 'models/' + name + '.glb', res, undefined, rej)));
  /** scale an object to a height, stand it on y = 0 and centre it; returns a group holding it */
  G3.fit = function (obj, h) {
    const { THREE } = T;
    obj.updateMatrixWorld(true);
    let b = new THREE.Box3().setFromObject(obj); const s = h / Math.max(0.001, b.max.y - b.min.y);
    obj.scale.multiplyScalar(s); obj.updateMatrixWorld(true);
    b = new THREE.Box3().setFromObject(obj); const c = b.getCenter(new THREE.Vector3());
    obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b.min.y;
    const g = new THREE.Group(); g.add(obj); return g;
  };
  G3.shadows = (o, cast = true) => { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
  /** a still model (tree, rock, coin…) at a height; clone the result to place many */
  G3.prop = async (name, h) => { const g = await G3.glb(name); return G3.shadows(G3.fit(g.scene.clone(true), h)); };
  /** an animated model (a runner, an animal, a robot): {P (group to move), body, mixer, play(kind, once)} */
  G3.actor = async function (file, h, clips, face = Math.PI) {
    const { THREE, SK } = T, g = await G3.glb(file);
    const body = SK.clone(g.scene); body.rotation.y = face; const P = G3.shadows(G3.fit(body, h));
    const mixer = new THREE.AnimationMixer(body), acts = {};
    const find = n => g.animations.find(a => a.name.toLowerCase() === String(n).toLowerCase());
    Object.entries(clips || {}).forEach(([k, n]) => { const cl = typeof n === 'string' && find(n); if (cl) acts[k] = mixer.clipAction(cl); });
    const A = { P, body, mixer, acts, cur: null };
    A.play = (k, once) => {
      const a = acts[k] || acts.idle || acts.run; if (!a || (A.cur === a && !once)) return;
      if (once) { a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(THREE.LoopRepeat);
      a.reset().fadeIn(0.15).play(); if (A.cur && A.cur !== a) A.cur.fadeOut(0.15); A.cur = a;
    };
    return A;
  };
  /** the clip names of a runner (robot, kid, Quaternius animals and dinosaurs) */
  G3.clipsOf = r => r.animal ? (a => ({ run: a + 'Gallop', walk: a + 'Walk', jump: a + 'Gallop_Jump', idle: a + 'Idle', yes: a + 'Idle_2', no: a + 'Idle_HitReact_Left', hit: a + 'Idle_HitReact_Right', win: a + 'Eating' }))('AnimalArmature|')
    : r.dino ? (a => ({ run: a + 'Run', walk: a + 'Walk', jump: a + 'Jump', idle: a + 'Idle', yes: a + 'Jump', no: a + 'Idle', hit: a + 'Idle', win: a + 'Attack' }))('Armature|' + r.dino + '_')
    : Object.assign({ walk: r.file === 'Robot' ? 'Walking' : 'CharacterArmature|Walk' }, r);
  /** the child's chosen runner as an actor */
  G3.hero = async function (h) { const w = G3.wallet(), r = G3.runners().find(x => x.id === w.pick) || G3.runners()[0]; return Object.assign(await G3.actor(r.file, h || r.h, G3.clipsOf(r)), { r }); };

  /** a picture with text on a rounded board (gates, signs, blocks); colour is a CSS colour */
  G3.board = function (text, color, opt = {}) {
    const { THREE } = T, W = opt.w || 512, H = opt.h || 256, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), font = opt.font || getComputedStyle(document.body).fontFamily || 'sans-serif';
    g.fillStyle = color; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, Math.min(W, H) * 0.16); g.fill();
    if (opt.border !== false) { g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.stroke(); }
    g.fillStyle = opt.ink || '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = isLatin(text) ? 'ltr' : 'rtl';
    let size = opt.size || Math.round(H * 0.47), lines = [text];
    const fits = () => lines.every(l => g.measureText(l).width < W * 0.88) && lines.length * size * 1.15 < H * 0.86;
    for (; size > 30; size -= 4) {
      g.font = `800 ${size}px ${font}`; lines = [text]; if (fits()) break;
      const w = String(text).split(' ');
      if (w.length > 1) { let best = null; for (let i = 1; i < w.length; i++) { const L = [w.slice(0, i).join(' '), w.slice(i).join(' ')]; const m = Math.max(...L.map(l => g.measureText(l).width)); if (!best || m < best.m) best = { L, m }; } lines = best.L; if (fits()) break; }
    }
    lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * 1.12 + size * 0.04));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  /** a flat sign that always shows its text: board on a plane */
  G3.sign = function (text, color, w = 2, h = 1, opt) {
    const { THREE } = T;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: G3.board(text, color, Object.assign({ w: 512, h: Math.round(512 * h / w) }, opt)), transparent: true, side: THREE.DoubleSide }));
  };
  /** an emoji standing in the world (for creatures with no 3D model): a sprite that faces the camera */
  G3.emoji = function (em, size = 1.4) {
    const { THREE } = T, c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.font = '200px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(em, 128, 140);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); s.scale.set(size, size, 1); s.center.set(0.5, 0.05); return s;
  };
})();
