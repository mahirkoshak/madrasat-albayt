/* ============================================================
   CATALOG: the menu of the site (years -> subjects -> units)
   ------------------------------------------------------------
   This is the only file you edit to add or rename menu items.

   Year:     { id, name, sub, em, color, subjects:[...] }
             { id, name, sub, em, color, app:'dict' }     -> a card next to the years that opens an app directly
   Subject:  { id, name, em, desc, color, units:[...] }   -> opens a list of units
             { id, name, em, desc, color, app:'kg' }      -> opens an app directly
   Unit:     { name, em, desc, color, unit:'g4scieco' }    -> opens src/units/g4scieco.js
             { name, em, desc, color, app:'kg' }          -> or opens a custom app
   color: any CSS color; theme colors from theme.css work, e.g. 'var(--t-blue)'.
   Any item: { name, em, soon:true }                     -> grey "coming soon" card
   Unit:     term: 2                                     -> second-term book (default: first term). Units are listed
             under «الفصل الدراسي الأول / الثاني» in the order written here, which is the book's order.
   Any item: art:'<id>'  its picture (an id from art-source/manifest-core.json). Until that picture is made
             and processed, the card shows `em`, so ids can be added before the artwork exists.

   `unit` must match the id in src/units/<id>.js; `app` must match the "id" in src/apps/<folder>/app.json.
   ids: English letters/digits only, no spaces or hyphens.
   ============================================================ */
window.CATALOG = [
  {
    id: 'kg', name: 'الروضة', sub: 'KG2 · عمر ٤–٥ سنوات', em: '🧸', art: 'grade-kg',
    color: 'var(--t-pink)',
    subjects: [
      { id: 'early', name: 'عربي و English', em: '🔤', art: 'subject-early',
        desc: 'حروف وأرقام وألوان وأشكال وحيوانات، كلها بالصوت',
        color: 'var(--t-orange)', app: 'kg' },
      { name: 'قصص وأناشيد', em: '📖', art: 'subject-stories', soon: true }
    ]
  },
  {
    id: 'g1', name: 'الصف الأول', sub: 'ابتدائي · المنهج السعودي', em: '✏️', art: 'grade-g1',
    color: 'var(--t-purple)',
    subjects: [
      { id: 'ar', name: 'لغتي', em: '📝', art: 'subject-arabic', desc: 'الحروف بالصوت والصورة، من كتاب لغتي للصف الأول',
        color: 'var(--t-purple)',
        units: [
          { name: 'الوحدة ١: أسرتي', em: '👨‍👩‍👧‍👦', color: 'var(--t-pink)', app: 'g1ar' },
          { name: 'الوحدة ٢: مدرستي', em: '🏫', soon: true },
          { name: 'الوحدة ٣: مدينتي', em: '🏙️', soon: true }
        ] }
    ]
  },
  {
    id: 'g2', name: 'الصف الثاني', sub: 'ابتدائي · المنهج السعودي', em: '📒', art: 'grade-g2',
    color: 'var(--t-blue)',
    subjects: [
      { id: 'math', name: 'الرياضيات', em: '➗', art: 'subject-math', desc: 'دروس بالنماذج، وألعاب نحسب فيها بأنفسنا',
        color: 'var(--t-orange)',
        units: [
          { name: 'الفصل ١: القيمة المنزلية حتى ١٠٠ والأنماط', em: '🔟', color: 'var(--t-orange)', unit: 'g2math1' },
          { name: 'الفصل ٢: طرائق الجمع', em: '➕', color: 'var(--t-purple)', unit: 'g2math2' },
          { name: 'الفصل ٣: طرائق الطرح', em: '➖', color: 'var(--t-pink)', unit: 'g2math3' }
        ] },
      { name: 'لغتي', em: '📝', art: 'subject-arabic', soon: true }
    ]
  },
  {
    id: 'g3', name: 'الصف الثالث', sub: 'ابتدائي · المنهج السعودي', em: '🧒', art: 'grade-g3',
    color: 'var(--t-orange)',
    subjects: [
      { id: 'sci', name: 'العلوم', em: '🔬', art: 'subject-science', desc: 'مراجعة الوحدات بالملخصات والألعاب والاختبارات',
        color: 'var(--t-blue)',
        units: [
          { name: 'الوحدة ١: المخلوقات الحية', em: '🌱', art: 'unit-g3sci-living-cover',
            color: 'var(--t-pink)', unit: 'g3scilife' },
          { name: 'الوحدة ٢: النظام البيئي', em: '🦁', art: 'unit-g3sci-eco-cover',
            color: 'var(--t-purple)', unit: 'g3scieco' },
          { name: 'الوحدة ٣: الأرض ومواردها', em: '🌎', art: 'unit-g3sciearth-cover',
            color: 'var(--t-orange)', unit: 'g3sciearth' },
          { name: 'الوحدة ٤: الطقس والمناخ', em: '⛅', art: 'unit-g3sci-weather-cover', soon: true, term: 2 }
        ] },
      { id: 'math', name: 'الرياضيات', em: '➗', art: 'subject-math', desc: 'دروس بالنماذج، وألعاب نحسب فيها بأنفسنا',
        color: 'var(--t-orange)',
        units: [
          { name: 'الفصل ١: القيمة المنزلية', em: '🏠', color: 'var(--t-blue)', unit: 'g3math1' },
          { name: 'الفصل ٢: الجمع', em: '➕', color: 'var(--t-purple)', unit: 'g3math2' },
          { name: 'الفصل ٣: الطرح', em: '➖', color: 'var(--t-pink)', unit: 'g3math3' },
          { name: 'الفصل ٤: الضرب (١)', em: '✖️', color: 'var(--t-orange)', unit: 'g3math4' },
          { name: 'الفصل ٥: الضرب (٢)', em: '✖️', art: 'unit-g3math5-cover', color: 'var(--t-orange)', unit: 'g3math5' }
        ] },
      { id: 'ar', name: 'لغتي', em: '📝', art: 'subject-arabic', desc: 'النصوص والإملاء والأساليب، من كتاب لغتي للصف الثالث',
        color: 'var(--t-purple)',
        units: [
          { name: 'الوحدة ١: التعامل مع الآخر', em: '🤝', color: 'var(--t-blue)', unit: 'g3ar1' },
          { name: 'الوحدة ٢: ربوع من بلادي', em: '🇸🇦', color: 'var(--t-orange)', unit: 'g3ar2' },
          { name: 'الوحدة ٣: أخلاق المسلم', em: '🌷', color: 'var(--t-pink)', unit: 'g3ar3' },
          { name: 'الوحدة ٤: وسائل الاتصالات', em: '📡', color: 'var(--t-purple)', unit: 'g3ar4' }
        ] },
      { id: 'isl', name: 'الدراسات الإسلامية', em: '🕌', desc: 'التوحيد والفقه، من كتاب الدراسات الإسلامية',
        color: 'var(--t-blue)',
        units: [
          { name: 'التوحيد: مراتب الدين وأركان الإسلام', em: '🕋', color: 'var(--t-blue)', unit: 'g3isl1' },
          { name: 'الفقه والسلوك: الطهارة والصلاة', em: '💧', color: 'var(--t-purple)', unit: 'g3isl2' }
        ] },
      { id: 'life', name: 'المهارات الحياتية والأسرية', em: '🧭', desc: 'صحتي وسلامتي وشخصيتي',
        color: 'var(--t-orange)',
        units: [
          { name: 'صحتي وسلامتي وشخصيتي', em: '🧭', color: 'var(--t-orange)', unit: 'g3life1' }
        ] },
      { id: 'en', name: 'English', em: '🔠', art: 'subject-english', desc: 'We Can! 3 — الجزء الأول',
        color: 'var(--t-blue)',
        units: [
          { name: 'Units 1–3: Meet You · Sea Animals · Sports', em: '🐬', color: 'var(--t-blue)', unit: 'g3en1' },
          { name: 'Units 4–6: Chores · Time · Jobs', em: '🧹', color: 'var(--t-purple)', unit: 'g3en2' }
        ] }
    ]
  },
  {
    id: 'g4', name: 'الصف الرابع', sub: 'ابتدائي · المنهج السعودي', em: '🎒', art: 'grade-g4',
    color: 'var(--t-blue)',
    subjects: [
      { id: 'sci', name: 'العلوم', em: '🔬', art: 'subject-science', desc: 'مراجعة الوحدات بالملخصات والألعاب والاختبارات',
        color: 'var(--t-blue)',
        units: [
          { name: 'الفصل ١: ممالك المخلوقات الحية', em: '🦠', art: 'unit-g4sci-cells-cover',
            color: 'var(--t-blue)', unit: 'g4scicells' },
          { name: 'الفصل ٢: المملكة الحيوانية', em: '🐾', art: 'unit-g4sci-animals-cover',
            color: 'var(--t-orange)', unit: 'g4scianimals' },
          { name: 'الفصل ٣: الأنظمة البيئية', em: '🌍', art: 'unit-g4scieco-cover',
            color: 'var(--t-purple)', unit: 'g4scieco' },
          { name: 'الفصلان ٤ و٥: صحة الإنسان', em: '🩺', art: 'unit-g4scihealth-cover',
            color: 'var(--t-pink)', unit: 'g4scihealth' }
        ] },
      { id: 'math', name: 'الرياضيات', em: '➗', art: 'subject-math', desc: 'دروس بالنماذج، وألعاب نحسب فيها بأنفسنا',
        color: 'var(--t-orange)',
        units: [
          { name: 'الفصل ١: القيمة المنزلية', em: '🔢', color: 'var(--t-blue)', unit: 'g4math1' },
          { name: 'الفصل ٢: الجمع والطرح', em: '➕', color: 'var(--t-orange)', unit: 'g4math2' },
          { name: 'الفصل ٣: تنظيم البيانات وعرضها وتفسيرها', em: '📊', color: 'var(--t-purple)', unit: 'g4math3' },
          { name: 'الفصل ٤: الأنماط والجبر', em: '🧮', color: 'var(--t-pink)', unit: 'g4math4' },
          { name: 'الفصل ٥: الضرب في عدد من رقم واحد', em: '✖️', art: 'unit-g4math5-cover', color: 'var(--t-blue)', unit: 'g4math5' },
          { name: 'الفصل ٦: الضرب في عدد من رقمين', em: '✖️', color: 'var(--t-orange)', unit: 'g4math6' }
        ] },
      { id: 'ar', name: 'لغتي', em: '📝', art: 'subject-arabic', desc: 'القراءة والإملاء والنحو، من كتاب لغتي الجميلة',
        color: 'var(--t-purple)',
        units: [
          { name: 'الوحدة ١ · القراءة: التصحّر وأثره في البيئة', em: '🏜️', art: 'unit-g4ar1-cover', color: 'var(--t-orange)', unit: 'g4ar1' },
          { name: 'الوحدة ١ · الإملاء: الهمزات والتاء والألف', em: '✍️', art: 'unit-g4ar2-cover', color: 'var(--t-blue)', unit: 'g4ar2' },
          { name: 'الوحدة ١ · النحو: الكلمة والجملة', em: '🧩', art: 'unit-g4ar3-cover', color: 'var(--t-purple)', unit: 'g4ar3' }
        ] },
      { id: 'isl', name: 'الدراسات الإسلامية', em: '🕌', desc: 'التوحيد والحديث والسيرة والفقه والتجويد',
        color: 'var(--t-blue)',
        units: [
          { name: 'التوحيد والعبادة', em: '☝️', color: 'var(--t-blue)', unit: 'g4isl1' },
          { name: 'الحديث والسيرة: نبيّنا محمد', em: '🌙', color: 'var(--t-purple)', unit: 'g4isl2' },
          { name: 'الفقه: المياه والوضوء', em: '💧', color: 'var(--t-pink)', unit: 'g4isl3' },
          { name: 'التجويد: القرآن الكريم وتلاوته', em: '📖', color: 'var(--t-orange)', unit: 'g4taj1' }
        ] },
      { id: 'soc', name: 'الدراسات الاجتماعية', em: '🗺️', desc: 'المواطنة والتاريخ والجغرافيا والاقتصاد',
        color: 'var(--t-orange)',
        units: [
          { name: 'الوحدتان ١ و٢: المواطنة والتاريخ', em: '🇸🇦', color: 'var(--t-blue)', unit: 'g4soc1' },
          { name: 'الوحدتان ٣ و٤: الجغرافيا والاقتصاد', em: '🗺️', color: 'var(--t-orange)', unit: 'g4soc2' }
        ] },
      { id: 'dig', name: 'المهارات الرقمية', em: '💻', desc: 'أساسيات الحاسب والعمل على النص',
        color: 'var(--t-purple)',
        units: [
          { name: 'الوحدتان ١ و٢: أساسيات الحاسب والعمل على النص', em: '💻', color: 'var(--t-purple)', unit: 'g4dig1' }
        ] },
      { id: 'life', name: 'المهارات الحياتية والأسرية', em: '🧼', desc: 'صحتي ووقتي وملابسي وغذائي',
        color: 'var(--t-pink)',
        units: [
          { name: 'صحتي ووقتي وملابسي وغذائي', em: '🧼', color: 'var(--t-pink)', unit: 'g4life1' }
        ] },
      { id: 'en', name: 'English', em: '🔠', art: 'subject-english', soon: true }
    ]
  },
  {
    id: 'g5', name: 'الصف الخامس', sub: 'ابتدائي · المنهج السعودي', em: '📘', art: 'grade-g5',
    color: 'var(--t-purple)',
    subjects: [
      { id: 'sci', name: 'العلوم', em: '🔬', art: 'subject-science', desc: 'مراجعة الوحدات بالملخصات والألعاب والاختبارات',
        color: 'var(--t-blue)',
        units: [
          { name: 'الوحدة ١: المخلوقات الحية', em: '🌿', art: 'unit-g5sci-living-cover',
            color: 'var(--t-pink)', unit: 'g5scilife' },
          { name: 'الوحدة ٢: الأنظمة البيئية', em: '🌍', art: 'unit-g5sci-eco-cover',
            color: 'var(--t-purple)', unit: 'g5scieco' },
          { name: 'الوحدة ٣: الأرض ومواردها', em: '🌋', art: 'unit-g5sci-earth-cover',
            color: 'var(--t-orange)', unit: 'g5sciearth' }
        ] },
      { id: 'math', name: 'الرياضيات', em: '➗', art: 'subject-math', desc: 'أمثلة محلولة خطوة خطوة، ثم نحل بأنفسنا',
        color: 'var(--t-orange)',
        units: [
          { name: 'الفصل ١: القيمة المنزلية', em: '🔢', art: 'unit-g5math1-cover', color: 'var(--t-blue)', unit: 'g5math1' },
          { name: 'الفصل ٢: الجمع والطرح', em: '➕', art: 'unit-g5math2-cover', color: 'var(--t-orange)', unit: 'g5math2' },
          { name: 'الفصل ٣: الضرب', em: '✖️', art: 'unit-g5math3-cover', color: 'var(--t-purple)', unit: 'g5math3' },
          { name: 'الفصل ٤: القسمة', em: '➗', art: 'unit-g5math4-cover', color: 'var(--t-pink)', unit: 'g5math4' },
          { name: 'الفصل ٥: العبارات الجبرية والمعادلات', em: '🔤', art: 'unit-g5math5-cover', color: 'var(--t-blue)', unit: 'g5math5' },
          { name: 'الفصل ٦: الكسور الاعتيادية', em: '🍕', art: 'unit-g5math6-cover', color: 'var(--t-orange)', unit: 'g5math6' }
        ] }
    ]
  },
  /* Not a year: an app shown next to the years on the home page (for every child) */
  { id: 'runner', name: 'سباق الأسئلة', sub: 'لعبة ثلاثية الأبعاد · اعبر بوابة الجواب الصحيح', em: '🏃',
    color: 'var(--t-orange)', app: 'runner' },
  { id: 'dict', name: 'قاموسي', sub: 'إنجليزي وعربي · أكثر من ١١٠٠ كلمة', em: '📖', art: 'dict-cover',
    color: 'var(--t-purple)', app: 'dict' },
  { id: 'atlas', name: 'أطلس العالم', sub: 'القارات والدول والعواصم والأعلام والتضاريس', em: '🗺️', art: 'atlas-cover',
    color: 'var(--t-blue)', app: 'atlas' },
  { id: 'colorlab', name: 'مختبر الألوان', sub: 'نخلط ألوان الرسم وألوان الضوء ونكتشف', em: '🎨', art: 'colorlab-cover',
    color: 'var(--t-orange)', app: 'colorlab' }
];
