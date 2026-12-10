/* ============================================================
   وادي السلاسل الغذائية — grade 4 science (العلاقات في الأنظمة البيئية).
   The food chains are the textbook's, taken from the unit's own chain game (UNITS.*.games.order, id 'chain').
   The sun stands on the right; tap the creatures in order (producer, then who eats it…) and each walks to its stone.
   A finished chain sends a ball of energy from the sun along the chain and the valley blooms.
   ============================================================ */
GAMES.valley = (() => {
  // creatures that have a 3D model; the rest stand as big emoji on a pedestal
  const MODEL = { 'عشب': ['Grass', 1.5], 'العشب': ['Grass', 1.5], 'حشائش': ['Grass', 1.5], 'قمح': ['Wheat', 1.2], 'حبوب': ['Wheat', 1.2], 'أوراق شجر': ['Bush_1', 1.1],
    'فأر': ['Rat', 0.8, 'RatArmature|Rat_'], 'فأر الحقل': ['Rat', 0.8, 'RatArmature|Rat_'], 'ثعبان': ['Snake', 0.7, 'SnakeArmature|Snake_'], 'الثعبان': ['Snake', 0.7, 'SnakeArmature|Snake_'], 'ذئب': ['Wolf', 1.1, 'AnimalArmature|'] };
  /** the units whose textbook has a food-chain game: [{unit, year, yearName, sets, roles?, nextHint}] */
  function chainGames() {
    const out = [];
    (window.CATALOG || []).forEach(y => (y.subjects || []).forEach(sb => (sb.units || []).forEach(cu => {
      const u = cu.unit && (window.UNITS || {})[cu.unit], g = u && ((u.games || {}).order || []).find(x => x.id === 'chain');
      if (g && g.sets) out.push(Object.assign({ unit: u.id, year: y.id, yearName: y.name, unitName: cu.name }, g));
    })));
    return out;
  }
  const chainGame = s => { const all = chainGames(); return all.find(c => c.unit === s.unit) || all.find(c => c.year === HS.gradeOf(HS.current())) || all[all.length - 1] || null; };
  async function creature(E, em, name) {
    const g = new E.THREE.Group(), m = MODEL[name];
    if (m) {
      if (m[2]) { const a = await G3.actor(m[0], m[1], { idle: m[2] + 'Idle', yes: m[2] + (m[2].startsWith('Animal') ? 'Idle_2' : 'Jump') }, 0); g.add(a.P); a.play('idle'); g.userData.actor = a; }
      else g.add((await G3.prop(m[0], m[1])).clone(true));
    } else { const ped = E.cyl(0.55, 0.65, 0.25, 0xffffff); ped.position.y = 0.12; g.add(ped); const s = G3.emoji(em, 1.5); s.position.y = 0.25; g.add(s); }
    const label = G3.sign(name, '#5b4a2e', 2.2, 0.7); label.position.set(0, 0.36, 1.05); label.rotation.x = -0.45; g.add(label);
    return g;
  }
  async function build(E) {
    const { THREE } = E, cg = chainGame(E.s), V = E.V = { cg, k: 0, blooms: [] };
    if (!cg) throw new Error('no chain game in the units');
    V.sets = G3.shuffle(cg.sets.slice()); E.total = V.sets.length; E.fov = 52;
    E.ground(0xead6a6);
    const pond = E.cyl(4, 4, 0.06, 0x3aa6e6, 32); pond.castShadow = false; E.add(pond, -9, 0.02, -7);
    const deco = await Promise.all(['CommonTree_1', 'PalmTree_1', 'Bush_1', 'Rock_Moss_1', 'BushBerries_1', 'Mushroom_1'].map((n, i) => G3.prop(n, [4, 4.6, 1.2, 1, 1, 0.6][i])));
    [[-13, -10], [12, -11], [-16, 1], [16, -2], [6, -14], [-4, -15], [18, 6], [-18, 7]].forEach(([x, z], i) => E.add(deco[i % deco.length].clone(true), x, 0, z));
    V.flower = await G3.prop('Flowers', 0.6);
    const sun = G3.emoji('☀️', 2.6); E.add(sun, 9.6, 1.2, -3); V.sunPos = new THREE.Vector3(9.6, 2.4, -3);
    E.cam.position.set(0, 10, 14.5); E.cam.lookAt(0, 0.6, -0.5); E.sunAt(0, 0);
  }
  async function nextChain(E) {
    const V = E.V; if (E.end) return;
    (V.items || []).forEach(o => E.world.remove(o.g)); (V.slots || []).forEach(o => E.world.remove(o));
    const set = V.sets[V.k], n = set.length, roles = V.cg.roles; E.asked++; E.hud();
    const xs = set.map((_, i) => 6.6 - i * (13.2 / Math.max(1, n - 1)) * (n > 1 ? 1 : 0));   // right to left, like reading Arabic
    V.slots = set.map((_, i) => { const g = new E.THREE.Group(), st = E.cyl(1.05, 1.15, 0.3, 0xfff3dc); st.position.y = 0.15; g.add(st);
      if (roles && roles[i]) { const r = G3.sign(roles[i], '#8a4fe0', 2.2, 0.62); r.position.set(0, 0.33, 1.35); r.rotation.x = -0.45; g.add(r); }
      if (i < n - 1) { const ar_ = G3.emoji('⬅️', 0.8); ar_.position.set(-(13.2 / (n - 1)) / 2, 0.3, 0); g.add(ar_); }
      return E.add(g, xs[i], 0, -3); });
    // choices: the chain's creatures and one from another chain, in a row in front
    const others = V.cg.sets.flat().filter(c => !set.some(s => s[1] === c[1])), extra = others[Math.floor(Math.random() * others.length)];
    const pick = G3.shuffle([...set.map((c, i) => ({ c, i })), ...(extra ? [{ c: extra, i: -1 }] : [])]);
    V.items = []; V.at = 0; V.miss = 0; V.xs = xs; V.set = set;
    for (let j = 0; j < pick.length; j++) {
      const g = await creature(E, pick[j].c[0], pick[j].c[1]); if (E.end) return;
      const x = (pick.length - 1) / 2 * 3.1 - j * 3.1; g.userData.tap = { j }; E.add(g, x, 0, 3.6);
      V.items.push({ g, c: pick[j].c, i: pick[j].i, home: g.position.clone(), placed: false });
    }
    E.tapTargets = V.items.map(o => o.g);
    prompt(E);
  }
  function prompt(E) {
    const V = E.V, role = V.cg.roles && V.cg.roles[V.at], prev = V.at ? V.set[V.at - 1][1] : null;
    E.cardText(V.at === 0 ? `السلسلة تبدأ بالنبات 🌱 من هو؟` : `من يأكل <b>${esc(prev)}</b>؟${role ? ` (${esc(role)})` : ''}`, V.at === 0 ? 'السلسلة تبدأ بالنبات. من هو؟' : 'من يأكل ' + prev + '؟');
  }
  function tap(t, E) {
    const V = E.V; if (!t || !V.items || V.busy) return;
    const it = V.items[t.j]; if (!it || it.placed) return;
    if (it.i === V.at) {
      it.placed = true; it.to = new E.THREE.Vector3(V.xs[V.at], 0.3, -3); HS.fx('ok'); E.burst(it.to.clone().setY(1.5), 10);
      if (it.g.userData.actor) it.g.userData.actor.play('yes', true);
      V.at++;
      if (V.at >= V.set.length) {
        V.busy = true; E.hideCard();
        if (!V.miss) E.good(null, 'سلسلة صحيحة! الطاقة تنتقل'); else { E.coins += 3; HS.fx('ok'); E.msg('✅ أكملت السلسلة!', 1500, 'ok'); E.hud(); }
        energy(E);
      } else prompt(E);
    } else {
      V.miss++; E.streak = 0; HS.fx('no'); it.shake = 0.5;
      E.msg(it.i < 0 ? `«${esc(it.c[1])}» ليس من هذه السلسلة` : V.at === 0 ? 'السلسلة تبدأ بالنبات 🌱' : `«${esc(it.c[1])}» لا يأتي الآن. ${esc((V.cg.nextHint || 'من يأكل «{prev}»؟').replace('{prev}', V.set[V.at - 1][1]))}`, 2200, 'no');
      if (V.miss === 1) E.wrong.push({ q: 'رتّب السلسلة الغذائية', opts: [V.set.map(c => c[1]).join(' ← ')], ok: 0 });
    }
  }
  function energy(E) {
    const V = E.V, { THREE } = E, ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
    E.world.add(ball); ball.position.copy(V.sunPos);
    V.energy = { ball, pts: [V.sunPos.clone(), ...V.xs.map(x => new THREE.Vector3(x, 1.6, -3))], i: 0, t: 0 };
  }
  function step(dt, E) {
    const V = E.V;
    (V.items || []).forEach(it => {
      if (it.g.userData.actor) it.g.userData.actor.mixer.update(dt);
      if (it.to) it.g.position.lerp(it.to, Math.min(1, dt * 5));
      if (it.shake > 0) { it.shake -= dt; it.g.position.x = it.home.x + Math.sin(it.shake * 50) * 0.18 * it.shake * 2; if (it.shake <= 0) it.g.position.x = it.home.x; }
    });
    const en = V.energy;
    if (en) {
      en.t += dt * 2.2; const a = en.pts[en.i], b = en.pts[en.i + 1];
      if (!b) {
        E.world.remove(en.ball); V.energy = null;
        for (let i = 0; i < 10; i++) { const f = V.flower.clone(true); f.scale.setScalar(0.01); E.add(f, (Math.random() - .5) * 26, 0, -9 + Math.random() * 16); V.blooms.push(f); }
        V.k++;
        if (V.k >= V.sets.length) E.finish(true, `<p>🌸 أكملت ${ar(V.sets.length)} سلاسل غذائية من كتابك!</p>`);
        else E.later(1300, () => { V.busy = false; nextChain(E); });
      } else { en.ball.position.lerpVectors(a, b, Math.min(1, en.t)); if (en.t >= 1) { en.t = 0; en.i++; E.burst(b, 6, [0xffd23f, 0xffffff]); HS.fx('tap'); } }
    }
    V.blooms.forEach(f => { if (f.scale.x < 1) f.scale.setScalar(Math.min(1, f.scale.x + dt * 1.5)); });
  }
  function options(s, chip) {
    const all = chainGames(); if (!s.unit || !all.some(c => c.unit === s.unit)) s.unit = (chainGame(s) || {}).unit;
    return `<section class="p3-sec"><h2>من أي كتاب؟</h2><div class="p3-chips">${all.map(c => chip(c.unit === s.unit, `data-opt="unit" data-val="${c.unit}"`, `${esc(c.yearName)} · ${esc(c.unitName)}`)).join('')}</div>
      <p class="p3-note">السلاسل الغذائية نفسها التي في كتاب العلوم.</p></section>`;
  }
  return { name: 'وادي السلاسل الغذائية', em: '🌿', sub: 'علوم: رتّب السلاسل الغذائية من كتابك', kind: 'chains', hero: false, noHearts: true,
    desc: 'من كتاب العلوم (الثالث والرابع): ابدأ بالمنتج ثم من يأكله حتى آخر مستهلك، وشاهد الطاقة تنتقل من الشمس عبر السلسلة.',
    how: 'اضغط على المخلوقات بالترتيب', winText: '🌸 الوادي أزهر!', progEm: '⛓️', options,
    build, ready: nextChain, step, tap };
})();
