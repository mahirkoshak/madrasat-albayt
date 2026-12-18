/* ============================================================
   UNIT CONTENT: Grade 3 English, We Can! 3, Part 1 — units 1–3 (Student's Book pages 2–25)
   Unit 1 It's Nice to Meet You! (introductions, my/his/her, Whose…? mine/yours…), Unit 2 Sea Animals
   (adjectives, comparatives and superlatives), Unit 3 Sports and Activities (Do/Does…? more/most).
   English is written with E(): shown left to right, and tapping it reads it in English.
   ============================================================ */
UNITS.g3en1 = (() => {
  const E = t => `<b class="u-en" dir="ltr">${t}</b>`;
  return {
    id: 'g3en1',
    title: 'We Can! 3 — Units 1–3',
    subtitle: 'الإنجليزي – الصف الثالث – الجزء الأول: التعارف، حيوانات البحر، الرياضات',
    em: '🔤',

    lessons: [
      {
        id: 'l1', em: '👋', title: 'الوحدة ١: التعارف', short: 'نعرّف بأنفسنا',
        idea: `نعرّف بأنفسنا: ${E('Hi. I’m Jack.')} ${E('What’s your name?')} ${E('My name’s Hashim.')} — اضغط أي جملة إنجليزية لتسمعها.`,
        blocks: [
          { t: 'tiles', h: 'أسئلة التعارف', items: [
            { em: '🙂', b: E('What’s your name?'), p: E('My name’s Hashim.'), tone: 'sky' },
            { em: '🎂', b: E('How old are you?'), p: E('I’m eleven years old.'), tone: 'sun' },
            { em: '🏠', b: E('Where do you live?'), p: E('I live in Jeddah.'), tone: 'violet' },
            { em: '🤝', b: E('Nice to meet you.'), p: E('Nice to meet you, too.'), tone: 'berry' } ] }
        ],
        remember: ['I’m = I am', 'What’s = What is']
      },
      {
        id: 'l2', em: '👜', title: 'لمن هذا؟ ولي ولك وله', short: 'Whose? mine, yours',
        idea: `نسأل عن صاحب الشيء: ${E('Whose shoes are these?')} ونجيب: ${E('They’re Steve’s.')} أو ${E('They’re his.')}`,
        blocks: [
          { t: 'tiles', h: 'my → mine', items: [
            { em: '🙋', b: E('my → mine'), p: 'لي', tone: 'sky' },
            { em: '👉', b: E('your → yours'), p: 'لك', tone: 'sun' },
            { em: '👦', b: E('his → his'), p: 'له', tone: 'violet' },
            { em: '👧', b: E('her → hers'), p: 'لها', tone: 'berry' },
            { em: '👨‍👩‍👧', b: E('our → ours'), p: 'لنا', tone: 'sky' },
            { em: '👥', b: E('their → theirs'), p: 'لهم', tone: 'sun' } ] },
          { t: 'text', h: 'have / has', html: `في أنشودة الحروف في الكتاب: ${E('I have a b.')} ${E('He has a c.')} ${E('She has a y.')} (b و c و y حروف). مع ${E('he / she')} نقول ${E('has')}، ومع ${E('I / you')} نقول ${E('have')}.` }
        ],
        remember: ['he / she / it → has', 'I / you / we / they → have']
      },
      {
        id: 'l3', em: '🐬', title: 'الوحدة ٢: حيوانات البحر', short: 'حيوانات البحر وصفاتها',
        idea: `نتعلّم حيوانات البحر ونصفها: ${E('I think a seahorse is cute.')}`,
        blocks: [
          { t: 'tiles', items: [
            { em: '🐋', b: E('a whale'), p: E('big'), tone: 'sky' },
            { em: '🐬', b: E('dolphins'), p: E('fast'), tone: 'sun' },
            { em: '🦈', b: E('sharks'), p: E('scary'), tone: 'berry' },
            { em: '🦭', b: E('seals'), p: E('cute'), tone: 'violet' },
            { em: '🐙', b: E('an octopus'), p: '', tone: 'sky' },
            { em: '🦀', b: E('a crab'), p: '', tone: 'sun' } ] }
        ],
        remember: [`${E('I think')} = أظن`, `${E('I don’t think')} = لا أظن`]
      },
      {
        id: 'l4', em: '📏', title: 'المقارنة والتفضيل', short: 'bigger · the biggest',
        idea: `نقارن: ${E('A shark is bigger than a dolphin.')} والأكبر من الكل: ${E('A whale is the biggest.')}`,
        blocks: [
          { t: 'tiles', items: [
            { em: '🐱', b: E('cute'), p: E('cuter · the cutest'), tone: 'sky' },
            { em: '🦈', b: E('scary'), p: E('scarier · the scariest'), tone: 'sun' },
            { em: '🐬', b: E('fast'), p: E('faster · the fastest'), tone: 'violet' },
            { em: '🐋', b: E('big'), p: E('bigger · the biggest'), tone: 'berry' } ] },
          { t: 'text', h: 'as … as', html: `${E('as fast as a dolphin')} = بسرعة الدلفين. ${E('as big as a whale')} = بحجم الحوت.` }
        ],
        remember: ['-er + than للمقارنة بين اثنين', 'the -est للأكثر من الكل']
      },
      {
        id: 'l5', em: '⚽', title: 'الوحدة ٣: الرياضات والأنشطة', short: 'الرياضات',
        idea: `نسأل: ${E('What sport do you like?')} ونجيب: ${E('I like tennis.')} ونقول ما نريد تجربته: ${E('I want to try horse riding.')}`,
        blocks: [
          { t: 'tiles', items: [
            { em: '🎾', b: E('tennis'), p: '', tone: 'sky' },
            { em: '⚽', b: E('football'), p: '', tone: 'sun' },
            { em: '🏀', b: E('basketball'), p: '', tone: 'violet' },
            { em: '🏐', b: E('volleyball'), p: '', tone: 'berry' },
            { em: '🏇', b: E('horse riding'), p: '', tone: 'sky' },
            { em: '🤿', b: E('scuba diving'), p: '', tone: 'sun' } ] },
          { t: 'text', h: 'الصقارة', html: `${E('Falconry')} رياضة تقليدية مشهورة في المملكة العربية السعودية.` }
        ],
        remember: ['like + اسم الرياضة', 'want to try + الرياضة']
      },
      {
        id: 'l6', em: '❓', title: 'نسأل بـ Do وDoes', short: 'Do / Does · more / most',
        idea: `مع ${E('I / you / we / they')} نسأل بـ ${E('Do')}، ومع ${E('he / she')} نسأل بـ ${E('Does')}: ${E('Does he play tennis?')} ${E('Yes, he does.')}`,
        blocks: [
          { t: 'tiles', items: [
            { em: '✅', b: E('Yes, I do.'), p: E('No, I don’t.'), tone: 'sky' },
            { em: '✅', b: E('Yes, she does.'), p: E('No, she doesn’t.'), tone: 'sun' } ] },
          { t: 'text', h: 'الكلمات الطويلة', html: `${E('exciting → more exciting → the most exciting')}. وكذلك ${E('dangerous')} و${E('difficult')} و${E('boring')}.` }
        ],
        remember: ['Do + I/you/we/they', 'Does + he/she/it']
      }
    ],

    glossary: [
      { l: 'l1', em: '👋', term: 'Nice to meet you', def: `${E('Nice to meet you')}: تشرّفت بمعرفتك.`, short: 'تشرّفت بمعرفتك' },
      { l: 'l2', em: '👜', term: 'Whose', def: `${E('Whose')}: لمن؟`, short: 'لمن؟' },
      { l: 'l3', em: '🐋', term: 'whale', def: `${E('whale')}: الحوت.`, short: 'الحوت' },
      { l: 'l3', em: '🐬', term: 'dolphin', def: `${E('dolphin')}: الدلفين.`, short: 'الدلفين' },
      { l: 'l3', em: '🦈', term: 'shark', def: `${E('shark')}: القرش.`, short: 'القرش' },
      { l: 'l4', em: '📏', term: 'bigger', def: `${E('bigger')}: أكبر (بين اثنين).`, short: 'أكبر' },
      { l: 'l5', em: '🦅', term: 'falconry', def: `${E('falconry')}: الصقارة، رياضة الصيد بالصقور.`, short: 'الصقارة' },
      { l: 'l6', em: '🎢', term: 'exciting', def: `${E('exciting')}: مثير.`, short: 'مثير' }
    ],

    questions: [
      { id: 'e1', l: 'l1', t: 'mcq', q: `ما الجواب المناسب؟ ${E('What’s your name?')}`, o: ['My name’s Hashim', 'I’m eleven years old', 'I live in Jeddah', 'Nice to meet you, too'], a: 0, ex: 'السؤال عن الاسم.',
        mis: { 1: 'هذا جواب عن العمر.', 2: 'هذا جواب عن السكن.', 3: 'هذا ردّ على التحية.' } },
      { id: 'e2', l: 'l1', t: 'mcq', q: `ما الجواب المناسب؟ ${E('How old are you?')}`, o: ['I’m eleven years old', 'I live in Abha', 'My name’s Noura', 'They’re his'], a: 0, ex: 'How old = كم عمرك.',
        mis: { 1: 'هذا عن السكن.', 2: 'هذا عن الاسم.', 3: 'هذا عن الملكية.' } },
      { id: 'e3', l: 'l1', t: 'mcq', q: `ما السؤال المناسب للجواب: ${E('I live in Dammam.')}`, o: ['Where do you live?', 'How old are you?', 'What’s your name?', 'Whose bag is this?'], a: 0, ex: 'Where = أين.',
        mis: { 1: 'الجواب ليس عمرًا.', 2: 'الجواب ليس اسمًا.', 3: 'الجواب ليس ملكية.' } },
      { id: 'e4', l: 'l2', t: 'mcq', q: `أكمل: ${E('This is Omar. ___ family lives in Jeddah.')}`, o: ['His', 'Her', 'My', 'Their'], a: 0, ex: 'عمر ولد، فنقول His.',
        mis: { 1: 'Her للبنت.', 2: 'My لي أنا.', 3: 'Their لأكثر من واحد.' } },
      { id: 'e5', l: 'l2', t: 'mcq', q: `${E('Whose shoes are these?')} — هي حذاء ستيف.`, o: ['They’re his', 'They’re hers', 'They’re mine', 'They’re ours'], a: 0, ex: 'Steve ولد: his.',
        mis: { 1: 'hers للبنت.', 2: 'mine لي أنا.', 3: 'ours لنا.' } },
      { id: 'e6', l: 'l2', t: 'mcq', q: `أكمل من أنشودة الحروف: ${E('She ___ a y.')}`, o: ['has', 'have', 'is', 'are'], a: 0, ex: 'she → has.',
        mis: { 1: 'have مع I/you/we/they.', 2: 'ليست للتملّك.', 3: 'ليست للتملّك.' } },
      { id: 'e7', l: 'l3', t: 'match', q: 'صِل الحيوان باسمه بالإنجليزي:', pairs: [['🐋 الحوت', 'whale'], ['🦈 القرش', 'shark'], ['🐬 الدلفين', 'dolphin'], ['🦀 السلطعون', 'crab']] },
      { id: 'e8', l: 'l3', t: 'mcq', q: 'ما معنى scary؟', o: ['مخيف', 'لطيف', 'سريع', 'بطيء'], a: 0, ex: 'scary = مخيف.',
        mis: { 1: 'لطيف = cute.', 2: 'سريع = fast.', 3: 'بطيء = slow.' } },
      { id: 'e9', l: 'l4', t: 'mcq', q: `أكمل: ${E('A whale is ___ than a seal.')}`, o: ['bigger', 'big', 'the biggest', 'biggest'], a: 0, ex: 'نقارن بين اثنين: bigger than.',
        mis: { 1: 'نحتاج صيغة المقارنة.', 2: 'the biggest للأكثر من الكل.', 3: 'ينقصها the وتُستعمل للأكثر.' } },
      { id: 'e10', l: 'l4', t: 'mcq', q: 'ما صيغة التفضيل من fast؟', o: ['the fastest', 'faster', 'more fast', 'fastly'], a: 0, ex: 'fast → faster → the fastest.',
        mis: { 1: 'هذه للمقارنة بين اثنين.', 2: 'الكلمة قصيرة: نضيف -est.', 3: 'ليست كلمة صحيحة هنا.' } },
      { id: 'e11', l: 'l4', t: 'mcq', q: 'cute → cuter → ?', o: ['the cutest', 'the cuter', 'more cute', 'cutes'], a: 0, ex: 'the + cute + st.',
        mis: { 1: 'ليست صحيحة.', 2: 'الكلمة قصيرة.', 3: 'ليست صحيحة.' } },
      { id: 'e12', l: 'l5', t: 'match', q: 'صِل الرياضة باسمها:', pairs: [['🎾', 'tennis'], ['🏇', 'horse riding'], ['🤿', 'scuba diving'], ['🏀', 'basketball']] },
      { id: 'e13', l: 'l5', t: 'mcq', q: `ما الرياضة التقليدية في المملكة المذكورة في الكتاب؟`, o: ['falconry', 'tennis', 'golf', 'sky diving'], a: 0, ex: 'الصقارة رياضة تقليدية مشهورة.',
        mis: { 1: 'رياضة عالمية.', 2: 'رياضة عالمية.', 3: 'رياضة خطرة.' } },
      { id: 'e14', l: 'l6', t: 'mcq', q: `أكمل: ${E('___ he play football?')}`, o: ['Does', 'Do', 'Is', 'Are'], a: 0, ex: 'he → Does.',
        mis: { 1: 'Do مع I/you/we/they.', 2: 'السؤال عن فعل play.', 3: 'السؤال عن فعل play.' } },
      { id: 'e15', l: 'l6', t: 'mcq', q: `الجواب بالنفي: ${E('Do you play golf?')}`, o: ['No, I don’t', 'No, he doesn’t', 'Yes, I do', 'No, I am'], a: 0, ex: 'Do you → No, I don’t.',
        mis: { 1: 'السؤال عنك أنت.', 2: 'هذا إثبات.', 3: 'ليست صحيحة.' } },
      { id: 'e16', l: 'l6', t: 'mcq', q: 'exciting → more exciting → ?', o: ['the most exciting', 'excitingest', 'the more exciting', 'most excitinger'], a: 0, ex: 'الكلمات الطويلة: the most.',
        mis: { 1: 'الكلمة طويلة فلا نضيف -est.', 2: 'نحتاج most.', 3: 'ليست صحيحة.' } }
    ],

    games: {
      sort: [
        { id: 'g1', l: 'l6', em: '❓', title: 'Do or Does?', ask: 'Do مع I/you/we/they، وDoes مع he/she.',
          bins: [['Do', 'var(--t-blue)'], ['Does', 'var(--t-orange)']],
          items: [['🙋', 'you', 0], ['👥', 'they', 0], ['👨‍👩‍👧', 'we', 0], ['👦', 'he', 1], ['👧', 'she', 1], ['🧔', 'my father', 1]],
          why: ['ضمائر الجمع وأنت وأنا.', 'شخص واحد غيرك.'] },
        { id: 'g2', l: 'l4', em: '📏', title: '-er or the -est?', ask: 'مقارنة بين اثنين أم الأكثر من الكل؟',
          bins: [['مقارنة (-er)', 'var(--t-purple)'], ['تفضيل (the -est)', 'var(--t-orange)']],
          items: [['🔤', 'bigger', 0], ['🔤', 'faster', 0], ['🔤', 'cuter', 0], ['🔤', 'the biggest', 1], ['🔤', 'the fastest', 1], ['🔤', 'the scariest', 1]],
          why: ['بين شيئين.', 'الأكثر من الكل.'] }
      ]
    },

    parentTips: [
      'اضغطوا الكلمات الإنجليزية الملوّنة لتسمعوها، ثم اطلبوا منه أن يكررها.',
      'تدرّبوا على أسئلة التعارف الثلاثة على العشاء: الاسم، والعمر، والسكن.'
    ]
  };
})();
