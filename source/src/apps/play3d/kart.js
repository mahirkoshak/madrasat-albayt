/* ============================================================
   رالي الأسئلة — a two-lap kart race against two robot drivers on a desert loop.
   Before each set of pads the question shows; drive over the pad with the right answer for a boost,
   a wrong pad spins the kart for a moment and shows the right answer. Coins for finishing, more for first place.
   ============================================================ */
GAMES.kart = (() => {
  const LAPS = 2, PER_LAP = 4, LANE = 2.6, ROAD = 9.5;
  const PTS = [[0, 0], [55, -12], [95, -60], [80, -120], [25, -150], [-40, -135], [-85, -95], [-80, -40], [-45, -5]];
  let curve, L;
  function frame(s) {   // position and directions at distance s along the loop
    const u = ((s % L) + L) % L / L, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    return { p, t, r: new G3.T.THREE.Vector3(-t.z, 0, t.x) };
  }
  function place(o, s, d, y = 0) { const f = frame(s); o.position.copy(f.p).addScaledVector(f.r, d); o.position.y = y; o.rotation.y = Math.atan2(f.t.x, f.t.z); return f; }
  function kartMesh(E, color) {
    const g = new E.THREE.Group();
    const body = E.box(1.7, 0.45, 2.6, color); body.position.y = 0.45; g.add(body);
    const nose = E.box(1.3, 0.3, 0.6, 0xffffff); nose.position.set(0, 0.5, 1.45); g.add(nose);
    [[-0.95, 0.9], [0.95, 0.9], [-0.95, -0.9], [0.95, -0.9]].forEach(([x, z]) => { const w = E.cyl(0.38, 0.38, 0.35, 0x2b2b33, 14); w.rotation.z = Math.PI / 2; w.position.set(x, 0.38, z); g.add(w); });
    return g;
  }
  async function build(E) {
    const { THREE } = E, K = E.K = { s: 0, lane: 0, d: 0, speed: 14.5, boost: 0, spin: 0, pads: [], next: 0, lap: 1 };
    E.total = Math.min(LAPS * PER_LAP, E.qs.length); E.fov = 62;
    curve = new THREE.CatmullRomCurve3(PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.5); L = curve.getLength();
    E.ground(0xf0cf90, 600, 600).position.z = -70;
    // the road: a strip along the curve, with an orange-and-white kerb under it
    const strip = (w, y, color) => {
      const N = 500, pos = [], idx = [];
      for (let i = 0; i <= N; i++) { const f = frame(i / N * L); const a = f.p.clone().addScaledVector(f.r, -w / 2), b = f.p.clone().addScaledVector(f.r, w / 2); pos.push(a.x, y, a.z, b.x, y, b.z); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, E.mat(color, { side: THREE.DoubleSide })); m.receiveShadow = true; E.world.add(m); return m;
    };
    strip(ROAD + 1.4, 0.01, 0xf08a1c); strip(ROAD, 0.03, 0xfff3dc);
    for (let s = 0; s < L; s += 6) [-LANE / 2, LANE / 2].forEach(d => { const m = E.box(0.22, 0.02, 2.2, 0xffffff); m.castShadow = false; place(m, s, d, 0.05); E.world.add(m); });
    // start / finish arch
    const arch = new THREE.Group(); [-ROAD / 2 - 0.4, ROAD / 2 + 0.4].forEach(x => { const p = E.cyl(0.25, 0.25, 5, 0xffffff, 10); p.position.set(x, 3.3, 0); p.scale.y = 1.32; arch.add(p); });
    const banner = G3.sign('🏁 خط البداية والنهاية', '#8a4fe0', ROAD + 1, 1.2); banner.position.y = 6.6; arch.add(banner); place(arch, 0.5, 0); E.world.add(arch);
    // scenery around the loop
    const deco = await Promise.all(['PalmTree_1', 'PalmTree_2', 'Rock_1', 'Bush_1', 'Rock_2'].map((n, i) => G3.prop(n, [5, 4.4, 1.1, 1.2, 1][i])));
    for (let s = 0; s < L; s += 9) { const side = (s / 9) % 2 ? 1 : -1, o = deco[Math.floor(s / 9) % deco.length].clone(true); place(o, s, side * (ROAD / 2 + 3 + Math.random() * 8)); o.rotation.y = Math.random() * 6; E.world.add(o); }
    // the karts: the child's runner drives the orange one; two robots drive the others
    const hero = await G3.hero(1.25); K.hero = hero; K.kart = kartMesh(E, 0xf08a1c); hero.P.position.set(0, 0.55, -0.2); K.kart.add(hero.P); E.world.add(K.kart); hero.play('idle');
    hero.P.rotation.y = Math.PI;
    K.ai = [];
    for (const [i, color] of [[0, 0x2f6fe4], [1, 0x8a4fe0]]) {
      const k = kartMesh(E, color), bot = await G3.actor('Robot', 1.2, { idle: 'Idle', win: 'Dance' }, 0); bot.P.position.set(0, 0.55, -0.2); k.add(bot.P); bot.play('idle'); E.world.add(k);
      K.ai.push({ k, bot, s: -4 - i * 3, d: i ? -LANE : LANE, speed: 14.2 + i * 0.6, wob: Math.random() * 6 });
    }
    K.s = -6;
  }
  function ready(E) { E.msg('🏎️ انطلق! مرّ فوق اللوحة التي عليها الجواب الصحيح لتنطلق أسرع', 2800); }
  function padAt(E, k) {   // the k-th set of pads (0-based) sits at this distance
    const lap = Math.floor(k / PER_LAP), i = k % PER_LAP; return lap * L + L * (i + 0.55) / PER_LAP;
  }
  function spawnPads(E) {
    const K = E.K, q = E.next(), n = q.opts.length, ds = n === 2 ? [-LANE * 0.7, LANE * 0.7] : [-LANE, 0, LANE], lanes = n === 2 ? [0, 2] : [0, 1, 2];
    const S = padAt(E, K.next), items = [];
    ds.forEach((d, i) => {
      const pad = E.box(2.3, 0.08, 3.2, HEX[lanes[i]]); pad.castShadow = false; place(pad, S, d, 0.06); E.world.add(pad);
      const sign = G3.sign(q.opts[i], COL[lanes[i]], 2.4, 1.2); const f = place(sign, S + 1.5, d, 3.2); sign.rotation.y += Math.PI; E.world.add(sign);
      const post = E.cyl(0.07, 0.07, 3, 0xffffff, 6); place(post, S + 1.6, d, 1.5); E.world.add(post);
      items.push({ pad, sign, post, d, i });
    });
    K.cur = { S, q, items, judged: false }; E.card(q, true, lanes);
  }
  function judge(E) {
    const K = E.K, c = K.cur, it = c.items.reduce((a, b) => Math.abs(b.d - K.d) < Math.abs(a.d - K.d) ? b : a);
    c.judged = true; E.hideCard();
    if (it.i === c.q.ok) { K.boost = 2.4; E.good(K.kart.position.clone().setY(1.5), 'أحسنت! انطلاقة سريعة 🚀'); }
    else { K.spin = 1.3; E.bad(c.q); }
    c.items.forEach(o => { if (o !== it || it.i !== c.q.ok) o.fade = 1; });
    K.old = c; K.cur = null; K.next++;
  }
  function key(k, E) {
    const K = E.K; if (!K) return;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'left') K.lane = Math.max(-1, K.lane - 1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D' || k === 'right') K.lane = Math.min(1, K.lane + 1);
    else return false;
  }
  function swipe(dir, E) { if (dir === 'left' || dir === 'right') key(dir, E); }
  function step(dt, E) {
    const K = E.K; K.hero.mixer.update(dt); K.ai.forEach(a => a.bot.mixer.update(dt));
    const goal = LAPS * L;
    if (!E.end) {
      const sp = K.spin > 0 ? 6 : K.boost > 0 ? 24 : K.speed; K.spin -= dt; K.boost -= dt; K.s += sp * dt;
      K.d += (K.lane * LANE - K.d) * Math.min(1, dt * 8);
      if (!K.cur && K.next < E.total && E.hearts > 0) { const S = padAt(E, K.next); if (S - K.s < 14.5 * Math.min(12, 6 + 0.05 * 60)) spawnPads(E); }
      if (K.cur && !K.cur.judged && K.s >= K.cur.S) judge(E);
      const lap = Math.min(LAPS, Math.floor(Math.max(0, K.s) / L) + 1); if (lap !== K.lap) { K.lap = lap; E.msg(`🏁 اللفة ${ar(lap)} من ${ar(LAPS)}`, 1600); }
      if (K.s >= goal) {
        const place_ = 1 + K.ai.filter(a => a.s >= goal).length; K.place = place_;
        E.coins += [0, 30, 15, 5][place_]; K.hero.play('win');
        E.finish(true, `<p>${['', '🥇 المركز الأول!', '🥈 المركز الثاني', '🥉 المركز الثالث'][place_]} (+${ar([0, 30, 15, 5][place_])} 🪙)</p>`);
      }
    } else K.s += Math.max(0, 8 - (K.s - goal)) * dt;
    const f = place(K.kart, K.s, K.d);
    if (K.spin > 0) K.kart.rotation.y += (1.3 - K.spin) * 12;
    // robot drivers: steady speed, a little weaving; they slow near the end so a good race can win
    K.ai.forEach((a, i) => { a.s += (a.speed + Math.sin(E.t / 900 + a.wob) * 0.8) * dt; place(a.k, a.s, a.d + Math.sin(E.t / 1300 + a.wob) * 0.8); if (a.s >= goal && !a.done) { a.done = true; a.bot.play('win'); } if (a.done) a.speed = 0; });
    [K.old, K.cur].forEach(c => c && c.items.forEach(o => { if (o.fade) { o.fade -= dt; [o.pad, o.sign, o.post].forEach(m => { m.scale.setScalar(Math.max(0.01, o.fade)); }); if (o.fade <= 0 && !o.gone) { o.gone = 1; [o.pad, o.sign, o.post].forEach(m => E.world.remove(m)); } } }));
    // chase camera
    const cp = K.kart.position.clone().addScaledVector(f.t, -8.5); cp.y = 4.4;
    E.cam.position.lerp(cp, Math.min(1, dt * 6)); E.cam.lookAt(K.kart.position.clone().addScaledVector(f.t, 7).setY(1));
    E.sunAt(K.kart.position.x, K.kart.position.z);
    const pos = 1 + K.ai.filter(a => a.s > K.s).length; if (pos !== K.pos) { K.pos = pos; E.hud(); }
  }
  return { name: 'رالي الأسئلة', em: '🏎️', sub: 'سباق سيارات: الجواب الصحيح يعطيك انطلاقة', kind: 'quiz', hero: true, total: LAPS * PER_LAP, maxLen: 24,
    desc: 'سباق لفّتين ضد روبوتين. قبل كل مجموعة لوحات يظهر سؤال: مرّ فوق لوحة الجواب الصحيح لتنطلق بسرعة الصاروخ.',
    how: '⬅️ ➡️ لتغيير المسار · على الجوال: اسحب يمينًا أو يسارًا أو استخدم الأزرار', winText: '🏁 وصلت خط النهاية!', progEm: '❓',
    pad: [['right', '▶'], ['left', '◀']], fov: 62,
    extra: E => E.K ? `🏁 ${ar(E.K.lap || 1)}/${ar(LAPS)} — المركز ${ar(E.K.pos || 3)}` : '',
    build, ready, step, key, swipe };
})();
