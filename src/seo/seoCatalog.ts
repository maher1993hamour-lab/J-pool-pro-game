import {formatFreeGamesBadge, formatGamesCount, games} from '../data/gamesRegistry.ts';

export const SITE_ORIGIN = 'https://juzoorplay.com';
export const SITE_NAME_AR = 'Juzoor Play';
export const SITE_NAME_EN = 'Juzoor Play';
export const SITE_NAME = 'Juzoor Play';
export const SITE_ALTERNATE_NAMES = ['JuzoorPlay', 'جذور بلاي'];
export const SEO_LASTMOD = '2026-12-27';
export const DEFAULT_OG_IMAGE = '/og-image.jpg';

export type SeoSection = 'hub' | 'game' | 'language' | 'tool' | 'dream';
export type SeoSchemaType =
  | 'WebSite'
  | 'CollectionPage'
  | 'VideoGame'
  | 'Course'
  | 'SoftwareApplication';

export interface SeoFaqItem {
  q: string;
  a: string;
}

export interface SeoPageEntry {
  path: string; // Always starts with '/', no trailing slash except '/'
  section: SeoSection;
  schemaType: SeoSchemaType;
  priority: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  view: string;
  gameId?: string;
  langId?: 'de' | 'en' | 'fr' | 'es' | 'tr';
  gameZone?: 'strategy_zone' | 'arcade' | 'adrenaline' | 'brain_gym' | 'troll_zone' | 'card_games';
  titleAr: string;
  titleEn: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  keywords: string;
  ogImage: string;
  genreAr?: string;
  genreEn?: string;
  howToPlayAr?: string[];
  howToPlayEn?: string[];
  featuresAr: string[];
  featuresEn: string[];
  faqAr?: SeoFaqItem[];
  faqEn?: SeoFaqItem[];
  relatedPaths: string[];
}

export const SEO_PAGES: SeoPageEntry[] = [
  // ==================== CORE HUB PAGES (4) ====================
  {
    path: '/',
    section: 'hub',
    schemaType: 'WebSite',
    priority: '1.0',
    changefreq: 'daily',
    view: 'dashboard',
    nameAr: 'Juzoor Play',
    nameEn: 'Juzoor Play',
    titleAr: 'Juzoor Play (JuzoorPlay) | ألعاب مجانية وتعليم اللغات واستوديو الأهداف',
    titleEn: 'Juzoor Play (JuzoorPlay) | Free Online Games, Language Academy & Goals',
    descriptionAr:
      'Juzoor Play (JuzoorPlay - جذور بلاي) منصة رقمية عربية وعالمية تجمع 32 لعبة مجانية بدون تحميل تعمل على الهاتف والكمبيوتر.',
    descriptionEn:
      `Play ${games.length} free instant browser games on Juzoor Play (JuzoorPlay) including Royal 3D Chess & 8-Ball Pool, learn 5 languages free, and track your goals & dreams.`,
    keywords:
      'Juzoor Play, JuzoorPlay, جذور بلاي, juzoorplay.com, ألعاب مجانية بدون تحميل, ألعاب أونلاين, ألعاب مجانية للهاتف, شطرنج ملكي 3D, بلياردو 8-Ball, تعليم اللغات مجاناً, استوديو الأهداف',
    ogImage: DEFAULT_OG_IMAGE,
    featuresAr: [
      `${formatFreeGamesBadge(games.length, 'ar')} بدون تحميل تعمل مباشرة على الهاتف والتابلت والكمبيوتر.`,
      'ألعاب أونلاين وتحديات مع الأصدقاء عبر غرف خاصة أو ضد الذكاء الاصطناعي.',
      'أكاديمية لغات مجانية لتعلّم الألمانية والإنجليزية والفرنسية والإسبانية والتركية.',
      'استوديو تحقيق الأحلام والمشاريع وبناء العادات اليومية مجاناً بالكامل.',
    ],
    featuresEn: [
      `${games.length} instant free browser games playable on mobile and desktop with zero download.`,
      'Real-time online multiplayer games with private invite links and smart AI opponents.',
      'Completely free Language Academy covering German, English, French, Spanish, and Turkish.',
      'Dream Studio goal planner and habit tracker completely free.',
    ],
    faqAr: [
      {
        q: 'ما هي منصة JuzoorPlay؟',
        a: `JuzoorPlay منصة رقمية عربية وعالمية تجمع ${formatFreeGamesBadge(games.length, 'ar')} بدون تحميل تعمل على الهاتف والكمبيوتر، إلى جانب أكاديمية مجانية لتعليم 5 لغات، وبوابة حقق حلمك لتنظيم الأهداف.`,
      },
      {
        q: 'هل جميع الألعاب مجانية وتعمل على الهاتف بدون تحميل؟',
        a: `نعم، جميع الألعاب الـ ${games.length} تعمل مباشرة من المتصفح مجاناً على الهاتف والكمبيوتر دون تثبيت أي تطبيق.`,
      },
      {
        q: 'هل يمكنني اللعب أونلاين ضد أصدقائي؟',
        a: 'نعم، تدعم ألعاب الساحة الكبرى مثل الشطرنج الملكي 3D والبلياردو 8-Ball ولودو غرف لعب خاصة وروابط دعوة فورية أونلاين.',
      },
    ],
    faqEn: [
      {
        q: 'Are all games on JuzoorPlay free without downloads?',
        a: `Yes. All ${games.length} games run directly in your browser for free on mobile and desktop with zero downloads required.`,
      },
      {
        q: 'Can I play online multiplayer with friends?',
        a: 'Yes. Arena games such as Royal 3D Chess, 8-Ball Pool, and Royal Ludo support private invite rooms and live online matches.',
      },
    ],
    relatedPaths: [
      '/games',
      '/arena',
      '/games/chess',
      '/games/pool',
      '/games/helix',
      '/games/magnetic-sling',
      '/languages',
      '/dreams',
    ],
  },
  {
    path: '/games',
    section: 'hub',
    schemaType: 'CollectionPage',
    priority: '0.95',
    changefreq: 'daily',
    view: 'games_portal',
    nameAr: 'جميع الألعاب المجانية',
    nameEn: 'All Free Browser Games',
    titleAr: 'ألعاب مجانية بدون تحميل وألعاب للهاتف | JuzoorPlay',
    titleEn: `Free Online Browser Games (${formatGamesCount(games.length, 'en')}) | JuzoorPlay`,
    descriptionAr:
      `استمتع بـ ${formatFreeGamesBadge(games.length, 'ar')} بدون تحميل للهاتف والكمبيوتر في JuzoorPlay: ألعاب أونلاين، سباقات 3D، أركيد، ذكاء، ومغامرات تحدٍ.`,
    descriptionEn:
      `Explore ${games.length} free instant browser games on JuzoorPlay: 3D action, neon arcade, online chess & 8-ball pool, brain gym puzzles, and troll challenges.`,
    keywords:
      'JuzoorPlay, juzoorplay.com, ألعاب مجانية بدون تحميل, ألعاب مجانية للهاتف, ألعاب أونلاين, ألعاب ذكاء, ألعاب أركيد',
    ogImage: '/assets/aistudio/IMG-20261226-WA0001_906ac5dd.jpg',
    featuresAr: [
      'ألعاب سباق ودريفت 3D، هروب من الحمم، وتحطيم المكعبات النيون.',
      'ألعاب ذكاء وتركيز لتقوية الذاكرة والحساب الذهني وسرعة رد الفعل.',
      'ألعاب تحدي وترول مضحكة مثل الجسر الغدار والمتاهة المقلوبة.',
      'أداء سلس 60 إطاراً على شاشات الهواتف والتابلت والكمبيوتر.',
    ],
    featuresEn: [
      '3D drift racing, lava survival, neon brick breaker, and orbital slingshot action.',
      'Brain gym challenges for memory, mental math speed, focus, and reflexes.',
      'Hilarious troll stages including Troll Bridge and Reverse Maze.',
      'Smooth 60fps performance tuned for phones, tablets, and desktop browsers.',
    ],
    relatedPaths: [
      '/arena',
      '/games/freefall-panic',
      '/games/royal-drift',
      '/games/floor-lava',
      '/games/brick-breaker',
      '/games/magnetic-sling',
      '/games/sky-dash',
      '/games/laser-defender',
      '/games/troll-bridge',
    ],
  },
  {
    path: '/arena',
    section: 'hub',
    schemaType: 'CollectionPage',
    priority: '0.95',
    changefreq: 'daily',
    view: 'strategy_zone',
    nameAr: 'الساحة الكبرى والألعاب أونلاين',
    nameEn: 'Pro Strategy & Online Arena',
    titleAr: 'الساحة الكبرى: شطرنج وبلياردو ولودو أونلاين | JuzoorPlay',
    titleEn: 'Pro Online Arena: Chess, 8-Ball Pool & Ludo | JuzoorPlay',
    descriptionAr:
      'نافس أصدقاءك أونلاين في الساحة الكبرى عبر JuzoorPlay: البلياردو 8-Ball، الشطرنج الملكي 3D، لودو، الرماية، والبرج الحلزوني 3D.',
    descriptionEn:
      'Compete online or against smart AI in JuzoorPlay Pro Arena: Royal 8-Ball Pool, Staunton 3D Chess, Ludo 3D, Archery & Darts, and Neon Helix Smash.',
    keywords:
      'JuzoorPlay, juzoorplay.com, ألعاب أونلاين, J Pool Pro, شطرنج أونلاين, لودو أونلاين, رماية السهام 3D, البرج الحلزوني 3D',
    ogImage: '/assets/aistudio/IMG-20261226-WA0009_bc7809ee.jpg',
    featuresAr: [
      'دعم غرف اللعب الخاصة عبر رابط دعوة مباشر من 4 أرقام.',
      'مباريات فورية أونلاين أو ضد ذكاء اصطناعي بثلاثة مستويات صعوبة.',
      'فيزياء 3D دقيقة وتأثيرات صوتية واقعية دون استهلاك رصيد.',
      'دليل شرح تفاعلي لقواعد كل لعبة قبل بدء المباراة.',
    ],
    featuresEn: [
      'Private friend rooms via 4-digit shareable invite links.',
      'Instant online matchmaking or 3-difficulty smart AI opponents.',
      'Authentic 3D physics and dynamic sound effects at zero credit cost.',
      'Interactive visual rules tutorial built into every flagship game.',
    ],
    relatedPaths: [
      '/games/pool',
      '/games/chess',
      '/games/ludo',
      '/games/archery',
      '/games/helix',
      '/games',
    ],
  },
  {
    path: '/languages',
    section: 'hub',
    schemaType: 'CollectionPage',
    priority: '0.9',
    changefreq: 'weekly',
    view: 'academy',
    nameAr: 'أكاديمية اللغات المجانية',
    nameEn: 'Free Language Academy',
    titleAr: 'أكاديمية تعلم اللغات مجاناً (A1–C1) | JuzoorPlay',
    titleEn: 'Free Language Academy: 5 Languages A1–C1 | JuzoorPlay',
    descriptionAr:
      'تعلّم الألمانية والإنجليزية والفرنسية والإسبانية والتركية مجاناً من الصفر حتى C1 عبر وحدات تفاعلية، نطق صوتي، خزنة مفردات، وألعاب مراجعة يومية.',
    descriptionEn:
      'Learn German, English, French, Spanish, and Turkish free from A1 to C1 with interactive lessons, voice pronunciation, vocabulary vault, and quiz games.',
    keywords:
      'تعلم اللغات مجاناً, تعلم اللغة الألمانية, تعلم الإنجليزية, تعلم الفرنسية, تعلم الإسبانية, تعلم التركية, CEFR A1 C1, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    featuresAr: [
      '5 مسارات لغوية كاملة متوافقة مع الإطار الأوروبي CEFR من A1 حتى C1.',
      'نطق صوتي للمفردات والجمل مع ألعاب تعليمية وتحدي الـ 60 ثانية.',
      'خزنة مفردات شخصية لحفظ الكلمات ومراجعتها في أي وقت.',
      'نظام نقاط XP وسلاسل تعلم يومية مع حفظ تلقائي محلياً ومجاناً.',
    ],
    featuresEn: [
      '5 complete CEFR-aligned language tracks from A1 beginner to C1 advanced.',
      'Built-in voice pronunciation, mini-games, and 60-second Blitz review.',
      'Personal Vocabulary Vault to save and revisit words anytime.',
      'Daily streaks, XP leveling, and automatic free local progress saving.',
    ],
    relatedPaths: [
      '/languages/german',
      '/languages/english',
      '/languages/french',
      '/languages/spanish',
      '/languages/turkish',
      '/dreams',
    ],
  },
  {
    path: '/dreams',
    section: 'dream',
    schemaType: 'SoftwareApplication',
    priority: '0.85',
    changefreq: 'weekly',
    view: 'dream_studio',
    nameAr: 'بوابة حقق حلمك',
    nameEn: 'Dream & Goal Studio',
    titleAr: 'حقق حلمك — مخطط الأهداف والعادات اليومية | JuzoorPlay',
    titleEn: 'Dream Studio — Goal Planner & Habit Tracker | JuzoorPlay',
    descriptionAr:
      'حوّل أهدافك ومشاريعك إلى خطة عملية في بوابة حقق حلمك بمنصة JuzoorPlay: مراحل واضحة، تتبع يومي، تذكيرات، ويوميات تقدم مجانية.',
    descriptionEn:
      'Turn big goals and projects into actionable phases with JuzoorPlay Dream Studio: daily habit check-ins, streaks, reminders, journaling, and share cards.',
    keywords:
      'حقق حلمك, تخطيط الأهداف, متتبع العادات اليومية, تنظيم المشاريع, خطة شخصية, يوميات الإنجاز, JuzoorPlay, dream studio, goal tracker',
    ogImage: DEFAULT_OG_IMAGE,
    featuresAr: [
      'إنشاء خطط أهداف ومشاريع مقسمة إلى 4 مراحل وخطوات يومية واضحة.',
      'قوالب جاهزة لبناء العادات والمهارات والمشاريع أو إنشاء خطة مخصصة.',
      'نظام تتبع يومي مع عدّاد استمرارية (Streak) وحلقات تقدم بصرية.',
      'يوميات حلم لتدوين التقدم، تذكيرات يومية، وحفظ محلي خاص 100% ومجاني.',
    ],
    featuresEn: [
      'Break any dream or project into 4 structured phases and daily action steps.',
      'Ready-to-use goal blueprints plus custom blank boards and optional AI plans.',
      'Daily check-in tracking with visual progress rings and consistency streaks.',
      'Built-in progress journal, local reminders, and 100% private local storage.',
    ],
    faqAr: [
      {
        q: 'هل استخدام بوابة حقق حلمك مجاني وخاص؟',
        a: 'نعم، تتبع الأهداف والخطوات واليوميات والتذكيرات مجاني تماماً ويُحفظ محلياً على جهازك فقط لضمان الخصوصية الكاملة.',
      },
      {
        q: 'هل يمكنني تقسيم مشروعي إلى مراحل ومتابعتها يومياً؟',
        a: 'بالتأكيد، يمكنك تقسيم هدفك إلى 4 مراحل، إضافة خطوات فرعية، تسجيل الإنجاز اليومي، وتصدير بطاقة احتفالية عند إتمام الهدف.',
      },
    ],
    relatedPaths: ['/languages', '/games', '/arena'],
  },

  // ==================== 20 GAMES (TOP SEO PRIORITY) ====================
  // --- Strategy & Online Arena (5) ---
  {
    path: '/games/pool',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.95',
    changefreq: 'weekly',
    view: 'strategy_zone',
    gameId: 'pool',
    gameZone: 'strategy_zone',
    nameAr: 'J Pool Pro',
    nameEn: 'J Pool Pro',
    titleAr: 'J Pool Pro | JuzoorPlay',
    titleEn: 'Play J Pool Pro Online Free | JuzoorPlay',
    descriptionAr:
      'العب J Pool Pro أونلاين مجاناً في JuzoorPlay: طاولة زرقاء ملكية، 16 كرة بفيزياء 60 إطاراً، تصويب ليزري دقيق، تحدي الأصدقاء، ذكاء اصطناعي، و150 مرحلة مهارات.',
    descriptionEn:
      'Play J Pool Pro free in your browser on JuzoorPlay. Features Royal Blue tournament felt, 60fps physics, ghost-ball laser aim, online rooms, smart AI, and 150 trick-shot stages.',
    keywords:
      'بلياردو 8-Ball, لعبة بلياردو أونلاين, بلياردو مجاني, بلياردو بدون تحميل, Royal 8-Ball Pool, play pool online free, JuzoorPlay',
    ogImage: '/assets/aistudio/IMG-20261226-WA0009_bc7809ee.jpg',
    genreAr: 'ألعاب رياضية واستراتيجية أونلاين',
    genreEn: 'Sports & Multiplayer Billiards',
    howToPlayAr: [
      'اختر نمط اللعب: تحدي الذكاء الاصطناعي، غرفة خاصة مع صديق، أو لعب مباشر أونلاين.',
      'اسحب العصا أو المؤشر لتحديد زاوية الضربة مع تتبع خط الكرة الشبحية.',
      'اضبط قوة التسديدة بسحب شريط القوة للخلف ثم أفلت لتنفيذ الضربة.',
      'أدخل كرات مجموعتك (كاملة أو مخططة) ثم أسقط الكرة السوداء رقم 8 للفوز.',
    ],
    howToPlayEn: [
      'Choose Smart AI, Private Friend Room, or Live Online matchmaking.',
      'Aim your cue along the ghost-ball trajectory line for precise bank shots.',
      'Pull back the power meter to control shot strength and release to strike.',
      'Pot all solids or stripes first, then sink the black 8-ball to win.',
    ],
    featuresAr: [
      'فيزياء تصادم واقعية بسرعة 60 إطاراً في الثانية وأصوات اصطدام متدرجة.',
      'طاولات ملكية بألوان متعددة ومؤشر ليزر للكرة الشبحية.',
      '150 مرحلة مهارات وتحديات متدرجة الصعوبة.',
      'لعب أونلاين مباشر مع الأصدقاء عبر رمز غرفة من 4 أرقام.',
    ],
    featuresEn: [
      'Authentic 60fps elastic collision physics with velocity-scaled audio clacks.',
      'Emerald and royal-blue felt tables with precision ghost-ball aiming.',
      '150 progressive trick-shot and skill stages.',
      'Real-time online multiplayer via shareable 4-digit room codes.',
    ],
    faqAr: [
      {
        q: 'هل يمكن لعب بلياردو 8-Ball على الجوال بدون تحميل؟',
        a: 'نعم، اللعبة مصممة للعمل باللمس والماوس مباشرة في المتصفح بسلاسة عالية دون تنزيل أي تطبيق.',
      },
    ],
    relatedPaths: ['/games/chess', '/games/ludo', '/games/archery', '/games/helix', '/arena'],
  },
  {
    path: '/games/chess',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.95',
    changefreq: 'weekly',
    view: 'strategy_zone',
    gameId: 'chess',
    gameZone: 'strategy_zone',
    nameAr: 'الشطرنج الملكي 3D',
    nameEn: 'Royal Staunton 3D Chess',
    titleAr: 'لعبة الشطرنج الملكي 3D أونلاين مجاناً | JuzoorPlay',
    titleEn: 'Play Royal 3D Chess Online Free | JuzoorPlay',
    descriptionAr:
      'العب الشطرنج الملكي 3D مجاناً أونلاين في JuzoorPlay بقواعد كاملة (التبييت والترقية والأخذ بالتجاوز)، 3 مستويات ذكاء اصطناعي، وغرف لعب خاصة مع الأصدقاء.',
    descriptionEn:
      'Play Royal Staunton 3D Chess free online on JuzoorPlay. Full chess rules including castling & en passant, 3 AI levels, board themes, and online rooms.',
    keywords:
      'شطرنج 3D, لعبة شطرنج أونلاين, شطرنج مجاني, شطرنج ضد الكمبيوتر, شطرنج مع الأصدقاء, Royal 3D Chess, play chess online free, JuzoorPlay',
    ogImage: '/assets/aistudio/IMG-20261226-WA0011_9176fd06.jpg',
    genreAr: 'ألعاب الطاولة والاستراتيجية',
    genreEn: 'Strategy Board Game',
    howToPlayAr: [
      'ابدأ مباراة ضد الذكاء الاصطناعي أو أنشئ رابط دعوة خاصاً لصديقك أونلاين.',
      'اضغط على أي قطعة لرؤية جميع النقلات القانونية المتاحة على الرقعة.',
      'استخدم قواعد التبييت والترقية والأخذ بالتجاوز لتعزيز موقعك الهجومي.',
      'حاصر ملك الخصم ونفّذ الكش مات للفوز بالمباراة.',
    ],
    howToPlayEn: [
      'Start against 3 AI difficulty levels or share a private room link online.',
      'Select any piece to highlight all legal moves clearly on the board.',
      'Use castling, pawn promotion, and en passant tactics like a pro.',
      'Trap the opponent king in checkmate to claim victory.',
    ],
    featuresAr: [
      'قواعد شطرنج رسمية كاملة مع التحقق التلقائي من الكش والكش مات.',
      'قطع ستونتون فاخرة و3 سمات بصرية أنيقة للرقعة.',
      'ذكاء اصطناعي ذكي بـ 3 مستويات: سهل، متوسط، وصعب.',
      'مباريات أونلاين متزامنة مع الأصدقاء من أي جهاز.',
    ],
    featuresEn: [
      'Complete official chess rules with automatic check and checkmate detection.',
      'Luxury Staunton piece styling with 3 distinct board themes.',
      'Smart AI opponent featuring Easy, Medium, and Hard difficulty modes.',
      'Cross-device live online multiplayer via instant invite links.',
    ],
    faqAr: [
      {
        q: 'هل تدعم لعبة الشطرنج الملكي اللعب مع صديق على هاتف آخر؟',
        a: 'نعم، اختر إنشاء غرفة خاصة وشارك الرابط أو الرقم المكون من 4 أرقام ليبدأ اللعب الفوري أونلاين.',
      },
    ],
    relatedPaths: ['/games/pool', '/games/ludo', '/games/archery', '/games/math', '/arena'],
  },
  {
    path: '/games/ludo',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.9',
    changefreq: 'weekly',
    view: 'strategy_zone',
    gameId: 'ludo',
    gameZone: 'strategy_zone',
    nameAr: 'لودو الملكي العالمي 3D',
    nameEn: 'Royal Ludo 4-Player Pro',
    titleAr: 'لعبة لودو الملكي 3D أونلاين مجاناً | JuzoorPlay',
    titleEn: 'Play Royal Ludo 3D Online Free | JuzoorPlay',
    descriptionAr:
      'العب لودو الملكي 3D مجاناً حتى 4 لاعبين في JuzoorPlay: نرد تفاعلي، قواعد كلاسيكية كاملة، لعب جماعي على نفس الجهاز أو أونلاين وضد الذكاء الاصطناعي.',
    descriptionEn:
      'Play Royal Ludo 3D free for up to 4 players on JuzoorPlay. Features animated dice, classic capture rules, AI opponents, local pass-and-play, and online.',
    keywords:
      'لعبة لودو, لودو أونلاين, لودو 4 لاعبين, لودو مجاني, Royal Ludo 3D, play ludo online free, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب عائلية ولوحية أونلاين',
    genreEn: 'Board & Family Multiplayer',
    howToPlayAr: [
      'ارمِ النرد عند دورك واحصل على رقم 6 لإخراج أحد أحجارك من القاعدة.',
      'حرّك أحجارك عبر المسار حول اللوحة وتجنّب الوقوع تحت مطاردة الخصوم.',
      'أسقط حجر المنافس لإرجاعه إلى البداية واحصل على رمية إضافية.',
      'أدخل جميع أحجارك الأربعة إلى منطقة البيت الذهبية أولاً للفوز.',
    ],
    howToPlayEn: [
      'Roll the dice on your turn and roll a 6 to unlock a token from home.',
      'Advance your tokens around the track using safe squares strategically.',
      'Capture rival tokens to send them back and earn a bonus roll.',
      'Bring all 4 of your tokens into the center home triangle first to win.',
    ],
    featuresAr: [
      'دعم حتى 4 لاعبين أونلاين، محلياً، أو ضد الذكاء الاصطناعي.',
      'تصميم ملكي فخم وتأثيرات حركة ناعمة للنرد والأحجار.',
      'مناطق أمان وقواعد احتساب الدور الإضافي الكاملة.',
      'تعمل بسرعة على الهواتف والكمبيوتر بدون تثبيت.',
    ],
    featuresEn: [
      'Supports up to 4 players via online rooms, local play, or smart AI.',
      'Royal board aesthetic with crisp dice physics and token animations.',
      'Classic safe zones, bonus rolls on 6s, and capture mechanics.',
      'Instant browser play on phones and desktop with zero installation.',
    ],
    relatedPaths: ['/games/chess', '/games/pool', '/games/archery', '/games/helix', '/arena'],
  },
  {
    path: '/games/archery',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.9',
    changefreq: 'weekly',
    view: 'strategy_zone',
    gameId: 'archery',
    gameZone: 'strategy_zone',
    nameAr: 'بطولة الرماية والسهام الملكية 3D',
    nameEn: 'Royal Archery & Darts Pro',
    titleAr: 'لعبة الرماية والسهام الملكية 3D مجاناً | JuzoorPlay',
    titleEn: 'Play Royal Archery & Darts 3D Free | JuzoorPlay',
    descriptionAr:
      'اختبر دقة تصويبك في بطولة الرماية والسهام الملكية 3D بـ JuzoorPlay: تأثير الرياح، أهداف ثابتة ومتحركة، وحساب نقاط Bullseye مباشر بدون تحميل.',
    descriptionEn:
      'Test your aim in Royal Archery & Darts 3D free on JuzoorPlay. Features dynamic wind physics, moving targets, bow draw precision, and instant browser play.',
    keywords:
      'لعبة رماية السهام, رماية 3D, لعبة دارتس, قوس وسهم أونلاين, Royal Archery 3D, darts game free, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب دقة ورياضة 3D',
    genreEn: '3D Sports & Precision',
    howToPlayAr: [
      'اسحب القوس أو وجّه السهم مع مراقبة اتجاه وسرعة الرياح الظاهرة أعلى الشاشة.',
      'اضبط زاوية التصويب لتعويض الانحراف والجاذبية نحو منتصف الهدف.',
      'أفلت في اللحظة المناسبة لإصابة الدائرة الذهبية (Bullseye) وأعلى النقاط.',
      'اجمع أعلى مجموع نقاط عبر الجولات للفوز بالبطولة.',
    ],
    howToPlayEn: [
      'Draw the bow and check the live wind speed indicator before releasing.',
      'Compensate your aim for distance gravity and crosswind drift.',
      'Release cleanly to strike the golden bullseye for maximum points.',
      'Beat moving targets and climb the highest total score across rounds.',
    ],
    featuresAr: [
      'تصويب ثلاثي الأبعاد دقيق مع محاكاة الرياح والجاذبية.',
      'تنوع بين الرماية بالقوس والدارتس في ساحات ملكية.',
      'تحكم سهل باللمس والماوس مع ردود فعل بصرية فورية.',
      'لعب مجاني مباشر دون تسجيل أو تحميل.',
    ],
    featuresEn: [
      'Precision 3D projectile physics with real wind and gravity effects.',
      'Combines royal bow archery and classic dartboard accuracy challenges.',
      'Responsive touch and mouse aiming with crisp hit feedback.',
      'Instant free browser gameplay with no sign-up required.',
    ],
    relatedPaths: ['/games/pool', '/games/helix', '/games/magnetic-sling', '/games/reaction', '/arena'],
  },
  {
    path: '/games/helix',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.95',
    changefreq: 'weekly',
    view: 'strategy_zone',
    gameId: 'helix',
    gameZone: 'strategy_zone',
    nameAr: 'تدمير البرج الحلزوني 3D',
    nameEn: 'Neon Helix Smash 3D',
    titleAr: 'لعبة تدمير البرج الحلزوني 3D نيون | JuzoorPlay',
    titleEn: 'Play Neon Helix Smash 3D Free | JuzoorPlay',
    descriptionAr:
      'العب تدمير البرج الحلزوني 3D مجاناً في JuzoorPlay: حرّك البرج، اكسر الحلقات النيونية بسرعة 60 FPS، تجنّب مناطق الخطر الحمراء، وحقق كومبو خارق!',
    descriptionEn:
      'Play Neon Helix Smash 3D free online on JuzoorPlay. Smooth 60fps Three.js tower rotation, shatter neon rings, avoid red traps, and trigger fireball combos.',
    keywords:
      'تدمير البرج الحلزوني 3D, لعبة helix jump, برج نيون 3D, لعبة كرة تحطيم الحلقات, Neon Helix Smash 3D, JuzoorPlay',
    ogImage: '/assets/aistudio/IMG-20261227-WA0000_37f10c0e.jpg',
    genreAr: 'ألعاب 3D وأركيد نيون',
    genreEn: '3D Arcade Tower Smash',
    howToPlayAr: [
      'اسحب يميناً أو يساراً (أو استخدم مفاتيح الأسهم) لتدوير البرج الحلزوني بسلاسة.',
      'وجّه الكرة المضيئة لتمر عبر الفتحات أو اضغط لتسريع النزول وتدمير الحلقات الآمنة.',
      'تجنّب الهبوط على القطع الحمراء الخطرة حتى لا تخسر الجولة.',
      'اختراق عدة حلقات متتالية يشحن وضع الكرة النارية الذي يحطم حتى القطع الصعبة.',
    ],
    howToPlayEn: [
      'Swipe left or right (or use arrow keys) to spin the vertical neon tower smoothly.',
      'Drop through open gaps or smash safe neon platforms to descend faster.',
      'Avoid hitting bright red hazard segments or your run ends.',
      'Chain multi-ring drops to ignite fever mode and shatter through rings with combos.',
    ],
    featuresAr: [
      'محرك WebGL / Three.js محسّن مع إعادة تدوير الكائنات لأداء 60 FPS ثابت.',
      'حلقات نيون زمردية وسماوية وبنفسجية متوهجة مع مؤثرات تحطيم مذهلة.',
      'مستويات متصاعدة وتحدي كومبو متواصل بدون أي تقطيع على الهواتف.',
      'تحكم سلس باللمس والماوس والكيبورد.',
    ],
    featuresEn: [
      'Optimized Three.js engine with object pooling for rock-solid 60fps gameplay.',
      'Glowing emerald, cyan, and violet neon rings with crisp shatter effects.',
      'Escalating levels and combo multiplier tuned for mobile zero-lag performance.',
      'Effortless touch drag, mouse, and keyboard controls.',
    ],
    relatedPaths: ['/games/magnetic-sling', '/games/brick-breaker', '/games/floor-lava', '/arena', '/games'],
  },

  // --- Arcade Action (4) ---
  {
    path: '/games/magnetic-sling',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.95',
    changefreq: 'weekly',
    view: 'arcade',
    gameId: 'magnetic_sling',
    gameZone: 'arcade',
    nameAr: 'المغناطيس المداري 3D',
    nameEn: 'Neon Magnetic Sling 3D',
    titleAr: 'لعبة المغناطيس المداري 3D نيون | JuzoorPlay',
    titleEn: 'Play Neon Magnetic Sling 3D Free | JuzoorPlay',
    descriptionAr:
      'انطلق عبر الفضاء النيوني في لعبة المغناطيس المداري 3D على JuzoorPlay: التقط مدار الكواكب بالضغط، أفلت في التوقيت المثالي للانطلاق بالزخم، وحطم رقمك القياسي.',
    descriptionEn:
      'Swing through glowing 3D space in Neon Magnetic Sling free on JuzoorPlay. Hold to lock into planet orbits, release at the perfect tangent, and chain x5 combos.',
    keywords:
      'المغناطيس المداري 3D, Neon Magnetic Sling, لعبة فضاء 3D, لعبة مدارات نيون, ألعاب أركيد مجانية, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب فضاء وأركيد 3D',
    genreEn: '3D Orbital Physics Arcade',
    howToPlayAr: [
      'اضغط واستمر على الشاشة (أو زر الفأرة) عندما تقترب المركبة من كوكب مغناطيسي لالتقاط مداره.',
      'ابقَ ضاغطاً للدوران السلس والمستقر حول الكوكب دون أن تفلت المركبة.',
      'ارفع إصبعك في اللحظة المناسبة لتنطلق المركبة باتجاه المماس نحو الكوكب التالي.',
      'كل انتقال دقيق ومتسلسل يضاعف الزخم والنقاط حتى x5 في عمق الفضاء.',
    ],
    howToPlayEn: [
      'Press and hold the screen (or mouse button) near a magnetic planet to lock into its orbit.',
      'Keep holding to swing smoothly and stably around the orbital ring.',
      'Release at the exact tangent moment to slingshot cleanly toward the next planet.',
      'Chain consecutive clean captures to build speed momentum and x5 score multipliers.',
    ],
    featuresAr: [
      'فيزياء دوران مداري وإطلاق مماسي مضبوط بدقة عالية باللمس والماوس.',
      'رسوم ثلاثية الأبعاد نيونية متوهجة ومؤثرات نجوم وانجراف ضوئي.',
      'نظام كومبو وزخم متصاعد لمكافأة التوقيت المثالي.',
      'تعمل مباشرة في المتصفح بدون أي تحميل.',
    ],
    featuresEn: [
      'Precision orbital capture and tangential launch physics with Pointer Events.',
      'Glowing 3D neon space visuals with starfield trails and orbital halos.',
      'Escalating combo multiplier and golden momentum boosts.',
      'Runs smoothly right in your mobile or desktop browser.',
    ],
    relatedPaths: ['/games/helix', '/games/cosmic-dodge', '/games/laser-defender', '/games/sky-dash', '/games'],
  },
  {
    path: '/games/traffic-master',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.95',
    changefreq: 'weekly',
    view: 'arcade',
    gameId: 'traffic_master',
    gameZone: 'arcade',
    nameAr: 'سيد المرور 3D',
    nameEn: 'Traffic Master 3D',
    titleAr: 'لعبة سيد المرور 3D | Traffic Master 3D | JuzoorPlay',
    titleEn: 'Play Traffic Master 3D Free | JuzoorPlay',
    descriptionAr:
      'العب سيد المرور 3D (Traffic Master 3D) مجاناً في JuzoorPlay: تحكم بحركة السيارات عند التقاطعات ثلاثية الأبعاد، أوقف المركبات وشغّلها بضغطة واحدة، وامنع التصادم!',
    descriptionEn:
      'Play Traffic Master 3D free on JuzoorPlay. Manage busy 3D intersections, tap cars to brake or roll, protect crosswalk pedestrians, and master 10 city stages!',
    keywords:
      'سيد المرور 3D, Traffic Master 3D, لعبة تنظيم المرور, لعبة تقاطع سيارات 3D, ألعاب أركيد مجانية, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب 3D وإدارة المرور',
    genreEn: '3D Traffic Control Arcade',
    howToPlayAr: [
      'اضغط مباشرة على أي سيارة في المدينة لإيقافها، واضغط مجدداً لتنطلق بأمان.',
      'امنع تصادم السيارات داخل التقاطعات أو مع المشاة العابرين لممرات المشاة.',
      'أعطِ الأولوية لسيارات الإسعاف والشرطة لكسب نقاط مضاعفة وتقييم 3 نجوم.',
      'افتح جميع المراحل العشر المتنوعة أو نافس على أعلى نتيجة في التحدي اللانهائي.',
    ],
    howToPlayEn: [
      'Tap or click directly on any vehicle in the 3D city to Stop or Go.',
      'Prevent collisions across intersections, roadworks, and pedestrian crosswalks.',
      'Prioritize emergency ambulances and police cars for bonus points and 3 stars.',
      'Clear 10 escalating city stages or compete for the top score in Endless Rush.',
    ],
    featuresAr: [
      'مدينة ثلاثية الأبعاد نابضة بالحياة مع سيارات متنوعة وإشارات مرور ومشاة.',
      '10 مراحل بتصميم تقاطعات وإضاءة صباحية ومسائية ومطر ليلي نيون + وضع لانهائي.',
      'تحكم لمسي فوري ودقيق بالضغط المباشر على أي مركبة على الهاتف والكمبيوتر.',
      'تقييم بالنجوم وحفظ محلي مجاني 100% في المتصفح.',
    ],
    featuresEn: [
      'Vibrant 3D cityscapes with multi-part vehicles, crosswalks, streetlights & rain.',
      '10 handcrafted stages across crossroads, twin avenues & 4-lane hubs plus Endless mode.',
      'Responsive raycast tap controls engineered for phone touchscreens and desktop mice.',
      '3-star progression and full local score saving — 100% free.',
    ],
    relatedPaths: ['/games/royal-drift', '/games/magnetic-sling', '/games/helix', '/games/sky-dash', '/games'],
  },
  {
    path: '/games/sky-dash',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.9',
    changefreq: 'weekly',
    view: 'arcade',
    gameId: 'sky_dash',
    gameZone: 'arcade',
    nameAr: 'عدّاء السماء نيون',
    nameEn: 'Sky Dash Neon Runner',
    titleAr: 'لعبة عدّاء السماء نيون أونلاين | JuzoorPlay',
    titleEn: 'Play Sky Dash Neon Runner Free | JuzoorPlay',
    descriptionAr:
      'العب عدّاء السماء نيون (Sky Dash) مجاناً في JuzoorPlay: اقفز فوق الفجوات والعقبات في عالم نيون سريع، اجمع العملات، وتفوّق على أرقامك القياسية.',
    descriptionEn:
      'Play Sky Dash Neon Runner free on JuzoorPlay. Sprint across glowing neon rooftops, dodge traps, collect energy orbs, and beat your high score in-browser.',
    keywords:
      'عداء السماء, عداء النيون, Sky Dash, Neon Runner, لعبة جري نيون, ألعاب أركيد مجانية, JuzoorPlay',
    ogImage: '/assets/aistudio/IMG-20261226-WA0007_5c672f8c.jpg',
    genreAr: 'ألعاب جري وأركيد سريع',
    genreEn: 'Endless Neon Runner',
    howToPlayAr: [
      'اضغط على الشاشة أو مفتاح المسافة للقفز فوق الفجوات والحواجز.',
      'استخدم القفز المزدوج عند الحاجة للوصول إلى المنصات العليا.',
      'اجمع الجواهر والعملات المضيئة لرفع رصيد نقاطك.',
      'تزداد السرعة تدريجياً، لذا حافظ على تركيزك لتحقيق أطول مسافة.',
    ],
    howToPlayEn: [
      'Tap the screen or press Space to leap across neon gaps and obstacles.',
      'Use double-jump timing to reach elevated platforms safely.',
      'Collect glowing energy shards along your path to boost your score.',
      'Speed escalates dynamically — survive as far as you can.',
    ],
    featuresAr: [
      'أسلوب لعب سريع وممتع مناسب لجلسات اللعب القصيرة والتحدي اليومي.',
      'تصميم نيون متوهج وحركة سلسة 60 إطاراً في الثانية.',
      'حفظ تلقائي لأعلى نتيجة محلياً على جهازك.',
      'تحكم بلمسة واحدة يعمل بسلاسة على الجوال.',
    ],
    featuresEn: [
      'Fast-paced one-tap runner perfect for quick competitive sessions.',
      'Crisp cyberpunk neon skyline with fluid 60fps animation.',
      'Automatic local high-score tracking.',
      'Ultra-responsive touch and keyboard controls.',
    ],
    relatedPaths: ['/games/floor-lava', '/games/brick-breaker', '/games/magnetic-sling', '/games/royal-drift', '/games'],
  },
  {
    path: '/games/brick-breaker',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.9',
    changefreq: 'weekly',
    view: 'arcade',
    gameId: 'brick_breaker',
    gameZone: 'arcade',
    nameAr: 'تحطيم المكعبات نيون',
    nameEn: 'Brick Breaker Neon',
    titleAr: 'لعبة تحطيم المكعبات نيون مجاناً | JuzoorPlay',
    titleEn: 'Play Brick Breaker Neon Free | JuzoorPlay',
    descriptionAr:
      'العب تحطيم المكعبات نيون المطوّرة في JuzoorPlay: تشكيلات كثيفة 8–11 صفاً، مكعبات مدرّعة (2–5 HP)، قنابل متفجرة، قدرات ليزر وتوسيع وكرات نارية متعددة!',
    descriptionEn:
      'Play upgraded Brick Breaker Neon free on JuzoorPlay. Dense 8–11 row neon grids, armored multi-hit bricks, bomb blasts, lasers, multiball, and combo hype.',
    keywords:
      'تحطيم المكعبات نيون, Brick Breaker Neon, لعبة كسر الطوب, لعبة الكرة والمضرب, ألعاب أركيد مجانية, JuzoorPlay',
    ogImage: '/assets/aistudio/IMG-20261226-WA0005_adf5146b.jpg',
    genreAr: 'ألعاب أركيد كلاسيكية مطوّرة',
    genreEn: 'Neon Arcade Brick Breaker',
    howToPlayAr: [
      'حرّك المضرب يميناً ويساراً باللمس أو الماوس لإبقاء الكرة في الملعب.',
      'حطّم المكعبات المدرّعة التي تحتاج عدة ضربات واستهدف مكعبات القنابل 💣 لتفجير محيطها.',
      'التقط كبسولات القوى الساقطة: ليزر، توسيع المضرب، x3 كرات، أو الكرة النارية.',
      'امسح جميع صفوف المكعبات للتقدم إلى مراحل أصعب وأكثر حماساً.',
    ],
    howToPlayEn: [
      'Slide your paddle left or right with touch or mouse to keep the ball alive.',
      'Crack armored multi-hit bricks (2–5 HP) and detonate bomb bricks for chain blasts.',
      'Catch falling power-up capsules: Laser, Wide Paddle, x3 Multiball, and Fireball.',
      'Clear every dense neon row to advance to tougher high-combo stages.',
    ],
    featuresAr: [
      'تشكيلات كثيفة من 8 إلى 11 صفاً مع مكعبات مدرّعة تُظهر حالتها بالأرقام والتشققات.',
      'كبسولات طاقة واضحة وتوزيع متوازن لتعدد الكرات لإطالة متعة اللعب.',
      'مكعبات متفجرة ونظام كومبو تحفيزي ديناميكي.',
      'واجهة جوال نظيفة مع أزرار تحكم وصوت ثابتة.',
    ],
    featuresEn: [
      'Dense 8–11 row grids with armored 2–5 HP bricks showing visible crack damage.',
      'Balanced power-up capsules including lasers, fireball, and x3 multiball.',
      'Explosive chain-reaction bomb bricks and live combo hype callouts.',
      'Clean mobile-ready HUD with accessible pause and sound controls.',
    ],
    relatedPaths: ['/games/helix', '/games/smash-blast', '/games/sky-dash', '/games/cosmic-dodge', '/games'],
  },
  {
    path: '/games/cosmic-dodge',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.85',
    changefreq: 'weekly',
    view: 'arcade',
    gameId: 'cosmic_dodge',
    gameZone: 'arcade',
    nameAr: 'حارس الفضاء',
    nameEn: 'Cosmic Dodge',
    titleAr: 'لعبة حارس الفضاء أونلاين مجاناً | JuzoorPlay',
    titleEn: 'Play Cosmic Dodge Space Game Free | JuzoorPlay',
    descriptionAr:
      'العب حارس الفضاء (Cosmic Dodge) مجاناً في JuzoorPlay: تفادَ النيازك والكويكبات المشتعلة، اجمع الطاقة النجمية، واختبر سرعة بديهتك في الفضاء المفتوح.',
    descriptionEn:
      'Play Cosmic Dodge free in your browser on JuzoorPlay. Pilot your starship past incoming asteroids, gather energy cores, and survive escalating cosmic waves.',
    keywords:
      'حارس الفضاء, Cosmic Dodge, لعبة تفادي النيازك, ألعاب فضاء مجانية, ألعاب أركيد, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب فضاء وسرعة بديهة',
    genreEn: 'Space Survival Arcade',
    howToPlayAr: [
      'حرّك مركبتك الفضائية لتفادي الكويكبات والنيازك القادمة من جميع الاتجاهات.',
      'اجمع نقاط الطاقة المضيئة لرفع النتيجة وتفعيل الدروع.',
      'اقترب بحذر من حواف الكويكبات للحصول على نقاط تفادٍ إضافية.',
      'ابقَ على قيد الحياة لأطول وقت ممكن مع تزايد كثافة الموجات.',
    ],
    howToPlayEn: [
      'Steer your spacecraft smoothly to weave through incoming asteroid showers.',
      'Collect glowing energy cores for bonus points and shield protection.',
      'Stay alert as wave speed and meteor density ramp up every few seconds.',
      'Survive as long as possible to set a new personal galaxy record.',
    ],
    featuresAr: [
      'تحكم سلس واستجابة لحظية مناسبة للهاتف والماوس ولوحة المفاتيح.',
      'موجات فضائية متصاعدة تختبر تركيزك وردة فعلك.',
      'تأثيرات فضائية نيونية جذابة وأداء خفيف بدون تحميل.',
      'حفظ فوري لأعلى نتيجة محلياً.',
    ],
    featuresEn: [
      'Snappy steering built for touch screens, mouse, and keyboard play.',
      'Progressive asteroid waves pushing reflex speed higher over time.',
      'Lightweight neon space atmosphere with zero downloads.',
      'Instant local best-score persistence.',
    ],
    relatedPaths: ['/games/laser-defender', '/games/magnetic-sling', '/games/sky-dash', '/games/lightning-reflex', '/games'],
  },

  // --- Adrenaline Zone (4) ---
  {
    path: '/games/royal-drift',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.95',
    changefreq: 'weekly',
    view: 'adrenaline',
    gameId: 'royal_drift',
    gameZone: 'adrenaline',
    nameAr: 'سباق الدريفت الملكي 3D',
    nameEn: 'Royal Neon Drift 3D',
    titleAr: 'لعبة سباق الدريفت الملكي 3D مجاناً | JuzoorPlay',
    titleEn: 'Play Royal Neon Drift 3D Racing Free | JuzoorPlay',
    descriptionAr:
      'العب سباق الدريفت الملكي 3D مجاناً في JuzoorPlay: 4 حلبات بإنعكاسات المطر، 100 مرحلة بطولة، قفزات، تدمير بالنيترو، 5 سيارات، وسباق أونلاين أو شاشة مقسمة.',
    descriptionEn:
      'Play Royal Neon Drift 3D free on JuzoorPlay. 4 wet-asphalt 3D worlds, 100 career stages, jump ramps, nitro takedowns, 5 tunable cars, and 2P split-screen.',
    keywords:
      'سباق الدريفت الملكي 3D, لعبة سباق سيارات 3D, لعبة دريفت مجانية, سباق أونلاين, Royal Neon Drift 3D, car racing game free, JuzoorPlay',
    ogImage: '/assets/aistudio/IMG-20261226-WA0001_906ac5dd.jpg',
    genreAr: 'ألعاب سباق سيارات 3D',
    genreEn: '3D Drift Racing',
    howToPlayAr: [
      'اختر سيارتك من المعرض وحلبة السباق (أو وضع بطولة الـ 100 مرحلة).',
      'استخدم الأسهم أو أزرار اللمس للتحكم في التوجيه والدريفت عند المنعطفات لشحن النيترو.',
      'اضغط النيترو لتجاوز المنافسين وتنفيذ الإطاحات السريعة أو القفز فوق المنحدرات.',
      'اعبر خط النهاية أولاً لفتح سيارات وترقيات جديدة.',
    ],
    howToPlayEn: [
      'Pick your hypercar and choose from 4 dynamic 3D tracks or 100 career stages.',
      'Drift smoothly through neon turns to charge your nitro boost gauge.',
      'Fire nitro to hit jump ramps, overtake rivals, and score takedowns.',
      'Cross the finish line first to unlock upgrades and tougher championships.',
    ],
    featuresAr: [
      '4 حلبات ثلاثية الأبعاد بإنعكاسات المطر والنيون والليل.',
      '100 مرحلة بطولة مع معرض تطوير لـ 5 سيارات خارقة.',
      'سباق فردي، شاشة مقسمة للاعبين، وغرف أونلاين.',
      'فيزياء دريفت حماسية وسرعة سلسة مباشرة من المتصفح.',
    ],
    featuresEn: [
      '4 dynamic 3D wet-asphalt worlds with glowing neon reflections.',
      '100 career stages plus a garage featuring 5 upgradeable hypercars.',
      'Solo racing, 2-player split-screen, and online multiplayer rooms.',
      'High-speed drift physics optimized for smooth browser racing.',
    ],
    relatedPaths: ['/games/floor-lava', '/games/sky-dash', '/games/helix', '/games/smash-blast', '/games'],
  },
  {
    path: '/games/floor-lava',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.95',
    changefreq: 'weekly',
    view: 'adrenaline',
    gameId: 'floor_lava',
    gameZone: 'adrenaline',
    nameAr: 'الهروب من الحمم',
    nameEn: 'Floor is Lava Escape',
    titleAr: 'لعبة الهروب من الحمم أونلاين مجاناً | JuzoorPlay',
    titleEn: 'Play Floor is Lava Escape Free | JuzoorPlay',
    descriptionAr:
      'العب الهروب من الحمم (Floor is Lava) مجاناً في JuzoorPlay: اقفز بين المنصات الصاعدة بسرعة، تفادَ الحمم المشتعلة، وحطّم رقمك القياسي قبل أن تبتلعك النيران!',
    descriptionEn:
      'Play Floor is Lava free in your browser on JuzoorPlay. Climb fast across crumbling platforms, stay ahead of rising molten lava, and survive endless rounds.',
    keywords:
      'الهروب من الحمم, Floor is Lava, لعبة حمم بركانية, لعبة قفز منصات, ألعاب أدرينالين, JuzoorPlay',
    ogImage: '/assets/aistudio/IMG-20261226-WA0008_ed9e8748.jpg',
    genreAr: 'ألعاب أكشن وقفز منصات',
    genreEn: 'Survival Platformer',
    howToPlayAr: [
      'تحرّك بسرعة يميناً ويساراً واقفز بدقة فوق المنصات الآمنة المرتفعة.',
      'لا تتوقف طويلاً على منصة واحدة لأن الحمم البركانية ترتفع باستمرار.',
      'تجنّب الفجوات والمنصات المتساقطة واجمع النقاط الإضافية.',
      'كل ارتفاع جديد يزيد الصعوبة والحماس — نافس نفسك للوصول لأعلى طابق.',
    ],
    howToPlayEn: [
      'Move swiftly and jump precisely onto higher safe platforms.',
      'Never hesitate — rising molten lava closes in from below constantly.',
      'Watch out for narrow ledges and collapsing platforms as you climb.',
      'Set higher altitude records with every intense escape run.',
    ],
    featuresAr: [
      'وتيرة حماسية متصاعدة ترفع الأدرينالين من الثانية الأولى.',
      'مؤثرات بصرية نارية مشوّقة متجاوبة مع شاشات الجوال.',
      'بدء فوري وإعادة سريعة للجولة بلمسة واحدة.',
      'مجانية بالكامل وبدون أي تحميل.',
    ],
    featuresEn: [
      'High-tension vertical survival climb right from the first second.',
      'Fiery atmospheric effects tuned cleanly for mobile displays.',
      'Instant one-tap restarts for addictive chase-the-record loops.',
      '100% free browser gameplay with zero downloads.',
    ],
    relatedPaths: ['/games/sky-dash', '/games/royal-drift', '/games/troll-bridge', '/games/lightning-reflex', '/games'],
  },
  {
    path: '/games/freefall-panic',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.95',
    changefreq: 'weekly',
    view: 'adrenaline',
    gameId: 'freefall_panic',
    gameZone: 'adrenaline',
    nameAr: 'السقوط المرعب',
    nameEn: 'Freefall Panic',
    titleAr: 'لعبة السقوط المرعب (Freefall Panic) أونلاين مجاناً | JuzoorPlay',
    titleEn: 'Play Freefall Panic (9:16 Vertical Arcade) Free | JuzoorPlay',
    descriptionAr:
      'العب السقوط المرعب (Freefall Panic) مجاناً بتصميم عمودي مخصص للهاتف وShorts/TikTok: راوغ المسامير والشفرات والطيور الغاضبة، اختبئ في المخابئ الآمنة، واستمتع بتعبيرات الوجه الكوميدية!',
    descriptionEn:
      'Play Freefall Panic free in portrait 9:16 mode on JuzoorPlay: dodge spikes, spinning saws, fireballs & angry birds, duck into side hideouts during storms, and laugh at dynamic panic expressions!',
    keywords:
      'السقوط المرعب, Freefall Panic, العاب عمودية, العاب Shorts, العاب موبايل مجانية, JuzoorPlay',
    ogImage: '/assets/aistudio/IMG-20261226-WA0008_ed9e8748.jpg',
    genreAr: 'ألعاب أكشن عمودية سريعة',
    genreEn: 'Vertical Survival Arcade',
    howToPlayAr: [
      'اسحب بإصبعك يميناً ويساراً أو استخدم الأسهم لتفادي المسامير والشفرات الدوارة والصخور المشتعلة والطيور الغاضبة.',
      'عند اقتراب عاصفة عوائق سريعة، ادخل إلى المخبأ الجانبي الآمن 🛡️ للاحتماء ومضاعفة نقاطك.',
      'راقب تعبيرات وجه الشخصية المضحكة وهي تصرخ أو تتصبب عرقاً عند الاقتراب من الخطر أو تبتسم بارتياح داخل المخبأ.',
      'اجمع أقصى عمق بالأمتار وحطّم رقمك القياسي المحلي بضغطة إعادة فورية.',
    ],
    howToPlayEn: [
      'Swipe left/right or use arrow keys to dodge spikes, spinning saws, flaming rocks, and angry birds.',
      'When an obstacle storm approaches, duck into the glowing green side Hideout 🛡️ for safety and bonus multipliers.',
      'Enjoy live reactive expressions—bulging terror, cold sweat near-misses, relieved smiles, and dizzy crash stars.',
      'Push your depth record in meters and hit 1-tap instant replay to beat your personal best.',
    ],
    featuresAr: [
      'تصميم عمودي 9:16 مثالي لشاشات الهواتف والتصوير لمقاطع Shorts وTikTok.',
      'ميزة الاختباء الجانبية ومضاعفات النتيجة حتى x8 أثناء عواصف العوائق.',
      'مؤثرات صوتية كوميدية مولّدة بالكامل عبر Web Audio API مع زر كتم فوري.',
      'عداد عمق بالأمتار ورقم قياسي محفوظ محلياً مع إعادة لعب بضغطة واحدة.',
    ],
    featuresEn: [
      'Portrait-first 9:16 stage tuned for one-handed mobile play and Shorts/TikTok capture.',
      'Tactical side Hide Zones with score multipliers up to x8 during obstacle barrages.',
      '100% procedural Web Audio API funny scream, relief sigh, and cartoon boing/bonk sounds.',
      'Live meter depth counter, local high score tracking, and instant 1-tap replay.',
    ],
    relatedPaths: ['/games/floor-lava', '/games/royal-drift', '/games/sky-dash', '/games/troll-bridge', '/games'],
  },
  {
    path: '/games/smash-blast',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.85',
    changefreq: 'weekly',
    view: 'adrenaline',
    gameId: 'smash_blast',
    gameZone: 'adrenaline',
    nameAr: 'تفجير الصناديق',
    nameEn: 'Smash & Blast Mania',
    titleAr: 'لعبة تفجير الصناديق أونلاين مجاناً | JuzoorPlay',
    titleEn: 'Play Smash & Blast Mania Free | JuzoorPlay',
    descriptionAr:
      'فجّر الصناديق والكتل المتطابقة في لعبة تفجير الصناديق (Smash & Blast Mania) مجاناً على JuzoorPlay مع سلاسل كومبو متفجرة ومراحل مليئة بالتحدي.',
    descriptionEn:
      'Play Smash & Blast Mania free on JuzoorPlay. Trigger chain explosions, match glowing blocks, unlock power blasts, and chase high combo scores.',
    keywords:
      'تفجير الصناديق, Smash & Blast Mania, لعبة تفجير المكعبات, ألعاب بازل أكشن, ألعاب مجانية, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب أكشن وألغاز متفجرة',
    genreEn: 'Action Blast Puzzle',
    howToPlayAr: [
      'انقر على المجموعات أو الصناديق المستهدفة لتفجيرها وإحداث تفاعل متسلسل.',
      'اصنع مجموعات أكبر لتوليد انفجارات خاصة تمسح صفوفاً كاملة.',
      'حقق عدد النقاط المطلوب قبل نفاد الحركات أو الوقت.',
      'تابع التفاعلات المتتالية لمضاعفة الكومبو وتحطيم أعلى نتيجة.',
    ],
    howToPlayEn: [
      'Tap connected crates and clusters to detonate explosive combos.',
      'Create larger chains to unleash row-clearing blast specials.',
      'Hit target goals before the timer or move budget runs out.',
      'Keep chain reactions flowing to rack up huge score multipliers.',
    ],
    featuresAr: [
      'انفجارات بصرية مُرضية ومؤثرات اهتزاز خفيفة تعزز متعة اللعب.',
      'مراحل متجددة تجمع بين السرعة والتخطيط الذكي.',
      'سهلة التعلم ومناسبة لجميع الأعمار.',
      'تعمل بسلاسة على الهواتف بدون تنزيل.',
    ],
    featuresEn: [
      'Juicy blast animations and responsive particle feedback.',
      'Escalating levels blending quick action with smart planning.',
      'Easy to pick up and satisfying for all ages.',
      'Instant browser play with zero app download.',
    ],
    relatedPaths: ['/games/brick-breaker', '/games/floor-lava', '/games/helix', '/games/royal-drift', '/games'],
  },
  {
    path: '/games/lightning-reflex',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.85',
    changefreq: 'weekly',
    view: 'adrenaline',
    gameId: 'lightning_reflex',
    gameZone: 'adrenaline',
    nameAr: 'ضربة البرق',
    nameEn: 'Lightning Reflex',
    titleAr: 'لعبة ضربة البرق واختبار سرعة البديهة | JuzoorPlay',
    titleEn: 'Play Lightning Reflex Speed Test Free | JuzoorPlay',
    descriptionAr:
      'اختبر سرعة رد فعلك بالملي ثانية في لعبة ضربة البرق (Lightning Reflex) على JuzoorPlay: اضغط فور وميض البرق وتحدّ أصدقاءك بأسرع استجابة.',
    descriptionEn:
      'Test your millisecond reaction speed in Lightning Reflex free on JuzoorPlay. Strike on the flash, beat false starts, and climb your fastest reflex record.',
    keywords:
      'ضربة البرق, Lightning Reflex, اختبار سرعة رد الفعل, سرعة البديهة, reaction speed game, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب سرعة رد الفعل',
    genreEn: 'Reflex Speed Challenge',
    howToPlayAr: [
      'ركّز في منتصف الشاشة وانتظر إشارة الوميض البرقي دون الضغط المبكر.',
      'فور ظهور الإشارة، اضغط بأسرع ما يمكن لتسجيل زمن استجابتك بالملي ثانية.',
      'تجنّب الأخطاء أو الخدع البصرية التي تخصم من سلسلة انتصاراتك.',
      'أعد المحاولة وحاول النزول بزمن استجابتك إلى أرقام قياسية عالمية.',
    ],
    howToPlayEn: [
      'Stay locked in and wait for the lightning cue without jumping early.',
      'Tap the instant the signal flashes to log your millisecond speed.',
      'Avoid false starts and decoy signals that break your streak.',
      'Retry instantly to shave milliseconds off your personal record.',
    ],
    featuresAr: [
      'قياس دقيق لسرعة الاستجابة بالملي ثانية مع متابعة أفضل رقم.',
      'تحفيز بصري سريع يرفع التركيز الذهني والانتباه.',
      'جولات سريعة جداً مثالية للتحدي بين الأصدقاء.',
      'مجانية 100% ومباشرة من المتصفح.',
    ],
    featuresEn: [
      'Accurate millisecond reaction tracking with local best-time saves.',
      'Sharp high-contrast flashes designed for peak visual focus.',
      'Ultra-quick rounds ideal for challenging friends.',
      '100% free and instant in your web browser.',
    ],
    relatedPaths: ['/games/reaction', '/games/stroop', '/games/cosmic-dodge', '/games/math', '/games'],
  },

  // --- Brain & Focus Gym (4) ---
  {
    path: '/games/sequence',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.85',
    changefreq: 'weekly',
    view: 'brain_gym',
    gameId: 'sequence',
    gameZone: 'brain_gym',
    nameAr: 'تسلسل الذاكرة',
    nameEn: 'Sequence Memory',
    titleAr: 'لعبة تسلسل الذاكرة وتقوية التركيز | JuzoorPlay',
    titleEn: 'Play Sequence Memory Brain Game Free | JuzoorPlay',
    descriptionAr:
      'درّب ذاكرتك البصرية والسمعية في لعبة تسلسل الذاكرة (Sequence Memory) مجاناً على JuzoorPlay: احفظ النمط المتزايد وأعد تكراره بدقة في كل مستوى.',
    descriptionEn:
      'Sharpen short-term memory with Sequence Memory free on JuzoorPlay. Watch the glowing tile pattern grow longer each round and repeat it without mistakes.',
    keywords:
      'تسلسل الذاكرة, Sequence Memory, ألعاب تقوية الذاكرة, ألعاب ذكاء وعقل, تدريب الدماغ مجاناً, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ذكاء وتدريب الذاكرة',
    genreEn: 'Memory & Brain Training',
    howToPlayAr: [
      'شاهد تسلسل المربعات المضيئة والنغمات الصوتية بعناية.',
      'أعد الضغط على نفس المربعات بنفس الترتيب بالضبط.',
      'في كل جولة ناجحة يُضاف مربع جديد لزيادة طول السلسلة.',
      'اصل إلى أعلى مستوى ممكن لمقارنة قوة ذاكرتك.',
    ],
    howToPlayEn: [
      'Watch and listen closely as the glowing tile sequence plays out.',
      'Tap the tiles back in the exact same order.',
      'Every cleared round appends one more step to the chain.',
      'Push your memory span as high as possible.',
    ],
    featuresAr: [
      'تمرين ممتاز للذاكرة القصيرة والتركيز البصري لجميع الأعمار.',
      'مؤثرات صوتية متدرجة تساعد على الحفظ السريع.',
      'حفظ تلقائي لأعلى مستوى وصلت إليه.',
      'بدون تسجيل أو تحميل.',
    ],
    featuresEn: [
      'Effective short-term visual and auditory memory workout.',
      'Melodic tone cues reinforce pattern recall naturally.',
      'Tracks your highest memory streak automatically.',
      'Instant free play with zero sign-up.',
    ],
    relatedPaths: ['/games/math', '/games/stroop', '/games/reaction', '/games/chess', '/games'],
  },
  {
    path: '/games/math',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.85',
    changefreq: 'weekly',
    view: 'brain_gym',
    gameId: 'math',
    gameZone: 'brain_gym',
    nameAr: 'الحساب الذهني السريع',
    nameEn: 'Speed Math Blitz',
    titleAr: 'لعبة الحساب الذهني السريع مجاناً | JuzoorPlay',
    titleEn: 'Play Speed Math Blitz Brain Game Free | JuzoorPlay',
    descriptionAr:
      'طوّر سرعة بديهتك الرياضية في لعبة الحساب الذهني السريع (Speed Math Blitz) على JuzoorPlay: معادلات متتابعة ضد الوقت، سلاسل كومبو، ومستويات ذكاء متصاعدة.',
    descriptionEn:
      'Boost mental arithmetic speed with Speed Math Blitz free on JuzoorPlay. Solve rapid equations against the clock, build combo streaks, and share scores.',
    keywords:
      'الحساب الذهني السريع, Speed Math Blitz, ألعاب رياضيات, تقوية الذكاء, تدريب الحساب مجاناً, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ذكاء ورياضيات سريعة',
    genreEn: 'Mental Math Brain Trainer',
    howToPlayAr: [
      'اقرأ المعادلة الحسابية الظاهرة واختر الإجابة الصحيحة قبل انتهاء المؤقت.',
      'الإجابات المتتالية الصحيحة تضاعف نقاط الكومبو وتمنحك وقتاً إضافياً.',
      'كلما تقدمت تظهر عمليات حسابية أسرع وأكثر تحدياً.',
      'شارك نتيجتك وتحدَّ أصدقاءك في سرعة الحساب الذهني.',
    ],
    howToPlayEn: [
      'Solve each displayed arithmetic equation quickly before time runs out.',
      'Chain correct answers to multiply combo bonuses and earn momentum.',
      'Questions scale smoothly in speed and difficulty as your streak grows.',
      'Challenge friends to beat your top mental math score.',
    ],
    featuresAr: [
      'تقوية حقيقية لسرعة الحساب الذهني للطلاب والكبار.',
      'أسئلة متجددة لا تنتهي في الجمع والطرح والضرب والقسمة.',
      'بطاقة مشاركة أنيقة للنتيجة القياسية.',
      'واجهة بسيطة خالية من التشتيت للتركيز الكامل.',
    ],
    featuresEn: [
      'Engaging arithmetic workout suitable for students and adults alike.',
      'Endless dynamic equations covering addition, subtraction, multiplication, and division.',
      'Built-in score card for friendly challenges.',
      'Clean distraction-free design tuned for rapid focus.',
    ],
    relatedPaths: ['/games/sequence', '/games/stroop', '/games/chess', '/games'],
  },
  {
    path: '/games/reaction',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.9',
    changefreq: 'weekly',
    view: 'brain_gym',
    gameId: 'reaction',
    gameZone: 'brain_gym',
    nameAr: 'تحدي السيوف والجواهر 3D',
    nameEn: 'Royal Blade & Reflex 3D',
    titleAr: 'لعبة تحدي السيوف والجواهر 3D مجاناً | JuzoorPlay',
    titleEn: 'Play Royal Blade & Reflex 3D Free | JuzoorPlay',
    descriptionAr:
      'اقطع الجواهر وتفادَ القنابل في لعبة تحدي السيوف والجواهر 3D (Royal Blade) على JuzoorPlay: حركة سحب سريعة، كومبوهات مذهلة، واختبار حقيقي لسرعة التركيز.',
    descriptionEn:
      'Slice gleaming gems and dodge bombs in Royal Blade & Reflex 3D free on JuzoorPlay. Smooth blade swipe controls, high-speed combos, and precision scoring.',
    keywords:
      'تحدي السيوف والجواهر 3D, Royal Blade, لعبة تقطيع الجواهر, ألعاب سرعة رد الفعل, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب 3D وسرعة بديهة',
    genreEn: '3D Blade Reflex Arcade',
    howToPlayAr: [
      'اسحب إصبعك أو مؤشر الفأرة بسرعة عبر الجواهر والأهداف المتطايرة لقطعها.',
      'تجنّب ضرب القنابل الخطرة حتى لا تنتهي جولتك فوراً.',
      'اقطع أكثر من هدف في حركة سحب واحدة لتحقيق ضربات كومبو مضاعفة.',
      'استمر بالتركيز مع تسارع الموجات لتحقيق أعلى نتيجة.',
    ],
    howToPlayEn: [
      'Swipe across flying gems and targets to slice them cleanly in half.',
      'Avoid slashing hazard bombs that instantly drain your run.',
      'Cut multiple targets in a single sweeping stroke for combo bonuses.',
      'Keep your focus sharp as waves speed up relentlessly.',
    ],
    featuresAr: [
      'استجابة سحب (Swipe) فائقة النعومة على شاشات اللمس والكمبيوتر.',
      'تأثيرات قطع بصرية وصوتية مذهلة تزيد الحماس.',
      'تدريب عملي للتنسيق بين العين واليد وسرعة القرار.',
      'مجانية تماماً وبدون تنزيل.',
    ],
    featuresEn: [
      'Ultra-responsive blade swipe tracking on touch screens and mouse.',
      'Crisp slicing VFX and rewarding combo chimes.',
      'Great workout for hand-eye coordination and split-second timing.',
      'Free instant browser gameplay.',
    ],
    relatedPaths: ['/games/lightning-reflex', '/games/helix', '/games/stroop', '/games/brick-breaker', '/games'],
  },
  {
    path: '/games/stroop',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.85',
    changefreq: 'weekly',
    view: 'brain_gym',
    gameId: 'stroop',
    gameZone: 'brain_gym',
    nameAr: 'تحدي التركيز والألوان',
    nameEn: 'Stroop Color Focus',
    titleAr: 'لعبة تحدي التركيز والألوان (Stroop) | JuzoorPlay',
    titleEn: 'Play Stroop Color Focus Test Free | JuzoorPlay',
    descriptionAr:
      'اختبر قوة تركيز عقلك في لعبة تحدي التركيز والألوان (Stroop) على JuzoorPlay: طابق لون الحبر وتجاهل معنى الكلمة قبل انتهاء الوقت لرفع لياقة دماغك.',
    descriptionEn:
      'Challenge cognitive control with Stroop Color Focus free on JuzoorPlay. Match the ink color instead of reading the word under intense time pressure.',
    keywords:
      'تحدي التركيز والألوان, Stroop Color Focus, اختبار التركيز, ألعاب ذكاء وتنشيط العقل, brain training game, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ذكاء وتركيز بصري',
    genreEn: 'Cognitive Focus Puzzle',
    howToPlayAr: [
      'ستظهر كلمة اسم لون مكتوبة بلون حبر مختلف لتشتيت انتباهك.',
      'اضغط على الزر الذي يمثل لون الحبر الحقيقي وتجاهل معنى الكلمة المكتوبة.',
      'أجب بسرعة ودقة لبناء سلسلة انتصارات متواصلة.',
      'كلما ارتفعت نتيجتك تزداد سرعة التحدي لتمرين العقل بأقصى قوة.',
    ],
    howToPlayEn: [
      'A color word appears painted in a conflicting ink hue to trick your brain.',
      'Select the actual INK color button while ignoring the word text.',
      'Answer fast and accurately to stack streaks and higher scores.',
      'Pacing speeds up as you improve for maximum focus conditioning.',
    ],
    featuresAr: [
      'مبنية على اختبار Stroop العلمي الشهير لقياس التركيز والمرونة الذهنية.',
      'تدعم اللغتين العربية والإنجليزية لتدريب مزدوج ممتع.',
      'نتائج فورية وبطاقة لمشاركة أعلى رقم قياسي.',
      'مناسبة للأطفال والكبار لتنشيط العقل يومياً.',
    ],
    featuresEn: [
      'Inspired by the classic Stroop effect test for cognitive flexibility.',
      'Supports both Arabic and English word modes.',
      'Instant feedback and shareable best-score cards.',
      'Fun daily brain warm-up for every age group.',
    ],
    relatedPaths: ['/games/sequence', '/games/math', '/games/reaction', '/games/lightning-reflex', '/games'],
  },
  {
    path: '/games/arabic-dialects',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.95',
    changefreq: 'weekly',
    view: 'brain_gym',
    gameId: 'arabic_dialects',
    gameZone: 'brain_gym',
    nameAr: 'تحدي اللهجات العربية',
    nameEn: 'Arabic Dialects Challenge',
    titleAr: 'لعبة تحدي اللهجات العربية (1040 مصطلحاً من 19 دولة) | JuzoorPlay',
    titleEn: 'Play Arabic Dialects Challenge (19 Arab Countries) Free | JuzoorPlay',
    descriptionAr:
      'العب تحدي اللهجات العربية مجاناً بتصميم عمودي سريع للهواتف: 1040 مصطلحاً ومثلاً شعبياً من 19 دولة عربية، شخصية المسافر العربي الكوميدية، نطق كرتوني ومؤثرات مرحة!',
    descriptionEn:
      'Play Arabic Dialects Challenge free in portrait mobile mode on JuzoorPlay: 1040 hilarious colloquial phrases from 19 Arab countries, reactive cartoon Traveler, cartoon voice & comedy SFX!',
    keywords:
      'تحدي اللهجات العربية, لعبة اللهجات العربية, كلمات شعبية عربية, ألعاب ثقافية كوميدية, Arabic Dialects Challenge, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب لغوية وثقافية كوميدية',
    genreEn: 'Comedy Language & Culture Quiz',
    howToPlayAr: [
      'اختر اللعب في كل الدول العربية (19 دولة) أو صفِّ حسب المنطقة أو الدولة المفضلة.',
      'اقرأ الكلمة الشعبية واضغط 🔊 لسماع نطقها الصوتي قبل انتهاء عداد الـ 8 ثوانٍ.',
      'اختر المعنى أو الدولة الصحيحة من 4 خيارات لرفع مضاعف الكومبو 🔥 وإسعاد المسافر العربي.',
      'حافظ على أرواحك الـ 3 واحصل على لقبك الكوميدي النهائي وشاركه مع أصدقائك.',
    ],
    howToPlayEn: [
      'Filter across all 19 Arab countries, a specific region, or a single country.',
      'Read the phrase or tap 🔊 for Arabic speech synthesis before the 8-second timer expires.',
      'Pick the right meaning or origin country to stack Combo 🔥 multipliers and confetti!',
      'Keep your 3 hearts intact to earn a hilarious traveler rank card you can share.',
    ],
    featuresAr: [
      '1040 مصطلحاً ومثلاً شعبياً حقيقياً يغطي 19 دولة عربية كاملة.',
      'شخصية المسافر العربي التفاعلية بتعبيرات التفكير والتوتر والفرح والصدمة.',
      'نطق صوتي عبر Web Speech API ومؤثرات كوميدية عبر Web Audio API.',
      'تصميم عمودي 9:16 مثالي للهواتف مع ألقاب فكاهية ومشاركة فورية.',
    ],
    featuresEn: [
      '1040 authentic colloquial terms covering 19 Arab countries.',
      'Reactive Arab Traveler mascot with thinking, sweating, confetti jump & facepalm moods.',
      'Browser Web Speech pronunciation and custom procedural comedy trombone & fanfare SFX.',
      '9:16 portrait layout tuned for mobile with shareable comedy titles.',
    ],
    relatedPaths: ['/languages', '/games/freefall-panic', '/games/stroop', '/games/sequence', '/games'],
  },

  // --- Troll & Space Zone (3) ---
  {
    path: '/games/troll-bridge',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.85',
    changefreq: 'weekly',
    view: 'troll_zone',
    gameId: 'troll_bridge',
    gameZone: 'troll_zone',
    nameAr: 'الجسر الغدّار',
    nameEn: 'Troll Bridge',
    titleAr: 'لعبة الجسر الغدّار — تحدي الترول المضحك | JuzoorPlay',
    titleEn: 'Play Troll Bridge Challenge Free | JuzoorPlay',
    descriptionAr:
      'هل تستطيع عبور الجسر الغدّار دون أن تنخدع؟ العب Troll Bridge مجاناً في JuzoorPlay: فخاخ مفاجئة، ألواح خادعة، وتحديات مضحكة تختبر ذكاءك وهدوء أعصابك.',
    descriptionEn:
      'Can you survive the deceptive Troll Bridge? Play free on JuzoorPlay with surprise traps, crumbling planks, sneaky twists, and laugh-out-loud rage moments.',
    keywords:
      'الجسر الغدار, Troll Bridge, ألعاب ترول مضحكة, ألعاب مستحيلة, ألعاب تحدي الأصدقاء, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب تحدي وترول مضحكة',
    genreEn: 'Troll Trap Challenge',
    howToPlayAr: [
      'تحرّك بحذر فوق ألواح الجسر ولا تثق بكل ما تراه آمناً.',
      'تذكّر مواقع الفخاخ المفاجئة بعد كل محاولة لتتجاوزها بذكاء.',
      'توقّع المقلب قبل حدوثه واضبط توقيت القفز للوصول للضفة الأخرى.',
      'تحدّ أصدقاءك لمعرفة من يعبر الجسر بأقل عدد من المحاولات.',
    ],
    howToPlayEn: [
      'Step carefully across the bridge planks — nothing is as safe as it looks.',
      'Memorize hidden trap triggers after every hilarious surprise fall.',
      'Outsmart sneaky physics twists with well-timed jumps to reach the finish.',
      'Challenge friends to see who finishes with the fewest fails.',
    ],
    featuresAr: [
      'مقالب وفخاخ ذكية وغير متوقعة تضمن الضحك والحماس.',
      'إعادة فورية للجولة دون أي انتظار.',
      'رائعة للتحدي بين الأصدقاء ومشاركة المواقف الطريفة.',
      'مجانية تماماً وبدون تحميل.',
    ],
    featuresEn: [
      'Clever unexpected traps packed with funny troll surprises.',
      'Zero-delay instant respawns so momentum never drops.',
      'Built for laughing with friends and comparing attempts.',
      'Free to play immediately in any browser.',
    ],
    relatedPaths: ['/games/reverse-maze', '/games/floor-lava', '/games/laser-defender', '/games'],
  },
  {
    path: '/games/laser-defender',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.9',
    changefreq: 'weekly',
    view: 'troll_zone',
    gameId: 'laser_defender',
    gameZone: 'troll_zone',
    nameAr: 'حامي المجرة بالليزر 3D',
    nameEn: 'Galactic Laser Defender 3D',
    titleAr: 'لعبة حامي المجرة بالليزر 3D مجاناً | JuzoorPlay',
    titleEn: 'Play Galactic Laser Defender 3D Free | JuzoorPlay',
    descriptionAr:
      'دافع عن المجرة في لعبة حامي المجرة بالليزر 3D على JuzoorPlay: إطلاق ليزر كثيف، شعاع ضخم (Mega Beam)، زعماء فضاء، وأمواج أعداء حماسية بدون تحميل.',
    descriptionEn:
      'Defend the galaxy in Galactic Laser Defender 3D free on JuzoorPlay. Rapid plasma fire, Mega Beam blasts, space enemy waves, and smooth browser action.',
    keywords:
      'حامي المجرة بالليزر 3D, Galactic Laser Defender 3D, لعبة حرب فضاء, لعبة تصويب ليزر, space shooter free, JuzoorPlay',
    ogImage: '/assets/aistudio/IMG-20261226-WA0010_0bf7bbc9.jpg',
    genreAr: 'ألعاب تصويب فضائية 3D',
    genreEn: '3D Space Laser Shooter',
    howToPlayAr: [
      'حرّك سفينتك الفضائية باللمس أو الأسهم لتفادي طلقات الأعداء والنيازك.',
      'أطلق أشعة الليزر لتدمير الأساطيل القادمة قبل وصولها إليك.',
      'اشحن طاقة الشعاع الضخم (Mega Beam) لمسح موجات كاملة دفعة واحدة.',
      'اجمع الترقيات والدروع للاستمرار عبر موجات أصعب وأكثر شراسة.',
    ],
    howToPlayEn: [
      'Slide your fighter via touch or arrow keys to dodge incoming enemy plasma.',
      'Fire relentless laser streams to shatter waves of hostile ships.',
      'Charge your Mega Beam ultimate to vaporize entire formations at once.',
      'Grab weapon upgrades and shields to survive tougher galactic waves.',
    ],
    featuresAr: [
      'مؤثرات ليزر نيونية متفجرة وشعاع ضخم سينمائي.',
      'موجات متدرجة من السفن والنيازك تختبر مهارات التصويب والمناورة.',
      'مناسبة تماماً للهاتف بفضل التحكم السلس بالسحب.',
      'تعمل مجاناً وفوراً داخل المتصفح.',
    ],
    featuresEn: [
      'Dazzling neon laser effects and a cinematic screen-clearing Mega Beam.',
      'Escalating hostile fleets testing both dodging and firepower.',
      'Smooth one-finger drag steering tailored for mobile phones.',
      'Instant free browser action without any download.',
    ],
    relatedPaths: ['/games/cosmic-dodge', '/games/magnetic-sling', '/games/brick-breaker', '/games/troll-bridge', '/games'],
  },
  {
    path: '/games/reverse-maze',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.85',
    changefreq: 'weekly',
    view: 'troll_zone',
    gameId: 'reverse_maze',
    gameZone: 'troll_zone',
    nameAr: 'المتاهة المقلوبة',
    nameEn: 'Reverse Maze',
    titleAr: 'لعبة المتاهة المقلوبة — تحدي التحكم العكسي | JuzoorPlay',
    titleEn: 'Play Reverse Maze Control Challenge Free | JuzoorPlay',
    descriptionAr:
      'العب المتاهة المقلوبة (Reverse Maze) مجاناً في JuzoorPlay: تحكّم معكوس يخدع عقلك! اعبر الجدران الضيقة ووصل إلى المخرج دون أن تصطدم أو تفقد تركيزك.',
    descriptionEn:
      'Play Reverse Maze free on JuzoorPlay. Controls are flipped to scramble your instincts — guide your orb cleanly through tight neon walls to the exit.',
    keywords:
      'المتاهة المقلوبة, Reverse Maze, لعبة متاهة صعبة, تحكم معكوس, ألعاب ترول وذكاء, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب متاهة وتحدي عكسي',
    genreEn: 'Inverted Control Maze',
    howToPlayAr: [
      'تذكّر أن كل اتجاه معكوس: الضغط يميناً يحرّكك يساراً والأعلى يحرّكك للأسفل.',
      'تحرّك بهدوء وتركيز داخل ممرات المتاهة دون لمس الجدران.',
      'خطّط مسارك مسبقاً بنظرك قبل تنفيذ الحركة السريعة.',
      'وصل إلى بوابة النهاية لتحطيم المرحلة والانتقال إلى متاهة أصعب.',
    ],
    howToPlayEn: [
      'Remember every direction is inverted: right goes left and up goes down.',
      'Navigate calmly through tight neon corridors without touching walls.',
      'Trace the route ahead visually before making sudden turns.',
      'Reach the glowing exit portal to conquer increasingly tricky mazes.',
    ],
    featuresAr: [
      'فكرة ذكية تقلب منطق التحكم وتختبر مرونة الدماغ.',
      'مراحل متدرجة الصعوبة مناسبة للتحدي بين الأصدقاء.',
      'واجهة عالية الوضوح مع استجابة فورية للمس والأسهم.',
      'تعمل مجاناً مباشرة في المتصفح.',
    ],
    featuresEn: [
      'Clever inverted-control twist that genuinely tricks your instincts.',
      'Progressive maze layouts ideal for bragging-rights challenges.',
      'High-contrast clarity with instant keyboard and touch controls.',
      'Play free instantly with zero downloads.',
    ],
    relatedPaths: ['/games/troll-bridge', '/games/stroop', '/games/sequence', '/games/floor-lava', '/games'],
  },

  // ==================== 5 LANGUAGE ACADEMY COURSES ====================
  {
    path: '/languages/german',
    section: 'language',
    schemaType: 'Course',
    priority: '0.88',
    changefreq: 'weekly',
    view: 'academy',
    langId: 'de',
    nameAr: 'دورة تعلم اللغة الألمانية مجاناً',
    nameEn: 'Free German Course (A1–C1)',
    titleAr: 'تعلم اللغة الألمانية مجاناً من الصفر A1–C1 | JuzoorPlay',
    titleEn: 'Learn German Free A1–C1 Online | JuzoorPlay',
    descriptionAr:
      'تعلّم اللغة الألمانية مجاناً من المستوى A1 حتى C1 عبر أكاديمية JuzoorPlay: دروس منظمة، نطق صوتي واضح، أدوات التعريف، خزنة مفردات، وألعاب تفاعلية.',
    descriptionEn:
      'Learn German free from A1 beginner to C1 advanced on JuzoorPlay Academy. Structured units, voice audio, vocabulary vault, quizzes, and 60s Blitz.',
    keywords:
      'تعلم اللغة الألمانية مجاناً, كورس ألماني A1, تعلم الألمانية من الصفر, مفردات ألمانية مع النطق, learn German free online, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    featuresAr: [
      'منهج ألماني متدرج متوافق مع المستويات الأوروبية A1 إلى C1.',
      'نطق صوتي واضح لكل كلمة وجملة ألمانية مع الترجمة العربية والإنجليزية.',
      'ألعاب مراجعة تفاعلية وتحدي السرعة (60 ثانية) لترسيخ الكلمات.',
      'حفظ تلقائي للمفردات الصعبة في خزنتك الشخصية ومجانية 100%.',
    ],
    featuresEn: [
      'Structured German curriculum aligned with CEFR levels A1 through C1.',
      'Built-in voice pronunciation for every word and example sentence.',
      'Interactive recall mini-games and 60-second Blitz practice.',
      'Personal Vocabulary Vault saving progress locally for free.',
    ],
    faqAr: [
      {
        q: 'هل كورس اللغة الألمانية مناسب للمبتدئين تماماً؟',
        a: 'نعم، يبدأ المسار من المستوى A1 بأساسيات التحيات والأرقام والحياة اليومية ثم يتدرج حتى مستوى C1 المتقدم.',
      },
    ],
    relatedPaths: ['/languages/english', '/languages/french', '/languages/spanish', '/languages/turkish', '/languages'],
  },
  {
    path: '/languages/english',
    section: 'language',
    schemaType: 'Course',
    priority: '0.88',
    changefreq: 'weekly',
    view: 'academy',
    langId: 'en',
    nameAr: 'دورة تعلم اللغة الإنجليزية مجاناً',
    nameEn: 'Free English Course (A1–C1)',
    titleAr: 'تعلم اللغة الإنجليزية مجاناً A1–C1 | JuzoorPlay',
    titleEn: 'Learn English Free A1–C1 Online | JuzoorPlay',
    descriptionAr:
      'تعلّم اللغة الإنجليزية مجاناً من الصفر حتى الاحتراف (A1–C1) في JuzoorPlay: محادثات يومية، قواعد عملية، نطق صوتي صحيح، خزنة كلمات، وألعاب تعليمية ممتعة.',
    descriptionEn:
      'Learn English free from A1 to C1 on JuzoorPlay Academy. Practical daily conversations, clear pronunciation audio, interactive quizzes, and vocab tracking.',
    keywords:
      'تعلم اللغة الإنجليزية مجاناً, كورس إنجليزي للمبتدئين, تعلم الإنجليزية من الصفر, محادثات إنجليزية, learn English free online, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    featuresAr: [
      'وحدات إنجليزية عملية تغطي المحادثات اليومية والعمل والسفر والدراسة.',
      'نطق صوتي دقيق لتطوير مهارات الاستماع والنطق السليم.',
      'اختبارات سريعة وتحديات ذاكرة لتثبيت القواعد والمفردات.',
      'مجانية بالكامل مع نظام تحفيز XP وسلاسل تعلم يومية.',
    ],
    featuresEn: [
      'Practical English units covering everyday life, travel, study, and work.',
      'Audio pronunciation built directly into every vocabulary card.',
      'Quick recall quizzes and memory games to lock in new words.',
      'Completely free with XP streaks and automatic progress saving.',
    ],
    relatedPaths: ['/languages/german', '/languages/french', '/languages/spanish', '/languages/turkish', '/languages'],
  },
  {
    path: '/languages/french',
    section: 'language',
    schemaType: 'Course',
    priority: '0.84',
    changefreq: 'weekly',
    view: 'academy',
    langId: 'fr',
    nameAr: 'دورة تعلم اللغة الفرنسية مجاناً',
    nameEn: 'Free French Course (A1–C1)',
    titleAr: 'تعلم اللغة الفرنسية مجاناً A1–C1 | JuzoorPlay',
    titleEn: 'Learn French Free A1–C1 Online | JuzoorPlay',
    descriptionAr:
      'تعلّم اللغة الفرنسية مجاناً عبر أكاديمية JuzoorPlay من المستوى A1 حتى C1: مفردات يومية، نطق فرنسي صحيح، ألعاب مراجعة ممتعة، وخزنة مفردات شخصية.',
    descriptionEn:
      'Learn French free from A1 to C1 on JuzoorPlay Academy. Interactive units, clear French audio pronunciation, vocabulary vault, and engaging review games.',
    keywords:
      'تعلم اللغة الفرنسية مجاناً, كورس فرنسي للمبتدئين, مفردات فرنسية مع النطق, learn French free online, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    featuresAr: [
      'مسار فرنسي كامل ومنظم من أساسيات A1 إلى طلاقة C1.',
      'سماع النطق الفرنسي الصحيح لكل عبارة مع ترجمة واضحة.',
      'ألعاب تفاعلية وتحديات سرعة لتجنب الملل وزيادة الحفظ.',
      'حفظ تلقائي محلياً ومجاناً دون الحاجة لاشتراك مدفوع.',
    ],
    featuresEn: [
      'Complete French pathway progressing cleanly from A1 to C1.',
      'Instant native-style audio playback for words and sentences.',
      'Gamified quizzes and speed reviews that make memorizing fun.',
      'Free local progress tracking with zero subscription fees.',
    ],
    relatedPaths: ['/languages/spanish', '/languages/english', '/languages/german', '/languages/turkish', '/languages'],
  },
  {
    path: '/languages/spanish',
    section: 'language',
    schemaType: 'Course',
    priority: '0.84',
    changefreq: 'weekly',
    view: 'academy',
    langId: 'es',
    nameAr: 'دورة تعلم اللغة الإسبانية مجاناً',
    nameEn: 'Free Spanish Course (A1–C1)',
    titleAr: 'تعلم اللغة الإسبانية مجاناً A1–C1 | JuzoorPlay',
    titleEn: 'Learn Spanish Free A1–C1 Online | JuzoorPlay',
    descriptionAr:
      'ابدأ تعلم اللغة الإسبانية مجاناً من A1 إلى C1 في JuzoorPlay: عبارات السفر والحياة اليومية، نطق صوتي واضح، ألعاب تعليمية سريعة، وحفظ ذكي لمفرداتك.',
    descriptionEn:
      'Learn Spanish free from A1 to C1 on JuzoorPlay Academy. Everyday phrases, travel essentials, pronunciation audio, fun mini-games, and saved vocab vault.',
    keywords:
      'تعلم اللغة الإسبانية مجاناً, كورس إسباني من الصفر, مفردات إسبانية, learn Spanish free online, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    featuresAr: [
      'وحدات إسبانية عملية تبدأ بالتحيات وتصل إلى المحادثات المتقدمة.',
      'نطق صوتي مباشر لتعلم مخارج الحروف الإسبانية بسهولة.',
      'تمارين تفاعلية ومراجعة سريعة خلال 60 ثانية.',
      'متاحة مجاناً بالكامل من الهاتف والكمبيوتر.',
    ],
    featuresEn: [
      'Practical Spanish lessons scaling from greetings to advanced fluency.',
      'Built-in audio playback to master Spanish pronunciation easily.',
      'Interactive exercises and rapid 60-second Blitz reviews.',
      '100% free access across phones and desktops.',
    ],
    relatedPaths: ['/languages/french', '/languages/english', '/languages/turkish', '/languages/german', '/languages'],
  },
  {
    path: '/languages/turkish',
    section: 'language',
    schemaType: 'Course',
    priority: '0.84',
    changefreq: 'weekly',
    view: 'academy',
    langId: 'tr',
    nameAr: 'دورة تعلم اللغة التركية مجاناً',
    nameEn: 'Free Turkish Course (A1–C1)',
    titleAr: 'تعلم اللغة التركية مجاناً A1–C1 | JuzoorPlay',
    titleEn: 'Learn Turkish Free A1–C1 Online | JuzoorPlay',
    descriptionAr:
      'تعلّم اللغة التركية مجاناً من المستوى A1 حتى C1 عبر JuzoorPlay: جمل الحياة اليومية والسفر والعمل، نطق صوتي واضح، ألعاب مراجعة، وخزنة مفردات شخصية.',
    descriptionEn:
      'Learn Turkish free from A1 to C1 on JuzoorPlay Academy. Practical daily phrases, clear voice audio, interactive quiz games, and personal vocabulary vault.',
    keywords:
      'تعلم اللغة التركية مجاناً, كورس تركي للمبتدئين, تعلم التركية من الصفر, مفردات تركية, learn Turkish free online, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    featuresAr: [
      'دروس تركية متسلسلة من المستوى المبتدئ A1 حتى المتقدم C1.',
      'استماع فوري للنطق التركي الصحيح لكل مفردة ومثال.',
      'ألعاب مراجعة مسلية تحافظ على حماسك اليومي.',
      'تتبع تلقائي للتقدم وسلاسل الدراسة دون رسوم.',
    ],
    featuresEn: [
      'Step-by-step Turkish lessons covering CEFR A1 through C1.',
      'Clear audio pronunciation on every Turkish word and phrase.',
      'Fun interactive games reinforcing daily learning consistency.',
      'Automatic progress and streak tracking completely free.',
    ],
    relatedPaths: ['/languages/german', '/languages/english', '/languages/french', '/languages/spanish', '/languages'],
  },
  // ==================== ANCIENT WORLDS 3D ARCHAEOLOGY ====================
  {
    path: '/games/ancient-worlds',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.96',
    changefreq: 'weekly',
    view: 'ancient_worlds',
    gameId: 'ancient_worlds',
    nameAr: 'أسرار الحضارات | Ancient Worlds',
    nameEn: 'Ancient Worlds | أسرار الحضارات',
    titleAr: 'لعبة أسرار الحضارات 3D — تنقيب آثار مصر وبلاد الشام والرافدين | JuzoorPlay',
    titleEn: 'Ancient Worlds 3D — Archaeological Excavation Game | JuzoorPlay',
    descriptionAr:
      'العب أسرار الحضارات (Ancient Worlds) ثلاثية الأبعاد مجاناً في JuzoorPlay: نقّب في الجيزة (مصر القديمة)، أوغاريت (سوريا - بلاد الشام)، وأور (بلاد الرافدين) واكتشف خريطة تضم فلسطين ولبنان والأردن وسوريا.',
    descriptionEn:
      'Play Ancient Worlds 3D free on JuzoorPlay: excavate Giza (Egypt), Ugarit (Syria - The Levant), and Ur (Mesopotamia) with scientific tools, artifact cleaning lab, museum, and trade puzzles.',
    keywords:
      'أسرار الحضارات, Ancient Worlds, لعبة تنقيب آثار 3D, ألعاب أثرية تعليمية, مصر القديمة, الجيزة, بلاد الشام, سوريا, أوغاريت, لبنان, جبيل, الأردن, البتراء, فلسطين, أريحا, القدس, عسقلان, بلاد الرافدين, أور, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب استكشاف وتنقيب آثار 3D تعليمية',
    genreEn: '3D Educational Archaeology & Exploration',
    howToPlayAr: [
      'اختر موقعاً من خريطة الحضارات التفاعلية: الجيزة (مصر القديمة)، أوغاريت (سوريا - بلاد الشام)، أو أور (بلاد الرافدين).',
      'استخدم الفرشاة (1) لإزالة الغبار بأمان، والمجرفة (2) لحفر الطبقات، والمنخل (3) لاستخراج القطع الدقيقة، وأداة الترميم (4) لتوثيق القطع.',
      'افحص المعالم الأثرية المضيئة حول الخندق وحل لغز الموقع لكشف العلاقات التجارية والثقافية بين الحضارات الثلاث.',
      'افتح المختبر ثلاثي الأبعاد لتنظيف القطع وقراءة الفارق بين الحقائق العلمية والفرضيات الأثرية ثم استعرضها في المتحف الافتراضي.',
    ],
    howToPlayEn: [
      'Choose a playable site from the interactive map: Giza (Egypt), Ugarit (Syria - The Levant), or Ur (Mesopotamia).',
      'Use Brush (1) for gentle dusting, Trowel (2) to dig strata, Sieve (3) for micro-finds, and Restore (4) to document artifacts safely.',
      'Survey glowing architectural clues around the trench and solve the site puzzle linking Egypt, The Levant, and Mesopotamia.',
      'Inspect and brush-clean artifacts inside the 3D Lab, compare documented facts vs. scholarly hypotheses, and build your virtual museum.',
    ],
    featuresAr: [
      'خريطة تفاعلية تضم 23 موقعاً حقيقياً في مصر القديمة، وبلاد الشام (سوريا، لبنان، الأردن، فلسطين)، وبلاد الرافدين.',
      'بيئات 3D ثلاثية الأبعاد قابلة للتنقيب بطبقات أثرية حقيقية وأدوات علمية مع مؤثرات صوتية وبصرية.',
      'تمييز دقيق بين الحقائق العلمية الموثّقة والفرضيات الأثرية، مع احترام أخلاقيات حماية التراث.',
      'مختبر تنظيف ثلاثي الأبعاد، دفتر اكتشافات، متحف افتراضي، مهام ربط تجاري، وحفظ تلقائي محلي ومجاني 100%.',
    ],
    featuresEn: [
      'Interactive map featuring 23 real sites across Ancient Egypt, The Levant (Syria, Lebanon, Jordan, Palestine), and Mesopotamia.',
      'Real-time 3D excavation trenches with 4 archaeological strata, scientific tools, and procedural Web Audio.',
      'Rigorous distinction between documented scientific facts and scholarly hypotheses with ethical in-situ conservation.',
      'Interactive 3D artifact cleaning lab, virtual museum, cross-regional trade missions, and free local save persistence.',
    ],
    faqAr: [
      {
        q: 'ما هي المناطق التي تغطيها لعبة أسرار الحضارات؟',
        a: 'تغطي اللعبة ثلاث مناطق رئيسية متساوية: مصر القديمة (الجيزة، سقارة، الأقصر، الكرنك)، بلاد الشام (سوريا ولبنان والأردن وفلسطين بجميع مواقعها المذكورة)، وبلاد الرافدين (أور، أوروك، بابل، نينوى).',
      },
      {
        q: 'هل اللعبة مجانية وتعمل على الهاتف والكمبيوتر؟',
        a: 'نعم، تعمل أسرار الحضارات مجاناً بالكامل داخل المتصفح باللمس والماوس ولوحة المفاتيح دون أي تحميل أو APIs مدفوعة.',
      },
    ],
    relatedPaths: ['/games', '/arena', '/languages', '/dreams'],
  },
  // ==================== CARD GAMES HUB + 8 GAMES + 5 TARNEEB VARIANTS (13) ====================
  {
    path: '/cards',
    section: 'hub',
    schemaType: 'CollectionPage',
    priority: '0.96',
    changefreq: 'daily',
    view: 'card_games',
    nameAr: 'ألعاب الورق',
    nameEn: 'Card Games',
    titleAr: 'ألعاب الورق أونلاين وضد الذكاء | سوليتير وطرنيب وتركس — JuzoorPlay',
    titleEn: 'Free Card Games Online & vs AI | Solitaire, Tarneeb & Syrian Trex — JuzoorPlay',
    descriptionAr:
      'العب 8 ألعاب ورق كاملة أونلاين مع الأصدقاء أو ضد خصوم الذكاء الاصطناعي: سوليتير، طرنيب بـ 5 نسخ عربية (تقليدي، سوري 41، مصري، أردني، سعودي)، تركس السورية، هاند، القلوب، الثمانيات المجنونة، بلاك جاك، وبوكر بنقاط مجانية.',
    descriptionEn:
      'Play 8 complete card games online with friends or vs smart AI: Solitaire, 5 regional Tarneeb variants (Classic, Syrian 41, Egyptian, Jordanian, Saudi), Syrian Trex, Hand Rummy, Hearts, Crazy Eights, Blackjack, and Texas Hold’em with virtual points.',
    keywords:
      'ألعاب ورق, العاب شدة, طرنيب أونلاين, تركس السورية, سوليتير, لعبة هاند, لعبة القلوب, الثمانيات المجنونة, بلاك جاك مجاني, بوكر تكساس هولدم, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    featuresAr: [
      '8 ألعاب ورق حقيقية بقواعد كاملة ومحركات مستقلة ومحكومة من الخادم.',
      'لعب فردي ضد ذكاء اصطناعي بثلاث مستويات (سهل، متوسط، خبير) أو غرف أونلاين برمز 6 أرقام.',
      'حماية كاملة في اللعب الجماعي: إخفاء أوراق الخصوم والمخزون على الخادم لمنع الغش.',
      'إحصائيات محفوظة محلياً ومؤثرات صوتية قابلة للكتم ودعم عربي وإنجليزي كامل.',
    ],
    featuresEn: [
      '8 full-featured card games with independent rules engines and server validation.',
      'Play solo vs 3-tier AI bots or host private 6-digit multiplayer rooms with optional PIN.',
      'Strict server-authoritative card redaction hides opponents’ hands and stock piles.',
      'Saved local stats, toggleable audio effects, and full bilingual Arabic/English UI.',
    ],
    relatedPaths: [
      '/games/tarneeb',
      '/games/syrian-trex',
      '/games/hand',
      '/games/solitaire',
      '/games/hearts',
      '/games/crazy-eights',
      '/games/blackjack',
      '/games/poker',
    ],
  },
  {
    path: '/games/solitaire',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.92',
    changefreq: 'weekly',
    view: 'card_games',
    gameId: 'solitaire',
    gameZone: 'card_games',
    nameAr: 'سوليتير الكلاسيكية',
    nameEn: 'Klondike Solitaire',
    titleAr: 'سوليتير الكلاسيكية مجاناً (Draw 1 & 3) | ألعاب الورق — JuzoorPlay',
    titleEn: 'Play Klondike Solitaire Free Online (Draw 1 & 3) | JuzoorPlay',
    descriptionAr:
      'العب سوليتير كلوندايك الكلاسيكية مجاناً في المتصفح مع سحب ورقة أو 3 أوراق، تراجع غير محدود، تلميح ذكي، وإكمال تلقائي للأوراق.',
    descriptionEn:
      'Play classic Klondike Solitaire free in your browser with Draw 1 & Draw 3 modes, unlimited Undo, smart Hints, and Auto-Complete.',
    keywords: 'سوليتير, لعبة سوليتير, Klondike Solitaire, العاب ورق مجانية, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ورق فردية',
    genreEn: 'Single-Player Card Game',
    howToPlayAr: [
      'رتّب الأعمدة السبعة تنازلياً بألوان متناوبة (أحمر على أسود).',
      'ابنِ القمم الأربع من الآص (A) حتى الشايب (K) لكل نوع.',
      'استخدم السحب 1 أو 3، وزر التلميح أو التراجع، والإكمال التلقائي عند انكشاف كل الأوراق.',
    ],
    howToPlayEn: [
      'Stack cards in the 7 tableau columns in descending alternating color order.',
      'Build the 4 foundation piles upward from Ace to King by suit.',
      'Switch Draw 1 or Draw 3, and use Undo, Hint, and Auto-Complete anytime.',
    ],
    featuresAr: ['وضع سحب 1 أو 3 أوراق', 'تراجع وتلميح ذكي وإكمال تلقائي', 'حفظ الإحصائيات والنتائج'],
    featuresEn: ['Draw 1 & Draw 3 modes', 'Undo, smart hints & Auto-Complete', 'Saved win stats'],
    relatedPaths: ['/cards', '/games/hand', '/games/crazy-eights', '/games/hearts'],
  },
  {
    path: '/games/tarneeb',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.95',
    changefreq: 'weekly',
    view: 'card_games',
    gameId: 'tarneeb',
    gameZone: 'card_games',
    nameAr: 'الطرنيب التقليدي',
    nameEn: 'Classic Tarneeb',
    titleAr: 'لعبة الطرنيب التقليدي أونلاين وضد الكمبيوتر | JuzoorPlay',
    titleEn: 'Play Classic Tarneeb Online & vs AI | JuzoorPlay',
    descriptionAr:
      'العب الطرنيب التقليدي بأربع لاعبين وفريقين متقابلين من 7 إلى 13 وحتى 31 نقطة مع خصوم أذكياء وغرف أونلاين خاصة.',
    descriptionEn:
      'Play authentic Classic 2-team Tarneeb (bids 7–13 to 31 points) against smart AI or friends in private online rooms.',
    keywords: 'طرنيب, لعبة طرنيب, الطرنيب التقليدي, طرنيب أونلاين, Tarneeb, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ورق عربية جماعية',
    genreEn: 'Middle Eastern Trick-Taking Card Game',
    howToPlayAr: [
      '4 لاعبين في فريقين متقابلين مع 52 ورقة بدون جوكر ودوران مع عقارب الساعة.',
      'المزايدة من 7 إلى 13 لطشة؛ وأعلى طالب يختار نوع الطرنيب.',
      'الفوز يكون لأول فريق يصل إلى 31 نقطة.',
    ],
    howToPlayEn: [
      '4 players in 2 opposite teams with 52 cards playing clockwise.',
      'Bid 7 to 13 tricks; the highest bidder selects the Trump suit.',
      'First partnership to 31 points wins the match.',
    ],
    featuresAr: ['قواعد الطرنيب التقليدي الدقيقة', 'ذكاء اصطناعي وغرف أونلاين خاصة', 'تحويل فوري بين 5 نسخ طرنيب'],
    featuresEn: ['Authentic Classic Tarneeb rules', 'Smart AI bots & private rooms', 'Switch across all 5 Tarneeb variants'],
    relatedPaths: [
      '/cards',
      '/games/tarneeb-syrian',
      '/games/tarneeb-egyptian',
      '/games/tarneeb-jordanian',
      '/games/tarneeb-saudi',
    ],
  },
  {
    path: '/games/tarneeb-syrian',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.94',
    changefreq: 'weekly',
    view: 'card_games',
    gameId: 'tarneeb_syrian',
    gameZone: 'card_games',
    nameAr: 'الطرنيب السوري (41)',
    nameEn: 'Syrian Tarneeb (41)',
    titleAr: 'الطرنيب السوري 41 أونلاين وضد الذكاء الاصطناعي | JuzoorPlay',
    titleEn: 'Play Syrian Tarneeb 41 Online & vs AI | JuzoorPlay',
    descriptionAr:
      'العب الطرنيب السوري 41 بالنقاط الفردية: كل لاعب يطلب بين 2 و13 بشرط مجموع 11+ (أو 12+ عند 30 نقطة) والدوران عكس عقارب الساعة.',
    descriptionEn:
      'Play Syrian Tarneeb 41 with individual scoring, 2–13 bids totaling 11+, counter-clockwise play, and exact +bid/-bid settlement.',
    keywords: 'طرنيب سوري, طرنيب 41, Syrian Tarneeb 41, العاب ورق سورية, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ورق عربية',
    genreEn: 'Syrian 41 Trick-Taking',
    featuresAr: ['نظام الطلبات الفردية 2–13 ومجموع 11+', 'نقاط فردية حتى 41 نقطة', 'دوران عكس عقارب الساعة أصيل'],
    featuresEn: ['Individual 2–13 bidding (11+ table sum)', 'Individual scoring to 41', 'Authentic counter-clockwise flow'],
    relatedPaths: ['/cards', '/games/tarneeb', '/games/syrian-trex', '/games/tarneeb-jordanian'],
  },
  {
    path: '/games/tarneeb-egyptian',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.92',
    changefreq: 'weekly',
    view: 'card_games',
    gameId: 'tarneeb_egyptian',
    gameZone: 'card_games',
    nameAr: 'الطرنيب المصري',
    nameEn: 'Egyptian Tarneeb',
    titleAr: 'الطرنيب المصري (كونترا وريكو حتى 61) | JuzoorPlay',
    titleEn: 'Play Egyptian Tarneeb Online (Contre & Redouble) | JuzoorPlay',
    descriptionAr:
      'الطرنيب المصري حتى 61 نقطة مع نظام الكونترا (×2) والريكو (×4) بعد إعلان الحكم في جولات حماسية ضد الكمبيوتر أو الأصدقاء.',
    descriptionEn:
      'Egyptian 61-point partnership Tarneeb with Contre (×2) and Redouble (×4) multipliers after Trump selection.',
    keywords: 'طرنيب مصري, طرنيب كونترا, Egyptian Tarneeb, العاب ورق مصرية, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ورق عربية',
    genreEn: 'Egyptian Trick-Taking',
    featuresAr: ['مرحلة كونترا ×2 وريكو ×4', 'نظام فرق حتى 61 نقطة', 'دعم أونلاين وذكاء اصطناعي'],
    featuresEn: ['Contre (×2) & Redouble (×4) phase', '61-point team race', 'Online rooms & smart AI'],
    relatedPaths: ['/cards', '/games/tarneeb', '/games/tarneeb-jordanian', '/games/tarneeb-saudi'],
  },
  {
    path: '/games/tarneeb-jordanian',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.92',
    changefreq: 'weekly',
    view: 'card_games',
    gameId: 'tarneeb_jordanian',
    gameZone: 'card_games',
    nameAr: 'الطرنيب الأردني',
    nameEn: 'Jordanian Tarneeb',
    titleAr: 'الطرنيب الأردني (كسر الورق وطلبات 10+) | JuzoorPlay',
    titleEn: 'Play Jordanian Tarneeb Online & vs AI | JuzoorPlay',
    descriptionAr:
      'الطرنيب الأردني حتى 61 نقطة مع قاعدة كسر الورق عند ضعف اليد (<4 نقاط صور)، والطلبات العالية المضاعفة، والكابوت +26/-26.',
    descriptionEn:
      'Jordanian 61-point Tarneeb featuring weak-hand redeal (<4 honor points), counter-clockwise play, doubled 10–12 bids, and +26/-26 Kaboot.',
    keywords: 'طرنيب أردني, كسر ورق طرنيب, Jordanian Tarneeb, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ورق عربية',
    genreEn: 'Jordanian Trick-Taking',
    featuresAr: ['قاعدة كسر الورق عند ضعف اليد (<4 نقاط)', 'طلبات 10–12 بمكافآت مضاعفة', 'كابوت +26/-26 حتى 61 نقطة'],
    featuresEn: ['Weak-hand (<4 honor pts) redeal rule', 'Doubled 10–12 stakes', 'Kaboot +26/-26 to 61 points'],
    relatedPaths: ['/cards', '/games/tarneeb', '/games/tarneeb-syrian', '/games/tarneeb-egyptian'],
  },
  {
    path: '/games/tarneeb-saudi',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.92',
    changefreq: 'weekly',
    view: 'card_games',
    gameId: 'tarneeb_saudi',
    gameZone: 'card_games',
    nameAr: 'الطرنيب السعودي',
    nameEn: 'Saudi Tarneeb',
    titleAr: 'الطرنيب السعودي (إلزام الموزع 7 والتدبيل) | JuzoorPlay',
    titleEn: 'Play Saudi Tarneeb Online (Forced 7 & Double) | JuzoorPlay',
    descriptionAr:
      'الطرنيب السعودي حتى 31 نقطة بدوران عكس عقارب الساعة، إلزام الموزع بـ 7 عند مرور الثلاثة، دعم التدبيل، واحتساب قيمة الطلب المعلنة بدقة.',
    descriptionEn:
      'Saudi counter-clockwise Tarneeb to 31 points featuring Forced Dealer 7 when all pass, Double (×2), and strict bid-value scoring.',
    keywords: 'طرنيب سعودي, العاب ورق سعودية, Saudi Tarneeb, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ورق عربية',
    genreEn: 'Saudi Trick-Taking',
    featuresAr: ['إلزام الموزّع بطلب 7 عند التمرير', 'تدبيل المدافعين ×2', 'الحساب الصارم لقيمة الطلب المعلنة'],
    featuresEn: ['Forced Dealer 7 on 3 passes', 'Defender Double ×2', 'Strict bid-value scoring to 31'],
    relatedPaths: ['/cards', '/games/tarneeb', '/games/tarneeb-egyptian', '/games/syrian-trex'],
  },
  {
    path: '/games/blackjack',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.9',
    changefreq: 'weekly',
    view: 'card_games',
    gameId: 'blackjack',
    gameZone: 'card_games',
    nameAr: 'بلاك جاك 21',
    nameEn: 'Blackjack 21',
    titleAr: 'لعبة بلاك جاك 21 مجاناً (نقاط تدريبية) | JuzoorPlay',
    titleEn: 'Play Free Blackjack 21 (Virtual Practice Points) | JuzoorPlay',
    descriptionAr:
      'العب بلاك جاك 21 بنقاط تدريبية مجانية بالكامل (دون أي أموال): حذاء من 6 مجموعات، Hit، Stand، Double Down، وSplit.',
    descriptionEn:
      'Play Blackjack 21 with 100% free practice points (zero real money): 6-deck shoe, Hit, Stand, Double Down & Split Pairs.',
    keywords: 'بلاك جاك, Blackjack 21, العاب ورق 21, بلاك جاك مجاني, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ورق 21',
    genreEn: 'Table Card Game',
    featuresAr: ['حذاء من 6 مجموعات (312 ورقة)', 'مضاعفة وتقسيم الأزواج و3:2 للبلاك جاك', 'نقاط تدريبية مجانية 100% بدون أموال'],
    featuresEn: ['6-deck shoe (312 cards)', 'Double Down, Split Pairs & 3:2 Blackjack', '100% free virtual points only'],
    relatedPaths: ['/cards', '/games/poker', '/games/solitaire', '/games/hand'],
  },
  {
    path: '/games/poker',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.9',
    changefreq: 'weekly',
    view: 'card_games',
    gameId: 'poker',
    gameZone: 'card_games',
    nameAr: 'بوكر تكساس هولدم',
    nameEn: "Texas Hold'em Poker",
    titleAr: 'بوكر تكساس هولدم برقائق مجانية أونلاين وضد الذكاء | JuzoorPlay',
    titleEn: "Play Texas Hold'em Poker Free (Virtual Chips) | JuzoorPlay",
    descriptionAr:
      'العب بوكر تكساس هولدم برقائق نقاط افتراضية مجانية 100% مع تقييم كامل لليد والـ Kickers وأوراق سرية محمية على الخادم.',
    descriptionEn:
      "Play Texas Hold'em Poker with free virtual tournament chips, full 7-card hand evaluation, and server-secured private hole cards.",
    keywords: 'بوكر تكساس هولدم, لعبة بوكر مجانية, Texas Holdem, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب بوكر تكتيكية',
    genreEn: 'Strategy Card Game',
    featuresAr: ['تحليل 7 أوراق من رويال فلاش إلى البطاقة العليا', 'رقائق مجانية بالكامل دون أي أموال', 'حماية صارمة للأوراق السرية في اللعب الجماعي'],
    featuresEn: ['Complete 7-card evaluator with kickers', 'Free virtual chips — no real money', 'Strict server hole-card concealment'],
    relatedPaths: ['/cards', '/games/blackjack', '/games/tarneeb', '/games/hand'],
  },
  {
    path: '/games/hearts',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.9',
    changefreq: 'weekly',
    view: 'card_games',
    gameId: 'hearts',
    gameZone: 'card_games',
    nameAr: 'لعبة القلوب',
    nameEn: 'Hearts',
    titleAr: 'لعبة القلوب (Hearts) أونلاين وضد الكمبيوتر | JuzoorPlay',
    titleEn: 'Play Classic Hearts Card Game Online & vs AI | JuzoorPlay',
    descriptionAr:
      'العب القلوب بقواعدها الكاملة: تمرير 3 أوراق، بداية 2♣، كسر القلوب، تجنب بنت البستوني Q♠، وميزة ضرب القمر Shoot the Moon.',
    descriptionEn:
      'Play authentic Hearts with 3-card passing cycle, 2♣ lead, Hearts Broken rule, Q♠ dodge, and Shoot the Moon.',
    keywords: 'لعبة القلوب, Hearts card game, بنت البستوني, العاب ورق أونلاين, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ورق كلاسيكية',
    genreEn: 'Classic Trick-Taking Card Game',
    featuresAr: ['تمرير 3 أوراق بدورة يسار/يمين/مقابل/تثبيت', 'قانون كسر القلوب وحماية اللطشة الأولى', 'دعم ضرب القمر (+26 على الخصوم)'],
    featuresEn: ['Rotating Left/Right/Across/Hold 3-card pass', 'Hearts Broken & Trick-1 penalty guard', 'Shoot the Moon +26 rule'],
    relatedPaths: ['/cards', '/games/syrian-trex', '/games/tarneeb', '/games/crazy-eights'],
  },
  {
    path: '/games/crazy-eights',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.9',
    changefreq: 'weekly',
    view: 'card_games',
    gameId: 'crazy_eights',
    gameZone: 'card_games',
    nameAr: 'الثمانيات المجنونة',
    nameEn: 'Crazy Eights',
    titleAr: 'لعبة الثمانيات المجنونة (Crazy Eights) أونلاين | JuzoorPlay',
    titleEn: 'Play Crazy Eights Card Game Online & vs AI | JuzoorPlay',
    descriptionAr:
      'العب الثمانيات المجنونة من 2 إلى 4 لاعبين مع ورقة 8 البرّية لتغيير النوع وإعادة خلط المكشوف تلقائياً عند نفاد السحب.',
    descriptionEn:
      'Play Crazy Eights for 2–4 players with Wild 8 suit switching, automatic discard reshuffle, and official 100-point scoring.',
    keywords: 'الثمانيات المجنونة, Crazy Eights, اونو كلاسيكي, العاب ورق, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ورق عائلية',
    genreEn: 'Shedding Card Game',
    featuresAr: ['ورقة 8 البرّية لتغيير النوع في أي لحظة', 'إعادة تدوير المكشوف تلقائياً', 'ذكاء اصطناعي وغرف أونلاين 2–4 لاعبين'],
    featuresEn: ['Wild 8 instant suit switcher', 'Automatic discard-to-stock reshuffle', 'Smart AI & 2–4 player rooms'],
    relatedPaths: ['/cards', '/games/hand', '/games/hearts', '/games/solitaire'],
  },
  {
    path: '/games/hand',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.93',
    changefreq: 'weekly',
    view: 'card_games',
    gameId: 'hand',
    gameZone: 'card_games',
    nameAr: 'لعبة هاند (الرامي العربي)',
    nameEn: 'Hand Rummy',
    titleAr: 'لعبة هاند (الرامي العربي بـ 108 ورقة) أونلاين | JuzoorPlay',
    titleEn: 'Play Arab Hand Rummy Online & vs AI | JuzoorPlay',
    descriptionAr:
      'العب هاند العربية بـ 108 ورقة (مجموعتان + 4 جوكر): اسحب، كوّن السيريات والبروكات على 14 ورقة، وأغلق الهاند بـ -30 أو -60 نقطة.',
    descriptionEn:
      'Play authentic 108-card Arab Hand Rummy: form valid Runs and Sets across 14 cards + Jokers and close the Hand for -30/-60 points.',
    keywords: 'لعبة هاند, هاند ريمي, الرامي العربي, Hand Rummy, العاب شدة, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ورق عربية',
    genreEn: 'Rummy Card Game',
    featuresAr: ['مجموعتان كاملتان + 4 جوكر (108 ورقة)', 'مدقق رياضي دقيق للسيريات والبروكات والجوكر', 'فرش الهاند -30/-60 وحساب الباقي بدقة'],
    featuresEn: ['Full 108-card double deck + 4 Jokers', 'Exact meld partition solver for Runs & Sets', 'Authentic -30/-60 Hand closure & deadwood scoring'],
    relatedPaths: ['/cards', '/games/syrian-trex', '/games/tarneeb', '/games/crazy-eights'],
  },
  {
    path: '/games/syrian-trex',
    section: 'game',
    schemaType: 'VideoGame',
    priority: '0.95',
    changefreq: 'weekly',
    view: 'card_games',
    gameId: 'syrian_trex',
    gameZone: 'card_games',
    nameAr: 'تركس السورية',
    nameEn: 'Syrian Trex',
    titleAr: 'لعبة تركس السورية (العقود الخمسة) أونلاين وضد الكمبيوتر | JuzoorPlay',
    titleEn: 'Play Syrian Trex Online & vs AI (5 Contracts) | JuzoorPlay',
    descriptionAr:
      'العب تركس السورية الأصلية بـ 4 لاعبين و52 ورقة عبر 4 ممالك والعقود الخمسة: لطوش، ديناري، بنات، شيخ الكبة مع التدبيل، وتركس.',
    descriptionEn:
      'Play authentic 4-player Syrian Trex across 4 Kingdoms and 5 contracts: Lutoosh, Dinari, Banat (Queens + Doubling), Sheikh Al-Kibbeh (K♥ + Doubling), and Trex.',
    keywords: 'تركس السورية, لعبة تركس, شيخ الكبة, تركس كومبلكس, Syrian Trex, JuzoorPlay',
    ogImage: DEFAULT_OG_IMAGE,
    genreAr: 'ألعاب ورق سورية وعربية',
    genreEn: 'Levantine Kingdoms Card Game',
    howToPlayAr: [
      'تتكون المباراة من 4 ممالك (لكل لاعب 5 عقود) ويبدأ حامل 7 الكبة (7♥) كأول ملك.',
      'تجنّب أخذ اللطوش (-15)، والديناري (-10)، والبنات (-25)، وشيخ الكبة (-75).',
      'يمكن تدبيل البنات أو شيخ الكبة لمضاعفة العقوبة على الآخذ ومنح مكافأة للمدبّل.',
      'في عقد تركس، نزّل الأولاد (J) وتخلص من أوراقك أولاً لكسب +200 نقطة.',
    ],
    howToPlayEn: [
      '4 Kingdoms of 5 contracts each; holder of 7♥ starts Kingdom 1 as King.',
      'Avoid penalty tricks (-15), Diamonds (-10), Queens (-25), and K♥ (-75).',
      'Double Queens or K♥ to double capture penalties and reward the doubler if passed.',
      'In the Trex shedding contract, play Jacks first and finish first for +200 points.',
    ],
    featuresAr: [
      'العقود الخمسة كاملة مع تدبيل البنات وشيخ الكبة',
      'بداية تلقائية لحامل 7 الكبة وترتيب ممالك أصيل',
      'ذكاء اصطناعي وغرف أونلاين محكومة من الخادم',
    ],
    featuresEn: [
      'All 5 contracts with Queen & K♥ doubling',
      'Authentic 7♥ Kingdom 1 start & turn flow',
      'Smart AI & server-authoritative online rooms',
    ],
    relatedPaths: ['/cards', '/games/tarneeb-syrian', '/games/hand', '/games/hearts'],
  },
];

export const SEO_BY_PATH = new Map<string, SeoPageEntry>(
  SEO_PAGES.map((entry) => [entry.path, entry])
);

export function getFormattedEntryTitle(entry: SeoPageEntry, lang: 'ar' | 'en' = 'ar'): string {
  if (entry.section === 'game') {
    return lang === 'ar'
      ? `${entry.nameAr} - العب مجاناً أونلاين بدون تحميل | JuzoorPlay`
      : `${entry.nameEn} - Play Free Online Without Download | JuzoorPlay`;
  }
  return lang === 'ar' ? entry.titleAr : entry.titleEn;
}

export function findSeoEntryForState(
  view: string,
  gameId?: string | null,
  langId?: string | null
): SeoPageEntry {
  if (gameId) {
    const byGame = SEO_PAGES.find((p) => p.gameId === gameId);
    if (byGame) return byGame;
  }
  if (view === 'ancient_worlds') {
    const ancient = SEO_PAGES.find((p) => p.gameId === 'ancient_worlds');
    if (ancient) return ancient;
  }
  if (view === 'academy' && langId) {
    const byLang = SEO_PAGES.find((p) => p.view === 'academy' && p.langId === langId);
    if (byLang) return byLang;
  }
  const exact = SEO_PAGES.find((p) => p.view === view && !p.gameId && !p.langId);
  if (exact) return exact;
  if (view === 'arcade' || view === 'adrenaline' || view === 'brain_gym' || view === 'troll_zone') {
    return SEO_BY_PATH.get('/games') ?? SEO_PAGES[0];
  }
  return SEO_PAGES[0];
}

export function getSeoPathForState(
  view: string,
  gameId?: string | null,
  langId?: string | null
): string {
  if (gameId) {
    const byGame = SEO_PAGES.find((p) => p.gameId === gameId);
    if (byGame) return byGame.path;
  }
  if (view === 'ancient_worlds') {
    return '/games/ancient-worlds';
  }
  if (view === 'academy' && langId) {
    const byLang = SEO_PAGES.find((p) => p.view === 'academy' && p.langId === langId);
    if (byLang) return byLang.path;
  }
  const exact = SEO_PAGES.find((p) => p.view === view && !p.gameId && !p.langId);
  if (exact) return exact.path;
  if (view === 'arcade' || view === 'adrenaline' || view === 'brain_gym' || view === 'troll_zone') {
    return '/games';
  }
  return '/';
}

export const ACADEMY_SLUG_TO_LANG: Record<string, 'de' | 'en' | 'fr' | 'es' | 'tr'> = {
  german: 'de',
  de: 'de',
  english: 'en',
  en: 'en',
  french: 'fr',
  fr: 'fr',
  spanish: 'es',
  es: 'es',
  turkish: 'tr',
  tr: 'tr',
};

export const ACADEMY_LANG_TO_PATH: Record<'de' | 'en' | 'fr' | 'es' | 'tr', string> = {
  de: '/languages/german',
  en: '/languages/english',
  fr: '/languages/french',
  es: '/languages/spanish',
  tr: '/languages/turkish',
};
