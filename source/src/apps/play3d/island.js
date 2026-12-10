/* ============================================================
   جزر الجسور — walk across a chain of islands. Between two islands stand stepping stones, one per answer;
   step onto the right stone and a bridge builds to the next island, where an animal friend waits.
   A wrong stone sinks: a splash, back to the shore, and a new question for the same crossing.
   The chest on the last island ends the game.
   ============================================================ */
GAMES.island = (() => {
  const D = 24, RAD = 7, SPEED = 6.2;
  const FRIENDS = [['Fox', 1.0], ['ShibaInu', 1.0], ['Alpaca', 1.7], ['Deer', 1.7], ['Husky', 1.1], ['Donkey', 1.6], ['Cow', 1.6], ['Stag', 2.0], ['Wolf', 1.2], ['Horse_White', 1.9]];
  const animal = a => ({ idle: a + 'Idle', yes: a + 'Idle_2', win: a + 'Eating', walk: a + 'Walk' });
  let P;   // the game state lives on E.I
  const isle = i => -i * D;
  function walkable(I, x, z) {
    for (let i = 0; i <= I.n; i++) if (Math.hypot(x, z - isle(i)) < RAD - 0.35) return true;
    if (I.stones && I.stones.some(s => !s.gone && Math.hypot(x - s.x, z - s.z) < 1.15)) return true;
    return I.bridges.some(b => Math.abs(x - b.x) < 1.0 && z < b.z0 + 0.6 && z > b.z1 - 0.6);
  }
  async function build(E) {
    const { THREE } = E, I = E.I = { n: E.total, at: 0, bridges: [], stones: null, friends: [], falling: 0 };
    E.scene.background = new THREE.Color(0x8fd8ff);
    const water = E.ground(0x3aa6e6, 400, 400); water.position.y = -0.55; water.position.z = -100;
    const hero = await G3.hero(); I.hero = hero; E.world.add(hero.P); hero.play('idle');
    const [palm1, palm2, bush, flowers, rock, berries, chest] = await Promise.all([G3.prop('PalmTree_1', 4.6), G3.prop('PalmTree_2', 4.2), G3.prop('Bush_1', 1.1), G3.prop('Flowers', 0.6), G3.prop('Rock_Moss_1', 0.9), G3.prop('BushBerries_1', 1.0), G3.glb('Chest')]);
    const deco = [palm1, palm2, bush, flowers, rock, berries, flowers, bush];
    for (let i = 0; i <= I.n; i++) {
      const base = E.cyl(RAD, RAD + 0.6, 2.4, 0xe9c58a, 40); E.add(base, 0, -1.25, isle(i));
      const top = E.cyl(RAD - 0.15, RAD - 0.15, 0.12, i === I.n ? 0xffe3a3 : 0xf6dfb0, 40); E.add(top, 0, -0.04, isle(i));
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + i, r = 4.6 + Math.random() * 1.6, x = Math.cos(a) * r, z = isle(i) + Math.sin(a) * r;
        if (Math.abs(x) < 4.3) continue;         // keep the front and back of the island clear for stones and bridges
        const o = deco[(k + i) % deco.length].clone(true); o.rotation.y = Math.random() * 6; E.add(o, x, 0, z);
      }
      if (i > 0 && i < I.n) {
        const [file, h] = FRIENDS[(i - 1) % FRIENDS.length], f = await G3.actor(file, h, animal('AnimalArmature|'), 0);
        const side = i % 2 ? 1 : -1; f.P.position.set(side * 3.6, 0, isle(i) + 1.5); f.P.rotation.y = side * -0.5; E.world.add(f.P); f.play('idle'); I.friends[i] = f;
      }
    }
    // the last island: a treasure chest and two flags
    const ch = G3.shadows(G3.fit(T3().SK.clone(chest.scene), 1.4)); ch.rotation.y = 0; E.add(ch, 0, 0, isle(I.n) - 2);
    I.chest = { o: ch, mixer: new THREE.AnimationMixer(ch.children[0]), clip: chest.animations.find(a => /Chest_Open$/.test(a.name)) || chest.animations[0] };
    const flag = await G3.prop('Goal_Flag', 3); [-3, 3].forEach(x => E.add(flag.clone(true), x, 0, isle(I.n) - 3));
    hero.P.position.set(0, 0, 3);
  }
  const T3 = () => G3.T;
  function ready(E) { E.msg('🏝️ امشِ إلى الحجر الذي عليه الجواب الصحيح', 2600); ask(E); }
  /** put up the stones for the crossing after island I.at */
  function ask(E) {
    const I = E.I, q = E.next(), n = q.opts.length, xs = n === 2 ? [-2.4, 2.4] : [-3.3, 0, 3.3], lanes = n === 2 ? [0, 2] : [0, 1, 2];
    const zAt = x => isle(I.at) - Math.sqrt(RAD * RAD - x * x) - 0.45;   // each stone overlaps the curved shore so the child can step on it
    I.stones = xs.map((x, i) => {
      const g = new E.THREE.Group(), stone = E.cyl(1.15, 1.25, 0.9, HEX[lanes[i]], 28); stone.position.y = -0.4; g.add(stone);
      const post = E.cyl(0.08, 0.08, 2.2, 0xffffff, 8); post.position.set(0, 1.1, -0.7); g.add(post);
      const sign = G3.sign(q.opts[i], COL[lanes[i]], 2.3, 1.15); sign.position.set(0, 2.5, -0.7); g.add(sign);
      const z = zAt(x); E.add(g, x, 0, z); return { x, z, i, g, gone: false };
    });
    I.q = q; I.judged = false; E.card(q, true, lanes);
  }
  function judge(E, s) {
    const I = E.I, q = I.q; I.judged = true; E.hideCard();
    if (s.i === q.ok) {
      E.good({ x: s.x, y: 1.5, z: s.z }, 'أحسنت! الجسر يُبنى');
      I.stones.forEach(o => { if (o !== s) o.sink = 1; });
      s.g.children[1].visible = s.g.children[2].visible = false;
      // the bridge: planks from the stone to the next island, one after another
      const z0 = s.z - 1.0, z1 = isle(I.at + 1) + Math.sqrt(RAD * RAD - s.x * s.x) - 0.3, n = Math.ceil((z0 - z1) / 0.55);
      for (let k = 0; k < n; k++) E.later(60 * k, () => { const p = E.box(2.0, 0.16, 0.48, k % 2 ? 0xb07a45 : 0xc58a52); E.add(p, s.x, -0.05, z0 - k * 0.55 - 0.25); E.burst({ x: s.x, y: 0.4, z: z0 - k * 0.55 }, 2, [0xffe08a]); });
      I.at++; const to = I.at;
      E.later(60 * n, () => { I.bridges.push({ x: s.x, z0: s.z, z1 }); const f = I.friends[to]; if (f) f.play('yes'); if (to < I.n) I.need = true; });
    } else {
      s.sink = 1; s.g.children[1].visible = s.g.children[2].visible = false; I.falling = 1;
      I.stones.forEach(o => { if (o !== s) o.sink = 1; });
      E.burst({ x: s.x, y: 0, z: s.z }, 26, [0x9fdcff, 0xffffff, 0x5ab8f0]);
      E.bad(q);
      if (E.hearts > 0) E.later(1100, () => { I.falling = 0; I.hero.P.position.set(0, 0, isle(I.at) - 2); ask(E); });
    }
  }
  function step(dt, E) {
    const I = E.I, h = I.hero, P = h.P; h.mixer.update(dt); I.friends.forEach(f => f && f.mixer.update(dt)); I.chest.mixer.update(dt);
    // stones that go under the water
    if (I.stones) I.stones.forEach(s => { if (s.sink) { s.sink -= dt; s.g.position.y -= dt * 2.2; if (s.sink <= 0 && !s.gone) { s.gone = true; E.world.remove(s.g); } } });
    if (I.falling) { P.position.y = Math.max(-1.6, P.position.y - dt * 4); h.play('hit'); }
    else if (!E.end) {
      let mx = E.joy.x, mz = E.joy.y; const k = E.keys;
      if (k.has('ArrowLeft') || k.has('a') || k.has('A')) mx -= 1; if (k.has('ArrowRight') || k.has('d') || k.has('D')) mx += 1;
      if (k.has('ArrowUp') || k.has('w') || k.has('W')) mz -= 1; if (k.has('ArrowDown') || k.has('s') || k.has('S')) mz += 1;
      const l = Math.hypot(mx, mz);
      if (l > 0.15) {
        mx /= Math.max(1, l); mz /= Math.max(1, l);
        const sp = SPEED * (I.fast || 1), nx = P.position.x + mx * sp * dt, nz = P.position.z + mz * sp * dt;
        if (walkable(I, nx, nz)) P.position.set(nx, 0, nz); else if (walkable(I, nx, P.position.z)) P.position.x = nx; else if (walkable(I, P.position.x, nz)) P.position.z = nz;
        P.rotation.y = Math.atan2(-mx, -mz); h.play(l > 0.6 ? 'run' : 'walk');
      } else h.play('idle');
      // stepping on a stone answers; reaching the chest wins
      if (I.stones && !I.judged) { const s = I.stones.find(o => !o.gone && !o.sink && Math.hypot(P.position.x - o.x, P.position.z - o.z) < 0.85); if (s) judge(E, s); }
      if (I.need && Math.hypot(P.position.x, P.position.z - isle(I.at)) < RAD - 1.5 && E.hearts > 0) { I.need = false; ask(E); }   // the next crossing, once on the new island
      if (I.at >= I.n && !I.open && Math.hypot(P.position.x, P.position.z - (isle(I.n) - 2)) < 2.2) {
        I.open = true; if (I.chest.clip) { const a = I.chest.mixer.clipAction(I.chest.clip); a.setLoop(E.THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play(); }
        E.burst({ x: 0, y: 1.5, z: isle(I.n) - 2 }, 60); h.play('win'); E.finish(true);
      }
    }
    E.cam.position.set(P.position.x * 0.6, 8.5, P.position.z + 10.5); E.cam.lookAt(P.position.x * 0.6, 0, P.position.z - 4);
    E.sunAt(P.position.x, P.position.z);
  }
  return { name: 'جزر الجسور', em: '🏝️', sub: 'اعبر بالجواب الصحيح وابنِ الجسور', kind: 'quiz', hero: true, total: 8, joy: true, maxLen: 26,
    desc: 'تنقّل بين الجزر. قف على الحجر الذي عليه الجواب الصحيح ليُبنى الجسر إلى الجزيرة التالية، وفي آخرها كنز.',
    how: 'الأسهم أو WASD للمشي · على الجوال: عصا التحكم في الأسفل', winText: '🏝️ وصلت إلى الكنز!', progEm: '🌉',
    build, ready, step };
})();
