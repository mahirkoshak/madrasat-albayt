/**
 * The app on the phone's home screen: its icon, working without internet, and the one-time offer to add it.
 * Only on its own web address. Inside Claude the page is shown in a frame, where none of this applies.
 */
import { $ } from '../lib/dom.js';
import { iconSvg } from '../lib/phone.js';
import { state } from '../state/store.js';

const HIDDEN_KEY = 'truck-install-hidden';
const OFFER_DELAY = 4000;

const TEXT = {
  ar: {
    title: 'أضفه إلى شاشة جوالك',
    note: 'يفتح بضغطة، بلا متصفح، ويعمل عند ضعف الشبكة.',
    add: 'إضافة',
    later: 'لاحقًا',
    ios: ['اضغط زر المشاركة أسفل سفاري', 'اختر «إضافة إلى الشاشة الرئيسية»', 'اضغط «إضافة»'],
    other: ['افتح قائمة المتصفح ⋮', 'اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق»', 'اضغط «تثبيت»'],
  },
  en: {
    title: 'Add it to your home screen',
    note: 'Opens with one tap and works on a weak network.',
    add: 'Add',
    later: 'Later',
    ios: ['Tap the Share button in Safari', 'Choose “Add to Home Screen”', 'Tap “Add”'],
    other: ['Open the browser menu ⋮', 'Choose “Add to Home screen” or “Install app”', 'Tap “Install”'],
  },
  ur: {
    title: 'اسے اپنی ہوم اسکرین پر لگائیں',
    note: 'ایک ٹچ سے کھلے گا اور کمزور نیٹ ورک پر بھی چلے گا۔',
    add: 'لگائیں',
    later: 'بعد میں',
    ios: ['Safari میں Share کا بٹن دبائیں', '“Add to Home Screen” چنیں', '“Add” دبائیں'],
    other: ['براؤزر کا مینو ⋮ کھولیں', '“Add to Home screen” یا “Install app” چنیں', '“Install” دبائیں'],
  },
  hi: {
    title: 'इसे होम स्क्रीन पर जोड़ें',
    note: 'एक टैप से खुलेगा और कमज़ोर नेटवर्क पर भी चलेगा।',
    add: 'जोड़ें',
    later: 'बाद में',
    ios: ['Safari में Share बटन दबाएँ', '“Add to Home Screen” चुनें', '“Add” दबाएँ'],
    other: ['ब्राउज़र मेनू ⋮ खोलें', '“Add to Home screen” या “Install app” चुनें', '“Install” दबाएँ'],
  },
};

const ownAddress = () => window.top === window && !window.claude && /^https?:$/.test(location.protocol);
const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isInstalled = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;

let browserPrompt = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  browserPrompt = e;
});
addEventListener('appinstalled', () => ($('#install').innerHTML = ''));

/** Add the manifest of the page that is open, so that the driver's icon opens the driver's page. */
function linkManifest(page) {
  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = `manifest-${page || (state.demo ? 'demo' : 'office')}.json`;
  document.head.append(link);
}

/** Keep a copy of what this visit loaded, so that the next one works without internet. */
async function keepCopy() {
  await navigator.serviceWorker.register('sw.js');
  const loaded = performance
    .getEntriesByType('resource')
    .map((x) => x.name.split('#')[0])
    .filter((x) => x.startsWith(location.origin));
  const cache = await caches.open('truck-ledger-1');
  await Promise.allSettled([location.pathname, ...new Set(loaded)].map((x) => cache.add(x)));
}

function wasHidden() {
  try {
    return !!localStorage.getItem(HIDDEN_KEY);
  } catch {
    return true; // without storage it would come back on every visit
  }
}

function offer(text, ltr) {
  $('#install').innerHTML = /* HTML */ `<div
    role="dialog"
    aria-label="${text.title}"
    dir="${ltr ? 'ltr' : 'rtl'}"
  >
    <img src="img/icons/192.png?v=2" alt="" width="52" height="52" />
    <div>
      <b>${text.title}</b>
      <p>${text.note}</p>
    </div>
    <div class="row">
      <button class="go" data-act="install">${text.add}</button
      ><button data-act="noinstall">${text.later}</button>
    </div>
  </div>`;
}

/** Called once when the app starts. `page` is driver, customer, or empty for the office. */
export function setUpInstall(page) {
  if (!ownAddress()) return;
  linkManifest(page);
  if ('serviceWorker' in navigator && window.isSecureContext)
    addEventListener('load', () => keepCopy().catch(() => {}), { once: true });
  if (isInstalled() || wasHidden() || !matchMedia('(pointer: coarse)').matches) return;
  setTimeout(() => {
    const lang = page === 'driver' ? state.lang : 'ar';
    offer(TEXT[lang] || TEXT.ar, ['en', 'hi'].includes(lang));
  }, OFFER_DELAY);
}

export function hideInstallOffer() {
  $('#install').innerHTML = '';
  try {
    localStorage.setItem(HIDDEN_KEY, '1');
  } catch {
    // it only shows again next time
  }
}

/** Ask the browser to install, or show the steps when it cannot be asked. */
export async function install(page) {
  if (browserPrompt) {
    const prompt = browserPrompt;
    browserPrompt = null;
    prompt.prompt();
    if ((await prompt.userChoice).outcome === 'accepted') hideInstallOffer();
    return;
  }
  const lang = page === 'driver' ? state.lang : 'ar',
    text = TEXT[lang] || TEXT.ar,
    steps = isIos() ? text.ios : text.other,
    own = isIos() && !page && !state.demo && state.trucks.length,
    d = document.createElement('dialog');
  d.className = 'howto';
  d.dir = ['en', 'hi'].includes(lang) ? 'ltr' : 'rtl';
  d.innerHTML = /* HTML */ `<h2>${text.title}</h2>
    <ol>
      ${steps.map((x, i) => `<li>${x}${isIos() && !i ? iconSvg('share') : ''}</li>`).join('')}
    </ol>
    ${own ? '<p class="soft">ما سجّلته في المتصفح لا ينتقل إلى الأيقونة. احفظ نسخة احتياطية من أسفل الصفحة، ثم استعدها بعد فتح الأيقونة.</p>' : ''}
    <button class="go" data-act="closedialog">
      ${{ en: 'OK', ur: 'ٹھیک ہے', hi: 'ठीक है' }[lang] || 'فهمت'}
    </button>`;
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  hideInstallOffer();
}
