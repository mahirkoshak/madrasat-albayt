/** Bin Yacoub website: language, fleet picker and the quote request that opens in WhatsApp. */
(() => {
  const WHATSAPP = '966558831538';
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  /** Each cargo: [Arabic, English] pairs. `id` is also the picture name img/s-<id>.webp. */
  const CARGO = [
    {
      id: 'flat',
      tab: ['حاويات وبضائع', 'Containers and goods'],
      name: ['سطحة', 'Flatbed'],
      desc: ['مقطورة مفتوحة تُحمَّل من الجانبين ومن الأعلى.', 'An open trailer that loads from both sides and from above.'],
      suits: ['الحاويات والبضائع المغلفة والحديد والأنابيب', 'Containers, palletised goods, steel and pipes'],
      need: ['الوزن وعدد القطع', 'Weight and number of pieces'],
      quote: ['اطلب سعر سطحة', 'Quote a flatbed'],
    },
    {
      id: 'reefer',
      tab: ['مواد مبردة', 'Chilled goods'],
      name: ['مقطورة ثلاجة', 'Refrigerated trailer'],
      desc: [
        'صندوق معزول بوحدة تبريد يحافظ على الحرارة طوال الطريق.',
        'An insulated box with a cooling unit that holds its temperature all the way.',
      ],
      suits: ['الأغذية والمنتجات الحساسة للحرارة', 'Food and other temperature-sensitive products'],
      need: ['الوزن ودرجة الحرارة المطلوبة', 'Weight and the temperature you need'],
      quote: ['اطلب سعر ثلاجة', 'Quote a reefer'],
    },
    {
      id: 'tank',
      tab: ['مواد بترولية', 'Petroleum'],
      name: ['تانك', 'Tanker'],
      desc: [
        'صهريج مخصص للسوائل البترولية، بعناية في التحميل والتفريغ.',
        'A dedicated tank for petroleum liquids, loaded and unloaded with care.',
      ],
      suits: ['محطات البنزين والمصانع ومواقع المشاريع', 'Fuel stations, factories and project sites'],
      need: ['نوع المادة والكمية باللتر', 'Product and quantity in litres'],
      quote: ['اطلب سعر تانك', 'Quote a tanker'],
    },
    {
      id: 'tipper',
      tab: ['مواد بناء', 'Building materials'],
      name: ['قلاب', 'Tipper'],
      desc: ['صندوق يُفرغ حمولته في الموقع مباشرة.', 'A body that tips its load straight onto the site.'],
      suits: ['الرمل والبحص والمواد الخام', 'Sand, gravel and raw materials'],
      need: ['نوع المادة والكمية بالطن', 'Material and quantity in tonnes'],
      quote: ['اطلب سعر قلاب', 'Quote a tipper'],
    },
    {
      id: 'cars',
      tab: ['سيارات', 'Vehicles'],
      name: ['ناقلة سيارات', 'Car carrier'],
      desc: ['طابقان لنقل عدة سيارات في رحلة واحدة.', 'Two decks that move several cars in one trip.'],
      suits: ['المعارض والشركات والأفراد', 'Dealers, companies and individuals'],
      need: ['عدد السيارات ونوعها', 'Number and type of cars'],
      quote: ['اطلب نقل سيارة', 'Quote car transport'],
    },
  ];
  const CITIES = [
    ['الرياض', 'Riyadh'],
    ['جدة', 'Jeddah'],
    ['مكة المكرمة', 'Makkah'],
    ['المدينة المنورة', 'Madinah'],
    ['الدمام', 'Dammam'],
    ['الجبيل', 'Jubail'],
    ['الأحساء', 'Al Ahsa'],
    ['الطائف', 'Taif'],
    ['ينبع', 'Yanbu'],
    ['بريدة', 'Buraydah'],
    ['حائل', 'Hail'],
    ['تبوك', 'Tabuk'],
    ['أبها', 'Abha'],
    ['جازان', 'Jazan'],
    ['نجران', 'Najran'],
    ['عرعر', 'Arar'],
    ['حفر الباطن', 'Hafar Al Batin'],
    ['دبي', 'Dubai'],
    ['أبوظبي', 'Abu Dhabi'],
    ['الكويت', 'Kuwait City'],
    ['الدوحة', 'Doha'],
    ['المنامة', 'Manama'],
    ['مسقط', 'Muscat'],
  ];

  let lang = 0; // 0 Arabic, 1 English
  let now = 0;

  /* ---------- fleet ---------- */
  const tabs = $('#cargo');
  tabs.innerHTML = CARGO.map((c, i) => `<button type="button" role="tab" id="t${i}" aria-controls="panel"></button>`).join('');
  $('#f-cargo').innerHTML = CARGO.map((c, i) => `<option value="${i}"></option>`).join('');
  const buttons = [...tabs.children];

  function pick(i, moved) {
    now = i;
    const c = CARGO[i];
    const img = $('#truck');
    buttons.forEach((b, k) => {
      b.setAttribute('aria-selected', k === i);
      b.tabIndex = k === i ? 0 : -1;
    });
    $('#panel').setAttribute('aria-labelledby', 't' + i);
    if (moved) {
      const next = new Image();
      next.onload = () => {
        if (now !== i) return;
        img.src = next.src;
        img.classList.remove('in');
        void img.offsetWidth;
        img.classList.add('in');
      };
      next.src = `img/s-${c.id}.webp`;
      const b = buttons[i];
      tabs.scrollBy({ left: b.getBoundingClientRect().left + b.offsetWidth / 2 - innerWidth / 2, behavior: 'smooth' });
    }
    img.alt = c.name[lang];
    $('#tname').textContent = c.name[lang];
    $('#tdesc').textContent = c.desc[lang];
    $('#tfor').textContent = c.suits[lang];
    $('#tneed').textContent = c.need[lang];
    $('#tquote').textContent = c.quote[lang];
    $('#f-cargo').value = i;
    $('#l-size').textContent = c.need[lang];
    link();
  }
  tabs.addEventListener('click', (e) => {
    const i = buttons.indexOf(e.target.closest('button'));
    if (i >= 0) pick(i, true);
  });
  tabs.addEventListener('keydown', (e) => {
    const forward = lang ? 'ArrowRight' : 'ArrowLeft';
    if (!/^Arrow(Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const i = (now + (e.key === forward ? 1 : CARGO.length - 1)) % CARGO.length;
    pick(i, true);
    buttons[i].focus({ preventScroll: true });
  });
  $('#f-cargo').addEventListener('change', (e) => pick(+e.target.value, true));

  /* ---------- quote ---------- */
  const form = $('#form');
  const send = $('#send');
  function message() {
    const v = (n) => form.elements[n].value.trim();
    const often = form.elements.often.selectedOptions[0].textContent;
    const c = CARGO[now];
    const lines = lang
      ? [
          'Hello, I would like a quote.',
          ['Cargo', `${c.tab[1]} (${c.name[1]})`],
          ['From', v('from')],
          ['To', v('to')],
          [c.need[1], v('size')],
          ['Loading date', v('date')],
          ['How often', often],
          ['Name', v('name')],
          ['Notes', v('note')],
        ]
      : [
          'السلام عليكم، أرغب في عرض سعر.',
          ['الحمولة', `${c.tab[0]} (${c.name[0]})`],
          ['من', v('from')],
          ['إلى', v('to')],
          [c.need[0], v('size')],
          ['تاريخ التحميل', v('date')],
          ['التكرار', often],
          ['الاسم', v('name')],
          ['ملاحظات', v('note')],
        ];
    return lines
      .filter((l) => typeof l === 'string' || l[1])
      .map((l) => (typeof l === 'string' ? l : l.join(': ')))
      .join('\n');
  }
  function link() {
    send.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message())}`;
  }
  function check(name) {
    const el = form.elements[name];
    const bad = !el.value.trim();
    el.setAttribute('aria-invalid', bad);
    $('#e-' + name).hidden = !bad;
    return !bad;
  }
  form.addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid') === 'true') check(e.target.name);
    link();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  send.addEventListener('click', (e) => {
    link();
    const wrong = ['from', 'to'].filter((n) => !check(n));
    if (!wrong.length) return;
    e.preventDefault();
    form.elements[wrong[0]].focus();
  });

  /* ---------- language ---------- */
  const ATTR = { enAlt: 'alt', enLabel: 'aria-label' };
  const texts = $$('[data-en]').map((el) => [el, el.textContent, el.dataset.en]);
  const attrs = Object.entries(ATTR).flatMap(([key, name]) =>
    $$(`[data-${key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}]`).map((el) => [
      el,
      name,
      el.getAttribute(name),
      el.dataset[key],
    ]),
  );
  function speak(l) {
    lang = l;
    document.documentElement.lang = l ? 'en' : 'ar';
    document.documentElement.dir = l ? 'ltr' : 'rtl';
    document.title = l ? 'Bin Yacoub Transport' : 'بن يعقوب للنقليات';
    for (const [el, ar, en] of texts) el.textContent = l ? en : ar;
    for (const [el, name, ar, en] of attrs) el.setAttribute(name, l ? en : ar);
    $('#lang').textContent = l ? 'العربية' : 'English';
    $('#lang').lang = l ? 'ar' : 'en';
    buttons.forEach((b, i) => (b.textContent = CARGO[i].tab[l]));
    [...$('#f-cargo').options].forEach((o, i) => (o.textContent = `${CARGO[i].tab[l]} (${CARGO[i].name[l]})`));
    $('#cities').innerHTML = CITIES.map((c) => `<option value="${c[l]}">`).join('');
    pick(now);
  }
  $('#lang').addEventListener('click', () => {
    speak(lang ? 0 : 1);
    try {
      localStorage.setItem('by-lang', lang);
    } catch {}
    // A copied link opens in the language it was read in
    const url = new URL(location.href);
    url.searchParams.set('lang', lang ? 'en' : 'ar');
    history.replaceState(null, '', url);
  });
  let start = new URLSearchParams(location.search).get('lang');
  if (!start)
    try {
      start = localStorage.getItem('by-lang') === '1' ? 'en' : 'ar';
    } catch {}
  speak(start === 'en' ? 1 : 0);

  /* ---------- menu, dialogs, dates ---------- */
  const nav = $('#nav');
  const burger = $('#burger');
  const menu = (open) => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
  };
  burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => e.target.closest('a') && menu(false));
  addEventListener('click', (e) => e.target.closest('#nav, #burger') || menu(false));
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !nav.classList.contains('open')) return;
    menu(false);
    burger.focus();
  });
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => $('#' + b.dataset.open).showModal()));
  const today = new Date();
  $('#f-date').min = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
})();
