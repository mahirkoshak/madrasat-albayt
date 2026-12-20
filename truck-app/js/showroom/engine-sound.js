/**
 * Engine and horn sound (window.Snd), from real recordings in truck-sound.js.
 */
window.Snd = (() => {
  let cx,
    out,
    wet,
    hb,
    B = null,
    M,
    wait,
    run = null,
    horn = null,
    want = 0;
  const bytes = (s) => {
    const b = atob(s),
      u = new Uint8Array(b.length);
    for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i);
    return u.buffer;
  };
  const dec = (c, s) =>
    new Promise((ok, no) => {
      const p = c.decodeAudioData(bytes(s), ok, no);
      p?.catch?.(no);
    });
  // نفك الملفات قبل ما يضغط، عشان الصوت يطلع مع الضغطة
  const load = () =>
    (wait ??= new Promise((ok, no) => {
      if (window.TRUCKSND) return ok();
      const s = document.createElement('script');
      s.src = 'truck-sound.js';
      s.onload = ok;
      s.onerror = no;
      document.head.append(s);
    })
      .then(async () => {
        M = window.TRUCKSND;
        const c = cx || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100),
          b = {};
        for (const k of ['e', 'q', 'h', 't']) b[k] = await dec(c, M[k]);
        B = b;
        for (const k in b) M[k] = '';
      })
      .catch(() => {
        wait = null;
        want = 0;
        window.Snd.onstop?.();
      }));
  function init(c) {
    cx = c || new (window.AudioContext || window.webkitAudioContext)();
    const cp = cx.createDynamicsCompressor();
    cp.threshold.value = -8;
    cp.ratio.value = 4;
    cp.connect(cx.destination);
    const lim = cx.createDynamicsCompressor();
    lim.threshold.value = -3;
    lim.knee.value = 2;
    lim.ratio.value = 14;
    lim.attack.value = 0.002;
    lim.connect(cx.destination);
    hb = cx.createGain();
    hb.gain.value = 0.8;
    hb.connect(lim);
    out = cx.createGain();
    out.gain.value = 0.8;
    out.connect(cp);
    const n = (cx.sampleRate * 1.5) | 0,
      ir = cx.createBuffer(2, n, cx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let l = 0;
      for (let i = 0; i < n; i++) {
        const t = i / cx.sampleRate;
        l += (Math.random() * 2 - 1 - l) * (0.55 - 0.28 * Math.min(1, t));
        d[i] = t < 0.012 ? 0 : l * Math.exp(-t * 4.2);
      }
    }
    const cv = cx.createConvolver();
    cv.buffer = ir;
    wet = cx.createGain();
    wet.gain.value = 0.22;
    wet.connect(cv);
    cv.connect(cp);
    const hw = cx.createGain();
    hw.gain.value = 0.3;
    hb.connect(hw);
    hw.connect(cv);
  }
  const wake = () => {
    try {
      if (!cx) init();
      if (cx.state !== 'running') cx.resume();
      load();
      return true;
    } catch {
      return false;
    }
  };
  function play(b, g0, L, H) {
    const s = cx.createBufferSource(),
      g = cx.createGain();
    s.buffer = b;
    if (L) {
      s.loop = true;
      s.loopStart = L[0];
      s.loopEnd = L[1];
    }
    g.gain.value = g0;
    s.connect(g);
    if (H) g.connect(hb);
    else {
      g.connect(out);
      g.connect(wet);
    }
    return { s, g };
  }
  const fade = (r, t, d) => {
    const p = r.g.gain,
      v = p.value;
    p.cancelScheduledValues(t);
    p.setValueAtTime(v, t);
    p.linearRampToValueAtTime(0, t + d);
    r.s.stop(t + d + 0.05);
  };
  // نكمّل من نفس مكان الموجة عشان ما ينسمع تركيب صوتين
  const posOf = (r, t, L) => {
    const p = Math.max(0, t - r.t);
    return p < L[1] ? p : L[0] + ((p - L[0]) % (L[1] - L[0]));
  };
  function match(a, pos, b, span) {
    const A = a.getChannelData(0),
      C = b.getChannelData(0),
      sr = a.sampleRate,
      n = Math.round(sr * 0.045),
      i0 = Math.min(A.length - n, Math.round(pos * sr));
    let best = 0,
      bs = -9;
    for (let o = 0; o < span * sr && o + n < C.length; o += 4) {
      let x = 0,
        e = 1e-6;
      for (let i = 0; i < n; i += 3) {
        const c = C[o + i];
        x += A[i0 + i] * c;
        e += c * c;
      }
      x /= Math.sqrt(e);
      if (x > bs) {
        bs = x;
        best = o;
      }
    }
    return best / sr;
  }
  function start() {
    if (run || want || !wake()) return false;
    const go = () => {
      const t = cx.currentTime + 0.03;
      run = play(B.e, 1, M.el);
      run.t = t;
      run.g.gain.setValueAtTime(1, t + 2.5);
      run.g.gain.linearRampToValueAtTime(0.72, t + 4.5);
      run.s.start(t);
    };
    if (B) go();
    else {
      want = 1;
      load().then(() => {
        if (want && B) {
          want = 0;
          window.Snd.onlate?.();
          go();
        }
      });
    }
    return true;
  }
  function stop(fast) {
    want = 0;
    if (!run) return;
    const r = run,
      t = cx.currentTime + 0.02;
    run = null;
    if (t - r.t < 1.2) fast = 1;
    if (fast) return fade(r, cx.currentTime, 0.12);
    const v = r.g.gain.value,
      p = r.g.gain,
      q = play(B.q, 0);
    p.cancelScheduledValues(0);
    p.setValueAtTime(v, t);
    p.linearRampToValueAtTime(0, t + 0.035);
    r.s.stop(t + 0.06);
    q.g.gain.setValueAtTime(0, t);
    q.g.gain.linearRampToValueAtTime(v, t + 0.035);
    q.s.start(t, match(B.e, posOf(r, t, M.el), B.q, 0.075));
  }
  function hornOn() {
    if (horn || !wake()) return;
    const h = (horn = {});
    const go = () => {
      Object.assign(h, play(B.h, 1, M.hl, 1));
      h.t = cx.currentTime;
      h.s.start(h.t);
    };
    if (B) go();
    else
      load().then(() => {
        if (horn === h && B) go();
      });
  }
  function hornOff() {
    if (!horn) return;
    const h = horn;
    horn = null;
    if (!h.s) return;
    const t = Math.max(cx.currentTime + 0.01, h.t + 0.22),
      p = h.g.gain,
      q = play(B.t, 0, 0, 1);
    p.setValueAtTime(1, t);
    p.linearRampToValueAtTime(0, t + 0.03);
    h.s.stop(t + 0.05);
    q.g.gain.setValueAtTime(0, t);
    q.g.gain.linearRampToValueAtTime(1, t + 0.03);
    q.s.start(t, match(B.h, posOf(h, t, M.hl), B.t, 0.05));
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop(1);
      hornOff();
      window.Snd.onstop?.();
    }
  });
  return {
    start,
    stop,
    hornOn,
    hornOff,
    wake,
    load,
    on: () => !!run || !!want,
    live: () => cx?.state === 'running',
    _init: init,
  };
})();
