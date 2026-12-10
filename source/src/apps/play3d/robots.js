/* ============================================================
   أنقذ الروبوتات — glitchy grey robots walk down the path to the charging station.
   Answer questions to earn energy ⚡, spend it on fixer towers beside the path; a tower's sparkles fix a robot
   (it turns colourful, dances and goes home). A robot that reaches the station costs a heart. Five waves.
   ============================================================ */
GAMES.robots = (() => {
  const PATH = [[-16, -30], [-16, -14], [6, -14], [6, -2], [-10, -2], [-10, 10], [14, 10], [14, 18]];
  const PADS = [[-11.5, -22], [-20.5, -14], [1, -18.5], [10.5, -8], [1, 2.5], [-5.5, 6], [-14.5, 4], [6, 14.5], [18.5, 13]];
  const WAVES = [3, 4, 6, 7, 9], COST = 3, BRIGHT = [0x2f6fe4, 0x8a4fe0, 0xf08a1c, 0xff6fae, 0xffd23f];
  let pathLen = 0;
  const seg = () => { const s = []; let L = 0; for (let i = 0; i < PATH.length - 1; i++) { const [x0, z0] = PATH[i], [x1, z1] = PATH[i + 1], l = Math.hypot(x1 - x0, z1 - z0); s.push({ x0, z0, x1, z1, l, L }); L += l; } pathLen = L; return s; };
  const SEG = seg();
  const at = d => { for (const s of SEG) if (d <= s.L + s.l) { const t = (d - s.L) / s.l; return [s.x0 + (s.x1 - s.x0) * t, s.z0 + (s.z1 - s.z0) * t, Math.atan2(s.x1 - s.x0, s.z1 - s.z0)]; } const e = PATH[PATH.length - 1]; return [e[0], e[1], 0]; };

  async function build(E) {
    const { THREE } = E, B = E.B = { energy: 4, wave: 0, bots: [], towers: [], beams: [], spawnLeft: 0, spawnT: 0, pause: 3, done: 0 };
    E.total = 99; E.fov = 50;
    E.ground(0xf1d39a);
    // the path: light stones along the polyline
    for (const s of SEG) { const m = E.box(Math.abs(s.x1 - s.x0) + 3, 0.06, Math.abs(s.z1 - s.z0) + 3, 0xfff1d6); m.castShadow = false; E.add(m, (s.x0 + s.x1) / 2, 0.02, (s.z0 + s.z1) / 2); }
    // the charging station at the end
    const st = E.cyl(2.4, 2.8, 0.5, 0x2f6fe4); E.add(st, 14, 0.25, 20.5);
    const tw = await G3.prop('Streetlight_Single', 4); E.add(tw, 16.5, 0, 20);
    const bolt = G3.emoji('⚡', 2.4); E.add(bolt, 14, 0.6, 20.5);
    // pads where towers can go
    B.pads = PADS.map(([x, z], i) => { const p = E.cyl(1.5, 1.6, 0.25, 0xffffff); p.userData.tap = { pad: i }; E.add(p, x, 0.12, z); const plus = G3.emoji('➕', 1.1); E.add(plus, x, 0.3, z); return { x, z, p, plus, tower: null }; });
    E.tapTargets = B.pads.map(p => p.p);
    const deco = await Promise.all(['PalmTree_1', 'PalmTree_2', 'Rock_1', 'Bush_1', 'CommonTree_1'].map((n, i) => G3.prop(n, [4.4, 4, 0.9, 1.1, 3.6][i])));
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 24 + (i % 5) * 3, o = deco[i % deco.length].clone(true); E.add(o, Math.cos(a) * r, 0, Math.sin(a) * r - 4); }
    B.robot = await G3.glb('Robot'); B.tower = await G3.prop('Tower', 3.2);
    E.cam.position.set(0, 42, 31); E.cam.lookAt(0, 0, -6); E.sunAt(0, -4);
  }
  function ready(E) { E.msg('⚡ أجب لتجمع الطاقة، ثم اضغط على ➕ لتبني برج إصلاح', 3200); nextQ(E); }
  function nextQ(E) {
    if (E.end) return;
    const q = E.next(); E.B.q = q;
    E.card(q, false); E.buttons(q, i => answer(E, i));
  }
  function answer(E, i) {
    const B = E.B, q = B.q; if (!q || E.end) return; B.q = null; E.clearButtons();
    if (i === q.ok) { B.energy += 2; E.good(null, 'أحسنت! +٢ ⚡', true); } else { E.bad(q, false); }
    E.hud(); E.later(i === q.ok ? 500 : 1800, () => nextQ(E));
  }
  function tap(t, E) {
    if (!t || t.pad == null) return;
    const B = E.B, p = B.pads[t.pad];
    if (p.tower && p.tower.lvl >= 3) { HS.fx('tap'); E.msg('⭐ هذا البرج في أعلى مستوى. ابنِ برجًا جديدًا عند ➕', 1800); return; }
    if (B.energy < COST) { HS.fx('no'); E.msg(`تحتاج ${ar(COST)} ⚡ لبناء برج. أجب عن الأسئلة!`, 1800); return; }
    B.energy -= COST;
    if (!p.tower) {
      const tw = B.tower.clone(true); E.add(tw, p.x, 0.25, p.z); p.plus.visible = false;
      const orb = new E.THREE.Mesh(new E.THREE.SphereGeometry(0.42, 16, 12), new E.THREE.MeshBasicMaterial({ color: 0x7fd0ff })); E.add(orb, p.x, 3.9, p.z);
      p.tower = { o: tw, orb, lvl: 1, cd: 0 }; B.towers.push(p); tw.userData.tap = { pad: t.pad }; E.tapTargets.push(tw);
      E.msg('🗼 برج إصلاح جديد! اضغط عليه مرة ثانية لترقيته', 1800);
    } else { p.tower.lvl++; p.tower.orb.scale.setScalar(1 + p.tower.lvl * 0.25); p.tower.orb.material.color.setHex(p.tower.lvl > 2 ? 0xffd23f : 0xb88cff); E.msg(`⬆️ البرج صار في المستوى ${ar(p.tower.lvl)}`, 1400); }
    HS.fx('ok'); E.burst({ x: p.x, y: 2, z: p.z }, 16); E.hud();
    p.p.userData.tap = { pad: t.pad };
  }
  function spawn(E) {
    const B = E.B, { THREE, SK } = G3.T, body = SK.clone(B.robot.scene); body.rotation.y = 0;
    const P = G3.shadows(G3.fit(body, 1.7)), mats = [];
    body.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.setHex(0x8b8f98); mats.push(m.material); } });
    const mixer = new THREE.AnimationMixer(body), clip = n => B.robot.animations.find(a => a.name === n);
    const walk = mixer.clipAction(clip('Walking')); walk.play();
    const hp = 2 + B.wave; E.world.add(P);
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.18), new THREE.MeshBasicMaterial({ color: 0xff6fae })); bar.position.y = 2.2; P.add(bar);
    B.bots.push({ P, mixer, mats, d: 0, hp, max: hp, speed: 1.6 + B.wave * 0.12, bar, dance: mixer.clipAction(clip('Dance')), state: 'walk' });
  }
  function step(dt, E) {
    const B = E.B;
    const tall = E.cam.aspect < 0.8; if (B.tall !== tall) { B.tall = tall; E.cam.position.set(0, tall ? 66 : 42, tall ? 40 : 31); E.cam.lookAt(0, 0, tall ? -4 : -6); }   // phones held upright see the whole field
    // waves
    if (!E.end) {
      if (B.spawnLeft > 0) { B.spawnT -= dt; if (B.spawnT <= 0) { spawn(E); B.spawnLeft--; B.spawnT = 2.6; } }
      else if (!B.bots.some(b => b.state === 'walk')) {
        if (B.wave >= WAVES.length) { if (!B.won) { B.won = true; E.finish(true, `<p>🤖 أصلحت ${ar(B.done)} روبوتًا!</p>`); } }
        else { B.pause -= dt; if (B.pause <= 0) { B.spawnLeft = WAVES[B.wave]; B.wave++; B.pause = 6; B.spawnT = 0; E.msg(`🤖 الموجة ${ar(B.wave)} من ${ar(WAVES.length)}`, 1800); E.hud(); } }
      }
    }
    // robots
    for (let i = B.bots.length - 1; i >= 0; i--) {
      const b = B.bots[i]; b.mixer.update(dt);
      if (b.state === 'walk') {
        b.d += b.speed * dt; const [x, z, a] = at(b.d); b.P.position.set(x, 0, z); b.P.rotation.y = a; b.bar.lookAt(E.cam.position);
        b.bar.scale.x = Math.max(0.02, b.hp / b.max);
        if (b.d >= pathLen) { b.state = 'gone'; E.world.remove(b.P); B.bots.splice(i, 1); E.hearts--; HS.fx('no'); E.msg('⚠️ وصل روبوت معطّل إلى المحطة!', 1600, 'no'); E.hud(); if (E.hearts <= 0) E.later(600, () => E.finish(false)); }
      } else if (b.state === 'fixed') { b.t -= dt; if (b.t <= 0) { b.P.position.y += dt * 6; b.P.scale.multiplyScalar(1 - dt * 2); if (b.t < -0.8) { E.world.remove(b.P); B.bots.splice(i, 1); } } }
    }
    // towers: sparkles to the nearest robot in range
    B.towers.forEach(p => {
      const t = p.tower; t.cd -= dt; t.orb.position.y = 3.9 + Math.sin(E.t / 300 + p.x) * 0.15;
      if (t.cd > 0) return;
      const range = 7 + t.lvl, target = B.bots.filter(b => b.state === 'walk').map(b => [b, Math.hypot(b.P.position.x - p.x, b.P.position.z - p.z)]).filter(([, d]) => d < range).sort((a, b) => b[0].d - a[0].d)[0];
      if (!target) return;
      t.cd = Math.max(0.35, 1.1 - t.lvl * 0.2); const b = target[0]; b.hp--;
      const from = new E.THREE.Vector3(p.x, 3.9, p.z), to = b.P.position.clone().setY(1.1);
      const beam = new E.THREE.Line(new E.THREE.BufferGeometry().setFromPoints([from, to]), new E.THREE.LineBasicMaterial({ color: 0xfff27a })); E.world.add(beam); B.beams.push({ beam, life: 0.15 });
      E.burst(to, 4, [0xfff27a, 0xffffff]);
      if (b.hp <= 0) { b.state = 'fixed'; b.t = 1.6; B.done++; const c = BRIGHT[B.done % BRIGHT.length]; b.mats.forEach(m => m.color.setHex(c)); b.bar.visible = false; b.dance.reset().play(); E.coins += 2; HS.fx('ok'); E.burst(to, 18); E.hud(); }
    });
    for (let i = B.beams.length - 1; i >= 0; i--) { const s = B.beams[i]; s.life -= dt; if (s.life <= 0) { E.world.remove(s.beam); B.beams.splice(i, 1); } }
  }
  return { name: 'أنقذ الروبوتات', em: '🤖', sub: 'أجب لتجمع الطاقة وتبني أبراج الإصلاح', kind: 'quiz', hero: false, total: 99, maxLen: 34,
    desc: 'روبوتات معطّلة تمشي نحو المحطة. كل جواب صحيح يعطيك طاقة ⚡ تبني بها أبراجًا تُصلح الروبوتات فتعود ملوّنة وترقص.',
    how: 'اضغط على الجواب في الأسفل · اضغط على ➕ لبناء برج (٣ ⚡) · اضغط على البرج لترقيته', winText: '🤖 أنقذت كل الروبوتات!', progEm: '❓',
    extra: E => `⚡ ${ar(E.B ? E.B.energy : 0)} — 🌊 ${ar(E.B ? E.B.wave : 0)}/${ar(WAVES.length)}`,
    build, ready, step, tap };
})();
