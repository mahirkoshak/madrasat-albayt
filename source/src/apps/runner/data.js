/* سباق الأسئلة (3D answer runner): the runners a child can pick, and what they cost in race coins.
   Models are CC0: Robot by Tomás Laulhé (three.js examples); everything else by Quaternius (quaternius.com). */
APPDATA.runner = {
  RUNNERS: [
    { id: 'robot', name: 'روبو', file: 'Robot', cost: 0, h: 1.9, run: 'Running', jump: 'Jump', idle: 'Idle', yes: 'ThumbsUp', no: 'No', hit: 'No', win: 'Dance' },
    { id: 'kid', name: 'بطل', file: 'Character', cost: 0, h: 1.7, run: 'CharacterArmature|Run', jump: 'CharacterArmature|Jump', idle: 'CharacterArmature|Idle', yes: 'CharacterArmature|Yes', no: 'CharacterArmature|No', hit: 'CharacterArmature|HitReact', win: 'CharacterArmature|Wave' },
    { id: 'fox', name: 'ثعلوب', file: 'Fox', cost: 150, h: 1.1, animal: 1 },
    { id: 'shiba', name: 'شيبا', file: 'ShibaInu', cost: 250, h: 1.1, animal: 1 },
    { id: 'husky', name: 'هاسكي', file: 'Husky', cost: 350, h: 1.2, animal: 1 },
    { id: 'deer', name: 'غزال', file: 'Deer', cost: 450, h: 1.8, animal: 1 },
    { id: 'horse', name: 'الحصان الأبيض', file: 'Horse_White', cost: 550, h: 2.0, animal: 1 },
    { id: 'trex', name: 'ديناصور ريكس', file: 'Trex', cost: 700, h: 2.0, dino: 'TRex' },
    { id: 'trice', name: 'ترايسيراتوبس', file: 'Triceratops', cost: 850, h: 1.6, dino: 'Triceratops' }
  ],
  PER_RACE: 10        // questions in one race; the finish line comes after the last one
};
