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


  /* ---------- looks: quality, sky, sand, glow, sparkles, popups, countdown ---------- */
  /** high quality (glow, sharper shadows, full resolution) on big screens with a mouse; the parent can switch it */
  G3.hq = () => { const d = HS.data('play3d'); return d.hq != null ? !!d.hq : (matchMedia('(pointer: fine)').matches && innerWidth >= 900); };
  G3.tune = function (renderer) {
    const { THREE } = T;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, G3.hq() ? 2 : 1.5));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  };
  /** a sky dome with a gradient and a soft sun; keep it on the camera: sky.position.copy(cam.position) */
  G3.sky = function (scene, o = {}) {
    const { THREE } = T, top = new THREE.Color(o.top || 0x2f7fe0), hor = new THREE.Color(o.horizon || 0xd6f0ff), low = new THREE.Color(o.bottom || 0xf3dfb4);
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: top }, hor: { value: hor }, low: { value: low }, sun: { value: new THREE.Vector3(...(o.sun || [0.45, 0.42, -0.78])).normalize() } },
      vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 low; uniform vec3 sun; varying vec3 vd;
        void main(){ float h = vd.y; vec3 c = h > 0.0 ? mix(hor, top, pow(min(1.0, h * 1.6), 0.7)) : mix(hor, low, min(1.0, -h * 6.0));
          float s = max(0.0, dot(vd, sun)); c += vec3(1.0, 0.9, 0.7) * (pow(s, 600.0) * 1.6 + pow(s, 12.0) * 0.18);
          gl_FragColor = vec4(c, 1.0); }` });
    const m = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 16), mat); m.renderOrder = -1; m.frustumCulled = false; scene.add(m);
    scene.background = hor; scene.fog = new THREE.Fog(hor, o.near || 60, o.far || 200);
    return m;
  };
  /** a sand (or any) texture with soft noise and ripples, to repeat on the ground */
  G3.sand = function (a = '#f1cf8f', b = '#e6bd78', rip = true) {
    const { THREE } = T, c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = a; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < .5 ? b : 'rgba(255,255,255,.35)'; g.globalAlpha = Math.random() * .5; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    if (rip) { g.globalAlpha = .18; g.strokeStyle = b; g.lineWidth = 3; for (let y = 10; y < 256; y += 22) { g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x / 30 + y) * 5); g.stroke(); } }
    g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  /** rendering with glow (bloom) when the device can take it; returns {render(), size(w, h)} */
  G3.post = async function (renderer, scene, cam) {
    const plain = { render: () => renderer.render(scene, cam), size() {} };
    if (!G3.hq()) return plain;
    try {
      const B = G3.BASE + 'lib/';
      const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all(['EffectComposer', 'RenderPass', 'UnrealBloomPass', 'OutputPass'].map(n => import(B + n + '.js')));
      const c = new EffectComposer(renderer), bloom = new UnrealBloomPass(new T.THREE.Vector2(256, 256), 0.32, 0.5, 0.86);
      c.addPass(new RenderPass(scene, cam)); c.addPass(bloom); c.addPass(new OutputPass());
      return { render: () => c.render(), size: (w, h) => { c.setPixelRatio(renderer.getPixelRatio()); c.setSize(w, h); }, bloom };
    } catch (e) { console.warn('glow off', e); return plain; }
  };
  /** soft glowing sparkles (one draw call): burst(pos, n, colors, speed), trail(pos, color), update(dt) */
  G3.sparks = function (parent, max = 600) {
    const { THREE } = T, pos = new Float32Array(max * 3), col = new Float32Array(max * 3), size = new Float32Array(max), P = [];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      vertexShader: 'attribute float size; varying vec3 vc; void main(){ vc = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * (320.0 / -mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec3 vc; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vc * (0.6 + a), a); }' });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; parent.add(pts);
    const C = new THREE.Color();
    const S = {
      add(p, v, color, life, sz, grav = 9) { if (P.length >= max) P.shift(); P.push({ p: p.clone(), v, c: C.set(color).clone(), life, max: life, sz, grav }); },
      burst(at, n = 24, colors = [0xffd23f, 0xff6fae, 0x5aa9ff, 0xffffff], speed = 6) {
        for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u);
          S.add(at, new THREE.Vector3(Math.cos(a) * r, Math.abs(u) + .3, Math.sin(a) * r).multiplyScalar(speed * (.4 + Math.random() * .8)), colors[i % colors.length], .7 + Math.random() * .6, .35 + Math.random() * .35); }
      },
      trail(at, color = 0xffffff, sz = .3, life = .45, v) { S.add(at, v || new THREE.Vector3((Math.random() - .5), Math.random() * .8, (Math.random() - .5)), color, life, sz, 0); },
      update(dt) {
        for (let i = P.length - 1; i >= 0; i--) { const q = P[i]; q.life -= dt; if (q.life <= 0) { P.splice(i, 1); continue; } q.v.y -= q.grav * dt; q.p.addScaledVector(q.v, dt); }
        for (let i = 0; i < max; i++) { const q = P[i]; if (q) { const k = q.life / q.max; pos.set([q.p.x, q.p.y, q.p.z], i * 3); col.set([q.c.r * k, q.c.g * k, q.c.b * k], i * 3); size[i] = q.sz * (.4 + k * .6); } else size[i] = 0; }
        g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.size.needsUpdate = true;
      },
      clear() { P.length = 0; }
    };
    return S;
  };
  /** a word floating up from a point in the world (+5 🪙, ⚡+2…) */
  G3.pop = function (html, at, cam, box, cls = '') {
    const v = at.clone().project(cam); if (v.z > 1) return;
    const r = box.getBoundingClientRect(), el = document.createElement('div');
    el.className = 'g3-pop ' + cls; el.innerHTML = html; el.style.left = ((v.x + 1) / 2 * r.width) + 'px'; el.style.top = ((1 - v.y) / 2 * r.height) + 'px';
    box.appendChild(el); setTimeout(() => el.remove(), 1100);
  };
  /** 3, 2, 1, انطلق! over a box, then done() */
  G3.countdown = function (box, done) {
    const el = document.createElement('div'); el.className = 'g3-count'; box.appendChild(el);
    const steps = ['٣', '٢', '١', 'انطلق!']; let i = 0;
    const tick = () => { if (!el.isConnected) return; if (i >= steps.length) { el.remove(); return; }
      el.textContent = steps[i]; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
      HS.fx(i < 3 ? 'tap' : 'win'); if (i === 3) done(); i++; setTimeout(tick, i === 4 ? 700 : 750); };
    tick();
  };

  /** the game HUD: exit, hearts, coins (they pop when they grow), game chips, a bar with one segment per question
      and the combo flame. set({hearts, max, coins, log: [true|false…], total, combo, chips: [html…]}) */
  G3.hud = function (box, exitLabel = 'خروج') {
    const el = document.createElement('div'); el.className = 'g3-hud';
    el.innerHTML = `<div class="g3-row"><button type="button" class="g3-x" data-exit aria-label="${exitLabel}">✕</button><div class="g3-pill g3-hearts" aria-label="القلوب"></div>
      <div class="g3-pill g3-coins"><i aria-hidden="true">🪙</i><b>٠</b></div><div class="g3-chips"></div><div class="g3-combo" aria-live="polite"></div></div><div class="g3-prog" aria-hidden="true"></div>`;
    box.appendChild(el);
    const q = c => el.querySelector(c); let last = { coins: 0 };
    return { el, set(o) {
      if (o.hearts != null) { const H = q('.g3-hearts'); H.hidden = o.hearts < 0; H.innerHTML = Array.from({ length: o.max || 3 }, (_, i) => `<span class="${i < o.hearts ? '' : 'off'}">❤️</span>`).join(''); }
      if (o.coins != null) { const b = q('.g3-coins b'); b.textContent = HS.toAr(o.coins); if (o.coins > last.coins) { const c = q('.g3-coins'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } last.coins = o.coins; }
      if (o.chips) q('.g3-chips').innerHTML = o.chips.filter(Boolean).map(c => `<div class="g3-pill">${c}</div>`).join('');
      if (o.total != null) { const log = o.log || [], P = q('.g3-prog'); P.hidden = !o.total || o.total > 40;
        P.innerHTML = Array.from({ length: Math.min(40, o.total) }, (_, i) => `<i class="${log[i] === true ? 'ok' : log[i] === false ? 'no' : i === log.length ? 'now' : ''}"></i>`).join(''); }
      if (o.combo != null) { const C = q('.g3-combo'); C.classList.toggle('on', o.combo >= 2); if (o.combo >= 2) C.innerHTML = `🔥 ×${HS.toAr(Math.min(5, o.combo))}`; }
      box.style.setProperty('--hudH', (el.offsetTop + el.offsetHeight) + 'px');   // the question card sits just under the HUD
    } };
  };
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
