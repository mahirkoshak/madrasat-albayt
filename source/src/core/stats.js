/* ============================================================
   Visit counter (GoatCounter: free, no cookies, no personal data)
   ------------------------------------------------------------
   Counts which pages are opened (home, a unit, a game, the atlas…) and how many different devices visit,
   so the owner can see whether people use the site. Never sent: children's names, avatars, answers,
   stars, the family code or anything typed. Runs only on the published site (not on file:// or offline),
   and not on a device where a parent turned it off in صفحة الأب → الإعدادات.
   Dashboard: https://madrasat-albayt.goatcounter.com  (the site code below must match the GoatCounter account)
   ============================================================ */
(function () {
  const SITE = 'madrasat-albayt', OFF = 'madrasat-nocount';
  const online = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1\])/.test(location.hostname);
  const off = () => { try { return localStorage.getItem(OFF) === '1'; } catch (e) { return false; } };
  HS.stats = {
    on: () => online && !off(),
    setOff(v) { try { v ? localStorage.setItem(OFF, '1') : localStorage.removeItem(OFF); } catch (e) {} },
    isOff: off,
    online,
    last: null
  };
  if (!online) return;

  /** a route without anything private: the family code in #join-… is dropped, long ids trimmed */
  const clean = h => {
    h = (h || '').replace(/^#/, '');
    if (!h) return '/home';
    if (/^join/.test(h)) return '/join';
    return '/' + h.replace(/[^a-z0-9-]/gi, '').slice(0, 80);
  };
  /* sent straight to the GoatCounter endpoint (its documented pixel API), without loading its count.js from gc.zgo.at:
     one less outside script, and nothing for tracker blockers that list gc.zgo.at to stop */
  const END = 'https://' + SITE + '.goatcounter.com/count';
  function send(o) {
    if (!HS.stats.on()) return;
    const q = { p: o.path, t: o.title || '', e: o.event ? 'true' : '', s: [screen.width, screen.height, devicePixelRatio || 1].join(','),
      r: o.event ? '' : (document.referrer || ''), rnd: Math.random().toString(36).slice(2, 7) };
    const url = END + '?' + Object.keys(q).filter(k => q[k] !== '').map(k => k + '=' + encodeURIComponent(q[k])).join('&');
    // fetch (not sendBeacon) so a blocker shows up as an error: the result is kept for the switch in صفحة الأب
    const note = st => { HS.stats.last = { st, t: Date.now() }; };
    if (window.fetch) fetch(url, { mode: 'no-cors', keepalive: true, credentials: 'omit' }).then(() => note('ok'), () => note('blocked'));
    else { new Image().src = url; note('ok'); }
  }
  let last = '';
  function page() {
    const p = clean(location.hash); if (p === last) return; last = p;
    send({ path: p, title: p.split('-').slice(0, 2).join(' ') });
  }
  /** one event per device per day: how many children use it (a number only) */
  function daily() {
    const k = 'madrasat-count-day', d = new Date().toISOString().slice(0, 10);
    try { if (localStorage.getItem(k) === d) return; localStorage.setItem(k, d); } catch (e) { return; }
    const n = (HS.profiles() || []).length;
    send({ path: 'kids-' + Math.min(n, 5) + (n > 5 ? '+' : ''), title: 'أطفال على الجهاز', event: true });
  }
  const start = () => setTimeout(() => { page(); daily(); }, 300);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('hashchange', () => setTimeout(page, 0));
})();
