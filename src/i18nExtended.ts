import type {Language} from './types';
import {formatGamesCount, games} from './data/gamesRegistry';

export interface WorldLanguageOption {
  name: string;
  native: string;
  bcp47: string;
}

// 24 global languages for Context Translator & Voiceover Studio
export const WORLD_LANGUAGES: WorldLanguageOption[] = [
  {name: 'English', native: 'English', bcp47: 'en-US'},
  {name: 'Arabic', native: 'العربية', bcp47: 'ar-SA'},
  {name: 'Spanish', native: 'Español', bcp47: 'es-ES'},
  {name: 'French', native: 'Français', bcp47: 'fr-FR'},
  {name: 'German', native: 'Deutsch', bcp47: 'de-DE'},
  {name: 'Portuguese', native: 'Português', bcp47: 'pt-BR'},
  {name: 'Italian', native: 'Italiano', bcp47: 'it-IT'},
  {name: 'Russian', native: 'Русский', bcp47: 'ru-RU'},
  {name: 'Chinese (Simplified)', native: '简体中文', bcp47: 'zh-CN'},
  {name: 'Japanese', native: '日本語', bcp47: 'ja-JP'},
  {name: 'Korean', native: '한국어', bcp47: 'ko-KR'},
  {name: 'Hindi', native: 'हिन्दी', bcp47: 'hi-IN'},
  {name: 'Turkish', native: 'Türkçe', bcp47: 'tr-TR'},
  {name: 'Dutch', native: 'Nederlands', bcp47: 'nl-NL'},
  {name: 'Polish', native: 'Polski', bcp47: 'pl-PL'},
  {name: 'Swedish', native: 'Svenska', bcp47: 'sv-SE'},
  {name: 'Indonesian', native: 'Bahasa Indonesia', bcp47: 'id-ID'},
  {name: 'Vietnamese', native: 'Tiếng Việt', bcp47: 'vi-VN'},
  {name: 'Thai', native: 'ไทย', bcp47: 'th-TH'},
  {name: 'Persian', native: 'فارسی', bcp47: 'fa-IR'},
  {name: 'Urdu', native: 'اردو', bcp47: 'ur-PK'},
  {name: 'Greek', native: 'Ελληνικά', bcp47: 'el-GR'},
  {name: 'Hebrew', native: 'עברית', bcp47: 'he-IL'},
  {name: 'Swahili', native: 'Kiswahili', bcp47: 'sw-KE'},
];

export const EXTENDED_TRANSLATIONS: Record<
  Language,
  {
    navExtra: {
      translator: string;
      voiceover: string;
      career: string;
      study: string;
      globalToolsGroup: string;
      upgradePro: string;
      proPriceShort: string;
    };
    translator: {
      pageTitle: string;
      subtitle: string;
      sourceLabel: string;
      targetLabel: string;
      autoDetect: string;
      swap: string;
      inputPlaceholder: string;
      contextLabel: string;
      contextPlaceholder: string;
      toneLabel: string;
      tones: {formal: string; casual: string; marketing: string};
      translateAction: string;
      translating: string;
      emptyResult: string;
      detectedFrom: string;
      toneNoteLabel: string;
      alternativesLabel: string;
      copy: string;
      copied: string;
      listen: string;
      stop: string;
      clear: string;
      sample: string;
      sampleText: string;
      notEnoughCredits: string;
      resetCredits: string;
      costHint: string;
    };
    voiceover: {
      pageTitle: string;
      subtitle: string;
      topicLabel: string;
      topicPlaceholder: string;
      formatLabel: string;
      formats: {video: string; podcast: string; short: string; ad: string; keynote: string};
      languageLabel: string;
      toneLabel: string;
      tones: {engaging: string; executive: string; educational: string; storyteller: string};
      durationLabel: string;
      sec30: string;
      sec60: string;
      min2: string;
      min5: string;
      generateAction: string;
      generating: string;
      costHint: string;
      notEnoughTitle: string;
      notEnoughDesc: string;
      resetCredits: string;
      emptyTitle: string;
      emptyDesc: string;
      playerHeading: string;
      play: string;
      pause: string;
      resume: string;
      stop: string;
      voiceLabel: string;
      defaultVoice: string;
      speedLabel: string;
      hookLabel: string;
      sectionsLabel: string;
      ctaLabel: string;
      fullScriptLabel: string;
      copyScript: string;
      downloadTxt: string;
      copied: string;
      ttsUnavailable: string;
      estDuration: string;
      starters: Array<{title: string; topic: string; format: 'video' | 'podcast' | 'short' | 'ad' | 'keynote'}>;
    };
    career: {
      pageTitle: string;
      subtitle: string;
      tabs: {cv: string; cover_letter: string; email: string};
      roleLabel: Record<'cv' | 'cover_letter' | 'email', string>;
      rolePlaceholder: Record<'cv' | 'cover_letter' | 'email', string>;
      bgLabel: Record<'cv' | 'cover_letter' | 'email', string>;
      bgPlaceholder: Record<'cv' | 'cover_letter' | 'email', string>;
      targetLabel: Record<'cv' | 'cover_letter' | 'email', string>;
      targetPlaceholder: Record<'cv' | 'cover_letter' | 'email', string>;
      languageLabel: string;
      toneLabel: string;
      tones: {executive: string; persuasive: string; concise: string};
      generateAction: string;
      generating: string;
      costHint: string;
      notEnoughTitle: string;
      notEnoughDesc: string;
      resetCredits: string;
      emptyTitle: string;
      emptyDesc: string;
      subjectLabel: Record<'cv' | 'cover_letter' | 'email', string>;
      highlightsLabel: Record<'cv' | 'cover_letter' | 'email', string>;
      tipsLabel: Record<'cv' | 'cover_letter' | 'email', string>;
      copy: string;
      downloadMd: string;
      copied: string;
      sample: string;
      samples: Record<'cv' | 'cover_letter' | 'email', {role: string; bg: string; target: string}>;
    };
    study: {
      pageTitle: string;
      subtitle: string;
      topicLabel: string;
      topicPlaceholder: string;
      difficultyLabel: string;
      difficulties: {beginner: string; intermediate: string; advanced: string};
      languageLabel: string;
      matchInput: string;
      generateAction: string;
      generating: string;
      costHint: string;
      notEnoughTitle: string;
      notEnoughDesc: string;
      resetCredits: string;
      emptyTitle: string;
      emptyDesc: string;
      tabs: {lesson: string; flashcards: string; quiz: string};
      conceptsHeading: string;
      flipHint: string;
      frontLabel: string;
      backLabel: string;
      prev: string;
      next: string;
      checkAnswer: string;
      correct: string;
      incorrect: string;
      scoreTitle: string;
      retakeQuiz: string;
      sample: string;
      sampleTopic: string;
    };
    proModal: {
      badge: string;
      title: string;
      subtitle: string;
      freeTitle: string;
      freePrice: string;
      freeDesc: string;
      freeFeatures: string[];
      proTitle: string;
      proPrice: string;
      proCadence: string;
      proDesc: string;
      proFeatures: string[];
      cta: string;
      demoNotice: string;
      close: string;
      currentPlan: string;
    };
  }
> = {
  en: {
    navExtra: {
      translator: 'Global Translator',
      voiceover: 'Script & Voiceover',
      career: 'Career & Business',
      study: 'Study & Quiz Maker',
      globalToolsGroup: 'Global Suite',
      upgradePro: '100% Free Platform',
      proPriceShort: 'Free',
    },
    translator: {
      pageTitle: 'Global Context Translator',
      subtitle: 'Translate accurately across 24 world languages while controlling tone and cultural nuance.',
      sourceLabel: 'From',
      targetLabel: 'To',
      autoDetect: 'Auto-detect',
      swap: 'Swap languages',
      inputPlaceholder: 'Enter or paste text to translate…',
      contextLabel: 'Audience or context (optional)',
      contextPlaceholder: 'e.g. Executive board deck, e-commerce launch banner, polite support reply…',
      toneLabel: 'Tone',
      tones: {formal: 'Formal', casual: 'Casual', marketing: 'Marketing'},
      translateAction: 'Translate · 1 Credit',
      translating: 'Translating…',
      emptyResult: 'Your culturally adapted translation will appear here.',
      detectedFrom: 'Detected',
      toneNoteLabel: 'Nuance note',
      alternativesLabel: 'Alternative phrasings',
      copy: 'Copy',
      copied: 'Copied',
      listen: 'Listen',
      stop: 'Stop',
      clear: 'Clear',
      sample: 'Try sample',
      sampleText: 'We are thrilled to announce our expansion across Europe and the Middle East this quarter, bringing bilingual AI tools directly to modern teams.',
      notEnoughCredits: 'At least 1 credit is required to translate. Sign in free or review your credit balance.',
      resetCredits: 'Sign In / Credits',
      costHint: '1 credit per translation · 24 languages supported',
    },
    voiceover: {
      pageTitle: 'AI Script & Voiceover Studio',
      subtitle: 'Write ready-to-record video, podcast, or ad scripts and listen immediately using multilingual browser speech.',
      topicLabel: 'Script topic or brief',
      topicPlaceholder: 'Describe what your video, podcast episode, or voiceover should cover…',
      formatLabel: 'Format',
      formats: {
        video: 'YouTube Video',
        podcast: 'Podcast',
        short: 'Short / Reel',
        ad: 'Product Ad',
        keynote: 'Keynote Intro',
      },
      languageLabel: 'Script language',
      toneLabel: 'Delivery tone',
      tones: {
        engaging: 'Engaging',
        executive: 'Executive',
        educational: 'Educational',
        storyteller: 'Storyteller',
      },
      durationLabel: 'Target length',
      sec30: '30 sec',
      sec60: '60 sec',
      min2: '2 min',
      min5: '5 min',
      generateAction: 'Generate Script · 2 Credits',
      generating: 'Writing script…',
      costHint: '2 credits per script · Free native browser TTS playback',
      notEnoughTitle: 'At least 2 credits required',
      notEnoughDesc: 'Generating a full script costs 2 credits. Sign in free or review your credit balance.',
      resetCredits: 'Sign In / Credits',
      emptyTitle: 'Ready to write & narrate',
      emptyDesc: 'Enter a topic and target duration to produce a structured script with live multilingual voiceover playback.',
      playerHeading: 'Voiceover Player',
      play: 'Play',
      pause: 'Pause',
      resume: 'Resume',
      stop: 'Stop',
      voiceLabel: 'Voice',
      defaultVoice: 'System default',
      speedLabel: 'Speed',
      hookLabel: 'Opening Hook',
      sectionsLabel: 'Script Breakdown',
      ctaLabel: 'Call to Action',
      fullScriptLabel: 'Clean Spoken Script',
      copyScript: 'Copy Script',
      downloadTxt: 'Download .txt',
      copied: 'Copied',
      ttsUnavailable: 'Speech synthesis is unavailable in this browser environment.',
      estDuration: 'sec est.',
      starters: [
        {
          title: 'Product launch reel',
          format: 'short',
          topic: 'A 30-second launch announcement for JuzoorPlay highlighting Arabic and English AI productivity tools.',
        },
        {
          title: 'AI trends podcast',
          format: 'podcast',
          topic: 'Opening monologue explaining how small bilingual teams save 8 hours a week with structured AI workflows.',
        },
        {
          title: 'Cybersecurity tip',
          format: 'video',
          topic: 'Clear, approachable explanation of why passkeys are replacing passwords for global businesses.',
        },
      ],
    },
    career: {
      pageTitle: 'Global Career & Business Suite',
      subtitle: 'Build ATS-ready resumes, persuasive cover letters, and clear executive emails in seconds.',
      tabs: {cv: 'ATS CV Builder', cover_letter: 'Cover Letter', email: 'Professional Email'},
      roleLabel: {
        cv: 'Target job title',
        cover_letter: 'Target role & company',
        email: 'Email goal or topic',
      },
      rolePlaceholder: {
        cv: 'e.g. Senior Product Manager',
        cover_letter: 'e.g. Growth Lead at Atlas Logistics',
        email: 'e.g. Follow up after enterprise proposal review',
      },
      bgLabel: {
        cv: 'Your experience, skills & wins',
        cover_letter: 'Your relevant background & achievements',
        email: 'Key points to communicate',
      },
      bgPlaceholder: {
        cv: 'List past roles, years of experience, tools, languages, and measurable achievements…',
        cover_letter: 'Summarize your strongest relevant experience and why you are a fit…',
        email: 'Briefly state context, dates, requests, or next steps…',
      },
      targetLabel: {
        cv: 'Job description keywords (optional)',
        cover_letter: 'Job description or company notes (optional)',
        email: 'Recipient role & context (optional)',
      },
      targetPlaceholder: {
        cv: 'Paste the job posting to align ATS keywords…',
        cover_letter: 'Paste role priorities or company mission…',
        email: 'e.g. Regional Procurement Director, met last Tuesday…',
      },
      languageLabel: 'Output language',
      toneLabel: 'Tone',
      tones: {executive: 'Executive', persuasive: 'Persuasive', concise: 'Concise'},
      generateAction: 'Generate Draft · 2 Credits',
      generating: 'Drafting document…',
      costHint: '2 credits per draft · Copy or download as Markdown',
      notEnoughTitle: 'At least 2 credits required',
      notEnoughDesc: 'Each career or business draft costs 2 credits. Sign in free or review your credit balance.',
      resetCredits: 'Sign In / Credits',
      emptyTitle: 'Ready to draft',
      emptyDesc: 'Select a tool tab, add your background notes, and generate a tailored professional draft.',
      subjectLabel: {
        cv: 'Headline',
        cover_letter: 'Position Header',
        email: 'Suggested Subject Line',
      },
      highlightsLabel: {
        cv: 'Impact Highlights',
        cover_letter: 'Key Positioning Points',
        email: 'Alternative Subjects / Follow-ups',
      },
      tipsLabel: {
        cv: 'ATS Keywords',
        cover_letter: 'Application Tips',
        email: 'Clarity Checklist',
      },
      copy: 'Copy',
      downloadMd: 'Download .md',
      copied: 'Copied',
      sample: 'Try sample',
      samples: {
        cv: {
          role: 'Senior Frontend Engineer',
          bg: '6 years building React & TypeScript SaaS platforms, led RTL/LTR Arabic & English localization, improved Core Web Vitals LCP by 38%, mentored 4 engineers.',
          target: 'Looking for React 19, TypeScript, accessibility (WCAG AA), design systems, and global internationalization experience.',
        },
        cover_letter: {
          role: 'Operations Manager at Horizon Cloud',
          bg: '5 years managing cross-border delivery across Dubai and London, cut client onboarding time from 18 to 11 days, fluent in Arabic and English.',
          target: 'Horizon Cloud values fast enterprise onboarding, bilingual client care, and measurable operational rigor.',
        },
        email: {
          role: 'Request contract renewal meeting before Q1',
          bg: 'Current annual agreement expires December 31. Team usage grew 40% this year. Propose a 20-minute call next Tuesday or Wednesday to confirm tiered pricing.',
          target: 'VP of Operations at existing enterprise client.',
        },
      },
    },
    study: {
      pageTitle: 'Universal Study & Quiz Maker',
      subtitle: 'Turn any topic or set of notes into a structured lesson, flippable flashcards, and a graded quiz.',
      topicLabel: 'Topic or pasted notes',
      topicPlaceholder: 'Enter a concept (e.g. How HTTP/3 works, Supply & Demand) or paste your lecture notes…',
      difficultyLabel: 'Difficulty',
      difficulties: {beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced'},
      languageLabel: 'Output language',
      matchInput: 'Match input',
      generateAction: 'Create Study Pack · 1 Credit',
      generating: 'Building study pack…',
      costHint: '1 credit per study pack · Lesson, flashcards & 5-question quiz',
      notEnoughTitle: 'At least 1 credit required',
      notEnoughDesc: 'Creating a study pack costs 1 credit. Sign in free or review your credit balance.',
      resetCredits: 'Sign In / Credits',
      emptyTitle: 'Ready to learn',
      emptyDesc: 'Enter any subject or paste notes to get a structured explanation, interactive flashcards, and a self-check quiz.',
      tabs: {lesson: 'Lesson Guide', flashcards: 'Flashcards', quiz: 'Interactive Quiz'},
      conceptsHeading: 'Key Concepts',
      flipHint: 'Click card to flip',
      frontLabel: 'Question',
      backLabel: 'Answer',
      prev: 'Previous',
      next: 'Next',
      checkAnswer: 'Submit',
      correct: 'Correct',
      incorrect: 'Incorrect',
      scoreTitle: 'Quiz Score',
      retakeQuiz: 'Retake Quiz',
      sample: 'Try sample',
      sampleTopic: 'How public-key encryption (TLS/HTTPS) keeps web communication private and verifies server identity',
    },
    proModal: {
      badge: 'JuzoorPlay Free',
      title: 'Everything is 100% free',
      subtitle: 'Enjoy games, language learning, and goal tracking with no paid plans or subscriptions.',
      freeTitle: 'Free Access',
      freePrice: '€0',
      freeDesc: 'Use every active feature directly in your browser.',
      freeFeatures: [
        `${games.length} free browser games including online strategy arena`,
        'Free Language Academy across 5 world languages',
        'Dream & Project Studio with daily progress tracking',
        'Installable App (PWA) & local saved progress',
        'No subscriptions or paid tiers',
      ],
      proTitle: 'Paid Plans Retired',
      proPrice: '€0',
      proCadence: '',
      proDesc: 'Paid Pro plans and subscriptions have been removed from JuzoorPlay.',
      proFeatures: [],
      cta: '100% Free for Everyone',
      demoNotice: 'Subscriptions and payment checkout are not used on JuzoorPlay.',
      close: 'Close',
      currentPlan: 'Current plan',
    },
  },
  ar: {
    navExtra: {
      translator: 'المترجم العالمي',
      voiceover: 'السيناريو والتعليق الصوتي',
      career: 'المهنة والأعمال',
      study: 'الدراسة والاختبارات',
      globalToolsGroup: 'الأدوات العالمية',
      upgradePro: 'منصة مجانية 100%',
      proPriceShort: 'مجاناً',
    },
    translator: {
      pageTitle: 'المترجم السياقي العالمي',
      subtitle: 'ترجم بدقة عالية عبر 24 لغة عالمية مع التحكم في النبرة والسياق الثقافي.',
      sourceLabel: 'من',
      targetLabel: 'إلى',
      autoDetect: 'اكتشاف تلقائي',
      swap: 'تبديل اللغات',
      inputPlaceholder: 'اكتب أو الصق النص المراد ترجمته…',
      contextLabel: 'الجمهور أو السياق (اختياري)',
      contextPlaceholder: 'مثال: عرض لمجلس الإدارة، إعلان تسويقي، رد رسمي للعميل…',
      toneLabel: 'النبرة',
      tones: {formal: 'رسمي', casual: 'ودي وعفوي', marketing: 'تسويقي'},
      translateAction: 'ترجمة · 1 رصيد',
      translating: 'جارٍ الترجمة…',
      emptyResult: 'ستظهر الترجمة الدقيقة والمكيّفة ثقافياً هنا.',
      detectedFrom: 'اللغة المكتشفة',
      toneNoteLabel: 'ملاحظة سياقية',
      alternativesLabel: 'صياغات بديلة مقترحة',
      copy: 'نسخ',
      copied: 'تم النسخ',
      listen: 'استماع',
      stop: 'إيقاف',
      clear: 'مسح',
      sample: 'تجربة نموذج',
      sampleText: 'يسعدنا الإعلان عن توسعنا في أسواق أوروبا والشرق الأوسط هذا الربع، لتوفير أدوات ذكاء اصطناعي ثنائية اللغة مباشرة لفرق العمل الحديثة.',
      notEnoughCredits: 'يلزم توفر رصيد واحد على الأقل للترجمة. سجّل الدخول مجاناً أو راجع رصيدك.',
      resetCredits: 'تسجيل الدخول / الرصيد',
      costHint: 'رصيد واحد لكل ترجمة · يدعم 24 لغة عالمية',
    },
    voiceover: {
      pageTitle: 'استوديو السيناريو والتعليق الصوتي',
      subtitle: 'اكتب سيناريوهات جاهزة للفيديو والبودكاست والإعلانات واستمع إليها فوراً بصوت متعدد اللغات عبر المتصفح.',
      topicLabel: 'موضوع السيناريو أو الفكرة',
      topicPlaceholder: 'صف ما تريد أن يتناوله الفيديو أو حلقة البودكاست أو الإعلان…',
      formatLabel: 'القالب',
      formats: {
        video: 'فيديو يوتيوب',
        podcast: 'بودكاست',
        short: 'ريلز / قصير',
        ad: 'إعلان منتج',
        keynote: 'مقدمة عرض',
      },
      languageLabel: 'لغة السيناريو',
      toneLabel: 'أسلوب الإلقاء',
      tones: {
        engaging: 'تفاعلي وجذاب',
        executive: 'تنفيذي رسمي',
        educational: 'تعليمي مبسط',
        storyteller: 'سرد قصصي',
      },
      durationLabel: 'المدة المستهدفة',
      sec30: '30 ثانية',
      sec60: '60 ثانية',
      min2: 'دقيقتان',
      min5: '5 دقائق',
      generateAction: 'إنشاء السيناريو · 2 رصيد',
      generating: 'جارٍ كتابة السيناريو…',
      costHint: 'رصيدان لكل سيناريو · قراءة صوتية مجانية عبر المتصفح',
      notEnoughTitle: 'يلزم توفر رصيدَين على الأقل',
      notEnoughDesc: 'تكلفة كتابة السيناريو رصيدان. سجّل الدخول مجاناً أو راجع رصيدك للمتابعة.',
      resetCredits: 'تسجيل الدخول / الرصيد',
      emptyTitle: 'جاهز للكتابة والتسجيل',
      emptyDesc: 'أدخل الموضوع واختر المدة للحصول على سيناريو منظم مع مشغل تعليق صوتي فوري.',
      playerHeading: 'مشغل التعليق الصوتي',
      play: 'تشغيل',
      pause: 'إيقاف مؤقت',
      resume: 'استئناف',
      stop: 'إيقاف',
      voiceLabel: 'الصوت',
      defaultVoice: 'الصوت الافتراضي للنظام',
      speedLabel: 'السرعة',
      hookLabel: 'الجملة الافتتاحية الجاذبة',
      sectionsLabel: 'تقسيم المشاهد والفقرات',
      ctaLabel: 'الدعوة لاتخاذ إجراء',
      fullScriptLabel: 'النص الكامل الجاهز للقراءة',
      copyScript: 'نسخ السيناريو',
      downloadTxt: 'تنزيل .txt',
      copied: 'تم النسخ',
      ttsUnavailable: 'ميزة القراءة الصوتية غير متاحة في هذا المتصفح حالياً.',
      estDuration: 'ثانية تقريباً',
      starters: [
        {
          title: 'إعلان إطلاق قصير',
          format: 'short',
          topic: 'إعلان مدته 30 ثانية لإطلاق منصة JuzoorPlay مع إبراز دعم العربية والإنجليزية.',
        },
        {
          title: 'مقدمة بودكاست عن الذكاء',
          format: 'podcast',
          topic: 'مقدمة مشوقة تشرح كيف توفر الفرق الصغيرة 8 ساعات أسبوعياً باستخدام أدوات ذكاء اصطناعي منظمة.',
        },
        {
          title: 'نصيحة أمن سيبراني',
          format: 'video',
          topic: 'شرح مبسط وعملي حول سبب استبدال كلمات المرور بمفاتيح المرور (Passkeys) في الشركات.',
        },
      ],
    },
    career: {
      pageTitle: 'حقيبة المهنة والأعمال العالمية',
      subtitle: 'أنشئ سيراً ذاتية متوافقة مع أنظمة ATS، وخطابات تغطية مقنعة، ورسائل بريد احترافية خلال ثوانٍ.',
      tabs: {cv: 'منشئ السيرة الذاتية', cover_letter: 'خطاب التغطية', email: 'بريد احترافي'},
      roleLabel: {
        cv: 'المسمى الوظيفي المستهدف',
        cover_letter: 'الوظيفة والشركة المستهدفة',
        email: 'هدف أو موضوع الرسالة',
      },
      rolePlaceholder: {
        cv: 'مثال: مدير منتج أول',
        cover_letter: 'مثال: قائد نمو في شركة أطلس للوجستيات',
        email: 'مثال: متابعة بعد تقديم العرض الفني',
      },
      bgLabel: {
        cv: 'خبراتك ومهاراتك وإنجازاتك',
        cover_letter: 'أبرز خبراتك ذات الصلة بالوظيفة',
        email: 'النقاط الأساسية المطلوب إيصالها',
      },
      bgPlaceholder: {
        cv: 'اذكر الوظائف السابقة، سنوات الخبرة، المهارات، اللغات، وأبرز الإنجازات…',
        cover_letter: 'لخّص أقوى خبراتك ولماذا تعد مرشحاً مناسباً للدور…',
        email: 'اكتب السياق باختصار، التواريخ، والطلب المطلوب…',
      },
      targetLabel: {
        cv: 'كلمات مفتاحية من إعلان الوظيفة (اختياري)',
        cover_letter: 'تفاصيل الشركة أو الوصف الوظيفي (اختياري)',
        email: 'معلومات المستلم والسياق (اختياري)',
      },
      targetPlaceholder: {
        cv: 'الصق متطلبات الوظيفة لتحسين التوافق مع أنظمة الفرز الآلي…',
        cover_letter: 'الصق أبرز أولويات الدور أو رسالة الشركة…',
        email: 'مثال: مدير المشتريات الإقليمي، اجتمعنا يوم الثلاثاء…',
      },
      languageLabel: 'لغة المخرجات',
      toneLabel: 'النبرة',
      tones: {executive: 'تنفيذية', persuasive: 'مقنعة', concise: 'مختصرة'},
      generateAction: 'إنشاء المسودة · 2 رصيد',
      generating: 'جارٍ إعداد المسودة…',
      costHint: 'رصيدان لكل مسودة · قابلة للنسخ والتنزيل بصيغة Markdown',
      notEnoughTitle: 'يلزم توفر رصيدَين على الأقل',
      notEnoughDesc: 'تكلفة إعداد كل مسودة رصيدان. سجّل الدخول مجاناً أو راجع رصيدك للمتابعة.',
      resetCredits: 'تسجيل الدخول / الرصيد',
      emptyTitle: 'جاهز لصياغة مسودتك',
      emptyDesc: 'اختر نوع المستند وأضف تفاصيلك لإنشاء مسودة احترافية مخصصة.',
      subjectLabel: {
        cv: 'العنوان المهني',
        cover_letter: 'ترويسة الطلب',
        email: 'عنوان البريد المقترح',
      },
      highlightsLabel: {
        cv: 'أبرز نقاط القوة والإنجاز',
        cover_letter: 'نقاط التميز الرئيسية',
        email: 'عناوين بديلة / متابعة مقترحة',
      },
      tipsLabel: {
        cv: 'كلمات مفتاحية لـ ATS',
        cover_letter: 'نصائح للتقديم',
        email: 'قائمة مراجعة الوضوح',
      },
      copy: 'نسخ',
      downloadMd: 'تنزيل .md',
      copied: 'تم النسخ',
      sample: 'تجربة نموذج',
      samples: {
        cv: {
          role: 'مهندس واجهات أمامية أول',
          bg: '6 سنوات خبرة في بناء منصات SaaS باستخدام React وTypeScript، قدت توطين الواجهات العربية والإنجليزية RTL/LTR، حسّنت سرعة التحميل بنسبة 38%، وأشرفت على 4 مهندسين.',
          target: 'خبرة في React 19 وTypeScript وإتاحة الوصول وتطوير أنظمة التصميم والتدويل العالمي.',
        },
        cover_letter: {
          role: 'مدير عمليات في Horizon Cloud',
          bg: '5 سنوات في إدارة تنفيذ المشاريع بين دبي ولندن، خفضت زمن تهيئة العملاء من 18 إلى 11 يوم عمل، وإتقان كامل للعربية والإنجليزية.',
          target: 'تركز الشركة على سرعة تهيئة عملاء المؤسسات وجودة الخدمة ثنائية اللغة.',
        },
        email: {
          role: 'طلب اجتماع تجديد العقد قبل الربع الأول',
          bg: 'ينتهي العقد السنوي في 31 ديسمبر. زاد استخدام الفريق بنسبة 40% هذا العام. نقترح اجتماعاً لمدة 20 دقيقة الثلاثاء أو الأربعاء القادم لمراجعة الباقة الجديدة.',
          target: 'نائب رئيس العمليات لدى عميل مؤسسي حالي.',
        },
      },
    },
    study: {
      pageTitle: 'منشئ الدراسة والاختبارات الشامل',
      subtitle: 'حوّل أي موضوع أو ملاحظات دراسية إلى شرح منظم وبطاقات مراجعة قابلة للقلب واختبار تفاعلي فوري.',
      topicLabel: 'الموضوع أو الملاحظات',
      topicPlaceholder: 'اكتب موضوعاً (مثل: كيف يعمل بروتوكول HTTPS، العرض والطلب) أو الصق ملاحظاتك…',
      difficultyLabel: 'المستوى',
      difficulties: {beginner: 'مبتدئ', intermediate: 'متوسط', advanced: 'متقدم'},
      languageLabel: 'لغة الشرح',
      matchInput: 'مطابقة المدخلات',
      generateAction: 'إنشاء حزمة الدراسة · 1 رصيد',
      generating: 'جارٍ إعداد حزمة الدراسة…',
      costHint: 'رصيد واحد لكل حزمة · شرح + بطاقات مراجعة + اختبار من 5 أسئلة',
      notEnoughTitle: 'يلزم توفر رصيد واحد على الأقل',
      notEnoughDesc: 'تكلفة إنشاء حزمة الدراسة رصيد واحد. سجّل الدخول مجاناً أو راجع رصيدك للمتابعة.',
      resetCredits: 'تسجيل الدخول / الرصيد',
      emptyTitle: 'جاهز للمذاكرة',
      emptyDesc: 'اكتب أي موضوع أو الصق ملخصاتك للحصول على شرح منظم وبطاقات تفاعلية واختبار فوري.',
      tabs: {lesson: 'ملخص الدرس', flashcards: 'البطاقات التعليمية', quiz: 'الاختبار التفاعلي'},
      conceptsHeading: 'المفاهيم الأساسية',
      flipHint: 'اضغط على البطاقة لقلبها',
      frontLabel: 'السؤال',
      backLabel: 'الإجابة',
      prev: 'السابق',
      next: 'التالي',
      checkAnswer: 'تأكيد',
      correct: 'إجابة صحيحة',
      incorrect: 'إجابة غير صحيحة',
      scoreTitle: 'نتيجة الاختبار',
      retakeQuiz: 'إعادة الاختبار',
      sample: 'تجربة نموذج',
      sampleTopic: 'كيف يحافظ التشفير بالمفتاح العام (TLS/HTTPS) على خصوصية البيانات ويتحقق من هوية الخادم',
    },
    proModal: {
      badge: 'JuzoorPlay المجانية',
      title: 'جميع الميزات مجانية 100%',
      subtitle: 'استمتع بالألعاب وتعلّم اللغات واستوديو تحقيق الأهداف دون أي خطط مدفوعة أو اشتراكات.',
      freeTitle: 'الوصول المجاني',
      freePrice: '€0',
      freeDesc: 'استخدم جميع الميزات الحالية مباشرة من متصفحك.',
      freeFeatures: [
        `${formatGamesCount(games.length, 'ar')} متصفح مجانية مع الساحة الكبرى أونلاين`,
        'أكاديمية اللغات المجانية عبر 5 لغات عالمية',
        'استوديو حقق حلمك لتنظيم الأهداف والعادات اليومية',
        'تطبيق قابل للتثبيت (PWA) وحفظ محلي للتقدم',
        'بدون اشتراكات أو باقات مدفوعة',
      ],
      proTitle: 'تم إيقاف الخطط المدفوعة',
      proPrice: '€0',
      proCadence: '',
      proDesc: 'تمت إزالة خطط Pro والاشتراكات المدفوعة من منصة JuzoorPlay.',
      proFeatures: [],
      cta: 'مجاني 100% للجميع',
      demoNotice: 'لا توجد اشتراكات أو بوابات دفع في منصة JuzoorPlay.',
      close: 'إغلاق',
      currentPlan: 'الخطة الحالية',
    },
  },
};
