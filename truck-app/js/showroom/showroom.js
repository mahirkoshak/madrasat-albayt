/**
 * 3D showroom (window.Rig). Loads three.js and the truck model only when a truck page opens.
 */
window.Rig = (() => {
  const SRC = 'vendor/three.min.js';
  const EMBLEM =
      'data:image/png;base64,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',
    WORD =
      'data:image/png;base64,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';
  let slow = 0,
    shiftX = 0,
    soloW = 0,
    paintT,
    skirts = [],
    spin = false,
    zoom = 1,
    refl,
    floorU,
    dirty = 0,
    drag = 0,
    engine,
    imgs,
    kit,
    tex3 = {},
    world,
    floor,
    sun,
    T,
    ren,
    scene,
    cam,
    truck,
    cab,
    wheels = [],
    dashes = [],
    rings = {},
    paintM,
    sig = '',
    info = null,
    raf = 0,
    pick = () => {},
    yaw = -0.8,
    pitch = 0,
    tilt = 0,
    vel = 0,
    idle = 0,
    wait,
    boxEl,
    marks = {},
    focus,
    dist = 30,
    camP,
    EYE = 1.6,
    vz = 1,
    vx = 0.5,
    vy = 0.5,
    tz = 1,
    tx = 0.5,
    ty = 0.5,
    pinch = null,
    lastSel = '',
    onz = () => {},
    lit = 0,
    litT = 0,
    jolt = 0,
    lamps = [],
    flares = [],
    pool = null,
    last = 0;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const C = (c) => new T.Color(c).convertSRGBToLinear();
  const load = () =>
    (wait ??= new Promise((ok, no) => {
      if (window.THREE) return ok();
      const s = document.createElement('script');
      s.src = SRC;
      s.onload = ok;
      s.onerror = () => {
        wait = null;
        no();
      };
      document.head.append(s);
    })
      .then(() =>
        Promise.all(
          [EMBLEM, WORD].map(
            (u) =>
              new Promise((ok) => {
                const i = new Image();
                i.onload = () => ok(i);
                i.src = u;
              }),
          ),
        ),
      )
      .then((x) => (imgs = x))
      .then(
        () =>
          new Promise((ok, no) => {
            if (window.TRUCKKIT) return ok();
            const s = document.createElement('script');
            s.src = 'truck-model.js';
            s.onload = ok;
            s.onerror = () => {
              wait = null;
              no();
            };
            document.head.append(s);
          }),
      )
      .then(() =>
        Promise.all(
          Object.entries(TRUCKKIT.tex).map(
            ([k, u]) =>
              new Promise((ok) => {
                const i = new Image();
                i.onload = () => {
                  tex3[k] = i;
                  ok();
                };
                i.src = u;
              }),
          ),
        ),
      )
      .then(() => {
        const raw = atob(TRUCKKIT.bin),
          u8 = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);
        const b = u8.buffer;
        kit = TRUCKKIT.parts.map((p) => {
          const g = new THREE.BufferGeometry(),
            P = new Int16Array(b, p.p, p.n * 4),
            N = new Int8Array(b, p.q, p.n * 4),
            v = new Float32Array(p.n * 3),
            n = new Float32Array(p.n * 3),
            oc = new Float32Array(p.n);
          for (let i = 0; i < p.n; i++) oc[i] = Math.max(0, N[i * 4 + 3]) / 127;
          g.setAttribute('occ', new THREE.BufferAttribute(oc, 1));
          for (let i = 0; i < p.n; i++)
            for (let a = 0; a < 3; a++) {
              v[i * 3 + a] = (P[i * 4 + a] / 32767) * p.h + p.c[a];
              n[i * 3 + a] = N[i * 4 + a] / 127;
            }
          g.setAttribute('position', new THREE.BufferAttribute(v, 3));
          g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
          g.setAttribute(
            'uv',
            new THREE.BufferAttribute(
              p.u !== undefined ? new Float32Array(b, p.u, p.n * 2) : new Float32Array(p.n * 2),
              2,
            ),
          );
          g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, p.i, p.k), 1));
          g.keep = 1;
          return { g: p.g, m: p.m, geo: g };
        });
      }));
  const SPOT = {
    engine: [6.8, 1.75, 1.25],
    steer: [6.7, 0.55, 1.2],
    drive: [3.16, 0.55, 1.25],
    trail: [-5.9, 0.55, 1.3],
    brake: [6.7, 0.6, 1.2],
    batt: [4.75, 0.85, 1.25],
    tbrake: [-7.3, 0.95, 1.3],
  };
  const HT = 11;
  const ZOOM = { engine: 15, steer: 11, drive: 13, trail: 14, brake: 10, batt: 11, tbrake: 12 };
  const STAT = { '': 0x4fc07f, w: 0xffb04d, x: 0xff4a1c };

  function setup() {
    T = window.THREE;
    boxEl = document.createElement('canvas');
    boxEl.setAttribute('role', 'img');
    boxEl.setAttribute('aria-label', 'شاحنة ثلاثية الأبعاد، اسحب لتدويرها');
    ren = new T.WebGLRenderer({ canvas: boxEl, antialias: true, alpha: true });
    ren.setPixelRatio(Math.min(2, devicePixelRatio));
    ren.outputEncoding = T.sRGBEncoding;
    ren.toneMapping = T.ACESFilmicToneMapping;
    ren.toneMappingExposure = 0.86;
    ren.shadowMap.enabled = true;
    ren.shadowMap.type = T.PCFSoftShadowMap;
    RU.tInv.value = new T.Matrix4();
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(28, 1, 0.5, 260);
    focus = new T.Vector3(0, 1.5, 0);
    // إضاءة استوديو للانعكاسات على الدهان
    ren.setClearColor(0x0c0b0a, 1);
    scene.background = C(0x14110e);
    world = new T.Group();
    scene.add(world);
    const pm = new T.PMREMGenerator(ren),
      soft = (S, x, y, z, w, h, d, c, i) => {
        const m = new T.Mesh(
          new T.BoxGeometry(w, h, d),
          new T.MeshBasicMaterial({ color: C(c).multiplyScalar(i) }),
        );
        m.position.set(x, y, z);
        S.add(m);
        return m;
      };
    {
      const es = new T.Scene();
      es.add(
        new T.Mesh(
          new T.BoxGeometry(60, 30, 60),
          new T.MeshBasicMaterial({ color: C(0x4a443d), side: T.BackSide }),
        ),
      );
      soft(es, 0, 13, 0, 30, 0.3, 18, 0xfff3e2, 5);
      soft(es, 0, 2, 29, 40, 12, 0.4, 0xffe9cf, 1.6);
      scene.environment = pm.fromScene(es, 0.02).texture;
    }
    sun = new T.DirectionalLight(0xfff1de, 1.05);
    sun.position.set(4, 20, 11);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 17, bottom: -15, near: 2, far: 46 });
    sun.shadow.bias = -0.0007;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 5;
    scene.add(sun);
    let sd = 7;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const cv = (w, h, f) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      f(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding;
      t.anisotropy = 8;
      return t;
    };
    const glow = (c, i = 1) => new T.MeshBasicMaterial({ color: C(c).multiplyScalar(i), toneMapped: false }),
      add$ = (t) =>
        new T.MeshBasicMaterial({
          map: t,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        });
    const st = (c, r, m = 0, x = {}) =>
      new T.MeshStandardMaterial({ color: C(c), roughness: r, metalness: m, ...x });
    const put = (g, m, x, y, z, p = world) => {
        const k = new T.Mesh(g, m);
        k.position.set(x, y, z);
        k.castShadow = k.receiveShadow = true;
        p.add(k);
        return k;
      },
      B = (x, y, z, w, h, d, m, p) => put(new T.BoxGeometry(w, h, d), m, x, y, z, p),
      CY = (x, y, z, r, h, m, p, r2 = r) => put(new T.CylinderGeometry(r, r2, h, 36), m, x, y, z, p);
    const flat = (w, h, m, x, y, z, ry = 0) => {
      const k = put(new T.PlaneGeometry(w, h), m, x, y, z);
      k.rotation.y = ry;
      k.castShadow = k.receiveShadow = false;
      k.userData.keep = 1;
      return k;
    };
    // حواف مدورة للأثاث
    const soft3 = (x, y, z, w, h, d, q, m, p) => {
      const R = q,
        S = new T.Shape(),
        a = w / 2 - R,
        b = d / 2 - R;
      S.moveTo(-a - R, -b);
      S.lineTo(-a - R, b);
      S.quadraticCurveTo(-a - R, b + R, -a, b + R);
      S.lineTo(a, b + R);
      S.quadraticCurveTo(a + R, b + R, a + R, b);
      S.lineTo(a + R, -b);
      S.quadraticCurveTo(a + R, -b - R, a, -b - R);
      S.lineTo(-a, -b - R);
      S.quadraticCurveTo(-a - R, -b - R, -a - R, -b);
      const e = Math.min(0.06, h / 3),
        g = new T.ExtrudeGeometry(S, {
          depth: h - 2 * e,
          bevelEnabled: true,
          bevelSize: e,
          bevelThickness: e,
          bevelOffset: -e,
          bevelSegments: 4,
          curveSegments: 8,
        });
      g.rotateX(-Math.PI / 2);
      g.translate(0, -h / 2 + e, 0);
      return put(g, m, x, y, z, p);
    };
    // رخام بعروق مرسومة
    const marble = (x, w, h, base, vein, n, mirror) => {
      const W = mirror ? w / 2 : w;
      x.save();
      x.beginPath();
      x.rect(0, 0, W, h);
      x.clip();
      x.fillStyle = base;
      x.fillRect(0, 0, W, h);
      for (let i = 0; i < 90; i++) {
        const X = rnd() * W,
          Y = rnd() * h,
          R = 40 + rnd() * 200,
          g = x.createRadialGradient(X, Y, 0, X, Y, R);
        g.addColorStop(0, rnd() < 0.5 ? 'rgba(255,240,220,.045)' : 'rgba(0,0,0,.14)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.fillRect(X - R, Y - R, 2 * R, 2 * R);
      }
      for (let i = 0; i < n; i++) {
        let X = rnd() * W * 1.4 - W * 0.2,
          Y = -20,
          a = 0.9 + rnd() * 0.9;
        const big = i % 5 === 0,
          pts = [[X, Y]];
        while (Y < h + 20) {
          a += (rnd() - 0.5) * 0.55;
          a = Math.max(0.35, Math.min(2.6, a));
          const q = 8 + rnd() * 22;
          X += Math.cos(a) * q;
          Y += Math.abs(Math.sin(a)) * q + 2;
          pts.push([X, Y]);
        }
        for (const [lw, al] of big
          ? [
              [16, 0.05],
              [6, 0.12],
              [2.2, 0.5],
            ]
          : [
              [6, 0.04],
              [1.1, 0.28],
            ]) {
          x.strokeStyle = vein.replace('A', al * (0.6 + rnd() * 0.6));
          x.lineWidth = lw;
          x.lineJoin = 'round';
          x.beginPath();
          pts.forEach((p, k) => (k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
          x.stroke();
        }
      }
      x.restore();
      if (mirror) {
        x.save();
        x.translate(w, 0);
        x.scale(-1, 1);
        x.drawImage(x.canvas, 0, 0, W, h, 0, 0, W, h);
        x.restore();
      }
    };
    const brass = st(0xb98a4e, 0.28, 1),
      black = st(0x171513, 0.45, 0.4),
      walnut = st(0x7a5233, 0.55),
      oak = st(0xa9794c, 0.6),
      oakL = st(0xa9794c, 0.6, 0, { emissive: C(0x8a5a32), emissiveIntensity: 0.28 });
    const ZB = -15,
      XS = 19.6;
    const bed = cv(1024, 1024, (x, w, h) => {
      x.fillStyle = '#c8b294';
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 520; i++) {
        const X = rnd() * w,
          Y = rnd() * h,
          R = 30 + rnd() * 150,
          a = 0.016 + rnd() * 0.03;
        for (const ox of [-w, 0, w])
          for (const oy of [-h, 0, h]) {
            if (X + ox < -R || X + ox > w + R || Y + oy < -R || Y + oy > h + R) continue;
            const g = x.createRadialGradient(X + ox, Y + oy, 0, X + ox, Y + oy, R);
            g.addColorStop(0, i % 2 ? `rgba(255,244,224,${a})` : `rgba(96,66,38,${a})`);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = g;
            x.fillRect(X + ox - R, Y + oy - R, 2 * R, 2 * R);
          }
      }
      for (let i = 0; i < 2600; i++) {
        x.strokeStyle = rnd() < 0.5 ? 'rgba(255,246,228,.05)' : 'rgba(90,62,36,.05)';
        x.lineWidth = 0.8 + rnd() * 1.6;
        const X = rnd() * w,
          Y = rnd() * h,
          a = rnd() * 6.3,
          l = 14 + rnd() * 46;
        x.beginPath();
        x.moveTo(X, Y);
        x.quadraticCurveTo(
          X + Math.cos(a) * l * 0.5 + 6,
          Y + Math.sin(a) * l * 0.5 - 5,
          X + Math.cos(a) * l,
          Y + Math.sin(a) * l,
        );
        x.stroke();
      }
    });
    bed.wrapS = bed.wrapT = T.RepeatWrapping;
    bed.repeat.set(0.2, 0.2);
    const plaster = st(0xffffff, 0.93, 0, { map: bed }),
      clay = st(0xb5825a, 0.9),
      stone = st(0xd9cbb6, 0.55),
      cream = st(0xefe6d6, 0.95),
      terra = st(0xa3472c, 0.9),
      pmap = (g) => {
        const p = g.attributes.position,
          u = g.attributes.uv;
        g.computeVertexNormals();
        const n = g.attributes.normal;
        for (let i = 0; i < p.count; i++) {
          const a = Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i),
            b = Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i);
          u.setXY(i, a, b);
        }
        return g;
      },
      W = (x, y, z, w, h, d) => {
        const g = pmap(new T.BoxGeometry(w, h, d)),
          u = g.attributes.uv;
        for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) + x * 1.0, u.getY(i) + y);
        return put(g, plaster, x, y, z);
      };

    // الأرضية: ترافرتين فاتح ببلاط كبير وانعكاس ناعم
    const mf = cv(2048, 2048, (x, w, h) => {
      const S = 1024;
      for (let a = 0; a < 2; a++)
        for (let b = 0; b < 2; b++) {
          x.save();
          x.beginPath();
          x.rect(a * S, b * S, S, S);
          x.clip();
          x.fillStyle = ['#93846f', '#8b7c68', '#97886f', '#8f806c'][a + b * 2];
          x.fillRect(a * S, b * S, S, S);
          for (let i = 0; i < 150; i++) {
            const Y = b * S + rnd() * S,
              t = 2 + rnd() * rnd() * 46,
              A = 0.02 + rnd() * 0.05;
            x.fillStyle = rnd() < 0.5 ? `rgba(236,220,194,${A})` : `rgba(74,56,38,${A})`;
            x.beginPath();
            x.moveTo(a * S - 10, Y);
            for (let q = 0; q <= 8; q++)
              x.lineTo(a * S + (q * S) / 8, Y + Math.sin(q * 1.3 + i) * t * 0.22 + (rnd() - 0.5) * 5);
            for (let q = 8; q >= 0; q--)
              x.lineTo(a * S + (q * S) / 8, Y + t + Math.sin(q * 1.1 + i * 2) * t * 0.3);
            x.fill();
          }
          for (let i = 0; i < 260; i++) {
            x.fillStyle = `rgba(60,44,30,${0.08 + rnd() * 0.16})`;
            x.beginPath();
            x.ellipse(a * S + rnd() * S, b * S + rnd() * S, 2 + rnd() * 12, 1 + rnd() * 2, 0, 0, 7);
            x.fill();
          }
          x.restore();
        }
      x.fillStyle = 'rgba(50,38,26,.55)';
      for (const q of [0, 1023, 2045]) {
        x.fillRect(q, 0, 2.5, h);
        x.fillRect(0, q, w, 2.5);
      }
    });
    mf.wrapS = mf.wrapT = T.RepeatWrapping;
    mf.repeat.set(18, 18);
    mf.offset.set(0.25, 0.25);
    refl = new T.WebGLRenderTarget(512, 512, {
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      generateMipmaps: false,
    });
    refl.texture.encoding = T.sRGBEncoding;
    floorU = { tR: { value: refl.texture }, rs: { value: new T.Vector2(1, 1) }, zm: { value: 1 } };
    const gloss = (m, k0, k1, rad) => {
      m.onBeforeCompile = (q) => {
        Object.assign(q.uniforms, floorU);
        q.fragmentShader =
          'uniform sampler2D tR;uniform vec2 rs;uniform float zm;\n' +
          q.fragmentShader.replace(
            '#include <encodings_fragment>',
            `{vec2 u=gl_FragCoord.xy/rs;vec3 a=vec3(0.);float w=0.;float z=clamp(30./length(vViewPosition),.5,1.6);for(int i=0;i<28;i++){float f=float(i);float g=f*2.39996;float d=sqrt((f+.5)/28.);vec2 o=vec2(cos(g),sin(g)*1.25)*d*${rad}*z*zm;o.x*=rs.y/rs.x;vec3 c=texture2D(tR,u+o).rgb;a+=pow(c,vec3(2.2));w+=1.;}float fr=pow(1.-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.),2.2);gl_FragColor.rgb+=a/w*mix(${k0},${k1},fr);}\n#include <encodings_fragment>`,
          );
      };
      m.customProgramCacheKey = () => k0 + '|' + k1 + '|' + rad;
      return m;
    };
    floor = new T.Group();
    scene.add(floor);
    const lay = (g, m, y) => {
      const k = new T.Mesh(g, m);
      k.rotation.x = -Math.PI / 2;
      k.position.y = y;
      k.receiveShadow = true;
      floor.add(k);
      return k;
    };
    lay(
      new T.PlaneGeometry(108, 108),
      gloss(
        new T.MeshStandardMaterial({ map: mf, color: C(0xe2dcd4), roughness: 0.55, envMapIntensity: 0.32 }),
        '.05',
        '.5',
        '.0085',
      ),
      0,
    );
    // المنصة: حجر داكن، وعلى حافتها صف مثلثات نجدية من النحاس
    const disc = cv(2048, 2048, (x, w) => {
      x.translate(w / 2, w / 2);
      x.fillStyle = '#3d3833';
      x.beginPath();
      x.arc(0, 0, w / 2, 0, 7);
      x.fill();
      for (let i = 0; i < 2200; i++) {
        x.strokeStyle = `rgba(${rnd() < 0.5 ? '255,240,220' : '0,0,0'},${0.015 + rnd() * 0.04})`;
        x.lineWidth = 0.8 + rnd() * 1.4;
        const q = (rnd() * w) / 2,
          a = rnd() * 7;
        x.beginPath();
        x.arc(0, 0, q, a, a + 0.3 + rnd() * 1.6);
        x.stroke();
      }
      const R = w / 2,
        ring = (r, l) => {
          x.lineWidth = l;
          x.beginPath();
          x.arc(0, 0, r * R, 0, 7);
          x.stroke();
        };
      x.strokeStyle = x.fillStyle = '#c79a5e';
      ring(0.965, 3);
      ring(0.872, 3);
      const N = 84;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2,
          d = (Math.PI / N) * 0.78;
        for (const [r0, r1, s] of [
          [0.955, 0.924, 0],
          [0.884, 0.915, Math.PI / N],
        ]) {
          x.beginPath();
          x.moveTo(Math.cos(a + s - d) * r0 * R, Math.sin(a + s - d) * r0 * R);
          x.lineTo(Math.cos(a + s + d) * r0 * R, Math.sin(a + s + d) * r0 * R);
          x.lineTo(Math.cos(a + s) * r1 * R, Math.sin(a + s) * r1 * R);
          x.fill();
        }
      }
    });
    lay(
      new T.CircleGeometry(9.5, 160),
      gloss(
        new T.MeshStandardMaterial({ map: disc, roughness: 0.4, metalness: 0.25, envMapIntensity: 0.5 }),
        '.10',
        '.6',
        '.0045',
      ),
      0.012,
    );
    lay(new T.RingGeometry(9.5, 9.57, 180), brass, 0.016);
    lay(new T.RingGeometry(9.66, 9.72, 180), glow(0xffd9a0, 1.25), 0.017);

    // الجدار: طين ناعم، وفوقه شرفات نجدية على ضوء مخفي
    const grad = (a, b, c, e) =>
        cv(32, 512, (x, w, h) => {
          const g = x.createLinearGradient(0, 0, 0, h);
          [
            [0, a],
            [0.25, b],
            [0.6, c],
            [1, e],
          ].forEach((q) => g.addColorStop(...q));
          x.fillStyle = g;
          x.fillRect(0, 0, w, h);
        }),
      warm = (t, w, h, x, y, z, o = 1, ro = 1) => {
        const m = add$(t);
        m.opacity = o;
        const k = flat(w, h, m, x, y, z);
        k.renderOrder = ro;
        return k;
      };
    W(0, HT / 2, ZB - 0.1, 17.6, HT, 0.2);
    const up = grad(
        'rgba(255,214,156,.0)',
        'rgba(255,206,146,.02)',
        'rgba(255,206,146,.07)',
        'rgba(255,214,160,.4)',
      ),
      dw = grad(
        'rgba(255,222,176,.62)',
        'rgba(255,208,150,.20)',
        'rgba(255,200,140,.03)',
        'rgba(255,200,140,0)',
      );
    {
      const m = new T.MeshBasicMaterial({
        map: cv(32, 256, (x, w, h) => {
          const g = x.createLinearGradient(0, 0, 0, h);
          [
            [0, '#d98f4a'],
            [0.45, '#ffc47c'],
            [1, '#fff0cf'],
          ].forEach((q) => g.addColorStop(...q));
          x.fillStyle = g;
          x.fillRect(0, 0, w, h);
        }),
        toneMapped: false,
      });
      flat(17.4, 1.7, m, 0, HT - 0.75, ZB + 0.03);
    }
    {
      const s = new T.Shape(),
        n = 15,
        w = 17.4,
        a = w / n;
      s.moveTo(-w / 2, -0.9);
      s.lineTo(w / 2, -0.9);
      for (let i = n; i > 0; i--) {
        const X = -w / 2 + i * a;
        s.lineTo(X, 0);
        s.lineTo(X - a * 0.18, 0);
        s.lineTo(X - a * 0.18, 0.2);
        s.lineTo(X - a * 0.32, 0.2);
        s.lineTo(X - a * 0.5, 0.82);
        s.lineTo(X - a * 0.68, 0.2);
        s.lineTo(X - a * 0.82, 0.2);
        s.lineTo(X - a * 0.82, 0);
      }
      s.lineTo(-w / 2, 0);
      const g = new T.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false });
      pmap(g);
      put(g, plaster, 0, HT - 1.35, ZB + 0.12);
    }
    warm(dw, 17.4, 7.4, 0, HT - 2.25 - 3.7, ZB + 0.02, 0.5);
    warm(up, 17.4, 4.5, 0, 2.25, ZB + 0.02, 0.75);
    flat(17.4, 0.05, glow(0xffd9a4, 1.8), 0, 0.07, ZB + 0.06);
    // صف فتحات مثلثة مضيئة تحت الاسم
    {
      const tri = (S, X, Y, w, h, u = 1) => {
        const p = new T.Path();
        p.moveTo(X - w / 2, Y - (u * h) / 2);
        p.lineTo(X + w / 2, Y - (u * h) / 2);
        p.lineTo(X, Y + (u * h) / 2);
        p.lineTo(X - w / 2, Y - (u * h) / 2);
        S.holes.push(p);
      };
      const rect = (w, h) => {
        const s = new T.Shape();
        s.moveTo(-w / 2, -h / 2);
        s.lineTo(w / 2, -h / 2);
        s.lineTo(w / 2, h / 2);
        s.lineTo(-w / 2, h / 2);
        return s;
      };
      const lg = cv(64, 512, (x, w, h) => {
          const g = x.createLinearGradient(0, 0, 0, h);
          [
            [0, '#ffcf8c'],
            [0.5, '#f0a863'],
            [1, '#ffd7a0'],
          ].forEach((q) => g.addColorStop(...q));
          x.fillStyle = g;
          x.fillRect(0, 0, w, h);
        }),
        lm0 = new T.MeshBasicMaterial({
          map: lg,
          color: C(0xffffff).multiplyScalar(1.15),
          toneMapped: false,
        });
      const bd = rect(17.4, 1.15);
      for (let i = 0; i < 27; i++)
        for (let j = 0; j < 2; j++)
          if (!((i + j) % 2 && 0)) tri(bd, -8.32 + i * 0.64, j ? -0.24 : 0.24, 0.36, 0.32, j ? -1 : 1);
      put(pmap(new T.ExtrudeGeometry(bd, { depth: 0.16, bevelEnabled: false })), plaster, 0, 4.95, ZB + 0.03);
      flat(17.2, 1, lm0, 0, 4.95, ZB + 0.035);
      // لوحان مخرمان كبيران على الجانبين
      for (const s of [-1, 1]) {
        const w = 4.7,
          g = rect(w, HT);
        const cx = 0.74,
          cy = 0.64,
          nx = 6,
          ny = 16;
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++)
            tri(
              g,
              (i - (nx - 1) / 2) * cx + (j % 2 ? 0 : 0),
              (j - (ny - 1) / 2) * cy,
              0.46,
              0.42,
              (i + j) % 2 ? -1 : 1,
            );
        const m = put(
          pmap(new T.ExtrudeGeometry(g, { depth: 0.2, bevelEnabled: false })),
          plaster,
          s * 11.15,
          HT / 2,
          ZB + 0.55,
        );
        m.castShadow = false;
        flat(w - 0.1, HT, lm0, s * 11.15, HT / 2, ZB + 0.3);
        W(s * 8.78, HT / 2, ZB + 0.36, 0.06, HT, 0.75).castShadow = false;
        B(s * 8.82, HT / 2, ZB + 0.755, 0.05, HT, 0.03, brass);
        B(s * 13.5, HT / 2, ZB + 0.76, 0.05, HT, 0.03, brass);
      }
      // الأطراف: طين وفيه لوحة سدو مضيئة
      for (const s of [-1, 1]) {
        W(s * 16.55, HT / 2, ZB + 0.65, 6.1, HT, 0.2).castShadow = false;
        const a = warm(dw, 6.1, 8, s * 16.55, HT - 4, ZB + 0.765, 0.6);
        warm(up, 6.1, 4, s * 16.55, 2, ZB + 0.765, 0.6);
        flat(6.1, 0.05, glow(0xffd9a4, 1.8), s * 16.55, HT - 0.1, ZB + 0.78);
      }
    }
    // نسيج السدو
    const sadu = (w, h, v) =>
      cv(w, h, (x, W0, H0) => {
        if (v) {
          x.translate(W0, 0);
          x.rotate(Math.PI / 2);
          [W0, H0] = [H0, W0];
        }
        const P = ['#8e1b1f', '#1c1715', '#efe4d0', '#8e1b1f', '#c76a2c', '#1c1715'];
        let y = 0,
          i = 0;
        const band = (t, c) => {
            x.fillStyle = c;
            x.fillRect(0, y, W0, t);
          },
          row = (t, bg, fg, k) => {
            band(t, bg);
            x.fillStyle = fg;
            const s = t * (k === 2 ? 1.3 : 1);
            for (let X = -s; X < W0 + s; X += s) {
              x.beginPath();
              if (k === 0) {
                x.moveTo(X, y + t);
                x.lineTo(X + s / 2, y);
                x.lineTo(X + s, y + t);
              } else if (k === 1) {
                x.moveTo(X + s / 2, y + t * 0.08);
                x.lineTo(X + s * 0.94, y + t / 2);
                x.lineTo(X + s / 2, y + t * 0.92);
                x.lineTo(X + s * 0.06, y + t / 2);
              } else {
                x.moveTo(X, y);
                x.lineTo(X + s / 2, y + t / 2);
                x.lineTo(X, y + t);
                x.lineTo(X + s * 0.28, y + t);
                x.lineTo(X + s * 0.78, y + t / 2);
                x.lineTo(X + s * 0.28, y);
              }
              x.fill();
              if (k === 1) {
                x.fillStyle = bg;
                x.beginPath();
                x.moveTo(X + s / 2, y + t * 0.32);
                x.lineTo(X + s * 0.68, y + t / 2);
                x.lineTo(X + s / 2, y + t * 0.68);
                x.lineTo(X + s * 0.32, y + t / 2);
                x.fill();
                x.fillStyle = fg;
              }
            }
          };
        const seq = [
          [0.03, 0, 2, 0],
          [0.075, 0, 2, 1],
          [0.03, 1, 2, 0],
          [0.05, 3, 1, 2],
          [0.02, 4],
          [0.11, 1, 0, 1],
          [0.02, 4],
          [0.05, 3, 1, 2],
          [0.03, 1, 2, 0],
          [0.085, 2, 0, 1],
        ];
        while (y < H0) {
          const q = seq[i++ % seq.length],
            t = q[0] * H0;
          q.length === 2 ? band(t, P[q[1]]) : row(t, P[q[1]], P[q[2]], q[3]);
          y += t;
        }
        for (let k = 0; k < W0 * 1.2; k++) {
          x.fillStyle = k % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.035)';
          x.fillRect(k * 1.6, 0, 0.8, H0);
        }
      });
    for (const s of [-1, 1]) {
      const X = s * 16.4;
      B(X, 3.5, ZB + 0.8, 2.5, 4.3, 0.08, black);
      flat(
        2.3,
        4.1,
        new T.MeshStandardMaterial({ map: sadu(512, 912, 1), roughness: 0.95 }),
        X,
        3.5,
        ZB + 0.85,
      );
      B(X, 5.85, ZB + 1.0, 1.5, 0.05, 0.07, brass);
      flat(1.4, 0.04, glow(0xfff0d0, 2.6), X, 5.82, ZB + 1.04);
      warm(dw, 3.4, 4.4, X, 3.5, ZB + 0.87, 0.42, 3);
    }
    // الشعار: قرص مضيء وحروف بارزة
    const SY = 7.45,
      hb = cv(512, 256, (x, w, h) => {
        const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        g.addColorStop(0, 'rgba(255,222,176,.42)');
        g.addColorStop(0.45, 'rgba(255,214,160,.13)');
        g.addColorStop(1, 'rgba(255,214,160,0)');
        x.fillStyle = g;
        x.setTransform(1, 0, 0, 0.5, 0, h / 4);
        x.fillRect(0, -h, w, h * 3);
      });
    flat(16, 6, add$(hb), 0, SY, ZB + 0.06).renderOrder = 1;
    const wd = cv(1024, 252, (x, w, h) => {
      x.drawImage(imgs[1], 0, 0, w, h);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = '#fff';
      x.fillRect(0, 0, w, h);
    });
    const d1 = put(new T.CylinderGeometry(1.27, 1.27, 0.16, 64), brass, -4.15, SY, ZB + 0.2);
    d1.rotation.x = Math.PI / 2;
    const ed = put(
      new T.CircleGeometry(1.2, 64),
      new T.MeshBasicMaterial({
        map: cv(300, 300, (x) => {
          x.fillStyle = '#fff';
          x.fillRect(0, 0, 300, 300);
          x.drawImage(imgs[0], 2, 2, 296, 296);
        }),
      }),
      -4.15,
      SY,
      ZB + 0.29,
    );
    ed.castShadow = false;
    const lt = (c) => new T.MeshBasicMaterial({ map: wd, transparent: true, depthWrite: false, color: C(c) }),
      lk = lt(0x2a1a0e),
      lf = lt(0x3d2413);
    for (let i = 0; i < 5; i++)
      flat(
        7.4,
        (7.4 * 252) / 1024,
        i ? lk : lt(0x8a6a48),
        1.35 + (i ? 0 : 0.06),
        SY - (i ? 0 : 0.06),
        ZB + 0.08 + i * 0.03,
      ).renderOrder = 2 + i;
    flat(7.4, (7.4 * 252) / 1024, lf, 1.35, SY, ZB + 0.24).renderOrder = 9;

    // الجوانب: زجاج على المدينة وقت الغروب، ونخيل قريب
    const city = cv(2048, 768, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      [
        [0, '#39486b'],
        [0.3, '#7a7591'],
        [0.52, '#d39a86'],
        [0.68, '#f5c08c'],
        [0.8, '#ffe0b0'],
        [1, '#c99a72'],
      ].forEach((a) => g.addColorStop(...a));
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      const sg = x.createRadialGradient(w * 0.62, h * 0.74, 0, w * 0.62, h * 0.74, w * 0.3);
      sg.addColorStop(0, 'rgba(255,244,214,.95)');
      sg.addColorStop(0.12, 'rgba(255,226,170,.55)');
      sg.addColorStop(1, 'rgba(255,210,150,0)');
      x.fillStyle = sg;
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        x.fillStyle = `rgba(255,${(200 + rnd() * 40) | 0},${(180 + rnd() * 40) | 0},.07)`;
        x.beginPath();
        x.ellipse(rnd() * w, h * (0.16 + rnd() * 0.4), 120 + rnd() * 260, 4 + rnd() * 11, 0, 0, 7);
        x.fill();
      }
      for (let L = 0; L < 3; L++) {
        const c = ['#c9a08a', '#94747a', '#5b4a5a'][L];
        let X = -20;
        while (X < w) {
          const W1 = 30 + rnd() * 64,
            tall = rnd() < 0.2,
            H = (tall ? 170 : 46) + rnd() * (tall ? 150 : 90) + L * 8;
          x.fillStyle = c;
          const top = h * 0.83 - H;
          if (tall && rnd() < 0.5) {
            x.beginPath();
            x.moveTo(X, h);
            x.lineTo(X + W1 * 0.12, top + 26);
            x.lineTo(X + W1 * 0.5, top - 18);
            x.lineTo(X + W1 * 0.88, top + 26);
            x.lineTo(X + W1, h);
            x.fill();
          } else x.fillRect(X, top, W1, H + h);
          if (L)
            for (let a = X + 7; a < X + W1 - 8; a += 9)
              for (let b = top + 32; b < h * 0.83; b += 14)
                if (rnd() < 0.13 * L) {
                  x.fillStyle = `rgba(255,232,180,${0.35 + rnd() * 0.45})`;
                  x.fillRect(a, b, 3.4, 5);
                  x.fillStyle = c;
                }
          X += W1 + rnd() * 34;
        }
        const f = x.createLinearGradient(0, h * 0.6, 0, h * 0.86);
        f.addColorStop(0, 'rgba(255,214,168,0)');
        f.addColorStop(1, `rgba(255,214,168,${0.5 - L * 0.15})`);
        x.fillStyle = f;
        x.fillRect(0, h * 0.6, w, h * 0.3);
      }
      {
        const g = x.createLinearGradient(0, h * 0.84, 0, h);
        g.addColorStop(0, '#a98b6c');
        g.addColorStop(1, '#6d5a45');
        x.fillStyle = g;
        x.fillRect(0, h * 0.84, w, h);
        for (let i = 0; i < 190; i++) {
          x.fillStyle = ['#5c6440', '#6d7347', '#4d5638'][i % 3];
          x.beginPath();
          x.ellipse(rnd() * w, h * (0.9 + rnd() * 0.06), 14 + rnd() * 34, 9 + rnd() * 15, 0, 0, 7);
          x.fill();
        }
      }
      for (let i = 0; i < 15; i++) {
        const X = 60 + (i * w) / 15 + rnd() * 60,
          Y = h * 0.93,
          H = 120 + rnd() * 90;
        x.strokeStyle = '#4a3d34';
        x.lineCap = 'round';
        x.lineWidth = 7;
        x.beginPath();
        x.moveTo(X, Y);
        x.quadraticCurveTo(X + 6, Y - H * 0.5, X + rnd() * 10 - 5, Y - H);
        x.stroke();
        for (let k = 0; k < 15; k++) {
          const a = Math.PI * (1.02 + (k / 14) * 0.96),
            l = 46 + rnd() * 22;
          x.lineWidth = 3.2;
          x.beginPath();
          x.moveTo(X, Y - H);
          x.quadraticCurveTo(
            X + Math.cos(a) * l * 0.7,
            Y - H + Math.sin(a) * l * 0.9,
            X + Math.cos(a) * l * 1.15,
            Y - H + Math.sin(a) * l * 0.25 + 14,
          );
          x.stroke();
        }
      }
    });
    for (const s of [-1, 1]) {
      flat(30, HT, new T.MeshBasicMaterial({ map: city }), s * (XS + 0.6), HT / 2, 0, (-s * Math.PI) / 2);
      const gl = flat(
        30,
        HT,
        new T.MeshPhysicalMaterial({
          color: C(0x2a2622),
          roughness: 0.03,
          metalness: 0.2,
          transparent: true,
          opacity: 0.12,
        }),
        s * XS,
        HT / 2,
        0,
        (-s * Math.PI) / 2,
      );
      gl.receiveShadow = false;
      for (let i = 0; i <= 10; i++) B(s * XS, HT / 2, -15 + i * 3, 0.22, HT, 0.07, black).castShadow = false;
      for (const y of [0.06, 3.4, HT - 0.06]) B(s * XS, y, 0, 0.2, 0.09, 30, black).castShadow = false;
      W(s * (XS - 0.2), HT - 0.6, 0, 0.5, 1.2, 30).castShadow = false;
    }

    // السقف: قرص ضوء كبير ناعم، وعوارض خشب تطلع منه مثل الشمس
    const ce = put(
      new T.PlaneGeometry(39.4, 32),
      new T.MeshStandardMaterial({
        color: C(0xb9a284),
        roughness: 0.95,
        emissive: C(0xa98a64),
        emissiveIntensity: 0.3,
      }),
      0,
      HT,
      0,
    );
    ce.rotation.x = Math.PI / 2;
    ce.castShadow = false;
    {
      const dm = cv(512, 512, (x, w) => {
          const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          g.addColorStop(0, '#fff6e6');
          g.addColorStop(0.7, '#ffe9c8');
          g.addColorStop(1, '#f3c690');
          x.fillStyle = g;
          x.fillRect(0, 0, w, w);
        }),
        k = put(
          new T.CircleGeometry(6.6, 96),
          new T.MeshBasicMaterial({ map: dm, color: C(0xffffff).multiplyScalar(1.25), toneMapped: false }),
          0,
          HT - 0.42,
          0,
        );
      k.rotation.x = Math.PI / 2;
      k.castShadow = k.receiveShadow = false;
      const r = put(new T.CylinderGeometry(6.75, 6.75, 0.34, 96, 1, true), brass, 0, HT - 0.24, 0);
      r.castShadow = false;
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2,
          k2 = B(Math.cos(a) * 10.6, HT - 0.2, Math.sin(a) * 10.6, 7.2, 0.26, 0.12, oakL);
        k2.rotation.y = -a;
        k2.castShadow = false;
      }
    }
    for (const x of [-16.5, -12.4, 12.4, 16.5])
      for (const z of [-12, -7, -2, 3]) {
        const k = put(new T.CircleGeometry(0.1, 20), glow(0xffefd6, 3), x, HT - 0.36, z);
        k.rotation.x = Math.PI / 2;
        k.castShadow = false;
      }

    // ظل تلامس ناعم تحت الأشياء
    const blob = cv(256, 128, (x, w, h) => {
        const d = x.createImageData(w, h),
          q = (t, m) => {
            const u = Math.max(0, Math.min(1, t / m));
            return u * u * (3 - 2 * u);
          };
        for (let b = 0; b < h; b++)
          for (let a = 0; a < w; a++)
            d.data[(b * w + a) * 4 + 3] =
              245 * q(Math.min(a, w - 1 - a) - 6, 46) * q(Math.min(b, h - 1 - b) - 6, 42);
        x.putImageData(d, 0, 0);
      }),
      bm = new T.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, opacity: 0.9 }),
      sh = (x, z, w, d, p = floor) => {
        const k = new T.Mesh(new T.PlaneGeometry(w * 1.32, d * 1.55), bm);
        k.rotation.x = -Math.PI / 2;
        k.position.set(x, 0.026, z);
        p.add(k);
      };
    world.sh = sh;
    const G3 = (x, z, r = 0, k = 1) => {
      const g = new T.Group();
      g.position.set(x, 0, z);
      g.rotation.y = r;
      g.scale.setScalar(k);
      world.add(g);
      return g;
    };
    const arc = (r0, r1, a0, a1, h, bv, m, y, p) => {
      const s = new T.Shape();
      s.absarc(0, 0, r1, a0, a1, false);
      s.absarc(0, 0, r0, a1, a0, true);
      const g = new T.ExtrudeGeometry(s, {
        depth: h - 2 * bv,
        bevelEnabled: true,
        bevelSize: bv,
        bevelThickness: bv,
        bevelOffset: -bv,
        bevelSegments: 4,
        curveSegments: 40,
      });
      g.rotateX(-Math.PI / 2);
      return put(g, m, 0, y + bv, 0, p);
    };
    // الجلسة: كنبة مقوسة كريمي، سجادة سدو، ودلة وفناجيل
    {
      const L = G3(-14.6, -7.4, 0.62);
      const rug = put(
        new T.PlaneGeometry(6, 4.2),
        new T.MeshStandardMaterial({ map: sadu(1024, 720), roughness: 1 }),
        0,
        0.022,
        0.55,
        L,
      );
      rug.rotation.x = -Math.PI / 2;
      rug.castShadow = false;
      sh(-14.6, -7.6, 6, 4.6);
      const A = Math.PI * 0.08,
        Z = Math.PI * 0.92;
      arc(1.75, 2.75, A, Z, 0.34, 0.1, cream, 0.12, L);
      arc(2.42, 2.78, A, Z, 0.78, 0.12, cream, 0.12, L);
      for (let i = 0; i < 4; i++) {
        const a0 = A + ((Z - A) * i) / 4 + 0.02,
          a1 = A + ((Z - A) * (i + 1)) / 4 - 0.02;
        arc(1.72, 2.46, a0, a1, 0.2, 0.08, cream, 0.44, L);
      }
      for (const [a, m] of [
        [0.2, terra],
        [0.42, clay],
        [0.78, terra],
      ]) {
        const t = Math.PI * a,
          q = soft3(Math.cos(t) * 2.22, 0.82, -Math.sin(t) * 2.22, 0.5, 0.15, 0.5, 0.1, m, L);
        q.rotation.set(1.15, 0, 0);
        q.rotation.order = 'YXZ';
        q.rotation.y = t - Math.PI / 2;
      }
      for (const a of [0.15, 0.5, 0.85])
        CY(Math.cos(Math.PI * a) * 2.3, 0.06, -Math.sin(Math.PI * a) * 2.3, 0.05, 0.12, brass, L);
      for (const [x, z, r, h] of [
        [0, 0.35, 0.72, 0.36],
        [0.95, 0.95, 0.42, 0.48],
      ]) {
        CY(x, h, z, r, 0.07, stone, L);
        CY(x, h / 2, z, r * 0.42, h, stone, L, r * 0.6);
      }
      {
        const D = new T.Group();
        D.position.set(-0.12, 0.395, 0.3);
        L.add(D);
        const pr = [
          [0, 0],
          [0.1, 0],
          [0.115, 0.03],
          [0.095, 0.07],
          [0.06, 0.13],
          [0.045, 0.17],
          [0.06, 0.2],
          [0.066, 0.215],
          [0.05, 0.235],
          [0.03, 0.27],
          [0.012, 0.3],
          [0.008, 0.34],
          [0, 0.345],
        ].map((p) => new T.Vector2(p[0] * 1.5, p[1] * 1.5));
        put(new T.LatheGeometry(pr, 28), brass, 0, 0, 0, D);
        const sp = put(new T.ConeGeometry(0.045, 0.26, 10), brass, 0.17, 0.27, 0, D);
        sp.rotation.z = -1.05;
        const hd = put(new T.TorusGeometry(0.1, 0.014, 8, 20, Math.PI * 1.1), brass, -0.1, 0.2, 0, D);
        hd.rotation.z = Math.PI * 0.45;
        for (let i = 0; i < 4; i++)
          CY(0.3 + (i % 2) * 0.14, 0.035, -0.12 + (i >> 1) * 0.16, 0.04, 0.07, cream, D, 0.026);
      }
      for (const s of [-1, 1]) {
        const g = new T.Group();
        g.position.set(s * 2.15, 0, 2.0);
        g.rotation.y = s * -2.5;
        L.add(g);
        arc(0.0, 0.5, 0, 6.283, 0.3, 0.09, terra, 0.14, g);
        arc(0.36, 0.56, -0.5, 3.64, 0.62, 0.09, terra, 0.14, g);
        CY(0, 0.07, 0, 0.3, 0.14, black, g);
      }
      const a = put(new T.TorusGeometry(1.5, 0.022, 10, 48, Math.PI * 0.62), brass, -2.0, 1.7, -1.7, L);
      L.remove(a);
    }
    {
      const L = G3(-17.7, -9.6);
      CY(0, 0.03, 0, 0.3, 0.06, stone, L);
      CY(0, 1.2, 0, 0.022, 2.4, brass, L);
      const a = put(new T.TorusGeometry(1.1, 0.02, 10, 40, Math.PI * 0.75), brass, 1.1, 2.4, 0, L);
      a.rotation.z = Math.PI * 0.25;
      const d = put(new T.SphereGeometry(0.3, 28, 14, 0, 6.3, 0, Math.PI / 2), brass, 1.86, 3.16, 0, L);
      put(new T.SphereGeometry(0.17, 20, 14), glow(0xffe9c4, 2), 1.86, 3.12, 0, L);
    }
    // الاستقبال: كتلة طين مقوسة عليها مثلثات، وفوقها ثريات مخروط
    {
      const R = G3(14.4, -7.6, -0.6);
      sh(14.4, -7.6, 5, 2.4);
      arc(2.6, 3.35, Math.PI * 1.2, Math.PI * 1.8, 1.04, 0.05, st(0xc2a680, 0.9), 0, R).position.z = -2.9;
      const tp = arc(2.5, 3.45, Math.PI * 1.19, Math.PI * 1.81, 0.07, 0.03, stone, 1.04, R);
      tp.position.z = -2.9;
      for (let i = 0; i < 21; i++) {
        const a = Math.PI * (1.225 + i * 0.0275),
          g = new T.CylinderGeometry(0.1, 0.1, 0.03, 3);
        const k = put(
          g,
          i % 2 ? brass : glow(0xffcf8f, 1.2),
          Math.cos(a) * 3.36,
          0.56,
          -2.9 - Math.sin(a) * 3.36,
          R,
        );
        k.rotation.set(Math.PI / 2, 0, 0);
        k.rotation.order = 'YXZ';
        k.rotation.y = Math.PI / 2 + a;
        k.castShadow = false;
      }
      B(-0.9, 1.36, 0.12, 0.7, 0.42, 0.03, black, R);
      B(-0.9, 1.16, 0.12, 0.06, 0.12, 0.05, black, R);
      CY(1.1, 1.2, 0.2, 0.1, 0.2, terra, R, 0.07);
      for (const [x, y, z, r] of [
        [-1.3, 4.3, 0.1, 0.42],
        [-0.3, 3.6, 0.5, 0.34],
        [0.7, 4.6, 0.1, 0.46],
        [1.6, 3.9, -0.2, 0.36],
      ]) {
        CY(x, (HT + y) / 2, z, 0.008, HT - y, black, R).castShadow = false;
        const c = put(
          new T.CylinderGeometry(0.05, r, r * 1.3, 40, 1, true),
          st(0xd8c3a2, 0.8, 0, { side: T.DoubleSide }),
          x,
          y,
          z,
          R,
        );
        const b = put(new T.CircleGeometry(r * 0.93, 32), glow(0xffe6bd, 1.9), x, y - r * 0.6, z, R);
        b.rotation.x = Math.PI / 2;
        b.castShadow = false;
      }
    }
    // أحواض النخيل والنباتات
    const leaf = (m) =>
        cv(512, 1024, (x, w, h) => {
          x.fillStyle = m ? '#000' : '#4b6730';
          x.fillRect(0, 0, w, h);
          x.lineCap = 'round';
          for (let i = 0; i < 62; i++) {
            const t = i / 61,
              Y = h * (0.985 - t * 0.95),
              l = w * 0.485 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.84 + 0.14)), 0.6);
            for (const s of [-1, 1]) {
              x.strokeStyle = m
                ? '#fff'
                : ['#44602c', '#567535', '#3a5328', '#69863f'][(i * 3 + (s > 0)) % 4];
              x.lineWidth = (m ? 11 : 15) - t * 3;
              x.beginPath();
              x.moveTo(w / 2, Y);
              x.quadraticCurveTo(w / 2 + s * l * 0.55, Y - 18, w / 2 + s * l, Y - 78 + t * 20);
              x.stroke();
            }
          }
          x.strokeStyle = m ? '#fff' : '#a39a5c';
          x.lineWidth = 9;
          x.beginPath();
          x.moveTo(w / 2, h);
          x.lineTo(w / 2, h * 0.03);
          x.stroke();
        }),
      fm = new T.MeshStandardMaterial({
        map: leaf(0),
        alphaMap: leaf(1),
        alphaTest: 0.34,
        side: T.DoubleSide,
        roughness: 0.9,
        envMapIntensity: 0.45,
        emissive: C(0x4a6430),
        emissiveIntensity: 0.3,
      }),
      bark = cv(64, 256, (x, w, h) => {
        x.fillStyle = '#8a6a48';
        x.fillRect(0, 0, w, h);
        for (let j = 0; j < 16; j++)
          for (let i = -1; i < 5; i++) {
            const X = i * 16 + (j % 2) * 8,
              Y = j * 16;
            x.fillStyle = `rgb(${(120 + rnd() * 34) | 0},${(90 + rnd() * 26) | 0},${(58 + rnd() * 20) | 0})`;
            x.beginPath();
            x.moveTo(X, Y + 16);
            x.lineTo(X + 8, Y - 2);
            x.lineTo(X + 16, Y + 16);
            x.fill();
            x.strokeStyle = 'rgba(40,26,14,.6)';
            x.stroke();
          }
      });
    bark.wrapS = bark.wrapT = T.RepeatWrapping;
    bark.repeat.set(3, 4);
    const bk = new T.MeshStandardMaterial({ map: bark, roughness: 0.95 });
    const palm = (x, z, H, sc = 1) => {
      const P = G3(x, z, rnd() * 6, sc);
      const t = new T.CylinderGeometry(0.17, 0.25, H, 14, 10),
        p = t.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getY(i) / H + 0.5;
        p.setX(i, p.getX(i) + 0.28 * u * u);
      }
      t.computeVertexNormals();
      put(t, bk, 0, H / 2, 0, P);
      for (let i = 0; i < 32; i++) {
        const a = i * 2.4,
          up = 1 - i / 32,
          l = 2.3 + rnd() * 0.5,
          g = new T.PlaneGeometry(0.78, l, 2, 10),
          q = g.attributes.position;
        for (let n = 0; n < q.count; n++) {
          const v = q.getY(n) / l + 0.5,
            X = q.getX(n),
            el = 0.95 * up + 0.1,
            r = v * l * Math.cos(el * (1 - v * 0.9)),
            y = v * l * Math.sin(el) - v * v * (1.25 + 0.5 * (1 - up));
          q.setXYZ(n, r, y - Math.abs(X) * 0.28, X);
        }
        g.computeVertexNormals();
        const f = put(g, fm, 0.28, H - 0.02, 0, P);
        f.rotation.y = a;
        f.castShadow = false;
        f.userData.keep = 1;
      }
    };
    const g1 = st(0x5c7742, 0.7),
      g2 = st(0x86985a, 0.7),
      g3 = st(0x8d4a34, 0.75),
      peb = st(0xcfc0a8, 0.9);
    const tuft = (P, x, z, n, h, ms) => {
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + x,
          q = 0.03 + 0.16 * Math.sqrt(i / n),
          H = h * (0.7 + rnd() * 0.6),
          b = put(
            new T.ConeGeometry(0.045, H, 4, 5),
            ms[i % ms.length],
            x + Math.cos(a) * q,
            0.36 + H / 2,
            z + Math.sin(a) * q,
            P,
          ),
          p = b.geometry.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const t = p.getY(k) / H + 0.5;
          p.setZ(k, p.getZ(k) * 0.3);
          p.setX(k, p.getX(k) * (1.5 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12))) + 0.42 * t * t * H);
        }
        b.geometry.computeVertexNormals();
        b.rotation.y = -a;
        b.castShadow = false;
      }
    };
    for (const s of [-1, 1]) {
      const P = G3(s * 10.7, -12.1);
      arc(1.95, 2.25, 0, 6.283, 0.42, 0.05, stone, 0, P);
      CY(0, 0.17, 0, 1.96, 0.34, st(0x6d5640, 1), P);
      sh(s * 10.7, -12.1, 4.6, 4.4);
      for (let i = 0; i < 46; i++) {
        const a = rnd() * 6.3,
          q = 1.75 * Math.sqrt(rnd()),
          k = put(
            new T.SphereGeometry(0.05 + rnd() * 0.08, 8, 6),
            peb,
            Math.cos(a) * q,
            0.36,
            Math.sin(a) * q,
            P,
          );
        k.scale.y = 0.6;
        k.castShadow = false;
      }
      tuft(P, -1.1, 0.7, 20, 0.75, [g1, g2]);
      tuft(P, 1.15, 0.75, 18, 0.6, [g2, g1]);
      tuft(P, 0.15, 1.3, 16, 0.5, [g3, g2]);
      tuft(P, -1.35, -0.5, 16, 0.9, [g1]);
      const gl = put(new T.CylinderGeometry(0.07, 0.07, 0.05, 16), glow(0xffe2b0, 3), s * -0.3, 0.38, 0.5, P);
      gl.castShadow = false;
      palm(s * 10.9, -12.5, 5.1);
      palm(s * 10.1, -12.9, 3.5, 0.86);
    }
    for (const [x, z] of [
      [-18.4, -2.2],
      [18.4, -2.2],
    ]) {
      const P = G3(x, z);
      const pt = put(new T.CylinderGeometry(0.48, 0.34, 0.8, 40), terra, 0, 0.4, 0, P);
      CY(0, 0.79, 0, 0.44, 0.03, st(0x3a2a1c, 1), P);
      const Q = new T.Group();
      Q.position.y = 0.42;
      P.add(Q);
      tuft(Q, 0, 0, 30, 1.5, [g1, g2]);
      sh(x, z, 1.1, 1);
    }
    // قطع الشاحنة كتحف: جنط على قاعدة حجر وضوء من فوق
    for (const [x, z, r, k] of [
      [-17.2, -12.4, 0.5, 'front'],
      [17.3, -12.4, -0.5, 'front'],
    ]) {
      const P = G3(x, z, r);
      CY(0, 0.42, 0, 0.62, 0.84, stone, P);
      CY(0, 0.855, 0, 0.5, 0.03, brass, P);
      sh(x, z, 1.5, 1.4);
      const g = wheelMesh(k, 0.54, 1);
      g.position.set(0, 1.42, 0);
      P.add(g);
      B(0, 0.89, 0, 0.3, 0.06, 0.3, black, P);
    }
    // نلتقط إضاءة المعرض نفسه عشان تنعكس على دهان الشاحنة
    merge(world);
    {
      const ex = [
        soft(world, 0, 9, -2.6, 26, 0.05, 0.5, 0xffffff, 26),
        soft(world, 0, 9, 4.2, 26, 0.05, 0.5, 0xfff8ee, 26),
        soft(world, -13, 5.5, 10, 0.5, 7, 0.05, 0xffffff, 12),
        soft(world, 13, 5.5, 10, 0.5, 7, 0.05, 0xffffff, 12),
        soft(world, 0, 8.6, 1, 15, 0.05, 2.4, 0xfff4e4, 5),
        soft(world, 0, 8.2, 9, 15, 0.05, 1.5, 0xffffff, 6),
        soft(world, 0, 4.4, 24, 30, 4.4, 0.1, 0xffe8cc, 1.5),
        soft(world, 0, 1.2, 24, 44, 1.2, 0.1, 0x1a1815, 1),
      ];
      const hid = [];
      world.traverse((o) => {
        if (o.isMesh && o.material.transparent) {
          o.visible = false;
          hid.push(o);
        }
      });
      world.position.y = floor.position.y = -1.9;
      scene.updateMatrixWorld(true);
      {
        const ct = new T.WebGLCubeRenderTarget(256, {
            type: T.HalfFloatType,
            format: T.RGBAFormat,
            minFilter: T.LinearFilter,
            magFilter: T.LinearFilter,
            generateMipmaps: false,
          }),
          cc = new T.CubeCamera(0.1, 90, ct),
          tm = ren.toneMapping;
        ren.toneMapping = T.NoToneMapping;
        cc.update(ren, scene);
        ren.toneMapping = tm;
        scene.environment = pm.fromCubemap(ct.texture).texture;
        ct.dispose();
      }
      world.position.y = floor.position.y = 0;
      hid.forEach((o) => (o.visible = true));
      ex.forEach((e) => {
        world.remove(e);
        e.geometry.dispose();
      });
    }
    // اللمس: إصبع يلف، إصبعين يقرّبون ويحرّكون، ضغطتين تقرّب، وضغطة على القطعة تفتحها
    const pts = new Map();
    let moved = false,
      tap0 = null,
      tapT = 0;
    const mid = () => {
      const [p, q] = [...pts.values()],
        b = boxEl.getBoundingClientRect();
      return {
        d: Math.max(20, Math.hypot(p.x - q.x, p.y - q.y)),
        x: ((p.x + q.x) / 2 - b.left) / b.width,
        y: ((p.y + q.y) / 2 - b.top) / b.height,
      };
    };
    const tilt1 = (dy) => {
        pitch = Math.max(-0.04, Math.min(0.5, pitch + dy));
      },
      two = () => {
        const m = mid();
        pinch = { ...m, z: vz, u: vx + (m.x - 0.5) / vz, v: vy + (m.y - 0.5) / vz, py: m.y };
      };
    boxEl.onpointerdown = (e) => {
      if (e.button) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp });
      try {
        boxEl.setPointerCapture(e.pointerId);
      } catch {}
      vel = 0;
      if (pts.size === 1) {
        moved = false;
        drag = 0;
      } else if (pts.size === 2) {
        moved = true;
        drag = 0;
        setSpin(false);
        two();
        wake();
      }
    };
    boxEl.onpointermove = (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y;
      if (pts.size === 1) {
        if (!drag) {
          if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 6) return;
          drag = 1;
          moved = true;
          setSpin(false);
          boxEl.style.cursor = 'grabbing';
          p.x = e.clientX;
          p.y = e.clientY;
          return;
        }
        p.x = e.clientX;
        p.y = e.clientY;
        const k = (e.pointerType === 'touch' ? 0.0105 : 0.0075) / Math.sqrt(vz);
        yaw += dx * k;
        vel = Math.max(-0.03, Math.min(0.03, dx * k));
        if (e.pointerType !== 'touch' || tz > 1.04) tilt1(dy * 0.0035);
        return wake();
      }
      p.x = e.clientX;
      p.y = e.clientY;
      if (pts.size > 2 || !pinch) return;
      const m = mid(),
        z = Math.max(1, Math.min(4, (pinch.z * m.d) / pinch.d));
      if (z < 1.04 && pinch.z < 1.04) tilt1((m.y - pinch.py) * 1.1);
      pinch.py = m.y;
      setZ(z, pinch.u - (m.x - 0.5) / z, pinch.v - (m.y - 0.5) / z, true);
    };
    const end = (e, ok) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      pts.delete(e.pointerId);
      pinch = null;
      boxEl.style.cursor = '';
      if (pts.size === 1) {
        const q = [...pts.values()][0];
        q.x0 = q.x;
        q.y0 = q.y;
        drag = 0;
      } else if (pts.size === 2) two();
      else {
        const st = drag;
        drag = 0;
        if (st && e.timeStamp - p.t > 0 && !ok) vel = 0;
      }
      if (tz < 1.04 && tz > 1) setZ(1, 0.5, 0.5);
      if (ok && !moved && !pts.size && e.timeStamp - p.t < 350) {
        const b = boxEl.getBoundingClientRect(),
          x = (e.clientX - b.left) / b.width,
          y = (e.clientY - b.top) / b.height;
        clearTimeout(tapT);
        if (tap0 && e.timeStamp - tap0.t < 320 && Math.hypot(tap0.x - e.clientX, tap0.y - e.clientY) < 40) {
          tap0 = null;
          tz > 1.04
            ? setZ(1, 0.5, 0.5)
            : setZ(2.4, vx + ((x - 0.5) / vz) * (1 - vz / 2.4), vy + ((y - 0.5) / vz) * (1 - vz / 2.4));
        } else {
          tap0 = { t: e.timeStamp, x: e.clientX, y: e.clientY };
          tapT = setTimeout(() => {
            tap0 = null;
            hit(x * b.width, y * b.height, b);
          }, 330);
        }
      }
      wake();
    };
    boxEl.onpointerup = (e) => end(e, true);
    boxEl.onpointercancel = (e) => end(e, false);
    for (const n of ['touchstart', 'touchmove'])
      boxEl.addEventListener(
        n,
        (e) => {
          if (e.touches.length > 1 && e.cancelable) e.preventDefault();
        },
        { passive: false },
      );
    for (const n of ['gesturestart', 'gesturechange']) boxEl.addEventListener(n, (e) => e.preventDefault());
    boxEl.addEventListener(
      'wheel',
      (e) => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        const b = boxEl.getBoundingClientRect(),
          x = (e.clientX - b.left) / b.width,
          y = (e.clientY - b.top) / b.height,
          z = Math.max(1, Math.min(4, tz * Math.exp(-e.deltaY * 0.01))),
          u = vx + (x - 0.5) / vz,
          v = vy + (y - 0.5) / vz;
        setZ(z, u - (x - 0.5) / z, v - (y - 0.5) / z, true);
      },
      { passive: false },
    );
  }
  function setZ(z, x = 0.5, y = 0.5, now) {
    const was = tz > 1.04;
    tz = z;
    const h = 0.5 / z;
    tx = Math.max(h, Math.min(1 - h, x));
    ty = Math.max(h, Math.min(1 - h, y));
    if (now) {
      vz = tz;
      vx = tx;
      vy = ty;
    }
    boxEl.style.touchAction = tz > 1.04 ? 'none' : 'pan-y';
    if (was !== tz > 1.04) onz(tz > 1.04);
    wake();
  }
  // أقرب قطعة لمكان الضغطة
  function hit(x, y, b) {
    if (!info) return;
    const sd = Math.cos(yaw) >= 0 ? 1 : -1;
    let best = '',
      bd = 1e9;
    for (const k in SPOT) {
      if ((!info.head && k[0] !== 't') || (info.kind === 'none' && k[0] === 't')) continue;
      const [a, h, c] = SPOT[k],
        v = new T.Vector3(a + shiftX, h, c * sd).applyAxisAngle(new T.Vector3(0, 1, 0), yaw),
        d = v.distanceTo(cam.position);
      v.project(cam);
      const q = Math.hypot(((v.x + 1) / 2) * b.width - x, ((1 - v.y) / 2) * b.height - y),
        lim = Math.max(
          26,
          ((((k === 'engine' ? 1.1 : 0.75) / d / Math.tan((cam.fov * Math.PI) / 360)) * b.height) / 2) * vz,
        );
      if (q < lim && q < bd) {
        bd = q;
        best = k;
      }
    }
    if (best) pick(best);
  }
  const wake = () => {
      dirty = 8;
      if (!raf && info) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    },
    setSpin = (v) => {
      if (spin === v) return;
      spin = v;
      onspin(v);
      wake();
    };
  let onspin = () => {};
  const K = () =>
    (K.c ??= (() => {
      const t = (k, e = 1) => {
          const x = new T.Texture(tex3[k]);
          x.flipY = false;
          x.wrapS = x.wrapT = T.RepeatWrapping;
          if (e) x.encoding = T.sRGBEncoding;
          x.anisotropy = 8;
          x.needsUpdate = true;
          return x;
        },
        S = (c, r, m = 0, x = {}) =>
          new T.MeshStandardMaterial({ color: C(c), roughness: r, metalness: m, side: T.DoubleSide, ...x });
      return {
        dark: real(S(0x1d2023, 0.62)),
        Darker_Most: real(S(0x0c0d0f, 0.7)),
        Back_Trailor: real(S(0x646b73, 0.5, 0.75)),
        Metalic: real(S(0xd9dde2, 0.2, 1), { br: 3 }),
        Material: sheen(
          new T.MeshPhysicalMaterial({
            color: C(0x0a0d11),
            roughness: 0.04,
            metalness: 0.1,
            clearcoat: 1,
            side: T.DoubleSide,
          }),
        ),
        White_Light: S(0xffffff, 0.2, 0, { emissive: C(0xfff6e2), emissiveIntensity: 1.6 }),
        Yellow_Loght_Black: S(0xffa21f, 0.3, 0, { emissive: C(0xff8a10), emissiveIntensity: 0.9 }),
        Red_Light_Back: S(0xc3101a, 0.3, 0, { emissive: C(0xc3101a), emissiveIntensity: 0.8 }),
        Glass: S(0xffffff, 0.03, 0, { transparent: true, opacity: 0.16, depthWrite: false }),
        mirror: S(0xdfe6ec, 0.03, 1),
        Rims: real(S(0xe2e5e8, 0.3, 0.95, { map: t('Rims') }), { wheel: 1, dust: 0.45 }),
        Hubs: real(S(0xd4d7da, 0.45, 0.7, { map: t('Hubs') }), { wheel: 1, dust: 0.5 }),
        Tyre_sidewalls: real(S(0x8b8b8c, 0.8, 0, { map: t('Tyre_sidewalls'), normalMap: t('sideN', 0) }), {
          wheel: 1,
          dust: 0.3,
        }),
        Tyre_tread: real(S(0x7f7f80, 0.9, 0, { map: t('Tyre_tread'), normalMap: t('treadN', 0) }), {
          wheel: 1,
          dust: 0.35,
        }),
      };
    })());
  // خامة واقعية لكل أجزاء الشاحنة: ظل ناعم في الزوايا، غبار طريق من تحت، وتموج بسيط في الصاج
  const RU = { tInv: { value: null }, dirt: { value: 0.42 } };
  const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  function real(m, o = {}) {
    const k =
      'real' +
      [
        o.wave || 0,
        o.tr || 0,
        o.dust ?? 1,
        o.deck || 0,
        m.isMeshPhysicalMaterial ? 1 : 0,
        o.wheel || 0,
        o.br || 0,
      ].join();
    m.onBeforeCompile = (q) => {
      q.uniforms.tInv = RU.tInv;
      q.uniforms.dirt = RU.dirt;
      q.vertexShader =
        'attribute float occ;varying vec3 vT;varying float vO;uniform mat4 tInv;\n' +
        q.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvO=occ;vT=(tInv*(modelMatrix*vec4(position,1.))).xyz;',
        );
      q.fragmentShader =
        'varying vec3 vT;varying float vO;uniform float dirt;float gD=0.,gA=1.,gN=.5;\n' +
        NOISE +
        '\n' +
        q.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
 {float y=abs(vT.y);gN=n3(vT*vec3(2.1,3.1,2.1))*.6+n3(vT*9.)*.4;float st=n3(vec3(vT.x*7.,y*.9,vT.z*7.));
 ${o.tr ? `float un=smoothstep(1.34,.75,abs(vT.z))*smoothstep(${(o.deck || 1.5).toFixed(2)},${((o.deck || 1.5) - 0.45).toFixed(2)},y)*.8;` : 'float un=0.;'}
 float oc=clamp(max(vO,un)+smoothstep(.45,0.,y)*.25*(1.-vO),0.,1.);gA=pow(1.-oc,${o.wheel ? '1.1' : '1.35'});
 float low=smoothstep(1.75,.25,y);gD=clamp(${(o.dust ?? 1).toFixed(2)}*dirt*(low*low*(.25+.95*gN)+low*.35*smoothstep(.5,.8,st)+oc*.35*smoothstep(.35,.75,gN)),0.,.8);
 diffuseColor.rgb=mix(diffuseColor.rgb*(.96+.08*gN),vec3(.175,.135,.098),gD);}`,
          )
          .replace(
            '#include <metalnessmap_fragment>',
            '#include <metalnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+gD*.55+(gN-.5)*.14,.03,1.);metalnessFactor*=1.-gD*.9;',
          )
          .replace(
            '#include <normal_fragment_maps>',
            '#include <normal_fragment_maps>' +
              (o.wave
                ? `\n{vec3 p=vT*vec3(1.7,2.3,1.7);vec3 g=vec3(n3(p+vec3(.2,0,0))-n3(p-vec3(.2,0,0)),n3(p+vec3(0,.2,0))-n3(p-vec3(0,.2,0)),n3(p+vec3(0,0,.2))-n3(p-vec3(0,0,.2)));normal=normalize(normal+(viewMatrix*vec4(g,0.)).xyz*${o.wave.toFixed(3)});}`
                : '') +
              (o.br
                ? `\nroughnessFactor=clamp(roughnessFactor+(n3(vec3(vT.x*${o.br.toFixed(1)},vT.y*38.,vT.z*38.))-.5)*.1,.05,1.);`
                : ''),
          )
          .replace(
            '#include <lights_physical_fragment>',
            '#include <lights_physical_fragment>\n#ifdef CLEARCOAT\nmaterial.clearcoat*=1.-gD;material.clearcoatRoughness=clamp(material.clearcoatRoughness+gD*.5,.0,1.);\n#endif',
          )
          .replace(
            '#include <aomap_fragment>',
            'reflectedLight.indirectDiffuse*=gA;reflectedLight.indirectSpecular*=mix(gA,1.,.12);reflectedLight.directDiffuse*=mix(gA,1.,.45);reflectedLight.directSpecular*=mix(gA,1.,.3);',
          );
    };
    m.customProgramCacheKey = () => k;
    return m;
  }
  // لمعة الزجاج: تدرج سماء من فوق وخط مايل
  function sheen(m) {
    m.onBeforeCompile = (q) => {
      q.vertexShader =
        'varying vec3 vP;\n' +
        q.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;vP.x=position.z;',
        );
      q.fragmentShader =
        'varying vec3 vP;\n' +
        q.fragmentShader.replace(
          '#include <tonemapping_fragment>',
          '{float y=abs(vP.y),d=vP.x+(y-2.5)*.75;float g=smoothstep(1.7,3.1,y);float b=smoothstep(.1,.16,d)*(1.-smoothstep(.5,.56,d))+.5*smoothstep(.64,.68,d)*(1.-smoothstep(.76,.8,d));gl_FragColor.rgb+=vec3(.5,.62,.8)*(.02+.15*g*g+.09*b*(.35+g));}\n#include <tonemapping_fragment>',
        );
    };
    m.customProgramCacheKey = () => 'sheen';
    return m;
  }
  function kitGroup(name, paint) {
    const g = new T.Group();
    for (const p of kit)
      if (p.g === name) {
        const m = new T.Mesh(p.geo, p.m === 'Grey' ? paint : K()[p.m] || K().mirror);
        m.castShadow = p.m !== 'Glass';
        m.receiveShadow = true;
        m.userData.keep = 1;
        g.add(m);
      }
    return g;
  }
  const wheelMesh = (k, R, side) => {
    const g = kitGroup(k);
    g.scale.setScalar(R);
    if (side < 0) g.rotation.y = Math.PI;
    return g;
  };
  // ندمج القطع المتشابهة عشان تمشي بسلاسة على الجوال
  function merge(root) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(),
      by = new Map(),
      gone = [];
    (function go(o) {
      for (const c of o.children) {
        if ((c === cab && root !== cab) || (c === engine && root !== engine) || c.userData.keep) continue;
        if (c.isMesh && !c.material.map && !skirts.includes(c)) {
          {
            const K2 = c.material.uuid + (c.castShadow ? 1 : 0);
            (by.get(K2) || by.set(K2, []).get(K2)).push(c);
          }
          gone.push(c);
        }
        go(c);
      }
    })(root);
    for (const L of by.values()) {
      const m = L[0].material,
        cs = L[0].castShadow,
        P = [],
        N = [];
      for (const c of L) {
        const g = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(
          inv.clone().multiply(c.matrixWorld),
        );
        P.push(g.attributes.position.array);
        N.push(g.attributes.normal.array);
      }
      const cat = (A) => {
          const o = new Float32Array(A.reduce((s, a) => s + a.length, 0));
          let i = 0;
          for (const a of A) {
            o.set(a, i);
            i += a.length;
          }
          return o;
        },
        g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(cat(P), 3));
      g.setAttribute('normal', new T.BufferAttribute(cat(N), 3));
      const k = new T.Mesh(g, m);
      k.castShadow = cs ? true : false;
      k.receiveShadow = true;
      root.add(k);
    }
    gone.forEach((c) => {
      c.geometry.dispose();
      c.parent.remove(c);
    });
  }
  function build(o) {
    if (truck) {
      world.remove(truck);
      truck.traverse((m) => {
        if (m.geometry && !m.geometry.keep) m.geometry.dispose();
      });
    }
    wheels = [];
    rings = {};
    skirts = [];
    truck = new T.Group();
    world.add(truck);
    engine = new T.Group();
    truck.add(engine);
    const DK = { low: 0.98, cars: 1.1 }[o.kind] || 1.5;
    let inT = 0;
    const M = (c, r = 0.6, m = 0, x = {}) => {
      const q = new T.MeshStandardMaterial({ color: C(c), roughness: r, metalness: m, ...x });
      return x.emissive
        ? q
        : real(
            q,
            inT
              ? { tr: 1, deck: DK, wave: m < 0.3 && r < 0.6 ? 0.05 : 0, br: m > 0.6 ? 2.5 : 0 }
              : { br: m > 0.6 ? 2.5 : 0 },
          );
    };
    // دهان سيارات: لون معدني تحت طبقة شفافة لامعة
    const coat = (c, x) =>
      real(
        new T.MeshPhysicalMaterial({
          side: T.DoubleSide,
          color: C(c === '#f2f3f5' ? '#dcdee1' : c),
          roughness: 0.42,
          metalness: c === '#f2f3f5' ? 0.05 : 0.3,
          clearcoat: 1,
          clearcoatRoughness: 0.035,
          envMapIntensity: 1.12,
        }),
        x,
      );
    paintM = coat(o.paint, { wave: 0.028 });
    paintT = coat(o.tpaint, { wave: 0.04, tr: 1, deck: DK });
    const dark = M(0x1b1e23, 0.7, 0.2),
      frame = M(0x2c3138, 0.55, 0.5),
      chrome = M(0xe6eaef, 0.16, 1),
      steel = M(0x9aa3ad, 0.4, 0.85),
      glass = new T.MeshPhysicalMaterial({
        color: C(0x0d1a26),
        roughness: 0.05,
        metalness: 0.2,
        clearcoat: 1,
      }),
      rub = M(0x17181a, 0.92),
      wood = M(0x9b7448, 0.85),
      red = M(0xc3161c, 0.4, 0, { emissive: 0x7a0508, emissiveIntensity: 0.6 }),
      white = M(0xf4f4f2, 0.5),
      lamp = M(0xffffff, 0.15, 0, { emissive: 0xfff4d8, emissiveIntensity: 1.1 }),
      amber = M(0xff9a1f, 0.3, 0, { emissive: 0xff8a00, emissiveIntensity: 0.7 });
    let root = truck;
    const put = (g, m, x, y, z, p = root) => {
      const k = new T.Mesh(g, m);
      k.position.set(x, y, z);
      k.castShadow = k.receiveShadow = true;
      p.add(k);
      return k;
    };
    const box = (x, y, z, w, h, d, m, p) => put(new T.BoxGeometry(w, h, d), m, x, y, z, p);
    const cyl = (x, y, z, r, l, m, ax = 'z', p, seg = 28) => {
      const k = put(new T.CylinderGeometry(r, r, l, seg), m, x, y, z, p);
      if (ax === 'z') k.rotation.x = Math.PI / 2;
      if (ax === 'x') k.rotation.z = Math.PI / 2;
      return k;
    };
    const ext = (pts, w, m, p, b = 0.07, ox = 0, oy = 0) => {
      const s = new T.Shape(),
        n = pts.length,
        q = pts.map((a) => new T.Vector2(a[0] - ox, a[1] - oy));
      for (let i = 0; i < n; i++) {
        const a = q[(i + n - 1) % n],
          c = q[i],
          d = q[(i + 1) % n],
          u = a.clone().sub(c),
          v = d.clone().sub(c),
          k = Math.min(0.16, u.length() / 2.2, v.length() / 2.2),
          s1 = c.clone().add(u.setLength(k)),
          s2 = c.clone().add(v.setLength(k));
        i ? s.lineTo(s1.x, s1.y) : s.moveTo(s1.x, s1.y);
        s.quadraticCurveTo(c.x, c.y, s2.x, s2.y);
      }
      const g = new T.ExtrudeGeometry(s, {
        depth: w - 2 * b,
        bevelEnabled: true,
        bevelSize: b,
        bevelThickness: b,
        bevelSegments: 7,
        curveSegments: 8,
      });
      g.translate(0, 0, -w / 2 + b);
      return put(g, m, 0, 0, 0, p);
    };
    const both = (f) => {
      f(1);
      f(-1);
    };

    // الكفرات من المجسم الحقيقي
    function wheel(x, z, R, side, front) {
      const g = new T.Group();
      g.position.set(x, R, z);
      root.add(g);
      g.add(wheelMesh(front ? 'front' : 'dual', R, side));
      return g;
    }
    function axle(x, R, spot, dual) {
      if (dual) cyl(x, R, 0, 0.09, 1.7, frame);
      both((s) => {
        wheel(x, s * (dual ? 0.93 : 1.02), R, s, !dual);
      });
    }
    axle(6.7, 0.54, 'steer');
    axle(3.16, 0.54, 'drive', 1);

    truck.add(kitGroup('base', paintM));
    {
      const k = kitGroup('skirt', paintM);
      truck.add(k);
      skirts.push(k);
    }
    // خلف الألواح: خزان الديزل والبطاريات
    cyl(4.75, 0.8, -0.82, 0.3, 1.25, chrome, 'x');
    box(4.75, 0.8, 0.84, 0.95, 0.42, 0.5, M(0x30353c, 0.55, 0.3));
    box(4.75, 1.04, 0.84, 1, 0.06, 0.54, dark);
    both((s) => cyl(4.75 + s * 0.24, 1.1, 0.84, 0.035, 0.07, s > 0 ? red : steel, 'y'));
    box(4.75, 0.8, 1.1, 0.55, 0.2, 0.02, amber);
    const eb = (x, y, z, w, h, d, m) => box(x, y, z, w, h, d, m, engine),
      ec = (x, y, z, r, l, m, a) => cyl(x, y, z, r, l, m, a, engine);
    // المحرك تحت الكبينة
    eb(6.75, 1.32, 0, 1.45, 0.62, 0.66, M(0x7d8791, 0.45, 0.7));
    eb(6.75, 1.72, 0, 1.35, 0.2, 0.5, M(0xb9c1c9, 0.35, 0.8));
    eb(6.75, 0.96, 0, 1.2, 0.2, 0.52, dark);
    for (let i = 0; i < 6; i++) {
      eb(6.2 + i * 0.22, 1.86, 0, 0.15, 0.09, 0.42, paintM);
    }
    ec(7.55, 1.35, 0, 0.36, 0.05, dark, 'x');
    for (let i = 0; i < 7; i++) {
      const b = eb(7.6, 1.35, 0, 0.03, 0.6, 0.1, steel);
      b.rotation.x = (i * Math.PI) / 7;
    }
    ec(7.52, 1.72, 0.26, 0.12, 0.07, steel, 'x');
    ec(7.52, 1.0, -0.24, 0.13, 0.07, steel, 'x');
    ec(6.45, 1.12, 0.43, 0.11, 0.36, M(0xf0b41c, 0.4, 0.1), 'y');
    ec(6.8, 1.12, 0.43, 0.11, 0.36, M(0x2b62b8, 0.4, 0.1), 'y');
    ec(6.2, 1.66, -0.5, 0.17, 0.5, M(0x2a2e34, 0.5, 0.3), 'x');
    both((s) => {
      const h = put(
        new T.TorusGeometry(0.26, 0.045, 8, 20, Math.PI * 0.8),
        s > 0 ? dark : steel,
        7.15,
        1.62,
        s * 0.34,
        engine,
      );
      h.rotation.y = 0.3;
    });
    eb(5.7, 1.16, 0, 0.75, 0.5, 0.52, M(0x8c949c, 0.5, 0.7));
    ec(5.2, 1.1, 0, 0.12, 0.4, steel, 'x');

    // الكبينة على مفصل أمامي عشان تنقلب وتبين المحرك
    const X = 7.95,
      Y = 1.15;
    cab = new T.Group();
    cab.position.set(X, Y, 0);
    truck.add(cab);
    {
      const k = kitGroup('cab', paintM);
      k.position.set(-X, -Y, 0);
      cab.add(k);
    }
    // شعار الشركة
    const tex = (w, h, f) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      f(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding;
      t.anisotropy = 8;
      return t;
    };
    const mark = (x, X, Y, S, tone = '#262626') => {
      x.fillStyle = '#fff';
      x.beginPath();
      x.arc(X + S / 2, Y + S / 2, S * 0.53, 0, 7);
      x.fill();
      x.drawImage(imgs[0], X, Y, S, S);
      const w = (S * imgs[1].width) / imgs[0].width,
        h = (S * imgs[1].height) / imgs[0].height,
        c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const y = c.getContext('2d');
      y.drawImage(imgs[1], 0, 0, w, h);
      y.globalCompositeOperation = 'source-in';
      y.fillStyle = tone;
      y.fillRect(0, 0, w, h);
      x.drawImage(c, X + S * 1.22, Y + (S - h) / 2);
    };
    const light = o.paint === '#f2f3f5' || o.paint === '#e3b02b',
      ratio = 1.22 + imgs[1].width / imgs[0].width;
    const full = (tone) => tex(Math.round(240 * ratio + 24), 260, (x) => mark(x, 12, 10, 240, tone));
    const decal = (t, x, y, z, h, w, p) =>
      both((s) => {
        const m = new T.Mesh(
          new T.PlaneGeometry(w, h),
          new T.MeshStandardMaterial({
            map: t,
            transparent: true,
            roughness: 0.45,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          }),
        );
        m.position.set(x, y, s * z);
        if (s < 0) m.rotation.y = Math.PI;
        p.add(m);
      });
    // الشعار على لوح الباب فوق المقبض: مقاسات سطح الباب نفسه بالملي عشان يلصق عليه
    const DW = 0.62,
      DH = (DW * 260) / (240 * ratio + 24),
      DT = [
        [1146, 1146, 1146, 1146, 1146, 1146, 1146, 1145, 1143, 1142, 1142, 1141, 1141, 1140, 1140, 1140],
        [1143, 1143, 1143, 1143, 1143, 1142, 1142, 1142, 1142, 1141, 1141, 1141, 1141, 1140, 1140, 1140],
        [1142, 1142, 1142, 1142, 1141, 1141, 1141, 1141, 1141, 1140, 1140, 1140, 1140, 1140, 1140, 1140],
        [1142, 1141, 1141, 1141, 1140, 1140, 1140, 1140, 1139, 1139, 1137, 1134, 1133, 1133, 1134, 1134],
        [1141, 1140, 1140, 1140, 1139, 1139, 1139, 1139, 1139, 1139, 1136, 1133, 1130, 1128, 1125, 1122],
        [1139, 1139, 1139, 1139, 1138, 1138, 1138, 1138, 1138, 1139, 1136, 1133, 1130, 1127, 1124, 1121],
        [1138, 1138, 1138, 1137, 1137, 1137, 1137, 1137, 1138, 1139, 1136, 1133, 1130, 1127, 1124, 1121],
      ],
      dz = (x, y) => {
        const u = Math.max(0, Math.min(14.999, (x - 7.05) / 0.045)),
          v = Math.max(0, Math.min(5.999, (2.06 - y) / 0.045)),
          i = u | 0,
          j = v | 0,
          a = u - i,
          b = v - j;
        return (
          ((DT[j][i] * (1 - a) + DT[j][i + 1] * a) * (1 - b) +
            (DT[j + 1][i] * (1 - a) + DT[j + 1][i + 1] * a) * b) /
          1000
        );
      };
    {
      const dm = new T.MeshStandardMaterial({
        map: full(light ? '#262626' : '#ffffff'),
        transparent: true,
        roughness: 0.45,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      both((s) => {
        const g = new T.PlaneGeometry(DW, DH, 28, 8),
          p = g.attributes.position;
        if (s < 0) g.rotateY(Math.PI);
        for (let i = 0; i < p.count; i++) {
          const x = 7.37 + p.getX(i),
            y = 1.93 + p.getY(i);
          p.setXYZ(i, x - X, y - Y, s * (dz(x, y) + (s > 0 ? 0.003 : -0.002)));
        }
        g.computeVertexNormals();
        cab.add(new T.Mesh(g, dm));
      });
    }
    const big = (x, y, z, w) => decal(full(), x, y, z, (w * 260) / (240 * ratio + 24), w, trailer);

    lamps = [
      [K().White_Light, 0.7, 5],
      [K().Yellow_Loght_Black, 0.5, 1.7],
      [K().Red_Light_Back, 0.5, 2.6],
      [red, 0.6, 2.6],
      [amber, 0.5, 1.8],
    ];
    // المقطورة
    const trailer = new T.Group();
    truck.add(trailer);
    root = trailer;
    const D1 = [dark, frame, chrome, steel, wood, white];
    inT = 1;
    {
      const c = D1.map((m) => {
        const q = m.clone();
        return real(q, { tr: 1, deck: DK, br: m.metalness > 0.6 ? 2.5 : 0, wave: m === white ? 0.05 : 0 });
      });
      var dkT = c[0],
        frT = c[1],
        chT = c[2],
        stT = c[3],
        wdT = c[4],
        whT = c[5];
    }
    const TR = o.kind === 'low' || o.kind === 'cars' ? 0.42 : 0.52;
    [-4.6, -5.9, -7.2].forEach((x) => axle(x, TR, 'trail', 1));
    const kind = o.kind,
      low = kind === 'low',
      deck = kind === 'flat',
      D = low ? 0.98 : kind === 'cars' ? 1.1 : 1.5;
    if (!low && !deck && kind !== 'cars') {
      both((s) => box(-2.2, 1.22, s * 0.5, 12.4, 0.24, 0.14, frT));
      both((s) => {
        for (let i = 0; i < 3; i++) box(-1.6, 0.62 + i * 0.2, s * 1.2, 4.6, 0.05, 0.04, M(0xe3b02b, 0.5));
        for (const x of [-3.7, -1.6, 0.5]) box(x, 0.85, s * 1.2, 0.06, 0.75, 0.05, M(0xe3b02b, 0.5));
      });
    }
    if (kind === 'tank') {
      const sh = new T.Shape(),
        w = 1.22,
        h = 0.95;
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2,
          c = Math.cos(a),
          q = Math.sin(a),
          x = Math.sign(c) * Math.abs(c) ** 0.72 * w,
          y = Math.sign(q) * Math.abs(q) ** 0.72 * h;
        i ? sh.lineTo(x, y) : sh.moveTo(x, y);
      }
      const body = (len, x, m, k = 1) => {
        const g = new T.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, curveSegments: 24 });
        g.translate(0, 0, -len / 2);
        g.scale(k, k, 1);
        const q = put(g, m, x, 2.36, 0);
        q.rotation.y = Math.PI / 2;
        return q;
      };
      // جسم التانك بدهان الموقع: أبيض، ومقدمته وأسفله أحمر، والشعار في النص
      const se = (a, k = 1) => {
          const c = Math.cos(a),
            q = Math.sin(a);
          return [Math.sign(q) * Math.abs(q) ** 0.72 * h * k, Math.sign(c) * Math.abs(c) ** 0.72 * w * k];
        },
        L0 = -8.2,
        L1 = 3.9;
      const skin = tex(2048, 1024, (x, W, H) => {
        x.fillStyle = '#f5f6f7';
        x.fillRect(0, 0, W, H);
        const side = () => {
          const g = x.createLinearGradient(0, 0, 0, H / 2);
          g.addColorStop(0, '#c9202c');
          g.addColorStop(1, '#a5121d');
          x.fillStyle = g;
          x.beginPath();
          x.moveTo(W, H * 0.03);
          x.lineTo(W * 0.9, H * 0.03);
          x.bezierCurveTo(W * 0.8, H * 0.2, W * 0.74, H * 0.3, W * 0.62, H * 0.36);
          x.lineTo(0, H * 0.4);
          x.lineTo(0, H * 0.5);
          x.lineTo(W, H * 0.5);
          x.fill();
          x.strokeStyle = '#ffffff';
          x.lineWidth = 7;
          x.beginPath();
          x.moveTo(W * 0.885, H * 0.03);
          x.bezierCurveTo(W * 0.785, H * 0.195, W * 0.73, H * 0.285, W * 0.61, H * 0.345);
          x.lineTo(0, H * 0.385);
          x.stroke();
        };
        side();
        x.save();
        x.translate(0, H);
        x.scale(1, -1);
        side();
        x.restore();
        const S = 190;
        mark(x, W * 0.3, H * 0.235 - S / 2, S);
        x.save();
        x.translate(W * 0.3 + S * ratio, H * 0.765 + S / 2);
        x.rotate(Math.PI);
        mark(x, 0, 0, S);
        x.restore();
      });
      {
        const N = 64,
          P = [],
          UV = [],
          I = [];
        for (const [x, k, u] of [
          [L0 - 0.2, 0.9, 0],
          [L0, 1, 0.01],
          [L1, 1, 0.99],
          [L1 + 0.2, 0.9, 1],
        ])
          for (let i = 0; i <= N; i++) {
            const a = Math.PI / 2 - (i / N) * Math.PI * 2,
              [y, z] = se(a, k);
            P.push(x, 2.36 + y, z);
            UV.push(u, 1 - i / N);
          }
        for (let r = 0; r < 3; r++)
          for (let i = 0; i < N; i++) {
            const a = r * (N + 1) + i,
              b = a + N + 1;
            I.push(a, a + 1, b, b, a + 1, b + 1);
          }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2));
        g.setIndex(I);
        g.computeVertexNormals();
        put(
          g,
          real(
            new T.MeshPhysicalMaterial({
              map: skin,
              roughness: 0.4,
              metalness: 0.12,
              clearcoat: 1,
              clearcoatRoughness: 0.05,
              side: T.DoubleSide,
            }),
            { wave: 0.03, tr: 1, deck: 1.3 },
          ),
          0,
          0,
          0,
        );
      }
      const cap = new T.ShapeGeometry(sh, 24);
      cap.scale(0.9, 0.9, 1);
      const c1 = put(cap, M(0xb5161f, 0.35), L1 + 0.2, 2.36, 0);
      c1.rotation.y = Math.PI / 2;
      const c2 = put(cap, M(0xf1f2f4, 0.35), L0 - 0.2, 2.36, 0);
      c2.rotation.y = -Math.PI / 2;
      for (const x of [L1, L0]) body(0.07, x, stT, 1.012);
      box(-2.1, 3.38, 0, 10.6, 0.05, 0.7, stT);
      for (const x of [2, -0.6, -3.2, -5.8]) {
        cyl(x, 3.45, 0, 0.27, 0.12, dkT, 'y');
        cyl(x, 3.53, 0, 0.2, 0.05, stT, 'y');
      }
      both((s) => {
        box(-2.1, 3.85, s * 0.42, 10.6, 0.04, 0.04, chT);
        for (let i = 0; i < 7; i++) box(3.1 - i * 1.73, 3.62, s * 0.42, 0.04, 0.5, 0.04, chT);
      });
      both((s) => box(-8.5, 2.2, s * 0.28, 0.05, 2.4, 0.05, stT));
      for (let i = 0; i < 7; i++) box(-8.5, 1.2 + i * 0.33, 0, 0.05, 0.04, 0.56, stT);
      box(-1.2, 1.0, 1.1, 1.5, 0.5, 0.3, paintT);
      for (let i = 0; i < 3; i++) cyl(-1.7 + i * 0.5, 0.72, 1.2, 0.09, 0.18, chT, 'z');
      box(1.1, 2.3, 1.25, 0.5, 0.5, 0.02, M(0xff7a1a, 0.5)).rotation.z = Math.PI / 4;
    }
    if (kind === 'reefer') {
      box(-2.15, 2.82, 0, 12.7, 2.6, 2.5, whT);
      big(-2.6, 2.9, 1.257, 6.2);
      both((s) => {
        box(-2.15, 1.56, s * 1.26, 12.74, 0.12, 0.04, chT);
        box(-2.15, 4.1, s * 1.26, 12.74, 0.08, 0.04, chT);
      });
      box(4.45, 3.2, 0, 0.45, 1.7, 1.9, M(0xdfe3e7, 0.4));
      box(4.69, 3.35, 0, 0.02, 0.8, 1.3, dkT);
      for (let i = 0; i < 6; i++) box(4.71, 3.05 + i * 0.12, 0, 0.02, 0.03, 1.25, stT);
      both((s) => {
        box(-8.52, 2.82, s * 0.62, 0.04, 2.45, 1.2, M(0xe9ebee, 0.45));
        cyl(-8.57, 2.82, s * 0.3, 0.025, 2.4, chT, 'y');
        cyl(-8.57, 2.82, s * 0.85, 0.025, 2.4, chT, 'y');
      });
    }
    if (kind === 'tipper') {
      const b = M(0xeef0f2, 0.4, 0.1);
      box(-2.4, 1.52, 0, 11.6, 0.14, 2.4, b);
      both((s) => {
        const w = box(-2.4, 2.3, s * 1.22, 11.6, 1.55, 0.08, b);
        w.rotation.x = s * 0.05;
        for (let i = 0; i < 11; i++) if (i < 3 || i > 7) box(2.9 - i * 1.06, 2.3, s * 1.3, 0.1, 1.5, 0.08, b);
        box(-2.4, 2.3, s * 1.29, 5.1, 1.2, 0.05, b);
        box(-2.4, 3.1, s * 1.28, 11.8, 0.13, 0.16, paintT);
      });
      big(-2.4, 2.3, 1.32, 4.5);
      box(3.42, 2.4, 0, 0.1, 1.8, 2.4, b);
      box(3.62, 2.6, 0, 0.4, 0.1, 2.4, b);
      const tg = box(-8.25, 2.3, 0, 0.09, 1.55, 2.4, b);
      cyl(3.75, 2.0, 0, 0.16, 2.1, stT, 'y');
      if (o.loaded) {
        const g = new T.PlaneGeometry(11.3, 2.36, 60, 12);
        g.rotateX(-Math.PI / 2);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            z = p.getZ(i);
          p.setY(
            i,
            (0.62 + 0.12 * Math.sin(x * 1.25)) *
              (1 - (z / 1.2) ** 2) *
              Math.min(1, (5.65 - Math.abs(x)) * 0.9) +
              0.05 * Math.sin(x * 9 + z * 7) * Math.sin(z * 11),
          );
        }
        g.computeVertexNormals();
        put(g, M(0xc79a5c, 1), -2.4, 2.86, 0);
      }
    }
    if (low) {
      both((s) => {
        box(3.0, 1.42, s * 0.5, 3.2, 0.26, 0.14, frT);
        const l = box(1.2, 1.2, s * 0.5, 0.9, 0.24, 0.14, frT);
        l.rotation.z = 0.6;
        box(-3.8, D - 0.16, s * 0.5, 9.6, 0.22, 0.14, frT);
      });
      box(3.0, 1.58, 0, 3.3, 0.08, 2.3, stT);
      const rp = box(1.18, 1.3, 0, 0.85, 0.06, 2.3, stT);
      rp.rotation.z = 0.6;
      box(-3.9, D, 0, 9.5, 0.1, 2.6, stT);
      both((s) => {
        const k = box(-8.9, 1.35, s * 0.75, 0.12, 1.5, 0.8, frT);
        k.rotation.z = 0.28;
        for (let i = 0; i < 5; i++) {
          const q = box(-8.97 + i * -0.0, 0.85 + i * 0.25, s * 0.75, 0.16, 0.05, 0.8, stT);
          q.position.x = -8.78 - i * 0.07;
        }
      });
    } else if (deck) {
      both((s) => box(-2.2, D - 0.24, s * 0.5, 12.6, 0.26, 0.14, frT));
      for (let i = 0; i < 32; i++) box(4.1 - i * 0.398, D, 0, 0.385, 0.07, 2.44, wdT);
      both((s) => box(-2.15, D - 0.02, s * 1.26, 12.75, 0.16, 0.08, paintT));
      if (!o.loaded) {
        box(4.28, D + 0.55, 0, 0.09, 1.15, 2.5, paintT);
        for (let i = 0; i < 3; i++) box(4.335, D + 0.3 + i * 0.28, 0, 0.03, 0.07, 2.3, stT);
      }
    }
    for (let i = 0; i < (low ? 12 : kind === 'cars' ? 14 : 20); i++)
      both((s) =>
        box(
          (low || kind === 'cars' ? 0.4 : 3.6) - i * 0.62,
          D - (low ? 0.02 : 0.03),
          s * (low ? 1.31 : 1.305),
          0.3,
          0.07,
          0.012,
          i % 2 ? white : red,
        ),
      );
    both((s) => {
      box(0.3, low ? 0.6 : 0.85, s * 0.8, 0.16, low ? 0.5 : 0.85, 0.16, stT);
      box(0.3, low ? 0.34 : 0.4, s * 0.8, 0.36, 0.05, 0.36, stT);
      box(low ? -8.66 : -8.56, D - 0.2, s * 0.95, 0.06, 0.17, 0.5, red);
      box(low ? -8.67 : -8.57, D - 0.2, s * 0.62, 0.06, 0.17, 0.14, amber);
    });
    both((s) => {
      const m = (x) => box(x, TR * 2 + 0.06, s * 0.98, 1.12, 0.04, 0.62, dkT);
      if (!low) [-4.6, -5.9, -7.2].forEach(m);
      cyl(-3.3, D - 0.5, s * 0.45, 0.14, 0.7, stT, 'x');
    });
    if (o.loaded && (low || deck)) {
      const y = D + 0.05;
      if (low) {
        const g = M(0xe9b41f, 0.45, 0.1);
        box(-3.2, y + 1.2, 0, 4.6, 2.1, 2.1, g);
        box(-3.2, y + 0.1, 0, 4.9, 0.2, 2.2, dkT);
        both((s) => {
          for (let i = 0; i < 9; i++) box(-4.9 + i * 0.2, y + 1.3, s * 1.06, 0.1, 1.2, 0.03, dkT);
          box(-1.9, y + 1.3, s * 1.06, 1.1, 1.5, 0.03, M(0xf6cc4c, 0.4, 0.1));
        });
        cyl(-4.6, y + 2.5, 0.5, 0.1, 0.6, stT, 'y');
        box(-0.88, y + 1.4, 0, 0.04, 1.3, 1.5, dkT);
        both((s) => {
          for (const x of [-5.9, -0.4]) {
            const c = cyl(x, y + 0.45, s * 1.05, 0.025, 1.2, stT, 'x');
            c.rotation.z = x < -3 ? 0.75 : -0.75 + Math.PI;
          }
        });
      } else {
        const c = M(0x39424c, 0.55, 0.35),
          f = M(0x2b323a, 0.5, 0.4);
        box(-2.05, y + 1.3, 0, 12.05, 2.5, 2.34, c);
        both((s) => {
          for (let i = 0; i < 40; i++) box(3.75 - i * 0.297, y + 1.3, s * 1.185, 0.15, 2.36, 0.05, c);
          for (const q of [0.07, 2.56]) box(-2.05, y + q, s * 1.19, 12.19, 0.14, 0.08, f);
          for (const x of [4.0, -8.1]) box(x, y + 1.3, s * 1.17, 0.14, 2.62, 0.12, f);
          cyl(-8.18, y + 1.3, s * 0.28, 0.025, 2.4, chT, 'y');
          cyl(-8.18, y + 1.3, s * 0.8, 0.025, 2.4, chT, 'y');
        });
        for (let i = 0; i < 7; i++) box(4.0, y + 1.3, -0.96 + i * 0.32, 0.05, 2.36, 0.15, c);
        for (const x of [4.0, -8.1]) for (const q of [0.07, 2.56]) box(x, y + q, 0, 0.14, 0.14, 2.4, f);
      }
    }
    if (kind === 'cars') {
      const g = M(0x3a4048, 0.5, 0.5),
        U = 2.78;
      both((s) => {
        box(-3.3, 0.95, s * 1.0, 9.2, 0.1, 0.5, g);
        box(-2.5, U, s * 1.0, 12.8, 0.1, 0.5, g);
        box(-3.3, 0.86, s * 1.28, 9.2, 0.2, 0.07, g);
        box(-2.5, U - 0.08, s * 1.28, 12.8, 0.2, 0.07, g);
        for (const x of [3.7, 1.35, -3.3, -8.7]) {
          const b = x > 1.4 ? 1.35 : 0.9;
          box(x, (b + U) / 2, s * 1.28, 0.14, U - b, 0.1, g);
        }
        box(2.5, 1.4, s * 0.5, 2.9, 0.2, 0.14, frT);
        const d = box(1.5, 1.18, s * 0.5, 0.8, 0.2, 0.14, frT);
        d.rotation.z = 0.6;
        const t = box(-6, 1.85, s * 1.28, 5.2, 0.07, 0.06, stT);
        t.rotation.z = 0.33;
        cyl(-0.9, 1.75, s * 1.28, 0.05, 1.7, chT, 'y').rotation.z = 0.5;
      });
      for (const x of [3.6, -8.6]) box(x, U - 0.08, 0, 0.1, 0.16, 2.5, g);
      box(-8.6, 0.86, 0, 0.1, 0.16, 2.5, g);
      const rp = box(-9.15, 0.62, 0, 1.2, 0.05, 2.0, g);
      rp.rotation.z = 0.5;
      if (o.loaded) {
        const car = (x, y, c) => {
          const G = new T.Group();
          G.position.set(x, y, 0);
          truck.add(G);
          const pm = new T.MeshPhysicalMaterial({
            color: C(c),
            roughness: 0.3,
            metalness: 0.3,
            clearcoat: 1,
          });
          ext(
            [
              [-2.1, 0.28],
              [2.1, 0.28],
              [2.16, 0.62],
              [1.95, 0.8],
              [1.1, 0.92],
              [-1.95, 0.98],
              [-2.14, 0.75],
            ],
            1.78,
            pm,
            G,
            0.07,
          );
          ext(
            [
              [-1.75, 0.95],
              [1.05, 0.93],
              [0.35, 1.42],
              [-1.35, 1.46],
            ],
            1.5,
            glass,
            G,
            0.06,
          );
          box(-0.5, 1.5, 0, 1.5, 0.05, 1.3, pm, G);
          both((s) => {
            for (const a of [-1.3, 1.32]) {
              cyl(a, 0.31, s * 0.82, 0.31, 0.2, rub, 'z', G);
              cyl(a, 0.31, s * 0.93, 0.2, 0.03, stT, 'z', G);
            }
            box(2.17, 0.66, s * 0.62, 0.04, 0.13, 0.36, lamp, G);
            box(-2.18, 0.78, s * 0.62, 0.04, 0.12, 0.34, red, G);
          });
        };
        [
          [1.4, U + 0.05, 0xf2f3f5],
          [-3.1, U + 0.05, 0xb9bec5],
          [-7.0, U + 0.05, 0x8f1620],
          [-1.55, 1.0, 0x2c333c],
          [-6.1, 1.0, 0xf2f3f5],
        ].forEach((a) => car(...a));
      }
    }
    // تفاصيل الربط والخلفية: خراطيم الهواء، ستائر الطين، وخطوط صاج الثلاجة
    for (const x of [-8.35])
      both((q) => {
        box(x, TR + 0.12, q * 0.93, 0.03, 0.62, 0.6, M(0x141414, 0.95));
        box(x - 0.018, TR + 0.02, q * 0.93, 0.006, 0.1, 0.4, white);
      });
    if (kind === 'reefer')
      both((q) => {
        const sm = M(0xc9ccd0, 0.45, 0.2);
        for (let i = 0; i < 11; i++) box(4.05 - i * 1.24, 2.82, q * 1.2515, 0.012, 2.48, 0.008, sm);
        for (const y of [1.66, 3.98])
          for (let i = 0; i < 62; i++)
            cyl(4.1 - i * 0.203, y, q * 1.253, 0.011, 0.012, steel, 'z', trailer, 8);
      });
    // نقرّب المقطورة من الراس: المسافة الطبيعية خلف الكبينة
    {
      const sh = 5.0 - new T.Box3().setFromObject(trailer).max.x;
      trailer.position.x = sh;
      SPOT.trail[0] = -5.9 + sh;
      SPOT.tbrake[0] = -7.3 + sh;
    }
    // الأنوار: توهج حول اللمبات وضوء على الأرض قدام الشاحنة
    flares = [];
    pool = null;
    if (o.head) {
      const gt = (tex3.fl ??= tex(256, 256, (x, w) => {
          const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
          g.addColorStop(0, 'rgba(255,252,240,1)');
          g.addColorStop(0.07, 'rgba(255,246,222,.85)');
          g.addColorStop(0.2, 'rgba(255,232,190,.24)');
          g.addColorStop(0.5, 'rgba(255,220,170,.06)');
          g.addColorStop(1, 'rgba(255,220,170,0)');
          x.fillStyle = g;
          x.fillRect(0, 0, w, w);
          x.globalCompositeOperation = 'lighter';
          const h = x.createLinearGradient(0, 0, w, 0);
          h.addColorStop(0, 'rgba(255,236,205,0)');
          h.addColorStop(0.5, 'rgba(255,240,215,.5)');
          h.addColorStop(1, 'rgba(255,236,205,0)');
          x.fillStyle = h;
          x.fillRect(0, 126, w, 3);
        })),
        pt = (tex3.po ??= tex(256, 160, (x, w, h) => {
          const d = x.createImageData(w, h);
          for (let b = 0; b < h; b++)
            for (let a = 0; a < w; a++) {
              const u = a / w,
                v = (b / h - 0.5) * 2;
              let e = 0;
              for (const c of [-0.33, 0.33]) {
                const sp = 0.16 + u * 0.5;
                e += Math.exp(-(((v - c * (1 - 0.15 * u)) / sp) ** 2) * 1.6);
              }
              e *= Math.min(1, u / 0.1) * Math.pow(1 - u, 1.5) * Math.max(0, 1 - v * v) * 1.15;
              const k = (b * w + a) * 4;
              d.data[k] = 255;
              d.data[k + 1] = 238;
              d.data[k + 2] = 206;
              d.data[k + 3] = Math.min(255, e * 185);
            }
          x.putImageData(d, 0, 0);
        }));
      both((q) => {
        const f = new T.Sprite(
          new T.SpriteMaterial({
            map: gt,
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
            opacity: 0,
            toneMapped: false,
          }),
        );
        f.position.set(8.06, 1.09, q * 1.06);
        truck.add(f);
        flares.push(f);
      });
      pool = new T.Mesh(
        new T.PlaneGeometry(11, 6.5),
        new T.MeshBasicMaterial({
          map: pt,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          opacity: 0,
          toneMapped: false,
        }),
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(13.6, 0.035, 0);
      pool.userData.keep = 1;
      truck.add(pool);
    }
    // خراطيم الهواء والكهرباء: قاعدة على شاصي الراس خلف الكبينة، ومنها لمقابس على وجه المقطورة
    if (o.head) {
      const ry0 = truck.rotation.y,
        rt0 = root;
      root = truck;
      truck.rotation.y = 0;
      truck.updateMatrixWorld(true);
      const rc = new T.Raycaster(),
        sh = (x, y, z, dx, dy, o3) => {
          rc.set(new T.Vector3(x, y, z), new T.Vector3(dx, dy, 0));
          rc.far = 4;
          rc.camera = cam;
          return rc.intersectObject(o3, true)[0]?.point;
        };
      const xb = Math.min(...[-0.5, 0, 0.5].map((z) => sh(4.4, 2.1, z, 1, 0, cab)?.x ?? 9)),
        px = (xb < 8 ? xb : 6) - 0.2,
        HZ = [
          [0.2, 0xb71f2b],
          [0, 0xe3b02b],
          [-0.2, 0x1b1d20],
        ],
        py = 1.72;
      const base = Math.max(0.75, Math.min(1.35, sh(px, 1.6, 0.36, 0, -1, truck)?.y ?? 1));
      for (const z of [-0.3, 0.3]) box(px, (base - 0.1 + py) / 2, z, 0.06, py - base + 0.2, 0.06, dkT);
      box(px, base - 0.04, 0, 0.1, 0.08, 0.95, dkT);
      box(px, py, 0, 0.07, 0.24, 0.74, dkT);
      const plug = (x, y, z, c, d) => {
        const a = cyl(x + d * 0.06, y, z, 0.042, 0.09, stT, 'x');
        const b = cyl(x + d * 0.12, y, z, 0.033, 0.07, M(c, 0.4), 'x');
        a.castShadow = b.castShadow = false;
      };
      if (o.kind !== 'none') {
        let ty = 0,
          tx = 0;
        let best = -9;
        for (let y = 1.16; y < 1.8; y += 0.04) {
          const h = [-0.22, 0, 0.22].map((z) => sh(px - 0.15, y, z, -1, 0, trailer)?.x);
          if (h.some((v) => v === undefined)) continue;
          const m = Math.max(...h),
            sc = m - Math.abs(y - 1.5) * 0.25;
          if (Math.max(...h) - Math.min(...h) < 0.1 && m > px - 2.6 && sc > best) {
            best = sc;
            ty = y;
            tx = m;
          }
        }
        if (!ty) {
          ty = 1.35;
          tx = sh(px - 0.15, ty, 0, -1, 0, trailer)?.x ?? px - 1;
        }
        box(tx + 0.02, ty, 0, 0.05, 0.2, 0.62, dkT);
        const X0 = px - 0.15,
          X1 = tx + 0.19;
        for (const [z, c] of HZ) {
          plug(px - 0.03, py, z, c, -1);
          plug(tx + 0.04, ty, z, c, 1);
          const P = [],
            gap = Math.max(0.2, X0 - X1),
            sag = Math.min(0.42, 0.16 + gap * 0.22);
          for (let i = 0; i <= 170; i++) {
            const u = i / 170,
              e = Math.max(0, Math.min(1, (Math.min(u, 1 - u) - 0.07) * 9)),
              a = u * Math.PI * 2 * 12;
            P.push(
              new T.Vector3(
                X0 + (X1 - X0) * u + Math.cos(a) * 0.032 * e,
                py + (ty - py) * u - sag * Math.sin(Math.PI * u) + Math.sin(a) * 0.042 * e,
                z + Math.sin(a) * 0.028 * e,
              ),
            );
          }
          put(new T.TubeGeometry(new T.CatmullRomCurve3(P), 340, 0.011, 6), M(c, 0.5), 0, 0, 0, truck);
        }
      } else for (const [z, c] of HZ) plug(px - 0.03, py, z, c, -1);
      truck.rotation.y = ry0;
      root = rt0;
    }
    // راس لحاله أو مقطورة لحالها: نشيل الثاني ونوسّط الباقي
    shiftX = 0;
    soloW = 0;
    if (o.kind === 'none') {
      truck.remove(trailer);
      shiftX = -5.35;
      soloW = 12;
    } else if (!o.head) {
      for (const c of [...truck.children]) if (c !== trailer) truck.remove(c);
      shiftX = 2.1;
      soloW = 16;
    }
    for (const c of truck.children) c.position.x += shiftX;
    merge(engine);
    merge(truck);
    soloW === 12
      ? world.sh(0, 0, 6.4, 2.7, truck)
      : soloW
        ? world.sh(0, 0, 13.6, 2.7, truck)
        : world.sh(0.2, 0, 17.6, 2.7, truck);
    truck.children[truck.children.length - 1].userData.keep = 1;
  }
  function resize() {
    const w = boxEl.parentNode?.clientWidth || 1,
      h = boxEl.parentNode?.clientHeight || 1;
    if (boxEl._w !== w || boxEl._h !== h) {
      boxEl._w = w;
      boxEl._h = h;
      ren.setSize(w, h, false);
      cam.aspect = w / h;
      cam.fov = w / h < 1.4 ? 52 : 38;
      if (!camP && w / h < 1.4) yaw = -1.08;
      cam.updateProjectionMatrix();
      const k = Math.min(1, 900 / Math.max(w, h));
      refl.setSize(Math.round(w * k), Math.round(h * k));
    }
  }
  // وقت اللف المسافة ثابتة تكفي كل الزوايا، والكاميرا واقفة مكانها والشاحنة هي اللي تدور
  let lookAt = null,
    spinV = 0,
    orbit = 0,
    oC = {};
  function orbitD(a, tv, hf) {
    const k = [a.toFixed(3), tv.toFixed(4), soloW].join();
    if (oC.k === k) return oC;
    const L = soloW === 12 ? 3.1 : soloW ? 6.9 : 8.45;
    let D = 6,
      zm = 0;
    for (let y = 0; y <= Math.PI / 2 + 0.01; y += 0.07)
      for (const [x, z] of [
        [L, 1.35],
        [L, -1.35],
      ]) {
        const X = Math.abs(x * Math.cos(y) + z * Math.sin(y)),
          Z = Math.abs(-x * Math.sin(y) + z * Math.cos(y));
        zm = Math.max(zm, Z);
        D = Math.max(D, Z + X / Math.tan(hf * 0.93));
      }
    while (Math.atan(2.6 / (D - zm)) + Math.atan(EYE / (D - zm)) > 2 * Math.atan(tv) * 0.9 && D < 60)
      D += 0.2;
    const up = Math.atan(2.5 / (D - zm * 0.6)),
      dn = Math.atan(EYE / (D - zm * 0.6));
    return (oC = { k, D, y: EYE + Math.tan((up - dn) / 2 + 0.02) * D });
  }
  function frame(t) {
    raf = 0;
    if (!info || !boxEl.isConnected) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t;
    resize();
    // لو الجوال ثقيل عليه نخفف الدقة لحالها
    if (dirty > 0 && (drag || spin || pinch)) {
      slow = dt > 0.045 ? slow + 1 : Math.max(0, slow - 1);
      const pr = ren.getPixelRatio();
      if (slow > 12 && pr > 1) {
        slow = 0;
        ren.setPixelRatio(Math.max(1, pr * 0.75));
        boxEl._w = 0;
        resize();
      }
    }
    const a = boxEl._w / boxEl._h,
      s = info.sel,
      side = Math.cos(yaw) >= 0 ? 1 : -1,
      ry = (x, z) => [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)],
      ez = calm ? 1 : 1 - Math.exp(-dt * 5),
      tv = Math.tan((cam.fov * Math.PI) / 360),
      hf = Math.atan(tv * a);
    spinV += ((spin ? 0.36 : 0) - spinV) * (1 - Math.exp(-dt * 2.2));
    if (!spin && spinV < 0.004) spinV = 0;
    if (spin || drag) orbit = 1;
    if (spinV) yaw += dt * spinV;
    if (!spin && !drag && Math.abs(vel) > 0.0004 && !calm) {
      yaw += vel;
      vel *= 0.8;
    } else if (!drag) vel = 0;
    if (s) orbit = 0;
    const was = [camP ? camP.x + camP.y * 2 + camP.z : 0, tilt, focus.x, focus.y, focus.z];
    tilt += ((s === 'engine' ? 0.82 : 0) - tilt) * (calm ? 1 : 1 - Math.exp(-dt * 3.2));
    cab.rotation.z = -tilt;
    engine.visible = tilt > 0.02;
    truck.rotation.y = yaw;
    // تشغيل الأنوار ورجّة المحرك
    lit += (litT - lit) * (calm ? 1 : 1 - Math.exp(-dt * (litT ? 16 : 5)));
    if (Math.abs(litT - lit) < 0.004) lit = litT;
    else dirty = 3;
    for (const [m, a0, b0] of lamps) m.emissiveIntensity = a0 + (b0 - a0) * lit;
    const cy0 = Math.cos(yaw),
      sy0 = Math.sin(yaw);
    for (const f of flares) {
      const wx = f.position.x * cy0 + f.position.z * sy0,
        wz = -f.position.x * sy0 + f.position.z * cy0,
        vx0 = cam.position.x - wx,
        vz0 = cam.position.z - wz,
        c = Math.max(0, (cy0 * vx0 - sy0 * vz0) / Math.hypot(vx0, vz0));
      f.material.opacity = lit * Math.min(1, 0.1 + c * 1.1);
      f.scale.setScalar(0.5 + 2.6 * c * c);
    }
    if (pool) {
      pool.material.opacity = lit * 0.85;
      pool.visible = lit > 0.01;
    }
    const jt = calm ? 9 : (t - jolt) / 1000,
      jq = jt >= 0 && jt < 4.2 ? (jt < 1.05 ? 0.35 : Math.exp(-(jt - 1.05) * 1.15)) : 0;
    if (jolt && jt < 4.2) dirty = 3;
    cab.position.y = 1.15 + jq * 0.01 * Math.sin(jt * 52);
    cab.rotation.x = jq * 0.0065 * Math.sin(jt * (jt < 1.05 ? 54 : 31));
    let D, P, F;
    if (s) {
      const sp = SPOT[s],
        f = ry(sp[0] + shiftX, sp[2] * side * 0.5),
        y = Math.max(1.1, sp[1]);
      D = ((ZOOM[s] * 0.2493) / tv) * Math.max(1, 1.25 / a);
      P = [f[0], y + Math.sin(pitch + 0.06) * D, f[1] + D];
      F = [f[0], y, f[1]];
    } else if (orbit) {
      const o = orbitD(a, tv, hf);
      D = o.D;
      P = [0, Math.min(HT - 1, EYE + Math.max(0, Math.sin(pitch)) * D + Math.min(0, pitch) * 14), D];
      F = [0, o.y * (1 - Math.min(1, pitch * 1.6)) + 1.6 * Math.min(1, pitch * 1.6), 0];
    } else {
      const L = soloW === 12 ? 3.1 : soloW ? 6.9 : 8.45,
        Q = [
          [L, 1.35],
          [L, -1.35],
          [-L, 1.35],
          [-L, -1.35],
        ].map((p) => ry(...p)),
        zf = Math.max(...Q.map((q) => q[1])),
        an = () => {
          const A = Q.map((q) => Math.atan(q[0] / (D - q[1])));
          return [Math.min(...A), Math.max(...A)];
        },
        ok = () => {
          const [l, h] = an();
          return (
            h - l < hf * 1.84 &&
            Math.atan(2.6 / (D - zf)) + Math.atan(EYE / (D - zf)) < 2 * Math.atan(tv) * 0.92
          );
        };
      D = zf + 4;
      while (!ok() && D < 60) D += 0.2;
      const [l, h] = an(),
        up = Math.atan(2.5 / (D - zf)),
        dn = Math.atan(EYE / (D - zf)),
        cy = EYE + Math.max(0, Math.sin(pitch)) * D + Math.min(0, pitch) * 14;
      P = [0, Math.min(HT - 1, cy), D];
      F = [
        Math.tan((l + h) / 2) * D,
        (EYE + Math.tan((up - dn) / 2 + 0.02) * D) * (1 - Math.min(1, pitch * 1.6)) +
          1.6 * Math.min(1, pitch * 1.6),
        0,
      ];
    }
    if (lookAt?.w) {
      P = lookAt.w[0];
      F = lookAt.w[1];
    } else if (lookAt) {
      const [x, h, z, d, e] = lookAt,
        f = ry(x + shiftX, z);
      P = [f[0], h + d * Math.sin(e), f[1] + d * Math.cos(e)];
      F = [f[0], h, f[1]];
    }
    if (!camP) camP = new T.Vector3(...P);
    [
      ['x', 0],
      ['y', 1],
      ['z', 2],
    ].forEach(([k, i]) => {
      camP[k] += (P[i] - camP[k]) * ez;
      focus[k] += (F[i] - focus[k]) * ez;
    });
    dist = D;
    cam.position.copy(camP);
    cam.lookAt(focus);
    const ze = calm || pinch ? 1 : 1 - Math.exp(-dt * 11),
      zw = vz + vx + vy;
    vz += (tz - vz) * ze;
    vx += (tx - vx) * ze;
    vy += (ty - vy) * ze;
    if (Math.abs(tz - vz) < 0.002 && Math.abs(tx - vx) + Math.abs(ty - vy) < 0.0005) {
      vz = tz;
      vx = tx;
      vy = ty;
    }
    if (Math.abs(vz + vx + vy - zw) > 1e-5) dirty = 3;
    floorU.zm.value = vz;
    if (vz > 1)
      cam.setViewOffset(
        boxEl._w,
        boxEl._h,
        (vx - 0.5 / vz) * boxEl._w,
        (vy - 0.5 / vz) * boxEl._h,
        boxEl._w / vz,
        boxEl._h / vz,
      );
    else if (cam.view) cam.clearViewOffset();
    // الانعكاس: نرسم المشهد مقلوب في صورة، والأرضية تاخذها بنعومة
    truck.updateMatrixWorld(true);
    RU.tInv.value.copy(truck.matrixWorld).invert();
    ren.getDrawingBufferSize(floorU.rs.value);
    floor.visible = false;
    world.scale.y = -1;
    ren.shadowMap.autoUpdate = false;
    ren.setRenderTarget(refl);
    ren.clear();
    ren.render(scene, cam);
    ren.setRenderTarget(null);
    world.scale.y = 1;
    floor.visible = true;
    ren.shadowMap.autoUpdate = true;
    ren.render(scene, cam);
    const mv =
      Math.abs(camP.x + camP.y * 2 + camP.z - was[0]) +
      Math.abs(tilt - was[1]) +
      Math.abs(focus.x - was[2]) +
      Math.abs(focus.y - was[3]) +
      Math.abs(focus.z - was[4]);
    if (spin || spinV || drag || vel || mv > 0.002) dirty = 3;
    if (dirty-- > 0) raf = requestAnimationFrame(frame);
  }
  function show() {
    if (!info) return;
    const i = info,
      h = i.host;
    if (i.sel !== lastSel) {
      lastSel = i.sel;
      setZ(1);
    }
    h.querySelector('.load')?.remove();
    h.prepend(boxEl);
    const k = [i.kind, i.loaded, i.paint, i.tpaint, i.head].join();
    if (k !== sig) {
      if (sig) setZ(1);
      sig = k;
      orbit = 0;
      build(i);
    }
    skirts.forEach((m) => (m.visible = i.sel !== 'batt'));

    boxEl._w = 0;
    wake();
  }
  addEventListener('resize', () => {
    if (info && boxEl) {
      boxEl._w = 0;
      wake();
    }
  });
  return {
    lights(v) {
      litT = v ? 1 : 0;
      if (v) jolt = performance.now();
      else jolt = 0;
      if (T && cab) wake();
    },
    onspin(f) {
      onspin = f;
    },
    onpick(f) {
      pick = f;
    },
    spin() {
      setSpin(!spin);
      return spin;
    },
    spinning: () => spin,
    zoom(k) {
      if (!T) return;
      const z = Math.max(1, Math.min(4, tz * k));
      setZ(z < 1.1 ? 1 : z, vx, vy);
    },
    zoomed: () => tz > 1.04,
    reset() {
      if (T) {
        orbit = 0;
        setZ(1);
        wake();
      }
    },
    onzoom(f) {
      onz = f;
    },
    stop() {
      info = null;
      spin = false;
      spinV = 0;
      orbit = 0;
      lit = litT = 0;
      jolt = 0;
    },
    mount(i) {
      info = i;
      if (T) return show();
      load()
        .then(() => {
          if (!T) setup();
          show();
        })
        .catch(() => {
          const l = info?.host.querySelector('.load');
          if (l) l.textContent = 'تعذّر عرض الشاحنة ثلاثية الأبعاد على هذا الجهاز. كل القطع معروضة أدناه.';
        });
    },
    _at(k) {
      const p = SPOT[k],
        v = new T.Vector3(p[0] + shiftX, p[1], p[2] * (Math.cos(yaw) >= 0 ? 1 : -1))
          .applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
          .project(cam);
      return [((v.x + 1) / 2) * boxEl._w, ((1 - v.y) / 2) * boxEl._h];
    },
    _st() {
      return {
        vz,
        vx,
        vy,
        pitch,
        yaw,
        focus: focus.toArray(),
        spot: SPOT,
        shiftX,
        dist,
        cx: cam.position.x,
        fx: focus.x,
        orbit,
        sel: info?.sel,
      };
    },
    _dbg(y, p) {
      yaw = y;
      pitch = p;
      wake();
    },
    _sign() {
      const q = (x, y) => {
        const v = new T.Vector3(x, y, -14.7).project(cam);
        return [((v.x + 1) / 2) * boxEl._w, ((1 - v.y) / 2) * boxEl._h];
      };
      return [...q(-5.5, 9.9), ...q(5.1, 7.3)];
    },
    _cam(a, b) {
      lookAt = [0, 0, 0, 0, 0];
      lookAt.w = [a, b];
      wake();
    },
    _look(y, p) {
      yaw = y;
      pitch = 0;
      lookAt = [3.4, 1.9, 0, 5.2, p];
      wake();
    },
  };
})();
