/* مختبر الألوان (Colour lab): the colours a child can discover, their recipes in drops, and every sentence the lab speaks.
   Paints: r red · y yellow · b blue · w white · k black.  kind: primary | secondary | tertiary | tint | shade | neutral */
APPDATA.colorlab = (() => {
  const C = [
    { id: 'red', ar: 'أحمر', rec: { r: 1 }, kind: 'primary', why: 'الأحمر لون أساسي: لا نستطيع صنعه من خلط ألوان أخرى.' },
    { id: 'yellow', ar: 'أصفر', rec: { y: 1 }, kind: 'primary', why: 'الأصفر لون أساسي: لا نستطيع صنعه من خلط ألوان أخرى.' },
    { id: 'blue', ar: 'أزرق', rec: { b: 1 }, kind: 'primary', why: 'الأزرق لون أساسي: لا نستطيع صنعه من خلط ألوان أخرى.' },
    { id: 'orange', ar: 'برتقالي', rec: { r: 1, y: 1 }, kind: 'secondary', why: 'الأحمر مع الأصفر يصنعان البرتقالي، وهو لون ثانوي.' },
    { id: 'green', ar: 'أخضر', rec: { y: 1, b: 1 }, kind: 'secondary', why: 'الأصفر مع الأزرق يصنعان الأخضر، وهو لون ثانوي.' },
    { id: 'purple', ar: 'بنفسجي', rec: { r: 1, b: 1 }, kind: 'secondary', why: 'الأحمر مع الأزرق يصنعان البنفسجي، وهو لون ثانوي.' },
    { id: 'red-orange', ar: 'أحمر برتقالي', rec: { r: 2, y: 1 }, kind: 'tertiary', why: 'أحمر أكثر من الأصفر يعطي أحمر برتقاليًّا، وهو لون ثلاثي بين الأحمر والبرتقالي.' },
    { id: 'yellow-orange', ar: 'أصفر برتقالي', rec: { y: 2, r: 1 }, kind: 'tertiary', why: 'أصفر أكثر من الأحمر يعطي أصفر برتقاليًّا، وهو لون ثلاثي بين الأصفر والبرتقالي.' },
    { id: 'yellow-green', ar: 'أصفر مخضرّ', rec: { y: 2, b: 1 }, kind: 'tertiary', why: 'أصفر أكثر من الأزرق يعطي أصفر مخضرًّا، وهو لون ثلاثي بين الأصفر والأخضر.' },
    { id: 'blue-green', ar: 'أزرق مخضرّ', rec: { b: 2, y: 1 }, kind: 'tertiary', why: 'أزرق أكثر من الأصفر يعطي أزرق مخضرًّا، وهو لون ثلاثي بين الأزرق والأخضر.' },
    { id: 'blue-violet', ar: 'أزرق بنفسجي', rec: { b: 2, r: 1 }, kind: 'tertiary', why: 'أزرق أكثر من الأحمر يعطي أزرق بنفسجيًّا، وهو لون ثلاثي بين الأزرق والبنفسجي.' },
    { id: 'red-violet', ar: 'أحمر بنفسجي', rec: { r: 2, b: 1 }, kind: 'tertiary', why: 'أحمر أكثر من الأزرق يعطي أحمر بنفسجيًّا، وهو لون ثلاثي بين الأحمر والبنفسجي.' },
    { id: 'pink', ar: 'وردي', rec: { r: 1, w: 2 }, kind: 'tint', why: 'الأبيض يفتّح الألوان: الأحمر مع الأبيض يصير ورديًّا.' },
    { id: 'sky', ar: 'سماوي', rec: { b: 1, w: 2 }, kind: 'tint', why: 'الأبيض يفتّح الألوان: الأزرق مع الأبيض يصير سماويًّا.' },
    { id: 'light-green', ar: 'أخضر فاتح', rec: { y: 1, b: 1, w: 2 }, kind: 'tint', why: 'الأخضر مع الأبيض يصير أخضر فاتحًا.' },
    { id: 'lilac', ar: 'ليلكي', rec: { r: 1, b: 1, w: 2 }, kind: 'tint', why: 'البنفسجي مع الأبيض يصير ليلكيًّا، أي بنفسجيًّا فاتحًا.' },
    { id: 'peach', ar: 'خوخي', rec: { r: 1, y: 1, w: 2 }, kind: 'tint', why: 'البرتقالي مع الأبيض يصير خوخيًّا، أي برتقاليًّا فاتحًا.' },
    { id: 'cream', ar: 'أصفر فاتح', rec: { y: 1, w: 2 }, kind: 'tint', why: 'الأصفر مع الأبيض يصير أصفر فاتحًا.' },
    { id: 'navy', ar: 'كحلي', rec: { b: 2, k: 1 }, kind: 'shade', why: 'الأسود يغمّق الألوان: الأزرق مع قليل من الأسود يصير كحليًّا.' },
    { id: 'maroon', ar: 'عنّابي', rec: { r: 2, k: 1 }, kind: 'shade', why: 'الأسود يغمّق الألوان: الأحمر مع قليل من الأسود يصير عنّابيًّا.' },
    { id: 'olive', ar: 'زيتي', rec: { y: 2, k: 1 }, kind: 'shade', why: 'الأصفر مع قليل من الأسود يصير زيتيًّا، مثل لون الزيتون.' },
    { id: 'dark-green', ar: 'أخضر غامق', rec: { y: 1, b: 1, k: 1 }, kind: 'shade', why: 'الأخضر مع الأسود يصير أخضر غامقًا.' },
    { id: 'brown', ar: 'بنّي', rec: { r: 1, y: 1, b: 1 }, kind: 'neutral', why: 'الألوان الأساسية الثلاثة معًا تصنع البنّي.' },
    { id: 'grey', ar: 'رمادي', rec: { w: 2, k: 1 }, kind: 'neutral', why: 'الأبيض مع الأسود يصنعان الرمادي.' },
    { id: 'white', ar: 'أبيض', rec: { w: 1 }, kind: 'neutral', why: 'الأبيض يفتّح أيّ لون نضيفه إليه.' },
    { id: 'black', ar: 'أسود', rec: { k: 1 }, kind: 'neutral', why: 'الأسود يغمّق أيّ لون نضيفه إليه.' }
  ];
  const PAINTS = [
    { id: 'r', ar: 'أحمر' }, { id: 'y', ar: 'أصفر' }, { id: 'b', ar: 'أزرق' }, { id: 'w', ar: 'أبيض' }, { id: 'k', ar: 'أسود' }];
  const KIND = { primary: 'لون أساسي', secondary: 'لون ثانوي', tertiary: 'لون ثلاثي', tint: 'لون فاتح', shade: 'لون غامق', neutral: 'لون محايد' };
  /* «توقّع» (predict, then mix): four stages, from the simplest mixes to opposites on the wheel */
  const PREDICT = [
    { name: 'الألوان الأساسية', q: [['r', 'y'], ['y', 'b'], ['r', 'b']] },
    { name: 'الأبيض والأسود', q: [['r', 'w'], ['b', 'w'], ['b', 'k'], ['w', 'k'], ['y', 'k']] },
    { name: 'قطرتان وقطرة', q: [['r', 'r', 'y'], ['y', 'y', 'r'], ['y', 'y', 'b'], ['b', 'b', 'y'], ['b', 'b', 'r'], ['r', 'r', 'b']] },
    { name: 'الثلاثة معًا', q: [['r', 'y', 'b'], ['r', 'y', 'b', 'w', 'w'], ['r', 'b', 'w', 'w']] }];
  /* «طابق اللون» (match it): targets in learning order */
  const MATCH = ['orange', 'green', 'purple', 'pink', 'sky', 'grey', 'yellow-green', 'red-orange', 'blue-violet', 'navy', 'brown', 'lilac', 'peach',
    'yellow-orange', 'blue-green', 'red-violet', 'maroon', 'olive', 'light-green', 'dark-green', 'cream'];
  const LIGHT = [
    { id: 'Y', ar: 'أصفر', on: 'rg', why: 'ضوء أحمر وضوء أخضر يصنعان ضوءًا أصفر! الضوء يختلف عن ألوان الرسم.' },
    { id: 'C', ar: 'سماوي', on: 'gb', why: 'ضوء أخضر وضوء أزرق يصنعان ضوءًا سماويًّا.' },
    { id: 'M', ar: 'أرجواني', on: 'rb', why: 'ضوء أحمر وضوء أزرق يصنعان ضوءًا أرجوانيًّا، أي ورديًّا بنفسجيًّا.' },
    { id: 'W', ar: 'أبيض', on: 'rgb', why: 'الأضواء الثلاثة معًا تصنع ضوءًا أبيض. أمّا ألوان الرسم الثلاثة معًا فتصنع البنّي.' }];
  const SAY = {
    intro: 'مرحبًا في مختبر الألوان! نخلط الألوان ونكتشف ألوانًا جديدة.',
    mix: 'نختار لونًا ونضيف قطرة إلى الوعاء.',
    predict: 'ماذا سيصير اللون إذا خلطناهما؟',
    match: 'نخلط الألوان حتى يصير لون الوعاء مثل هذا اللون.',
    wheel: 'عجلة الألوان: كل لون بين اللونين اللذين صنعاه.',
    light: 'نُشعل الأضواء ونُطفئها، ونحرّك الدوائر حتى تتداخل.',
    screen: 'كل ما نراه على الشاشة مصنوع من أضواء صغيرة: حمراء وخضراء وزرقاء.',
    found: 'اكتشفت لونًا جديدًا!',
    close: 'اقتربنا!', far: 'ما زال بعيدًا.', done: 'تطابق اللونان!',
    primary: 'الألوان الأساسية ثلاثة: الأحمر والأصفر والأزرق. منها نصنع كل الألوان الأخرى.',
    secondary: 'الألوان الثانوية: البرتقالي والأخضر والبنفسجي. كل واحد منها من لونين أساسيين.',
    tertiary: 'الألوان الثلاثية: لون أساسي مع لون ثانوي بجانبه، مثل الأصفر المخضرّ.',
    complement: 'اللونان المتقابلان في العجلة يسمّيان متكاملين. إذا خلطناهما صار اللون بنّيًّا.',
    warm: 'الألوان الدافئة: الأحمر والبرتقالي والأصفر، مثل الشمس والنار.',
    cool: 'الألوان الباردة: الأخضر والأزرق والبنفسجي، مثل البحر والشجر.'
  };
  return {
    C, PAINTS, KIND, PREDICT, MATCH, LIGHT, SAY,
    speakables() {
      const out = [];
      C.forEach(c => { out.push([c.ar, 'ar'], [c.why, 'ar']); });
      PAINTS.forEach(p => out.push([p.ar, 'ar']));
      LIGHT.forEach(l => out.push([l.why, 'ar']));
      Object.values(SAY).forEach(s => out.push([s, 'ar']));
      PREDICT.forEach(p => out.push([p.name, 'ar']));
      return out;
    }
  };
})();
