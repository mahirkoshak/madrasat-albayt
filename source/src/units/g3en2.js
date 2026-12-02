/* ============================================================
   UNIT CONTENT: Grade 3 English, We Can! 3, Part 1 — units 4–6 (Student's Book pages 26–49)
   Unit 4 Chores (verb + s/es), Unit 5 Yesterday and Today (telling the time, past tense),
   Unit 6 Jobs (what does he do? where does he work?). English is tappable and read in English.
   ============================================================ */
UNITS.g3en2 = (() => {
  const E = t => `<b class="u-en" dir="ltr">${t}</b>`;
  return {
    id: 'g3en2',
    title: 'We Can! 3 — Units 4–6',
    subtitle: 'الإنجليزي – الصف الثالث – الجزء الأول: أعمال المنزل، الوقت، المهن',
    em: '🧹',

    lessons: [
      {
        id: 'l1', em: '🧹', title: 'الوحدة ٤: أعمال المنزل', short: 'أعمال المنزل',
        idea: `نسأل: ${E('What chores do you do?')} ونجيب: ${E('I feed the fish.')} — اضغط الجملة لتسمعها.`,
        blocks: [
          { t: 'tiles', items: [
            { em: '🐠', b: E('feed the fish'), p: 'أطعم السمك', tone: 'sky' },
            { em: '🍽️', b: E('set the table'), p: 'أجهّز المائدة', tone: 'sun' },
            { em: '🧽', b: E('wash the dishes'), p: 'أغسل الصحون', tone: 'violet' },
            { em: '🧹', b: E('vacuum the floor'), p: 'أكنس الأرض بالمكنسة', tone: 'berry' },
            { em: '🗑️', b: E('take out the trash'), p: 'أُخرج القمامة', tone: 'sky' },
            { em: '👕', b: E('fold the laundry'), p: 'أطوي الغسيل', tone: 'sun' } ] },
          { t: 'text', h: 'كم مرة؟', html: `${E('always')} دائمًا · ${E('sometimes')} أحيانًا · ${E('never')} أبدًا` }
        ],
        remember: ['أساعد أهلي في البيت']
      },
      {
        id: 'l2', em: '➕', title: 'نضيف s أو es للفعل', short: 'He feeds · She washes',
        idea: `مع ${E('he / she')} نضيف ${E('s')} للفعل: ${E('He feeds the fish.')} وإذا انتهى الفعل بـ sh أو ch نضيف ${E('es')}: ${E('She washes the dishes.')}`,
        blocks: [
          { t: 'tiles', items: [
            { em: '🔤', b: E('feed → feeds'), p: '', tone: 'sky' },
            { em: '🔤', b: E('set → sets'), p: '', tone: 'sun' },
            { em: '🔤', b: E('wash → washes'), p: '', tone: 'violet' },
            { em: '🔤', b: E('go → goes'), p: '', tone: 'berry' } ] }
        ],
        remember: ['he/she + فعل + s', 'sh, ch, o → es']
      },
      {
        id: 'l3', em: '🕘', title: 'الوحدة ٥: الساعة', short: 'نقرأ الساعة',
        idea: `نسأل عن الوقت: ${E('What time is it?')} ${E('It’s nine thirty.')} ونقول: ${E('half past')} للنصف، و${E('a quarter past')} للربع بعد، و${E('a quarter to')} للربع قبل.`,
        blocks: [
          { t: 'tiles', items: [
            { em: '🕖', b: E('seven o’clock'), p: '٧:٠٠', tone: 'sky' },
            { em: '🕤', b: E('nine thirty'), p: '٩:٣٠', tone: 'sun' },
            { em: '🕒', b: E('a quarter past three'), p: '٣:١٥', tone: 'violet' },
            { em: '🕣', b: E('a quarter to nine'), p: '٨:٤٥', tone: 'berry' } ] }
        ],
        remember: ['o’clock للساعة الكاملة']
      },
      {
        id: 'l4', em: '⏪', title: 'أمس: الفعل الماضي', short: 'ماذا فعلت أمس؟',
        idea: `للحديث عن الأمس نستعمل الماضي: ${E('I usually go to bed at nine.')} ${E('Yesterday, I went to bed at ten.')}`,
        blocks: [
          { t: 'tiles', items: [
            { em: '🌅', b: E('get up → got up'), p: '', tone: 'sky' },
            { em: '🍱', b: E('eat lunch → ate lunch'), p: '', tone: 'sun' },
            { em: '🏠', b: E('come home → came home'), p: '', tone: 'violet' },
            { em: '🛏️', b: E('go to bed → went to bed'), p: '', tone: 'berry' },
            { em: '🛁', b: E('take a bath → took a bath'), p: '', tone: 'sky' },
            { em: '📚', b: E('do my homework → did my homework'), p: '', tone: 'sun' } ] }
        ],
        remember: [`${E('usually')} = عادةً (الحاضر)`, `${E('yesterday')} = أمس (الماضي)`]
      },
      {
        id: 'l5', em: '👩‍🚀', title: 'الوحدة ٦: المهن', short: 'المهن',
        idea: `نسأل: ${E('What does he do?')} ${E('He’s a pilot.')} ${E('Where does he work?')}`,
        blocks: [
          { t: 'tiles', items: [
            { em: '👨‍✈️', b: E('pilot'), p: 'طيّار', tone: 'sky' },
            { em: '👩‍⚕️', b: E('nurse'), p: 'ممرّضة', tone: 'sun' },
            { em: '👨‍🚒', b: E('firefighter'), p: 'رجل إطفاء', tone: 'berry' },
            { em: '🧑‍🚀', b: E('astronaut'), p: 'رائد فضاء', tone: 'violet' },
            { em: '👷', b: E('engineer'), p: 'مهندس', tone: 'sky' },
            { em: '🧑‍🍳', b: E('cook'), p: 'طبّاخ', tone: 'sun' } ] },
          { t: 'text', h: 'ماذا يعملون؟', html: `${E('A doctor helps sick people.')} ${E('A pilot flies planes.')} ${E('Firefighters put out fires.')}` }
        ],
        remember: [`${E('When I grow up, I want to be…')} = عندما أكبر أريد أن أكون…`]
      }
    ],

    glossary: [
      { l: 'l1', em: '🧹', term: 'chores', def: `${E('chores')}: أعمال المنزل.`, short: 'أعمال المنزل' },
      { l: 'l1', em: '🔁', term: 'sometimes', def: `${E('sometimes')}: أحيانًا.`, short: 'أحيانًا' },
      { l: 'l3', em: '🕧', term: 'half past', def: `${E('half past')}: والنصف.`, short: 'والنصف' },
      { l: 'l4', em: '⏪', term: 'yesterday', def: `${E('yesterday')}: أمس.`, short: 'أمس' },
      { l: 'l5', em: '👨‍✈️', term: 'pilot', def: `${E('pilot')}: طيّار.`, short: 'طيّار' },
      { l: 'l5', em: '👨‍🚒', term: 'firefighter', def: `${E('firefighter')}: رجل إطفاء.`, short: 'رجل إطفاء' }
    ],

    questions: [
      { id: 'f1', l: 'l1', t: 'match', q: 'صِل العمل بمعناه:', pairs: [['feed the fish', 'أطعم السمك'], ['set the table', 'أجهّز المائدة'], ['wash the dishes', 'أغسل الصحون'], ['take out the trash', 'أُخرج القمامة']] },
      { id: 'f2', l: 'l1', t: 'mcq', q: 'ما معنى never؟', o: ['أبدًا', 'دائمًا', 'أحيانًا', 'غدًا'], a: 0, ex: 'never = أبدًا.',
        mis: { 1: 'دائمًا = always.', 2: 'أحيانًا = sometimes.', 3: 'غدًا = tomorrow.' } },
      { id: 'f3', l: 'l2', t: 'mcq', q: `أكمل: ${E('She ___ the dishes.')}`, o: ['washes', 'wash', 'washs', 'washing'], a: 0, ex: 'she + wash + es.',
        mis: { 1: 'مع she نضيف es.', 2: 'wash تنتهي بـ sh فنضيف es.', 3: 'ليست هنا.' } },
      { id: 'f4', l: 'l2', t: 'mcq', q: `أكمل: ${E('He ___ the fish.')}`, o: ['feeds', 'feed', 'feedes', 'feeding'], a: 0, ex: 'he + feed + s.',
        mis: { 1: 'مع he نضيف s.', 2: 'نضيف s فقط.', 3: 'ليست هنا.' } },
      { id: 'f5', l: 'l2', t: 'mcq', q: `أكمل: ${E('I ___ the table.')}`, o: ['set', 'sets', 'setes', 'setting'], a: 0, ex: 'مع I لا نضيف s.',
        mis: { 1: 'لا نضيف s مع I.', 2: 'ليست صحيحة.', 3: 'ليست هنا.' } },
      { id: 'f6', l: 'l3', t: 'mcq', q: 'كيف نقول ٩:٣٠ بالإنجليزي؟', o: ['nine thirty', 'nine o’clock', 'three nine', 'a quarter to nine'], a: 0, ex: 'nine thirty أو half past nine.',
        mis: { 1: 'هذه ٩:٠٠.', 2: 'ليست صحيحة.', 3: 'هذه ٨:٤٥.' } },
      { id: 'f7', l: 'l3', t: 'mcq', q: 'a quarter past seven = ?', o: ['٧:١٥', '٦:٤٥', '٧:٣٠', '٧:٠٠'], a: 0, ex: 'quarter past = ربع بعد.',
        mis: { 1: 'هذه a quarter to seven.', 2: 'هذه half past seven.', 3: 'هذه seven o’clock.' } },
      { id: 'f8', l: 'l4', t: 'mcq', q: 'ما ماضي go؟', o: ['went', 'goed', 'goes', 'gone to'], a: 0, ex: 'go → went.',
        mis: { 1: 'فعل شاذ: لا نضيف ed.', 2: 'هذا مضارع مع he/she.', 3: 'ليست الماضي البسيط.' } },
      { id: 'f9', l: 'l4', t: 'match', q: 'صِل الفعل بماضيه:', pairs: [['get up', 'got up'], ['eat', 'ate'], ['come', 'came'], ['take', 'took']] },
      { id: 'f10', l: 'l4', t: 'mcq', q: `أكمل: ${E('Yesterday, I ___ my homework.')}`, o: ['did', 'do', 'does', 'doing'], a: 0, ex: 'yesterday → الماضي: did.',
        mis: { 1: 'نحتاج الماضي.', 2: 'نحتاج الماضي.', 3: 'نحتاج الماضي.' } },
      { id: 'f11', l: 'l5', t: 'mcq', q: `${E('What does a pilot do?')}`, o: ['He flies planes', 'He puts out fires', 'He helps sick people', 'He cooks food'], a: 0, ex: 'الطيّار يقود الطائرات.',
        mis: { 1: 'هذا رجل الإطفاء.', 2: 'هذا الطبيب أو الممرض.', 3: 'هذا الطبّاخ.' } },
      { id: 'f12', l: 'l5', t: 'match', q: 'صِل المهنة بمعناها:', pairs: [['nurse', 'ممرّضة'], ['engineer', 'مهندس'], ['astronaut', 'رائد فضاء'], ['firefighter', 'رجل إطفاء']] },
      { id: 'f13', l: 'l5', t: 'mcq', q: `أكمل: ${E('When I grow up, I want to ___ a doctor.')}`, o: ['be', 'is', 'am', 'are'], a: 0, ex: 'want to be.',
        mis: { 1: 'بعد to نستعمل be.', 2: 'بعد to نستعمل be.', 3: 'بعد to نستعمل be.' } }
    ],

    games: {
      sort: [
        { id: 'g1', l: 'l4', em: '⏪', title: 'Today or yesterday?', ask: 'هل الفعل في الحاضر أم الماضي؟',
          bins: [['الحاضر', 'var(--t-blue)'], ['الماضي', 'var(--t-orange)']],
          items: [['🔤', 'get up', 0], ['🔤', 'eat lunch', 0], ['🔤', 'go to bed', 0], ['🔤', 'got up', 1], ['🔤', 'ate lunch', 1], ['🔤', 'went to bed', 1]],
          why: ['ما نفعله عادةً.', 'ما فعلناه أمس.'] },
        { id: 'g2', l: 'l2', em: '➕', title: 's or es?', ask: 'مع he/she: ماذا نضيف؟',
          bins: [['s', 'var(--t-purple)'], ['es', 'var(--t-orange)']],
          items: [['🔤', 'feed', 0], ['🔤', 'set', 0], ['🔤', 'clean', 0], ['🔤', 'wash', 1], ['🔤', 'go', 1], ['🔤', 'watch', 1]],
          why: ['نضيف s.', 'ينتهي بـ sh أو ch أو o.'] }
      ]
    },

    parentTips: [
      'وزّعوا أعمال البيت وسمّوها بالإنجليزي: «Today you set the table».',
      'اسأله على العشاء: «What time did you get up?».'
    ]
  };
})();
