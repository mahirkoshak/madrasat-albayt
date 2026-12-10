/* ============================================================
   أنقذ الروبوتات — glitchy grey robots walk the stone path to the charging station.
   Answer questions (buttons at the bottom) to earn energy ⚡; tap a ➕ platform to build a fixer tower:
     ⚡ شرارة (spark): quick sparkles at one robot · ❄️ تجميد (freeze): slows every robot near it · 🌈 قوس قزح (rainbow): a ball that fixes a group.
   Tap a tower to upgrade it (up to level 3). Three kinds of robot: normal, quick small ones and big slow ones.
   A fixed robot turns colourful, dances and goes home; one that reaches the station drains its battery.
   Five waves; ⏩ calls the next wave early for bonus coins, ×2 speeds the robots up.
   ============================================================ */
GAMES.robots = (() => {
  const PATH = [[-16, -30], [-16, -14], [6, -14], [6, -2], [-10, -2], [-10, 10], [14, 10], [14, 18]];
  const PADS = [[-11.5, -22], [-20.5, -14], [1, -18.5], [10.5, -8], [1, 2.5], [-5.5, 6], [-14.5, 4], [6, 14.5], [18.5, 13], [-20.5, -24]];
  const TYPES = {
    spark: { em: '⚡', name: 'شرارة', cost: 3, color: 0xffd23f, range: 7, rate: 0.9, desc: 'سريع، يصلح روبوتًا واحدًا' },
    freeze: { em: '❄️', name: 'تجميد', cost: 4, color: 0x7fd0ff, range: 6, rate: 1.4, desc: 'يبطّئ كل الروبوتات القريبة' },
    rainbow: { em: '🌈', name: 'قوس قزح', cost: 5, color: 0xff6fae, range: 8.5, rate: 2.0, desc: 'كرة تصلح مجموعة معًا' }
  };
  const BOTS = { normal: { scale: 2.2, speed: 1.6, hp: 3, leak: 1 }, quick: { scale: 1.6, speed: 2.7, hp: 2, leak: 1 }, big: { scale: 3.0, speed: 1.1, hp: 8, leak: 2 } };
  const WAVES = [['normal', 'normal', 'normal'], ['normal', 'quick', 'normal', 'quick'], ['normal', 'normal', 'big', 'quick', 'quick', 'normal'],
    ['quick', 'quick', 'normal', 'big', 'normal', 'quick', 'normal'], ['big', 'normal', 'quick', 'quick', 'big', 'normal', 'quick', 'normal', 'big']];
  const UP = 3, BRIGHT = [0x2f6fe4, 0x8a4fe0, 0xf08a1c, 0xff6fae, 0xffd23f], HP = 10;
  const SEG = (() => { const s = []; let L = 0; for (let i = 0; i < PATH.length - 1; i++) { const [x0, z0] = PATH[i], [x1, z1] = PATH[i + 1], l = Math.hypot(x1 - x0, z1 - z0); s.push({ x0, z0, x1, z1, l, L }); L += l; } s.total = L; return s; })();
  const at = d => { for (const s of SEG) if (d <= s.L + s.l) { const t = (d - s.L) / s.l; return [s.x0 + (s.x1 - s.x0) * t, s.z0 + (s.z1 - s.z0) * t, Math.atan2(s.x1 - s.x0, s.z1 - s.z0)]; } const e = PATH[PATH.length - 1]; return [e[0], e[1], 0]; };

  function stoneTex(E) {
    const { THREE } = E, c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#e9dcc4'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 42) for (let x = (y / 42) % 2 * 32; x < 256; x += 64) { g.fillStyle = `hsl(${36 + Math.random() * 8},${30 + Math.random() * 15}%,${84 + Math.random() * 8}%)`; g.beginPath(); g.roundRect(x + 3, y + 3, 58, 36, 9); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  async function build(E) {
    const { THREE } = E, B = E.B = { energy: 4, wave: 0, bots: [], towers: [], shots: [], spawn: [], spawnT: 0, pause: 4, done: 0, hp: HP, speed: 1, sel: null };
    E.total = 99; E.fov = 50;
    E.sand(260, 260, 8);
    // the stone path with a darker edge
    const st = stoneTex(E);
    for (const s of SEG) {
      const w = Math.abs(s.x1 - s.x0) + 3.2, d = Math.abs(s.z1 - s.z0) + 3.2, cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
      const edge = E.box(w + 0.7, 0.1, d + 0.7, 0xc9a870); edge.castShadow = false; E.add(edge, cx, 0.03, cz);
      const t = st.clone(); t.needsUpdate = true; t.repeat.set(w / 4, d / 4);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), new THREE.MeshStandardMaterial({ map: t, roughness: .95 })); m.receiveShadow = true; E.add(m, cx, 0.06, cz);
    }
    // the charging station: a glowing battery with a ring
    const base = E.cyl(2.6, 3, 0.5, 0x2f6fe4); E.add(base, 14, 0.25, 21);
    B.core = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.4, 20), new THREE.MeshStandardMaterial({ color: 0x7fd0ff, emissive: 0x2f9fff, emissiveIntensity: 1.2, transparent: true, opacity: .9 })); E.add(B.core, 14, 1.7, 21);
    B.ring = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.12, 8, 40), new THREE.MeshBasicMaterial({ color: 0xbfe6ff })); B.ring.rotation.x = Math.PI / 2; E.add(B.ring, 14, 1.2, 21);
    // platforms for towers
    B.pads = PADS.map(([x, z], i) => {
      const p = E.cyl(1.45, 1.6, 0.3, 0xfaf3e4, 6); p.userData.tap = { pad: i }; E.add(p, x, 0.15, z);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.07, 6, 32), new THREE.MeshBasicMaterial({ color: 0x8a4fe0, transparent: true, opacity: .7 })); glow.rotation.x = Math.PI / 2; E.add(glow, x, 0.33, z);
      const plus = G3.emoji('➕', 1.0); E.add(plus, x, 0.4, z); return { x, z, p, glow, plus, tower: null };
    });
    E.tapTargets = B.pads.map(p => p.p);
    const deco = await Promise.all(['PalmTree_1', 'PalmTree_2', 'Rock_1', 'Bush_Fruit', 'Tree_Fruit', 'Rock_Moss_1'].map((n, i) => G3.prop(n, [5, 4.4, 1, 1.3, 4, 1][i])));
    for (let i = 0; i < 34; i++) { const a = i * 2.2, r = 27 + (i % 6) * 3.4, o = deco[i % deco.length].clone(true); o.rotation.y = a; E.add(o, Math.cos(a) * r, 0, Math.sin(a) * r - 4); }
    B.robot = await G3.glb('Robot'); B.tower = await G3.prop('Tower', 3.0);
    // the tower menu (a panel at the bottom) and the wave / speed buttons
    const menu = document.createElement('div'); menu.className = 'p3-tw'; menu.hidden = true; $('p3Play').appendChild(menu); B.menu = menu;
    const side = document.createElement('div'); side.className = 'p3-side'; side.innerHTML = '<button type="button" data-k="wave">⏩ الموجة الآن</button><button type="button" data-k="speed">×١</button>'; $('p3Play').appendChild(side); B.side = side;
    E.cam.position.set(0, 42, 31); E.cam.lookAt(0, 0, -6); E.sunAt(0, -4);
  }
  function ready(E) { E.msg('⚡ أجب لتجمع الطاقة، ثم اضغط على ➕ لتبني برج إصلاح', 3200); nextQ(E); }
  function nextQ(E) { if (E.end) return; const q = E.next(); E.B.q = q; E.card(q, false); E.buttons(q, i => answer(E, i)); }
  function answer(E, i) {
    const B = E.B, q = B.q; if (!q || E.end) return; B.q = null; E.clearButtons();
    if (i === q.ok) { const e = 2 + (E.streak >= 2 ? 1 : 0); B.energy += e; E.good(null, `+${ar(e)} ⚡`, true); E.pop(`+${ar(e)} ⚡`, new E.THREE.Vector3(14, 4, 21)); } else E.bad(q, false);
    refreshMenu(E); E.hud(); E.later(i === q.ok ? 450 : 1800, () => nextQ(E));
  }
  /* ---------- building and upgrading ---------- */
  function tap(t, E) {
    if (!t || t.pad == null) { closeMenu(E); return; }
    E.B.sel = t.pad; refreshMenu(E); HS.fx('tap');
  }
  function closeMenu(E) { const B = E.B; B.sel = null; B.menu.hidden = true; B.pads.forEach(p => { if (p.rangeRing) p.rangeRing.visible = false; }); }
  function refreshMenu(E) {
    const B = E.B; if (B.sel == null) return; const p = B.pads[B.sel]; B.menu.hidden = false;
    B.pads.forEach(x => { if (x.rangeRing) x.rangeRing.visible = x === p; });
    if (!p.tower) B.menu.innerHTML = `<b>ابنِ برج إصلاح</b><div>${Object.entries(TYPES).map(([k, T]) => `<button type="button" data-k="build-${k}" ${B.energy < T.cost ? 'disabled' : ''}><span>${T.em}</span><b>${T.name}</b><small>${T.desc}</small><i>${ar(T.cost)} ⚡</i></button>`).join('')}</div><button type="button" class="x" data-k="close" aria-label="إغلاق">✕</button>`;
    else { const T = TYPES[p.tower.type], lv = p.tower.lvl;
      B.menu.innerHTML = `<b>${T.em} برج ${T.name} ${'⭐'.repeat(lv)}</b><div>${lv < 3 ? `<button type="button" data-k="up" ${B.energy < UP ? 'disabled' : ''}><span>⬆️</span><b>ترقية إلى المستوى ${ar(lv + 1)}</b><small>أقوى وأبعد</small><i>${ar(UP)} ⚡</i></button>` : '<p>هذا البرج في أعلى مستوى ⭐</p>'}</div><button type="button" class="x" data-k="close" aria-label="إغلاق">✕</button>`; }
  }
  const range = t => TYPES[t.type].range + (t.lvl - 1) * 1.2;
  function buildTower(E, type) {
    const B = E.B, p = B.pads[B.sel], T = TYPES[type], { THREE } = E; if (!p || p.tower || B.energy < T.cost) return;
    B.energy -= T.cost;
    const tw = B.tower.clone(true); E.add(tw, p.x, 0.3, p.z); p.plus.visible = false; p.glow.material.color.setHex(T.color); p.glow.material.opacity = .9;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 14), new THREE.MeshStandardMaterial({ color: T.color, emissive: T.color, emissiveIntensity: 1.4 })); E.add(orb, p.x, 3.8, p.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(T.range - 0.1, T.range, 64), new THREE.MeshBasicMaterial({ color: T.color, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; E.add(ring, p.x, 0.2, p.z); p.rangeRing = ring;
    p.tower = { o: tw, orb, type, lvl: 1, cd: 0 }; B.towers.push(p); tw.userData.tap = { pad: B.sel }; E.tapTargets.push(tw);
    HS.fx('ok'); E.burst({ x: p.x, y: 2.5, z: p.z }, 30, [T.color, 0xffffff]); E.msg(`🗼 برج ${T.name} جاهز!`, 1400); E.hud(); refreshMenu(E);
  }
  function upgrade(E) {
    const B = E.B, p = B.pads[B.sel]; if (!p || !p.tower || p.tower.lvl >= 3 || B.energy < UP) return;
    B.energy -= UP; const t = p.tower; t.lvl++; t.orb.scale.setScalar(1 + (t.lvl - 1) * 0.3); t.o.scale.multiplyScalar(1.08);
    const T = TYPES[t.type]; p.rangeRing.geometry.dispose(); p.rangeRing.geometry = new E.THREE.RingGeometry(range(t) - 0.1, range(t), 64);
    HS.fx('combo'); E.burst({ x: p.x, y: 3.5, z: p.z }, 26, [T.color, 0xffd23f, 0xffffff]); E.msg(`⬆️ المستوى ${ar(t.lvl)}!`, 1200); E.hud(); refreshMenu(E);
  }
  function key(k, E) {
    const B = E.B; if (!B) return false;
    if (k.startsWith('build-')) buildTower(E, k.slice(6));
    else if (k === 'up') upgrade(E);
    else if (k === 'close') closeMenu(E);
    else if (k === 'wave') { if (!B.spawn.length && B.wave < WAVES.length && !B.bots.some(b => b.state === 'walk')) { B.pause = 0; E.coins += 5; E.pop('+٥ 🪙', new E.THREE.Vector3(-16, 3, -30)); E.hud(); } else E.msg('الموجة ما زالت تمشي', 1000); }
    else if (k === 'speed') { B.speed = B.speed === 1 ? 2 : 1; B.side.querySelector('[data-k="speed"]').textContent = B.speed === 2 ? '×٢' : '×١'; HS.fx('tap'); }
    else return false;
  }
  /* ---------- robots ---------- */
  function spawn(E, kind) {
    const B = E.B, { THREE, SK } = G3.T, K = BOTS[kind], body = SK.clone(B.robot.scene);
    const P = G3.shadows(G3.fit(body, K.scale)), mats = [];
    body.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.setHex(kind === 'big' ? 0x6f737c : 0x8b8f98); mats.push(m.material); } });
    const mixer = new THREE.AnimationMixer(body), clip = n => B.robot.animations.find(a => a.name === n);
    mixer.clipAction(clip(kind === 'quick' ? 'Running' : 'Walking')).play();
    const hp = K.hp + B.wave * (kind === 'big' ? 2 : 1); E.world.add(P);
    const bar = new THREE.Group(), bg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.24), new THREE.MeshBasicMaterial({ color: 0x2b2440 })), fg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.15), new THREE.MeshBasicMaterial({ color: 0xff6fae }));
    fg.position.z = 0.01; bar.add(bg, fg); bar.position.y = K.scale + 0.5; P.add(bar);
    B.bots.push({ P, mixer, mats, kind, d: 0, hp, max: hp, speed: K.speed + B.wave * 0.08, leak: K.leak, bar, fg, dance: mixer.clipAction(clip('Dance')), state: 'walk', slow: 0 });
  }
  function hit(E, b, dmg) {
    const B = E.B; if (b.state !== 'walk') return;
    b.hp -= dmg;
    if (b.hp <= 0) {
      b.state = 'fixed'; b.t = 1.8; B.done++; const c = BRIGHT[B.done % BRIGHT.length]; b.mats.forEach(m => { m.color.setHex(c); m.emissive.setHex(c); m.emissiveIntensity = .25; });
      b.bar.visible = false; b.dance.reset().play(); E.coins += 2; HS.fx('ok'); E.burst(b.P.position.clone().setY(1.6), 26); E.pop('+٢ 🪙', b.P.position.clone().setY(2.6)); E.hud();
    }
  }
  function beam(E, from, to, color) {
    const { THREE } = E, len = from.distanceTo(to), m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, len, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95 }));
    m.position.copy(from).add(to).multiplyScalar(.5); m.lookAt(to); m.rotateX(Math.PI / 2); E.world.add(m); E.B.shots.push({ m, life: 0.14, kind: 'beam' });
  }
  function step(dt0, E) {
    const B = E.B, dt = dt0 * B.speed;
    const tall = E.cam.aspect < 0.8; if (B.tall !== tall) { B.tall = tall; E.cam.position.set(0, tall ? 70 : 50, tall ? 44 : 35); E.cam.lookAt(0, 0, tall ? -2 : -2); }
    B.core.material.emissiveIntensity = 0.6 + (B.hp / HP) * 0.9 + Math.sin(E.t / 300) * .15; B.ring.rotation.z += dt0; B.ring.position.y = 1.2 + Math.sin(E.t / 500) * .4;
    B.pads.forEach((p, i) => { if (!p.tower) p.glow.material.opacity = (B.energy >= 3 ? .5 : .15) + Math.sin(E.t / 300 + i) * .2; });
    // waves
    if (!E.end) {
      if (B.spawn.length) { B.spawnT -= dt; if (B.spawnT <= 0) { spawn(E, B.spawn.shift()); B.spawnT = 2.4; } }
      else if (!B.bots.some(b => b.state === 'walk')) {
        if (B.wave >= WAVES.length) { if (!B.won) { B.won = true; E.finish(true, `<p>🤖 أصلحت ${ar(B.done)} روبوتًا! 🔋 ${ar(B.hp)}/${ar(HP)}</p>`); } }
        else { B.pause -= dt; B.side.querySelector('[data-k="wave"]').disabled = false;
          if (B.pause <= 0) { B.spawn = WAVES[B.wave].slice(); B.wave++; B.pause = 7; B.spawnT = 0; B.side.querySelector('[data-k="wave"]').disabled = true; E.msg(`🤖 الموجة ${ar(B.wave)} من ${ar(WAVES.length)}`, 1800); HS.fx('combo'); E.hud(); } }
      }
    }
    // robots
    for (let i = B.bots.length - 1; i >= 0; i--) {
      const b = B.bots[i]; b.mixer.update(dt);
      if (b.state === 'walk') {
        b.slow -= dt; b.d += b.speed * (b.slow > 0 ? 0.45 : 1) * dt; const [x, z, a] = at(b.d); b.P.position.set(x, 0.12, z); b.P.rotation.y = a;
        b.bar.quaternion.copy(b.P.quaternion).invert().multiply(E.cam.quaternion);
        b.fg.scale.x = Math.max(0.02, b.hp / b.max); b.fg.position.x = -0.7 * (1 - b.fg.scale.x);
        b.mats.forEach(m => { m.emissive.setHex(b.slow > 0 ? 0x2a6fd8 : 0x000000); m.emissiveIntensity = b.slow > 0 ? .5 : 0; });
        if (Math.random() < .04) E.sparks.trail(b.P.position.clone().setY(1.2), 0x9aa0aa, .25, .5);
        if (b.d >= SEG.total) { b.state = 'gone'; E.world.remove(b.P); B.bots.splice(i, 1); B.hp = Math.max(0, B.hp - b.leak); HS.fx('no'); E.burst({ x: 14, y: 2, z: 21 }, 20, [0xff6fae, 0x9aa0aa]); E.msg(`⚠️ روبوت معطّل وصل إلى المحطة! 🔋 −${ar(b.leak)}`, 1600, 'no'); E.hud(); if (B.hp <= 0) E.later(600, () => E.finish(false)); }
      } else if (b.state === 'fixed') { b.t -= dt; if (b.t <= 0) { b.P.position.y += dt * 6; b.P.scale.multiplyScalar(1 - dt * 2); if (Math.random() < .5) E.sparks.trail(b.P.position.clone().setY(b.P.position.y + 1), BRIGHT[i % 5], .4, .5); if (b.t < -0.8) { E.world.remove(b.P); B.bots.splice(i, 1); } } }
    }
    // towers
    B.towers.forEach(p => {
      const t = p.tower, T = TYPES[t.type]; t.cd -= dt; t.orb.position.y = 3.8 + Math.sin(E.t / 300 + p.x) * 0.15; t.orb.rotation.y += dt0 * 2;
      if (t.cd > 0) return;
      const R = range(t), near = B.bots.filter(b => b.state === 'walk' && Math.hypot(b.P.position.x - p.x, b.P.position.z - p.z) < R);
      if (!near.length) return;
      const from = new E.THREE.Vector3(p.x, 3.8, p.z);
      if (t.type === 'spark') {
        const b = near.sort((a, c) => c.d - a.d)[0]; t.cd = Math.max(0.3, T.rate - t.lvl * 0.15);
        const to = b.P.position.clone().setY(1.1); beam(E, from, to, 0xfff27a); E.sparks.burst(to, 6, [0xfff27a, 0xffffff], 3); hit(E, b, t.lvl);
      } else if (t.type === 'freeze') {
        t.cd = T.rate; near.forEach(b => { b.slow = 1.6 + t.lvl * 0.3; if (t.lvl >= 3) hit(E, b, 1); });
        const ring = new E.THREE.Mesh(new E.THREE.RingGeometry(0.5, 0.8, 40), new E.THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: .8, side: E.THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; E.add(ring, p.x, 0.4, p.z);
        B.shots.push({ m: ring, life: 0.6, kind: 'ring', R }); E.sparks.burst(from, 10, [0x9fdcff, 0xffffff], 3);
      } else {
        const b = near.sort((a, c) => c.d - a.d)[0]; t.cd = Math.max(0.9, T.rate - t.lvl * 0.3);
        const ball = new E.THREE.Mesh(new E.THREE.SphereGeometry(0.35, 14, 10), new E.THREE.MeshStandardMaterial({ color: 0xff6fae, emissive: 0xff6fae, emissiveIntensity: 1.5 })); ball.position.copy(from); E.world.add(ball);
        B.shots.push({ m: ball, life: 0.7, max: 0.7, kind: 'ball', from: from.clone(), to: b.P.position.clone(), dmg: 1 + t.lvl, r: 2.4 + t.lvl * 0.4 });
      }
    });
    for (let i = B.shots.length - 1; i >= 0; i--) {
      const s = B.shots[i]; s.life -= dt;
      if (s.kind === 'ring') { const k = 1 - s.life / 0.6; s.m.scale.setScalar(1 + k * s.R * 1.4); s.m.material.opacity = .8 * (1 - k); }
      if (s.kind === 'ball') { const k = Math.min(1, 1 - s.life / s.max); s.m.position.lerpVectors(s.from, s.to, k); s.m.position.y += Math.sin(k * Math.PI) * 4; E.sparks.trail(s.m.position, [0xff6fae, 0xffd23f, 0x5aa9ff, 0x8a4fe0][i % 4], .35, .5);
        if (s.life <= 0) { E.sparks.burst(s.to.clone().setY(1), 40, [0xff6fae, 0xffd23f, 0x5aa9ff, 0x8a4fe0, 0xffffff], 6); B.bots.filter(b => b.state === 'walk' && b.P.position.distanceTo(s.to) < s.r).forEach(b => hit(E, b, s.dmg)); } }
      if (s.life <= 0) { E.world.remove(s.m); B.shots.splice(i, 1); }
    }
    if ((B.hudT = (B.hudT || 0) - dt0) <= 0) { B.hudT = .3; E.hud(); }
  }
  function stop(E) { if (E.B) { E.B.menu && E.B.menu.remove(); E.B.side && E.B.side.remove(); } }
  const battery = n => `🔋 <span class="p3-bat"><i style="width:${Math.round(n / HP * 100)}%;background:${n > 6 ? '#2f6fe4' : n > 3 ? '#f08a1c' : '#ff4f7a'}"></i></span>`;
  return { name: 'أنقذ الروبوتات', em: '🤖', sub: 'أجب لتجمع الطاقة وتبني أبراج الإصلاح', kind: 'quiz', hero: false, total: 99, maxLen: 34, noHearts: true,
    desc: 'روبوتات معطّلة تمشي نحو المحطة. كل جواب صحيح يعطيك طاقة ⚡ تبني بها أبراج شرارة أو تجميد أو قوس قزح، فتعود الروبوتات ملوّنة وترقص.',
    how: 'اضغط على الجواب في الأسفل · اضغط على ➕ لبناء برج · اضغط على البرج لترقيته · ⏩ لاستدعاء الموجة مبكرًا', winText: '🤖 أنقذت كل الروبوتات!', progEm: '❓',
    chips: E => E.B ? [`⚡ ${ar(E.B.energy)}`, `🌊 ${ar(E.B.wave)}/${ar(WAVES.length)}`, battery(E.B.hp), innerWidth > 600 ? `🤖 ${ar(E.B.done)}` : null] : [],
    build, ready, step, tap, key, stop };
})();
