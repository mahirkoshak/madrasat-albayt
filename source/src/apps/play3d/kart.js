/* ============================================================
   رالي الأسئلة — a two-lap kart race against two robot drivers on a desert loop.
   3, 2, 1, go. Before each set of answer pads the question shows (with a meter to the pads); drive over the right pad
   for a rocket boost, a wrong pad spins the kart and shows the right answer. Between questions: coin rows, blue speed
   pads (a short boost) and the robots to overtake. The minimap, speed, lap and place are in the HUD.
   ============================================================ */
GAMES.kart = (() => {
  const LAPS = 2, PER_LAP = 4, LANE = 2.6, ROAD = 9.5;
  const PTS = [[0, 0], [55, -12], [95, -60], [80, -120], [25, -150], [-40, -135], [-85, -95], [-80, -40], [-45, -5]];
  let curve, L;
  const V3 = (x, y, z) => new G3.T.THREE.Vector3(x, y, z);
  function frame(s) {
    const u = ((s % L) + L) % L / L, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    return { p, t, r: V3(-t.z, 0, t.x) };
  }
  function place(o, s, d, y = 0) { const f = frame(s); o.position.copy(f.p).addScaledVector(f.r, d); o.position.y = y; o.rotation.y = Math.atan2(f.t.x, f.t.z); return f; }
  /** a strip along the loop with u across and v along (metres / every), for textures */
  function strip(E, w, y, mat, every = 8, off = 0) {
    const { THREE } = E, N = 600, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) { const s = i / N * L, f = frame(s), a = f.p.clone().addScaledVector(f.r, off - w / 2), b = f.p.clone().addScaledVector(f.r, off + w / 2);
      pos.push(a.x, y, a.z, b.x, y, b.z); uv.push(0, s / every, 1, s / every); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    mat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, mat); m.receiveShadow = true; E.world.add(m); return m;
  }
  function tex(E, draw, w = 256, h = 256) {
    const { THREE } = E, c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function kartMesh(E, color, num) {
    const { THREE } = E, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const paint = new THREE.MeshStandardMaterial({ color, roughness: .35, metalness: .25 }), dark = new THREE.MeshStandardMaterial({ color: 0x23232b, roughness: .8 });
    const box = (w, h, d, m, x, y, z) => { const b = G3.shadows(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); b.position.set(x, y, z); body.add(b); return b; };
    box(1.7, 0.42, 2.5, paint, 0, 0.5, 0); box(1.2, 0.3, 0.7, paint, 0, 0.55, 1.45); box(1.9, 0.08, 0.5, paint, 0, 1.15, -1.2);
    [-0.7, 0.7].forEach(x => box(0.08, 0.45, 0.08, dark, x, 0.92, -1.2)); box(1.4, 0.18, 0.5, dark, 0, 0.62, 1.85);
    const tag = G3.sign(num, '#ffffff', 0.7, 0.5, { ink: '#222', border: false }); tag.position.set(0, 0.73, 1.26); tag.rotation.x = -0.5; body.add(tag);
    const wheels = [];
    [[-0.95, 0.9], [0.95, 0.9], [-0.95, -0.9], [0.95, -0.9]].forEach(([x, z]) => { const w = G3.shadows(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.38, 16), dark)); w.rotation.z = Math.PI / 2;
      const hub = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.5), new THREE.MeshStandardMaterial({ color: 0xdddddd })); w.add(hub); w.position.set(x, 0.4, z); g.add(w); wheels.push(w); });
    g.userData = { body, wheels }; return g;
  }
  async function build(E) {
    const { THREE } = E, K = E.K = { s: -6, lane: 0, d: 0, speed: 0, top: 15, boost: 0, mini: 0, spin: 0, next: 0, lap: 1, coinsRows: [], speedPads: [], go: false, pos: 3 };
    E.total = Math.min(LAPS * PER_LAP, E.qs.length); E.fov = 62;
    curve = new THREE.CatmullRomCurve3(PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.5); L = curve.getLength();
    E.sand(700, 700, 9).position.z = -70;
    // road: warm asphalt with dashed lane lines; red-and-white kerbs on both edges
    const road = tex(E, (g, w, h) => { g.fillStyle = '#d9cbb3'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '90,70,50' : '255,255,255'},${Math.random() * .1})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.fillStyle = '#ffffff'; [w / 2 - LANE / ROAD * w / 2, w / 2 + LANE / ROAD * w / 2].forEach(x => g.fillRect(x - 3, 0, 6, h * .55)); });
    strip(E, ROAD, 0.03, new THREE.MeshStandardMaterial({ map: road, roughness: .9 }), 10);
    const kerb = tex(E, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8473f'; g.fillRect(0, 0, w, h / 2); }, 32, 64);
    const km = new THREE.MeshStandardMaterial({ map: kerb, roughness: .7 });
    [-1, 1].forEach(sd => strip(E, 1.1, 0.05, km, 3, sd * (ROAD / 2 + 0.5)));
    // start / finish line and arch
    const chk = tex(E, (g, w, h) => { for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#222' : '#fff'; g.fillRect(x * w / 8, y * h / 2, w / 8, h / 2); } }, 256, 64);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(ROAD, 1.4), new THREE.MeshBasicMaterial({ map: chk })); const lf = place(line, 0.5, 0, 0.07); line.rotation.set(-Math.PI / 2, 0, Math.atan2(lf.t.x, lf.t.z)); E.world.add(line);
    const arch = new THREE.Group(); [-ROAD / 2 - 0.5, ROAD / 2 + 0.5].forEach(x => { const p = E.cyl(0.28, 0.32, 7, 0xffffff, 12); p.position.set(x, 3.5, 0); arch.add(p); });
    const banner = G3.sign('🏁 رالي الأسئلة', '#8a4fe0', ROAD + 1.4, 1.3); banner.position.y = 6.9; arch.add(banner); place(arch, 0.5, 0); E.world.add(arch);
    // flags along the loop, palms and rocks around it
    const flagCols = ['#2f6fe4', '#8a4fe0', '#f08a1c', '#ff6fae', '#ffd23f']; K.flags = [];
    for (let s = 12, i = 0; s < L; s += 26, i++) { const sd = i % 2 ? 1 : -1, pole = new THREE.Group(), p = E.cyl(0.06, 0.06, 4, 0xffffff, 6); p.position.y = 2; pole.add(p);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshStandardMaterial({ color: flagCols[i % 5], emissive: flagCols[i % 5], emissiveIntensity: .25, side: THREE.DoubleSide })); f.position.set(0.6, 3.6, 0); pole.add(f);
      place(pole, s, sd * (ROAD / 2 + 1.8)); E.world.add(pole); K.flags.push(f); }
    const deco = await Promise.all(['PalmTree_1', 'PalmTree_2', 'Rock_1', 'Bush_Fruit', 'Rock_Moss_1', 'Tree_Fruit'].map((n, i) => G3.prop(n, [6, 5.2, 1.2, 1.3, 1.1, 4.4][i])));
    for (let s = 0; s < L; s += 7) for (const sd of [-1, 1]) { if (Math.random() < .35) continue; const o = deco[Math.floor(Math.random() * deco.length)].clone(true); place(o, s + Math.random() * 4, sd * (ROAD / 2 + 3.5 + Math.random() * 14)); o.rotation.y = Math.random() * 6; E.world.add(o); }
    K.coin = await G3.prop('Coin', 0.7); K.coin.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive = new THREE.Color(0x8a5a00); m.material.emissiveIntensity = .55; } });
    // the karts: the child's runner drives the orange one; two robots drive the others
    const hero = await G3.hero(1.2); K.hero = hero; K.kart = kartMesh(E, 0xf08a1c, '١'); hero.P.position.set(0, 0.62, -0.15); hero.P.rotation.y = Math.PI; K.kart.userData.body.add(hero.P); E.world.add(K.kart); hero.play('idle');
    K.ai = [];
    for (const [i, color, num] of [[0, 0x2f6fe4, '٢'], [1, 0x8a4fe0, '٣']]) {
      const k = kartMesh(E, color, num), bot = await G3.actor('Robot', 1.15, { idle: 'Idle', win: 'Dance', yes: 'ThumbsUp' }, 0); bot.P.position.set(0, 0.62, -0.15); k.userData.body.add(bot.P); bot.play('idle'); E.world.add(k);
      K.ai.push({ k, bot, s: -2 - i * 4, d: i ? -LANE : LANE, speed: 0, top: 14.4 + i * 0.5, wob: Math.random() * 6 });
    }
    // speed pads (blue chevrons) and coin rows, away from the answer pads
    const chev = tex(E, (g, w, h) => { g.fillStyle = '#2f6fe4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#bfe0ff'; g.lineWidth = 18; for (let y = -40; y < h; y += 80) { g.beginPath(); g.moveTo(30, y + 70); g.lineTo(w / 2, y); g.lineTo(w - 30, y + 70); g.stroke(); } });
    for (let lap = 0; lap < LAPS; lap++) for (let i = 0; i < PER_LAP; i++) {
      const S = lap * L + L * (i + 0.08) / PER_LAP;
      if ((lap + i) % 2 === 0) { const d = (Math.floor(Math.random() * 3) - 1) * LANE, m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.4), new THREE.MeshStandardMaterial({ map: chev, emissive: 0x2f6fe4, emissiveIntensity: .6 }));
        const f = place(m, S, d, 0.08); m.rotation.set(-Math.PI / 2, 0, Math.atan2(f.t.x, f.t.z)); E.world.add(m); K.speedPads.push({ S, d, m, used: false }); }
      const cs = S + 18, cd = (Math.floor(Math.random() * 3) - 1) * LANE;
      for (let j = 0; j < 6; j++) { const c = K.coin.clone(true); place(c, cs + j * 2.2, cd, 0.6); E.world.add(c); K.coinsRows.push({ S: cs + j * 2.2, d: cd, c }); }
    }
    // the minimap: the loop drawn once, karts as dots
    const mm = document.createElement('canvas'); mm.className = 'p3-mini'; mm.width = mm.height = 150; $('p3Play').appendChild(mm); K.mm = mm;
    const xs = [], zs = []; for (let i = 0; i <= 100; i++) { const p = frame(i / 100 * L).p; xs.push(p.x); zs.push(p.z); }
    const mnx = Math.min(...xs), mxx = Math.max(...xs), mnz = Math.min(...zs), mxz = Math.max(...zs), sc = 120 / Math.max(mxx - mnx, mxz - mnz);
    K.map = p => [15 + (p.x - mnx) * sc, 15 + (p.z - mnz) * sc]; K.mapPts = xs.map((x, i) => K.map({ x, z: zs[i] }));
  }
  function ready(E) { const K = E.K; K.go = true; E.msg('🏎️ انطلق! مرّ فوق لوحة الجواب الصحيح لتنطلق أسرع', 2400); K.ai.forEach(a => a.go = true); }
  const padAt = k => { const lap = Math.floor(k / PER_LAP), i = k % PER_LAP; return lap * L + L * (i + 0.55) / PER_LAP; };
  function spawnPads(E) {
    const K = E.K, { THREE } = E, q = E.next(), n = q.opts.length, ds = n === 2 ? [-LANE * 0.7, LANE * 0.7] : [-LANE, 0, LANE], lanes = n === 2 ? [0, 2] : [0, 1, 2];
    const S = padAt(K.next), items = [];
    ds.forEach((d, i) => {
      const col = HEX[lanes[i]], pad = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 3.2), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .5 })); place(pad, S, d, 0.08); E.world.add(pad);
      const arch = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .4 });
      [-1, 1].forEach(sd => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.6, 10), mat); p.position.set(sd * 1.15, 1.8, 0); arch.add(p); });
      const sign = G3.sign(q.opts[i], COL[lanes[i]], 2.4, 1.2); sign.position.y = 3.3; sign.rotation.y = Math.PI; arch.add(sign);
      place(arch, S + 1.2, d); E.world.add(arch);
      items.push({ pad, arch, mat, d, i });
    });
    K.cur = { S, q, items, judged: false, from: K.s }; E.card(q, true, lanes);
    $('p3Q').insertAdjacentHTML('beforeend', '<div class="p3-meter"><i></i></div>');
  }
  function judge(E) {
    const K = E.K, c = K.cur, it = c.items.reduce((a, b) => Math.abs(b.d - K.d) < Math.abs(a.d - K.d) ? b : a);
    c.judged = true; E.hideCard();
    if (it.i === c.q.ok) { K.boost = 2.6; it.mat.emissiveIntensity = 2.2; E.good(K.kart.position.clone().setY(2), 'انطلاقة صاروخية! 🚀'); }
    else { K.spin = 1.3; K.shake = .5; E.bad(c.q); E.burst(K.kart.position.clone().setY(1), 14, [0xff6fae, 0xffffff], 4); }
    c.items.forEach(o => { if (o !== it || it.i !== c.q.ok) o.fade = 1; });
    K.old = c; K.cur = null; K.next++;
  }
  function key(k, E) {
    const K = E.K; if (!K || E.waiting) return;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'left') K.lane = Math.max(-1, K.lane - 1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D' || k === 'right') K.lane = Math.min(1, K.lane + 1);
    else return false;
  }
  function swipe(dir, E) { if (dir === 'left' || dir === 'right') key(dir, E); }
  function step(dt, E) {
    const K = E.K; K.hero.mixer.update(dt); K.ai.forEach(a => a.bot.mixer.update(dt));
    const goal = LAPS * L, prevD = K.d;
    if (!E.end && K.go) {
      const want = K.spin > 0 ? 5 : K.boost > 0 ? 25 : K.mini > 0 ? 21 : K.top;
      K.speed += (want - K.speed) * Math.min(1, dt * (want > K.speed ? 2.2 : 3.5));
      K.spin -= dt; K.boost -= dt; K.mini -= dt; K.s += K.speed * dt;
      K.d += (K.lane * LANE - K.d) * Math.min(1, dt * 7);
      if (!K.cur && K.next < E.total && E.hearts > 0) { const S = padAt(K.next); if (S - K.s < 130) spawnPads(E); }
      if (K.cur && !K.cur.judged) { const m = document.querySelector('#p3Q .p3-meter i'); if (m) m.style.width = Math.min(100, (K.s - K.cur.from) / (K.cur.S - K.cur.from) * 100) + '%'; if (K.s >= K.cur.S) judge(E); }
      K.speedPads.forEach(p => { if (!p.used && Math.abs(K.s - p.S) < 1.6 && Math.abs(K.d - p.d) < 1.2) { p.used = true; K.mini = 1.3; HS.fx('combo'); E.burst(K.kart.position.clone().setY(.8), 20, [0x5aa9ff, 0xffffff], 5); E.msg('💨 دفعة سرعة!', 900); } });
      K.coinsRows.forEach(c => { if (!c.got && Math.abs(K.s - c.S) < 1.2 && Math.abs(K.d - c.d) < 1.1) { c.got = true; E.world.remove(c.c); E.coins++; HS.fx('tap'); E.sparks.burst(c.c.position, 6, [0xffd23f, 0xffffff], 2.5); E.hud(); } });
      const lap = Math.min(LAPS, Math.floor(Math.max(0, K.s) / L) + 1); if (lap !== K.lap) { K.lap = lap; E.msg(lap === LAPS ? '🏁 اللفة الأخيرة!' : `🏁 اللفة ${ar(lap)}`, 1800); HS.fx('combo'); E.hud(); }
      if (K.s >= goal) {
        const p = 1 + K.ai.filter(a => a.s >= goal).length; K.place = p; K.hero.play('win'); E.burst(K.kart.position.clone().setY(2), 90, undefined, 9);
        E.coins += [0, 30, 15, 5][p];
        E.finish(true, `<p class="p3-place">${['', '🥇 المركز الأول!', '🥈 المركز الثاني', '🥉 المركز الثالث'][p]} <small>+${ar([0, 30, 15, 5][p])} 🪙</small></p>`);
      }
    } else if (E.end) { K.speed = Math.max(0, K.speed - 10 * dt); K.s += K.speed * dt; }
    const f = place(K.kart, K.s, K.d), body = K.kart.userData.body;
    // lean into lane changes and curves, wheels turn, spin when wrong
    const curv = frame(K.s + 4).t.clone().sub(f.t), lean = (K.d - prevD) / Math.max(dt, .001) * -0.03 + (curv.x * f.r.x + curv.z * f.r.z) * -2.4;
    body.rotation.z += (Math.max(-.25, Math.min(.25, lean)) - body.rotation.z) * Math.min(1, dt * 8);
    K.kart.userData.wheels.forEach(w => w.rotation.x += K.speed * dt / 0.4);
    if (K.spin > 0) K.kart.rotation.y += (1.3 - K.spin) * 12;
    // exhaust: orange flames when boosting, light dust otherwise
    const back = K.kart.position.clone().addScaledVector(f.t, -1.6).setY(0.6);
    if (K.boost > 0 || K.mini > 0) { for (let i = 0; i < 3; i++) E.sparks.trail(back.clone().addScaledVector(f.r, (Math.random() - .5) * .8), K.boost > 0 ? (Math.random() < .5 ? 0xff8a1c : 0xffd23f) : 0x7fc0ff, .45, .35, f.t.clone().multiplyScalar(-4).add(V3(0, 1, 0))); }
    else if (K.go && Math.random() < .5) E.sparks.trail(back.clone().setY(.15), 0xe8cfa0, .35, .5, f.t.clone().multiplyScalar(-2).add(V3(0, .5, 0)));
    // robot drivers: steady with a little weaving; they catch up when far behind and ease off when far ahead
    K.ai.forEach(a => {
      if (a.go && !E.end) { const gap = K.s - a.s, rub = gap > 25 ? 1.12 : gap < -25 ? 0.9 : 1; a.speed += (a.top * rub + Math.sin(E.t / 900 + a.wob) * 0.7 - a.speed) * Math.min(1, dt * 2); }
      else if (E.end) a.speed = Math.max(0, a.speed - 8 * dt);
      a.s += a.speed * dt; place(a.k, a.s, a.d + Math.sin(E.t / 1300 + a.wob) * 0.8); a.k.userData.wheels.forEach(w => w.rotation.x += a.speed * dt / 0.4);
      if (a.s >= goal && !a.done) { a.done = true; a.bot.play('win'); a.top = 0; }
    });
    [K.old, K.cur].forEach(c => c && c.items.forEach(o => { if (o.fade) { o.fade -= dt; [o.pad, o.arch].forEach(m => m.scale.setScalar(Math.max(0.01, o.fade))); if (o.fade <= 0 && !o.gone) { o.gone = 1; [o.pad, o.arch].forEach(m => E.world.remove(m)); } } }));
    if (K.cur) K.cur.items.forEach(o => { o.mat.emissiveIntensity = .4 + Math.max(0, 1 - (K.cur.S - K.s) / 30) * .9; });
    K.flags.forEach((fl, i) => { fl.rotation.y = Math.sin(E.t / 300 + i) * .35; });
    K.coinsRows.forEach(c => { if (!c.got) c.c.rotation.y += dt * 3; });
    // chase camera; wider when fast; circles the kart at the finish
    K.shake = Math.max(0, (K.shake || 0) - dt);
    if (E.end) { K.orbit = (K.orbit || 0) + dt * .6; const cp = K.kart.position.clone().add(V3(Math.sin(K.orbit) * 7, 3.2, Math.cos(K.orbit) * 7)); E.cam.position.lerp(cp, Math.min(1, dt * 3)); E.cam.lookAt(K.kart.position.clone().setY(1)); }
    else { const cp = K.kart.position.clone().addScaledVector(f.t, -8.2 - Math.max(0, K.speed - 15) * .12); cp.y = 4.2; cp.x += (Math.random() - .5) * K.shake; E.cam.position.lerp(cp, Math.min(1, dt * 6)); E.cam.lookAt(K.kart.position.clone().addScaledVector(f.t, 7).setY(1)); }
    const fast = Math.max(0, (K.speed - 15) / 10); E.cam.fov = (E.cam.aspect < 1 ? 1.25 : 1) * (62 + fast * 14); E.cam.updateProjectionMatrix();
    $('p3Play').style.setProperty('--speed', Math.min(1, fast * 1.4).toFixed(2));
    E.sunAt(K.kart.position.x, K.kart.position.z);
    const pos = 1 + K.ai.filter(a => a.s > K.s).length;
    if (pos !== K.pos) { if (K.go && !E.end && pos < K.pos) { E.msg(`⬆️ صرت في المركز ${ar(pos)}!`, 1300, 'ok'); HS.fx('ok'); } K.pos = pos; E.hud(); }
    if ((K.hudT = (K.hudT || 0) - dt) <= 0) { K.hudT = .25; E.hud(); drawMini(E); }
  }
  function drawMini(E) {
    const K = E.K, g = K.mm.getContext('2d'); g.clearRect(0, 0, 150, 150);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.roundRect(0, 0, 150, 150, 18); g.fill();
    g.strokeStyle = '#d9cbb3'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); K.mapPts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    g.strokeStyle = '#f08a1c'; g.lineWidth = 2; g.stroke();
    [...K.ai.map((a, i) => [a.k.position, i ? '#8a4fe0' : '#2f6fe4', 5]), [K.kart.position, '#f08a1c', 7]].forEach(([p, c, r]) => { const [x, y] = K.map(p); g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); });
  }
  function stop(E) { if (E.K && E.K.mm) E.K.mm.remove(); $('p3Play').style.removeProperty('--speed'); }
  return { name: 'رالي الأسئلة', em: '🏎️', sub: 'سباق سيارات: الجواب الصحيح يعطيك انطلاقة', kind: 'quiz', hero: true, total: LAPS * PER_LAP, maxLen: 24, countdown: true,
    desc: 'سباق لفّتين ضد روبوتين. قبل كل مجموعة لوحات يظهر سؤال: مرّ فوق لوحة الجواب الصحيح لتنطلق بسرعة الصاروخ، واجمع العملات ولوحات السرعة الزرقاء.',
    how: '⬅️ ➡️ لتغيير المسار · على الجوال: اسحب يمينًا أو يسارًا أو استخدم الأزرار', winText: '🏁 وصلت خط النهاية!', progEm: '❓',
    pad: [['right', '▶'], ['left', '◀']], fov: 62,
    chips: E => E.K ? [`🏆 ${ar(E.K.pos || 3)}/٣`, `🏁 ${ar(E.K.lap || 1)}/${ar(LAPS)}`, `⏱️ ${ar(Math.round((E.K.speed || 0) * 7))} كم/س`] : [],
    build, ready, step, key, swipe, stop };
})();
