/* ============================================================
   حديقة حيواناتي — for kindergarten (no reading needed). A voice asks for a letter, a number or a colour;
   three big blocks stand in front. Tap the right block and a new animal walks into the zoo.
   A wrong block just wiggles and the question is asked again. Eight animals fill the zoo.
   Prompts and letters come from the kindergarten app (APPDATA.kg), so the recorded voices are used.
   ============================================================ */
GAMES.zoo = (() => {
  const ANIMALS = [['Fox', 1.0], ['ShibaInu', 1.0], ['Alpaca', 1.7], ['Deer', 1.7], ['Husky', 1.1], ['Donkey', 1.6], ['Cow', 1.6], ['Horse_White', 1.9], ['Bull', 1.7], ['Stag', 2.0], ['Wolf', 1.2]];
  const AA = 'AnimalArmature|', CL = { idle: AA + 'Idle', walk: AA + 'Walk', yes: AA + 'Idle_2', eat: AA + 'Eating' };
  const K = () => APPDATA.kg;
  function blockTex(E, mode, v) {
    const { THREE } = E, c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    if (mode === 'color') { g.fillStyle = v[0]; g.fillRect(0, 0, 256, 256); g.lineWidth = 14; g.strokeStyle = v[0] === '#fff' ? '#d8cfbd' : 'rgba(255,255,255,.6)'; g.strokeRect(7, 7, 242, 242); }
    else { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 256); g.lineWidth = 14; g.strokeStyle = '#8a4fe0'; g.strokeRect(7, 7, 242, 242);
      g.fillStyle = '#2b2440'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${mode === 'num' && v[1].length > 1 ? 130 : 170}px ${getComputedStyle(document.body).fontFamily}`; g.fillText(mode === 'num' ? v[1] : v[0], 128, 140); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const list = mode => mode === 'num' ? K().NUM : mode === 'color' ? K().COL : K().AR;
  const prompt = (mode, v) => mode === 'num' ? ['أين الرقم ' + v[2] + '؟', [[v[2], 'ar']]] : mode === 'color' ? [K().P.color.ar(v), [[K().P.color.ar(v), 'ar']]] : [K().P.letter.ar(v), [[K().P.letter.ar(v), 'ar']]];
  async function build(E) {
    const { THREE } = E, Z = E.Z = { mode: E.s.mode || 'letter', n: 0, animals: [], blocks: [] };
    E.total = 8; E.fov = 55;
    E.ground(0xe9d9a8);
    const yard = E.cyl(9, 9, 0.05, 0xd9e8b0, 40); yard.castShadow = false; E.add(yard, 0, 0.01, -9);
    const fence = await G3.prop('Fence_1', 1.0);
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; if (Math.abs(Math.sin(a) - 1) < 0.05 && Math.cos(a) > -0.2 && Math.cos(a) < 0.2) continue; if (a > 1.25 && a < 1.9) continue;
      const f = fence.clone(true); f.rotation.y = -a + Math.PI / 2; E.add(f, Math.cos(a) * 9, 0, -9 + Math.sin(a) * 9); }
    const deco = await Promise.all(['CommonTree_1', 'PalmTree_2', 'Bush_1', 'Flowers', 'BushBerries_1'].map((n, i) => G3.prop(n, [4, 4.4, 1.2, 0.6, 1][i])));
    [[-13, -14], [12, -15], [-15, -4], [15, -5], [-11, 4], [11, 5], [-4, -20], [5, -21]].forEach(([x, z], i) => E.add(deco[i % deco.length].clone(true), x, 0, z));
    const sign = G3.sign('حديقة حيواناتي 🐾', '#8a4fe0', 5, 1.1); E.add(sign, 0, 3.4, -0.2);
    [-2.6, 2.6].forEach(x => { const p = E.cyl(0.15, 0.15, 3.4, 0xffffff, 8); E.add(p, x, 1.7, -0.2); });
    Z.order = G3.shuffle(ANIMALS.slice());
    E.cam.position.set(0, 7.5, 13); E.cam.lookAt(0, 1.2, -3); E.sunAt(0, -4);
  }
  function ask(E) {
    const Z = E.Z, L = list(Z.mode), right = L[Math.floor(Math.random() * L.length)];
    const wrong = G3.shuffle(L.filter(v => v !== right)).slice(0, 2), vals = G3.shuffle([right, ...wrong]);
    Z.blocks.forEach(b => E.world.remove(b.m)); Z.blocks = [];
    vals.forEach((v, i) => {
      const mat = new E.THREE.MeshLambertMaterial({ map: blockTex(E, Z.mode, v) });
      const m = G3.shadows(new E.THREE.Mesh(new E.THREE.BoxGeometry(1.9, 1.9, 1.9), mat)); m.userData.tap = { i };
      E.add(m, (i - 1) * 3.4, 1.05, 4.2); m.rotation.y = (i - 1) * -0.25;
      Z.blocks.push({ m, v, ok: v === right, y0: 1.05 });
    });
    E.tapTargets = Z.blocks.map(b => b.m);
    const [text, parts] = prompt(Z.mode, right); Z.say = parts;
    E.cardText(esc(text), parts); Z.q = { text, right };
    E.asked++; E.hud();
  }
  async function tap(t, E) {
    const Z = E.Z; if (!t || Z.busy) return;
    const b = Z.blocks[t.i];
    if (!b.ok) { b.shake = 0.5; HS.fx('no'); E.streak = 0; E.later(500, () => HS.speak(Z.say)); return; }
    Z.busy = true; b.jump = 1; HS.fx('ok'); E.right++; E.coins += 2; E.burst(b.m.position.clone().setY(2.2), 22); E.hud();
    HS.speak([[['أحسنت!', 'ممتاز!', 'رائع!'][Math.floor(Math.random() * 3)], 'ar']]);
    // a new animal walks in through the gate to a spot in the yard
    const [file, h] = Z.order[Z.n % Z.order.length], a = await G3.actor(file, h * 0.9, CL, 0);
    if (!E.on) return;
    a.P.position.set(0, 0, 1.2); E.world.add(a.P); a.play('walk');
    const ang = Z.n / 8 * Math.PI * 2 + 0.4, to = new E.THREE.Vector3(Math.cos(ang) * 5.2, 0, -9 + Math.sin(ang) * 4.6);
    Z.animals.push({ a, to }); Z.n++;
    if (Z.n >= E.total) E.later(2600, () => { Z.animals.forEach(x => x.a.play('yes')); E.finish(true, `<p>🐾 جاء ${ar(Z.n)} حيوانات إلى حديقتك!</p>`); });
    else E.later(1400, () => { Z.busy = false; ask(E); });
  }
  function step(dt, E) {
    const Z = E.Z;
    Z.blocks.forEach(b => {
      b.m.rotation.y += dt * 0.25 * (b.ok ? 1 : 1);
      if (b.shake > 0) { b.shake -= dt; b.m.rotation.z = Math.sin(b.shake * 40) * 0.25 * b.shake * 2; } else b.m.rotation.z = 0;
      if (b.jump > 0) { b.jump -= dt * 1.4; b.m.position.y = b.y0 + Math.sin((1 - b.jump) * Math.PI) * 1.6; b.m.scale.setScalar(1 + (1 - b.jump) * 0.15); }
    });
    Z.animals.forEach(x => {
      x.a.mixer.update(dt);
      const p = x.a.P.position, d = x.to.clone().sub(p); d.y = 0;
      if (d.length() > 0.15) { d.normalize(); p.addScaledVector(d, dt * 2.6); x.a.P.rotation.y = Math.atan2(d.x, d.z); }
      else if (!x.home) { x.home = true; x.a.play(Math.random() < .5 ? 'eat' : 'idle'); x.a.P.rotation.y = Math.random() * 6; }
    });
  }
  function options(s, chip) {
    s.mode = s.mode || 'letter';
    return `<section class="p3-sec"><h2>ماذا نتعلّم؟</h2><div class="p3-chips">${[['letter', '🔤 الحروف'], ['num', '🔢 الأرقام'], ['color', '🎨 الألوان']].map(([k, l]) => chip(s.mode === k, `data-opt="mode" data-val="${k}"`, l)).join('')}</div>
      <p class="p3-note">للأطفال الصغار: صوت يطلب حرفًا أو رقمًا أو لونًا، والطفل يضغط على المكعب الصحيح.</p></section>`;
  }
  return { name: 'حديقة حيواناتي', em: '🦒', sub: 'للروضة: حرف أو رقم أو لون، وحيوان جديد يأتي', kind: 'kg', hero: false, noHearts: true, total: 8,
    desc: 'اسمع السؤال واضغط على المكعب الصحيح، فيدخل حيوان جديد إلى حديقتك. لا خسارة هنا، فقط نحاول مرة ثانية.',
    how: 'اضغط على المكعب', winText: '🐾 امتلأت حديقتك بالحيوانات!', progEm: '🐾', options,
    build, ready: ask, step, tap };
})();
