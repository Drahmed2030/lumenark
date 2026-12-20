import type { Station, Venue, Prompt } from './types'

const t = (en: string, ar: string) => ({ en, ar })

const stations: Station[] = [
  {
    id: 'carousel', kind: 'ride', tier: 'popular',
    name: t('Grand Carousel', 'الدوّارة الكبرى'),
    blurb: t('Gilded horses, golden lights.', 'خيول مذهّبة وأضواء ذهبية.'),
    prompts: [
      { type: 'choice', q: t('Which way does the carousel spin — clockwise or the other way? Spot it before you ride!', 'في أي اتجاه تدور الدوّارة؟ راقبوها قبل أن تركبوا!'), options: [t('Clockwise', 'مع عقارب الساعة'), t('Counter-clockwise', 'عكس عقارب الساعة'), t('Both, it is magic', 'كلاهما، إنها سحر')] },
      { type: 'choice', q: t('Find the horse with the most golden decorations. Which colour is its saddle?', 'ابحثوا عن الحصان الأكثر زينة ذهبية. ما لون سرجه؟'), options: [t('Red', 'أحمر'), t('Blue', 'أزرق'), t('Green', 'أخضر')] },
      { type: 'team', q: t('Team move: everyone does a royal wave together, like riders on a parade!', 'تحدّي الفريق: لوّحوا جميعاً تحية ملكية معاً، كأنكم في موكب!') },
    ],
  },
  {
    id: 'kart', kind: 'ride', tier: 'popular',
    name: t('Velocity Kart', 'كارت السرعة'),
    blurb: t('Tiny engines, big grins.', 'محرّكات صغيرة وابتسامات كبيرة.'),
    prompts: [
      { type: 'choice', q: t('Pit-stop riddle: what has four wheels, a steering wheel, and no horse?', 'لغز المحطة: ما الذي له أربع عجلات وعجلة قيادة وليس له حصان؟'), options: [t('A kart!', 'كارت!'), t('A sofa', 'أريكة'), t('A cloud', 'سحابة')], answer: 0 },
      { type: 'tap', q: t('Rev the engine! Tap together 5 times, like a drumroll before the start.', 'شغّلوا المحرّك! انقروا 5 مرات معاً كقرع الطبول قبل الانطلاق.'), target: 5 },
      { type: 'team', q: t('Pick a driver name for each person in your crew. Say them out loud!', 'اختاروا لكل فرد من الفريق اسم سائق، وانطقوه بصوت عالٍ!') },
    ],
  },
  {
    id: 'pinball', kind: 'game', tier: 'popular',
    name: t('Nebula Pinball', 'بينبول السديم'),
    blurb: t('Silver ball, galaxy lights.', 'كرة فضية وأضواء مجرّة.'),
    prompts: [
      { type: 'choice', q: t('How many flippers do you spot on the machine? Count with your finger!', 'كم ذراعاً (فليبر) ترون في الآلة؟ عدّوا بإصبعكم!'), options: [t('Two', 'اثنان'), t('Four', 'أربعة'), t('Ten', 'عشرة')] },
      { type: 'tap', q: t('Flip, flip! Tap 6 times fast, as if you are saving the ball.', 'اضربوا! انقروا 6 مرات بسرعة كأنكم تنقذون الكرة.'), target: 6 },
      { type: 'team', q: t('Everyone guess a score out loud. Closest to the final score picks tonight\'s dessert!', 'كلٌّ يتوقّع النتيجة بصوت عالٍ. الأقرب يختار حلوى الليلة!') },
    ],
  },
  {
    id: 'skydrop', kind: 'ride', tier: 'regular',
    name: t('Sky Drop', 'قفزة السماء'),
    blurb: t('Up, up — and wheee!', 'إلى الأعلى... ثم ياااي!'),
    prompts: [
      { type: 'choice', q: t('Brave-heart check: what is the best thing to do while falling?', 'اختبار الشجاعة: ما أجمل شيء تفعله أثناء السقوط؟'), options: [t('Shout wheee!', 'أصرخ ياااي!'), t('Hold my breath', 'أحبس أنفاسي'), t('Wave to the clouds', 'ألوّح للغيوم')] },
      { type: 'choice', q: t('Look up! How many sky-blue seats can you count on the tower?', 'انظروا للأعلى! كم مقعداً أزرق سماوي تعدّون على البرج؟'), options: [t('Around 4', 'نحو 4'), t('Around 8', 'نحو 8'), t('Around 12', 'نحو 12')] },
      { type: 'team', q: t('Team promise: a big breath together — in for 3, out for 3.', 'عهد الفريق: نفَس عميق معاً — شهيق لثلاث، وزفير لثلاث.') },
    ],
  },
  {
    id: 'claw', kind: 'game', tier: 'quiet',
    name: t('Quiet Corner Claw', 'مخلب الزاوية الهادئة'),
    blurb: t('A hidden gem in the quiet corner.', 'كنز مخفي في الزاوية الهادئة.'),
    prompts: [
      { type: 'choice', q: t('Secret agent task: which plush looks the sleepiest?', 'مهمة عميل سري: أي دمية تبدو الأكثر نعاساً؟'), options: [t('The bear', 'الدب'), t('The bunny', 'الأرنب'), t('The owl', 'البومة')] },
      { type: 'tap', q: t('Steady hands! Tap gently 3 times, one for each claw finger.', 'يدٌ ثابتة! انقروا برفق 3 مرات، مرة لكل إصبع من المخلب.'), target: 3 },
      { type: 'team', q: t('Name your favourite plush together. Everyone must agree!', 'سمّوا دميتكم المفضلة معاً. يجب أن يتفق الجميع!') },
    ],
  },
  {
    id: 'mirror', kind: 'ride', tier: 'regular',
    name: t('Mirror Maze', 'متاهة المرايا'),
    blurb: t('Find each other, find the exit.', 'اعثروا على بعضكم ثم على المخرج.'),
    prompts: [
      { type: 'choice', q: t('Before you enter: how many of you will walk in?', 'قبل الدخول: كم شخصاً سيدخل المتاهة؟'), options: [t('2', '2'), t('3', '3'), t('4 or more', '4 أو أكثر')] },
      { type: 'team', q: t('Hold hands or hold a sleeve — nobody gets lost!', 'امسكوا الأيدي أو الأكمام — لا أحد يضيع!') },
      { type: 'team', q: t('Say one funny thing about your reflection.', 'قولوا شيئاً طريفاً عن انعكاسكم.') },
    ],
  },
  {
    id: 'rhythm', kind: 'game', tier: 'regular',
    name: t('Rhythm Dance Pad', 'منصة الإيقاع'),
    blurb: t('Feel the beat, light the floor.', 'اشعروا بالإيقاع وأضيئوا الأرض.'),
    prompts: [
      { type: 'tap', q: t('Clap the beat: tap 8 times in a steady rhythm.', 'صفّقوا للإيقاع: انقروا 8 مرات بإيقاع ثابت.'), target: 8 },
      { type: 'choice', q: t('Which move is best for the final chorus?', 'أي حركة تناسب المقطع الأخير؟'), options: [t('Spin', 'دوران'), t('Jump', 'قفزة'), t('Robot', 'روبوت')] },
      { type: 'team', q: t('Freeze! Everyone strikes a hero pose for 3 seconds.', 'تجمّدوا! الجميع بوضعية بطل لثلاث ثوانٍ.') },
    ],
  },
]

export const DEMO_VENUE: Venue = {
  id: 'demo-grand-pavilion',
  name: { en: 'Lumenark Grand Pavilion — Demo Sample', ar: 'جراند بافيليون لومينارك — نموذج تجريبي' },
  city: { en: 'Sample City', ar: 'مدينة تجريبية' },
  theme: 'midnight',
  isDemo: true,
  stations,
  // 1 popular ride + 1 skill game + 1 quiet/overlooked machine
  trio: ['carousel', 'pinball', 'claw'],
}

export const GENERIC_PROMPTS: Record<'ride' | 'game', Prompt[]> = {
  ride: [
    { type: 'choice', q: t('Brave-heart check: what is your ride superpower?', 'اختبار الشجاعة: ما قوّتك الخارقة في هذه اللعبة؟'), options: [t('Big smile', 'ابتسامة كبيرة'), t('Loud cheer', 'هتاف عالٍ'), t('Calm breathing', 'تنفّس هادئ')] },
    { type: 'tap', q: t('Drumroll! Tap together 5 times before the adventure.', 'قرع الطبول! انقروا 5 مرات معاً قبل المغامرة.'), target: 5 },
    { type: 'team', q: t('Team promise: everyone says "ready!" together.', 'عهد الفريق: الجميع يقول «جاهزون!» معاً.') },
  ],
  game: [
    { type: 'choice', q: t('Spot the machine\'s brightest colour. Which one is it?', 'ابحثوا عن ألمع لون في الآلة. أيّ لون هو؟'), options: [t('Warm gold', 'ذهبي دافئ'), t('Cool blue', 'أزرق بارد'), t('Bright red', 'أحمر ساطع')] },
    { type: 'tap', q: t('Steady hands: tap gently 3 times.', 'يدٌ ثابتة: انقروا برفق 3 مرات.'), target: 3 },
    { type: 'team', q: t('Everyone guesses the score out loud. Closest wins a high-five!', 'كلٌّ يتوقع النتيجة بصوت عالٍ. الأقرب يربح تحية عالية!') },
  ],
}

export const promptsFor = (s: Station): Prompt[] => (s.prompts && s.prompts.length ? s.prompts : GENERIC_PROMPTS[s.kind])
