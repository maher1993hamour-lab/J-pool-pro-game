export type LegalPageId = 'privacy' | 'terms' | 'about' | 'contact';

export const SUPPORT_EMAIL = 'support@juzoorplay.com';
export const SITE_URL = 'https://juzoorplay.com';

export interface LegalSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  links?: Array<{label: string; href: string}>;
}

export interface LegalPageContent {
  id: LegalPageId;
  navLabel: string;
  title: string;
  subtitle: string;
  updatedAt?: string;
  sections: LegalSection[];
}

export const LEGAL_CONTENT: Record<'ar' | 'en', Record<LegalPageId, LegalPageContent>> = {
  ar: {
    privacy: {
      id: 'privacy',
      navLabel: 'سياسة الخصوصية',
      title: 'سياسة الخصوصية وملفات تعريف الارتباط',
      subtitle: 'توضح هذه السياسة كيفية تعامل منصة JuzoorPlay مع بيانات التصفح وملفات تعريف الارتباط وإعلانات Google AdSense.',
      updatedAt: 'آخر تحديث: أبريل 2026',
      sections: [
        {
          heading: '1. نظرة عامة والالتزام بالخصوصية',
          paragraphs: [
            'تحترم منصة JuzoorPlay (juzoorplay.com) خصوصية زوارها ولا تشترط التسجيل أو إدخال بيانات شخصية لتشغيل الألعاب المجانية أو تصفح المحتوى التعليمي.',
            'عند استخدامك للموقع، فإننا نلتزم بالحد الأدنى من البيانات التشغيلية اللازمة لتحسين سرعة الأداء، حفظ تقدمك محلياً، وعرض تجربة متوافقة مع معايير Google AdSense.',
          ],
        },
        {
          heading: '2. ملفات تعريف الارتباط (Cookies) وإعلانات Google AdSense',
          paragraphs: [
            'تستخدم منصة JuzoorPlay ملفات تعريف الارتباط (Cookies) لتخزين تفضيلات الزائر مثل اللغة المختارة وتحسين جودة عرض الصفحات.',
            'تستعين المنصة بخدمة Google AdSense كطرف ثالث لعرض الإعلانات. وتستخدم شركة Google ملفات تعريف الارتباط الإعلانية (بما في ذلك ملف تعريف الارتباط DART) لعرض إعلانات مخصصة بناءً على زيارات المستخدمين لموقعنا والمواقع الأخرى عبر الإنترنت.',
          ],
          bullets: [
            'يمكن للمستخدمين تعطيل الإعلانات المخصصة وإدارة تفضيلات ملفات تعريف الارتباط الإعلانية عبر صفحة إعدادات إعلانات Google.',
            'لا تصل منصة JuzoorPlay إلى ملفات تعريف الارتباط التي يستخدمها المعلنون من جهات خارجية ولا تتحكم في إعداداتها بشكل مباشر.',
            'قد نستخدم أيضاً Google Analytics لقياس إحصاءات الزيارات والأداء بشكل إجمالي ومجهول الهوية لتحسين الألعاب والأقسام.',
          ],
          links: [
            {
              label: 'إعدادات إعلانات Google (إلغاء التخصيص)',
              href: 'https://adssettings.google.com',
            },
            {
              label: 'سياسات الخصوصية لتقنيات إعلانات Google',
              href: 'https://policies.google.com/technologies/ads',
            },
          ],
        },
        {
          heading: '3. التخزين المحلي في المتصفح (localStorage)',
          paragraphs: [
            'لضمان عمل الألعاب بسرعة 60 إطاراً في الثانية دون تأخير، نعتمد على ميزة التخزين المحلي (localStorage) داخل متصفح جهازك لحفظ تقدمك تلقائياً دون رفع بيانات لعبك الخاصة إلى خوادم خارجية، وتشمل:',
          ],
          bullets: [
            'أعلى النتائج (High Scores)، المراحل المفتوحة، وعملات/نقاط اللعب الافتراضية.',
            'المظهر المختار للطاولات والخلفيات والأدوات داخل الألعاب.',
            'تفضيل لغة الواجهة (العربية / الإنجليزية) وخطط العادات في بوابة حقق حلمك.',
          ],
        },
        {
          heading: '4. خصوصية الأطفال وموافقة المستخدم',
          paragraphs: [
            'تم تصميم جميع ألعابنا لتكون آمنة ومناسبة للجميع ولا نجمع عن قصد أي معلومات تعريف شخصية من الأطفال دون سن 13 عاماً. باستخدامك لموقع JuzoorPlay، فإنك توافق على سياسة الخصوصية هذه.',
            `لأي استفسار يتعلق بالخصوصية أو طلب حذف أي مراسلات، يمكنك التواصل معنا مباشرة على البريد الرسمي: ${SUPPORT_EMAIL}.`,
          ],
        },
      ],
    },
    terms: {
      id: 'terms',
      navLabel: 'شروط الاستخدام',
      title: 'شروط وأحكام الاستخدام',
      subtitle: 'القواعد المنظمة لاستخدام منصة الألعاب والخدمات المجانية في JuzoorPlay.',
      updatedAt: 'آخر تحديث: أبريل 2026',
      sections: [
        {
          heading: '1. قبول الشروط والاستخدام المجاني',
          paragraphs: [
            'بدخولك إلى منصة JuzoorPlay أو تشغيل أي من ألعاب المتصفح أو الأدوات التعليمية المتاحة عليها، فإنك توافق على الالتزام بهذه الشروط والأحكام وبجميع القوانين المعمول بها.',
            'جميع الألعاب والمراحل واللغات المتاحة على المنصة مجانية بالكامل للاستخدام الشخصي غير التجاري عبر متصفح الإنترنت بدون تحميل.',
          ],
        },
        {
          heading: '2. النقاط والعملات الافتراضية',
          paragraphs: [
            'تحتوي بعض الألعاب (مثل البلياردو وألعاب الورق والآركيد) على نقاط، توكنات، أو فيشات افتراضية تهدف إلى المتعة والتنافس وتخصيص المظهر داخل اللعبة فقط.',
            'هذه العملات الافتراضية لا تحمل أي قيمة مالية حقيقية، ولا يمكن سحبها أو استبدالها بأموال نقدية، ولا تدعم المنصة أي مراهنات مالية حقيقية.',
          ],
        },
        {
          heading: '3. حقوق الملكية الفكرية والاستخدام المقبول',
          paragraphs: [
            'تعود حقوق التصميم والبرمجة والعلامة التجارية "JuzoorPlay" والمحتوى النصي والأدلة التفاعلية إلى إدارة المنصة. يُمنع نسخ الشيفرة البرمجية أو إعادة نشر الألعاب أو التلاعب بأنظمة اللعب باستخدام برمجيات آلية ضارة.',
          ],
          bullets: [
            'يُمنع استخدام أدوات الغش أو إرسال طلبات آلية مفرطة تؤثر على استقرار المنصة.',
            'نحتفظ بالحق في تحديث الألعاب، إضافة مراحل جديدة، أو تعديل الميزات في أي وقت لتحسين تجربة المستخدمين.',
          ],
        },
        {
          heading: '4. إخلاء المسؤولية والتواصل',
          paragraphs: [
            'تُقدَّم خدمات الموقع "كما هي" دون أي ضمانات صريحة أو ضمنية حول عدم انقطاع الخدمة في الظروف التقنية الطارئة. لأي استفسارات قانونية أو تشغيلية، تواصل معنا عبر البريد الإلكتروني support@juzoorplay.com.',
          ],
        },
      ],
    },
    about: {
      id: 'about',
      navLabel: 'من نحن',
      title: 'من نحن — قصة ورؤية JuzoorPlay',
      subtitle: 'منصة ألعاب متصفح مجانية ومعرفية مصممة بأعلى جودة للهواتف والكمبيوتر بدون تحميل.',
      sections: [
        {
          heading: 'رؤيتنا ورسالتنا',
          paragraphs: [
            'انطلقت منصة JuzoorPlay برؤية واضحة: توفير تجربة ألعاب عربية وعالمية فورية من المتصفح تضاهي جودة التطبيقات الاحترافية، دون إجبار اللاعبين على تنزيل ملفات ضخمة أو دفع اشتراكات.',
            'نجمع تحت سقف واحد بين عشرات الألعاب الرياضية والورقية وألعاب الذكاء والآركيد ثلاثية الأبعاد، إلى جانب مسارات مجانية لتعلّم اللغات وبناء العادات.',
          ],
        },
        {
          heading: 'لماذا JuzoorPlay؟',
          paragraphs: ['نصمّم كل لعبة وصفحة بمعايير تقنية وهندسية دقيقة لخدمة اللاعب العربي والعالمي:'],
          bullets: [
            'تشغيل فوري بدون تحميل بسلاسة تصل إلى 60 إطاراً في الثانية على iOS وAndroid والكمبيوتر.',
            'تجربة ثنائية اللغة بالكامل (العربية الفصحى والإنجليزية) مع أدلة لعب احترافية واضحة لكل لعبة.',
            'دعم كامل لوضع ملء الشاشة التفاعلي وحفظ التقدم محلياً بشكل تلقائي وآمن.',
            'ألعاب ورق عربية أصيلة (طرنيب بأنواعه، تركس، هاند) إلى جانب ألعاب عالمية مثل J Pool Pro والشطرنج والسودوكو/الذاكرة.',
          ],
        },
        {
          heading: 'تواصل معنا',
          paragraphs: [
            `نسعد دائماً بملاحظات اللاعبين واقتراحات الألعاب الجديدة أو الشراكات الإعلامية عبر البريد الإلكتروني الرسمي: ${SUPPORT_EMAIL}.`,
          ],
        },
      ],
    },
    contact: {
      id: 'contact',
      navLabel: 'اتصل بنا',
      title: 'اتصل بنا والدعم الفني',
      subtitle: 'فريق JuzoorPlay جاهز لاستقبال استفساراتك، اقتراحاتك، أو بلاغات الأعطال التقنية.',
      sections: [
        {
          heading: 'قنوات التواصل الرسمية',
          paragraphs: [
            'إذا واجهت أي مشكلة تقنية أثناء اللعب، أو كان لديك استفسار حول الإعلانات والخصوصية أو اقتراح للعبة جديدة تود إضافتها إلى المنصة، يمكنك مراسلتنا مباشرة وسنرد عليك خلال 24 إلى 48 ساعة عمل.',
          ],
          bullets: [
            `البريد الإلكتروني الرسمي للدعم والإعلانات: ${SUPPORT_EMAIL}`,
            'الموقع الإلكتروني الرسمي: https://juzoorplay.com',
            'أوقات الاستجابة: من الأحد إلى الخميس (على مدار الساعة للرسائل الواردة عبر البريد).',
          ],
        },
      ],
    },
  },
  en: {
    privacy: {
      id: 'privacy',
      navLabel: 'Privacy Policy',
      title: 'Privacy Policy & Cookies',
      subtitle: 'Learn how JuzoorPlay handles browser storage, cookies, analytics, and Google AdSense advertising.',
      updatedAt: 'Last updated: April 2026',
      sections: [
        {
          heading: '1. Overview & Commitment to Privacy',
          paragraphs: [
            'JuzoorPlay (juzoorplay.com) respects your privacy. You can enjoy our free HTML5 browser games, language academy, and habit tools immediately without mandatory registration or sharing personal details.',
            'We collect only the minimal operational information needed to keep games fast, remember preferences locally, and comply with Google AdSense transparency standards.',
          ],
        },
        {
          heading: '2. Cookies & Google AdSense Advertising',
          paragraphs: [
            'JuzoorPlay uses essential cookies to store interface preferences such as selected language and enhance page loading quality.',
            'We work with Google AdSense as a third-party advertising partner. Google uses advertising cookies (including the DART cookie) to serve relevant ads based on your visits to this website and other sites across the Internet.',
          ],
          bullets: [
            'You may opt out of personalized advertising at any time by visiting Google Ads Settings.',
            'JuzoorPlay has no direct access to or control over third-party advertiser cookies placed by external ad networks.',
            'We may use Google Analytics to measure aggregated, anonymized traffic and gameplay performance so we can improve stability.',
          ],
          links: [
            {
              label: 'Google Ads Settings (Manage or Opt Out)',
              href: 'https://adssettings.google.com',
            },
            {
              label: 'Google Advertising & Privacy Policies',
              href: 'https://policies.google.com/technologies/ads',
            },
          ],
        },
        {
          heading: '3. Local Browser Storage (localStorage)',
          paragraphs: [
            'To keep every game running smoothly at 60 FPS with instant resume, JuzoorPlay stores gameplay data directly on your device using standard browser localStorage:',
          ],
          bullets: [
            'High scores, unlocked campaign stages, and virtual in-game tokens or chips.',
            'Unlocked cosmetic table themes, skins, and UI preferences.',
            'Selected site language (Arabic / English) and personal Dream Studio plans.',
          ],
        },
        {
          heading: '4. Children’s Privacy & Consent',
          paragraphs: [
            'Our games are built for broad audiences and we do not knowingly collect personally identifiable information from children under 13. By using JuzoorPlay, you consent to this Privacy Policy.',
            `For privacy questions or inquiries, please contact us directly at ${SUPPORT_EMAIL}.`,
          ],
        },
      ],
    },
    terms: {
      id: 'terms',
      navLabel: 'Terms of Service',
      title: 'Terms of Service',
      subtitle: 'Guidelines governing your free use of JuzoorPlay browser games and platform features.',
      updatedAt: 'Last updated: April 2026',
      sections: [
        {
          heading: '1. Acceptance of Terms',
          paragraphs: [
            'By accessing JuzoorPlay or playing any browser game or learning tool hosted on this site, you agree to comply with these Terms of Service and applicable laws.',
            'All games and learning resources on JuzoorPlay are offered free of charge for personal, non-commercial browser play with no download required.',
          ],
        },
        {
          heading: '2. Virtual Coins, Chips & Rewards',
          paragraphs: [
            'Certain games include virtual tokens, coins, or chips used exclusively for in-game progression, rankings, and cosmetic customization.',
            'Virtual currencies have zero real-world monetary value, cannot be cashed out or traded, and JuzoorPlay strictly prohibits real-money wagering.',
          ],
        },
        {
          heading: '3. Intellectual Property & Fair Play',
          paragraphs: [
            'All source code, visual assets, original gameplay tuning, guides, and the JuzoorPlay brand remain the property of JuzoorPlay. Unauthorized scraping, redistribution, or automated manipulation is prohibited.',
          ],
          bullets: [
            'Do not attempt to exploit bugs, inject automated bots, or disrupt server stability.',
            'We reserve the right to update, rebalance, or expand games and features at any time.',
          ],
        },
        {
          heading: '4. Disclaimer & Inquiries',
          paragraphs: [
            `Services are provided on an "as-is" basis without warranties regarding uninterrupted availability. Direct any legal or operational questions to ${SUPPORT_EMAIL}.`,
          ],
        },
      ],
    },
    about: {
      id: 'about',
      navLabel: 'About Us',
      title: 'About JuzoorPlay',
      subtitle: 'Next-generation instant browser gaming and bilingual learning—engineered for 60 FPS everywhere.',
      sections: [
        {
          heading: 'Our Mission',
          paragraphs: [
            'JuzoorPlay was founded with a clear mission: deliver console-inspired instant browser gaming and practical everyday tools with zero heavy downloads, zero paywalls, and instant launch across phones and desktops.',
            'Under one cohesive royal dark interface, players can compete in 3D billiards, classic Arabic & international card tables, brain trainers, high-speed arcade hits, a 5-language CEFR Academy, and Dream Studio.',
          ],
        },
        {
          heading: 'What Sets Us Apart',
          paragraphs: ['Every title and page on JuzoorPlay is built around quality and accessibility:'],
          bullets: [
            'Zero-download HTML5/WebGL play tuned for smooth 60 FPS on iOS Safari, Android, and desktop.',
            'Complete bilingual Arabic & English experience with detailed play guides and pro tips for every game.',
            'True responsive Fullscreen mode and automatic local save support.',
            'Authentic regional favorites (Tarneeb variants, Syrian Trex, Hand) alongside global classics like J Pool Pro and Chess.',
          ],
        },
        {
          heading: 'Get in Touch',
          paragraphs: [
            `We love hearing player feedback, game suggestions, and partnership ideas at ${SUPPORT_EMAIL}.`,
          ],
        },
      ],
    },
    contact: {
      id: 'contact',
      navLabel: 'Contact Us',
      title: 'Contact Us & Support',
      subtitle: 'Reach the JuzoorPlay team for technical support, feedback, advertising inquiries, or game requests.',
      sections: [
        {
          heading: 'Official Support Channels',
          paragraphs: [
            'Whether you spotted a bug on a specific device, have an advertising or privacy inquiry, or want to request a brand-new game on JuzoorPlay, our team typically replies within 24–48 business hours.',
          ],
          bullets: [
            `Official Support & Business Email: ${SUPPORT_EMAIL}`,
            `Platform Website: ${SITE_URL}`,
            'Coverage: Daily inbox monitoring with priority attention to gameplay and privacy requests.',
          ],
        },
      ],
    },
  },
};
