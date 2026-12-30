import type {Language, SummaryMode, ResponseDepth, OutputLanguage} from './types';

export interface PromptStarter {
  title: string;
  prompt: string;
}

export interface Translations {
  brandName: string;
  tagline: string;
  nav: {
    assistant: string;
    summary: string;
    logo: string;
    history: string;
    workspaceGroup: string;
    newChat: string;
    creditsNote: string;
    openMenu: string;
    closeMenu: string;
  };
  credits: {
    label: string;
    remaining: string;
    used: string;
    starting: string;
    costPerRequest: string;
    resetButton: string;
    outOfCreditsTitle: string;
    outOfCreditsDesc: string;
  };
  assistant: {
    pageTitle: string;
    heroHeadline: string;
    heroSubtitle: string;
    placeholder: string;
    send: string;
    stop: string;
    clearChat: string;
    copy: string;
    copied: string;
    regenerate: string;
    you: string;
    assistantName: string;
    creditCostHint: string;
    depthLabel: string;
    depthOptions: Record<ResponseDepth, {label: string; hint: string}>;
    prompts: PromptStarter[];
    thinking: string;
    switchToSummary: string;
  };
  summary: {
    pageTitle: string;
    subtitle: string;
    inputLabel: string;
    placeholder: string;
    modeLabel: string;
    modeOptions: Record<SummaryMode, {label: string; desc: string}>;
    outputLangLabel: string;
    outputLangOptions: Record<OutputLanguage, string>;
    loadSample: string;
    uploadFile: string;
    clearText: string;
    summarizeAction: string;
    summarizing: string;
    words: string;
    chars: string;
    minRead: string;
    detected: string;
    emptyTitle: string;
    emptyDesc: string;
    overviewHeading: string;
    keyPointsHeading: string;
    actionsHeading: string;
    qaHeading: string;
    copyMarkdown: string;
    downloadMarkdown: string;
    copied: string;
    discussInChat: string;
    savedToast: string;
    fileError: string;
    minLengthError: string;
    sampleDocument: string;
  };
  logo: {
    pageTitle: string;
    subtitle: string;
    brandNameLabel: string;
    brandNamePlaceholder: string;
    promptLabel: string;
    promptPlaceholder: string;
    aspectLabel: string;
    aspectOptions: Record<'1:1' | '16:9', {label: string; desc: string}>;
    styleLabel: string;
    styleOptions: Record<'minimal' | 'geometric' | 'luxury' | 'tech', string>;
    paletteLabel: string;
    paletteOptions: Record<'navy_gold' | 'cyan_midnight' | 'ivory_mono' | 'emerald_slate' | 'auto', string>;
    startersLabel: string;
    starters: Array<{title: string; brandName: string; aspect: '1:1' | '16:9'; prompt: string}>;
    generateAction: string;
    generating: string;
    costHint: string;
    notEnoughTitle: string;
    notEnoughDesc: string;
    emptyTitle: string;
    emptyDesc: string;
    previewBgLabel: string;
    bgOriginal: string;
    bgLight: string;
    bgDark: string;
    paletteUsed: string;
    downloadSvg: string;
    downloadPng: string;
    copySvg: string;
    copied: string;
    savedToast: string;
    minLengthError: string;
  };
  history: {
    pageTitle: string;
    subtitle: string;
    filterAll: string;
    filterChats: string;
    filterSummaries: string;
    filterLogos: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyDesc: string;
    open: string;
    delete: string;
    clearAll: string;
    chatType: string;
    summaryType: string;
    logoType: string;
    messagesCount: string;
    wordsCount: string;
    confirmClearAll: string;
    cancel: string;
    confirm: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brandName: 'JuzoorPlay',
    tagline: 'Everything You Need in One Place .. Free Games, Language Learning, and Goal Tracking',
    nav: {
      assistant: 'Smart Assistant',
      summary: 'Document Summary',
      logo: 'Logo Studio',
      history: 'Saved History',
      workspaceGroup: 'Workspace',
      newChat: 'New Chat',
      creditsNote: 'All games, language courses, and Dream Studio features are 100% free with no subscriptions.',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
    },
    credits: {
      label: 'Balance',
      remaining: 'Preserved balance',
      used: 'Used this session',
      starting: 'Initial balance',
      costPerRequest: 'No features currently consume credits. Your saved balance remains preserved.',
      resetButton: 'Sign In / Account',
      outOfCreditsTitle: 'Account overview',
      outOfCreditsDesc: 'JuzoorPlay is 100% free — games, languages, and Dream Studio need no credits.',
    },
    assistant: {
      pageTitle: 'Smart Assistant',
      heroHeadline: 'Think, draft, and analyze without friction',
      heroSubtitle: 'Ask complex questions, compare ideas, rewrite emails, or paste text for instant structured answers in Arabic or English.',
      placeholder: 'Ask anything or paste text to analyze…',
      send: 'Send',
      stop: 'Stop',
      clearChat: 'New Chat',
      copy: 'Copy',
      copied: 'Copied',
      regenerate: 'Regenerate',
      you: 'You',
      assistantName: 'JuzoorPlay',
      creditCostHint: '1 credit per reply · Shift + Enter for new line',
      depthLabel: 'Depth',
      depthOptions: {
        quick: {label: 'Quick', hint: 'Fastest concise answers'},
        balanced: {label: 'Balanced', hint: 'Clear everyday reasoning'},
        deep: {label: 'Deep', hint: 'Thorough multi-step analysis'},
      },
      prompts: [
        {
          title: 'Executive meeting brief',
          prompt: 'Draft a crisp 150-word agenda for a quarterly product strategy meeting covering KPIs, roadmap priorities, and team blockers.',
        },
        {
          title: 'Bilingual email rewrite',
          prompt: 'Rewrite this message politely and professionally in both English and Arabic: "We need the final vendor pricing by Thursday or we will pause the onboarding schedule."',
        },
        {
          title: 'Compare cloud options',
          prompt: 'Compare serverless functions versus managed containers for a bilingual web platform expecting steady daytime traffic and sudden campaign spikes.',
        },
        {
          title: 'Action plan from notes',
          prompt: 'Turn a vague goal like "improve customer onboarding completion rate from 58% to 75% in 90 days" into a phased 3-step execution plan with measurable checkpoints.',
        },
      ],
      thinking: 'Thinking…',
      switchToSummary: 'Need to digest a long document? Open Document Summary',
    },
    summary: {
      pageTitle: 'Document Summary',
      subtitle: 'Paste any report, article, contract excerpt, or meeting notes to extract a clear executive brief, key points, actions, and Q&A.',
      inputLabel: 'Source text',
      placeholder: 'Paste your document, article, email thread, or meeting notes here…',
      modeLabel: 'Summary focus',
      modeOptions: {
        executive: {label: 'Executive', desc: 'Balanced narrative overview & strategic highlights'},
        bullets: {label: 'Key Points', desc: 'Scannable bullet takeaways ordered by priority'},
        actions: {label: 'Action Items', desc: 'Concrete next steps & operational tasks'},
        qa: {label: 'Q&A Brief', desc: 'Anticipated reader questions with clear answers'},
      },
      outputLangLabel: 'Output language',
      outputLangOptions: {
        auto: 'Match source',
        en: 'English',
        ar: 'Arabic',
      },
      loadSample: 'Try sample',
      uploadFile: 'Upload .txt / .md',
      clearText: 'Clear',
      summarizeAction: 'Generate Summary',
      summarizing: 'Analyzing document…',
      words: 'words',
      chars: 'chars',
      minRead: 'min read',
      detected: 'Source language',
      emptyTitle: 'Ready to summarize',
      emptyDesc: 'Paste text on the left or load the sample briefing, then choose your preferred summary focus.',
      overviewHeading: 'Executive Overview',
      keyPointsHeading: 'Key Takeaways',
      actionsHeading: 'Action Items',
      qaHeading: 'Questions & Answers',
      copyMarkdown: 'Copy Report',
      downloadMarkdown: 'Download .md',
      copied: 'Copied',
      discussInChat: 'Ask follow-up in Assistant',
      savedToast: 'Saved to History',
      fileError: 'Please upload a plain text file (.txt, .md, or .csv) under 150 KB.',
      minLengthError: 'Please enter at least 30 characters of text to summarize.',
      sampleDocument: `Quarterly Regional Operations Briefing — Q4 Review

Executive Context:
Across our three regional offices (Dubai, Riyadh, and London), total enterprise onboarding volume increased by 24% quarter-over-quarter, driven primarily by mid-market logistics and fintech accounts. While customer acquisition velocity exceeded forecasts, average implementation time rose from 11 business days to 16 business days due to manual compliance checks and fragmented document handoffs between sales and solution engineering.

Key Operational Findings:
1. Automated Intake Gap: Over 62% of delayed onboardings stalled during initial KYC and Arabic/English contract review. Teams still relied on email attachments instead of a centralized intake form.
2. Support Resolution Performance: Tier-1 resolution time improved by 19% following the launch of our bilingual knowledge base, dropping average first-response time to 42 minutes.
3. Cloud Infrastructure Efficiency: Peak API traffic doubled during the November promotional week with zero downtime, though idle staging clusters contributed approximately 18% unnecessary monthly cloud spend.
4. Customer Retention Signal: Accounts that completed onboarding within 10 business days demonstrated a 94% renewal intent score compared to 78% for accounts exceeding three weeks.

Planned Initiatives for Q1:
- Launch a unified digital onboarding checklist by February 15 to cut compliance turnaround time by at least 35%.
- Appoint dedicated bilingual onboarding specialists in Riyadh and Dubai to eliminate translation back-and-forth on enterprise agreements.
- Implement automated off-hours shutdown schedules for non-production cloud environments targeting a $14,000 monthly cost reduction.
- Standardize weekly handover reviews between sales directors and delivery leads every Monday morning.`,
    },
    logo: {
      pageTitle: 'AI Vector Logo Studio',
      subtitle: 'Describe your brand or emblem to generate crisp, scalable SVG vector logos powered by Gemini. Download as SVG or high-resolution PNG.',
      brandNameLabel: 'Brand name (optional)',
      brandNamePlaceholder: 'e.g. Qantara, Lumina Labs…',
      promptLabel: 'Logo description',
      promptPlaceholder: 'Describe the symbol, mood, geometry, and details you want…',
      aspectLabel: 'Aspect ratio',
      aspectOptions: {
        '1:1': {label: '1:1 Square', desc: 'Icon, emblem, avatar'},
        '16:9': {label: '16:9 Wide', desc: 'Banner, lockup, header'},
      },
      styleLabel: 'Visual style',
      styleOptions: {
        minimal: 'Minimalist',
        geometric: 'Geometric',
        luxury: 'Luxury Crest',
        tech: 'Modern Tech',
      },
      paletteLabel: 'Color palette',
      paletteOptions: {
        navy_gold: 'Navy & Gold',
        cyan_midnight: 'Cyan & Midnight',
        ivory_mono: 'Monochrome Ivory',
        emerald_slate: 'Emerald & Slate',
        auto: 'Auto',
      },
      startersLabel: 'Quick concepts',
      starters: [
        {
          title: 'Compass fintech emblem',
          brandName: '',
          aspect: '1:1',
          prompt: 'Precision architectural compass star inside a hexagonal shield representing trust, wealth management, and global navigation.',
        },
        {
          title: 'AI cloud lockup banner',
          brandName: 'JuzoorPlay',
          aspect: '16:9',
          prompt: 'Interlocking geometric prism emblem on the left representing unified intelligence, paired with a clean modern wordmark on the right.',
        },
        {
          title: 'Botanical luxury seal',
          brandName: '',
          aspect: '1:1',
          prompt: 'Minimalist circular crest featuring a symmetric olive branch cradling a glowing crescent arc in refined gold linework.',
        },
        {
          title: 'Logistics pulse mark',
          brandName: 'Masar',
          aspect: '16:9',
          prompt: 'Dynamic forward-leaning chevron arrow formed by three parallel ribbon lines symbolizing fast regional shipping routes.',
        },
      ],
      generateAction: 'Generate Logo · 2 Credits',
      generating: 'Crafting vector logo…',
      costHint: '2 credits per generated SVG/PNG logo',
      notEnoughTitle: 'At least 2 credits required',
      notEnoughDesc: 'Each vector logo uses 2 credits. Sign in free or review your credit balance to generate new logos.',
      emptyTitle: 'Your canvas is ready',
      emptyDesc: 'Choose an aspect ratio, describe your emblem or brand mark, and generate a real downloadable SVG & PNG logo.',
      previewBgLabel: 'Preview backdrop',
      bgOriginal: 'Design',
      bgLight: 'Light frame',
      bgDark: 'Dark frame',
      paletteUsed: 'Color palette',
      downloadSvg: 'Download SVG',
      downloadPng: 'Download PNG',
      copySvg: 'Copy SVG',
      copied: 'Copied',
      savedToast: 'Saved to History',
      minLengthError: 'Please write at least 6 characters describing your logo.',
    },
    history: {
      pageTitle: 'Saved History',
      subtitle: 'Your recent assistant conversations, summaries, and vector logos are stored locally in this browser for instant recall.',
      filterAll: 'All Items',
      filterChats: 'Conversations',
      filterSummaries: 'Summaries',
      filterLogos: 'Logos',
      searchPlaceholder: 'Search saved items…',
      emptyTitle: 'No saved items yet',
      emptyDesc: 'Start a conversation, summarize a document, or design a logo to build your local library.',
      open: 'Open',
      delete: 'Delete',
      clearAll: 'Clear History',
      chatType: 'Assistant Chat',
      summaryType: 'Document Summary',
      logoType: 'Vector Logo',
      messagesCount: 'messages',
      wordsCount: 'words',
      confirmClearAll: 'Remove all saved chats, summaries, and logos from this browser?',
      cancel: 'Cancel',
      confirm: 'Clear all',
    },
  },
  ar: {
    brandName: 'JuzoorPlay',
    tagline: 'كل ما تريده في مكان واحد .. ألعاب مجانية وتحدٍ، وتعلّم لغات، واستوديو لتحقيق أهدافك',
    nav: {
      assistant: 'المساعد الذكي',
      summary: 'ملخص المستندات',
      logo: 'استوديو الشعارات',
      history: 'السجل المحفوظ',
      workspaceGroup: 'مساحة العمل',
      newChat: 'محادثة جديدة',
      creditsNote: 'جميع الألعاب وأكاديمية اللغات واستوديو حقق حلمك مجانية 100% بدون اشتراكات.',
      openMenu: 'فتح القائمة الجانبية',
      closeMenu: 'إغلاق القائمة الجانبية',
    },
    credits: {
      label: 'رصيد',
      remaining: 'الرصيد المحفوظ',
      used: 'المستخدم في هذه الجلسة',
      starting: 'الرصيد الافتتاحي',
      costPerRequest: 'لا توجد حالياً أي ميزة تستهلك رصيداً، ورصيدك السابق محفوظ بأمان.',
      resetButton: 'تسجيل الدخول / الحساب',
      outOfCreditsTitle: 'ملخص الحساب',
      outOfCreditsDesc: 'منصة JuzoorPlay مجانية 100% ولا تتطلب أرصدة للألعاب أو اللغات أو حقق حلمك.',
    },
    assistant: {
      pageTitle: 'المساعد الذكي',
      heroHeadline: 'فكّر وحلّل وأنجز مهامك بوضوح تام',
      heroSubtitle: 'اطرح أسئلتك، قارن الأفكار، صُغ رسائلك الاحترافية، أو الصق النصوص للحصول على إجابات فورية منظمة بالعربية أو الإنجليزية.',
      placeholder: 'اكتب سؤالك أو الصق نصاً للتحليل…',
      send: 'إرسال',
      stop: 'إيقاف',
      clearChat: 'محادثة جديدة',
      copy: 'نسخ',
      copied: 'تم النسخ',
      regenerate: 'إعادة التوليد',
      you: 'أنت',
      assistantName: 'JuzoorPlay',
      creditCostHint: 'رصيد واحد لكل رد · Shift + Enter لسطر جديد',
      depthLabel: 'العمق',
      depthOptions: {
        quick: {label: 'سريع', hint: 'إجابات فورية ومباشرة'},
        balanced: {label: 'متوازن', hint: 'تحليل واضح ومتقن'},
        deep: {label: 'عميق', hint: 'تفكير متعمق متعدد الخطوات'},
      },
      prompts: [
        {
          title: 'جدول أعمال تنفيذي',
          prompt: 'أعدّ جدول أعمال مختصراً من 150 كلمة لاجتماع مراجعة استراتيجية المنتج الفصلية يشمل مؤشرات الأداء والأولويات والعوائق.',
        },
        {
          title: 'إعادة صياغة رسالة مهنية',
          prompt: 'أعد صياغة هذه الرسالة بأسلوب رسمي ومهذب باللغتين العربية والإنجليزية: "نحتاج الأسعار النهائية من المورد قبل يوم الخميس وإلا سنوقف جدول التعاقد."',
        },
        {
          title: 'مقارنة بنية سحابية',
          prompt: 'قارن بين الوظائف بدون خادم (Serverless) والحاويات المُدارة لمنصة ويب ثنائية اللغة تشهد زيارات مستقرة نهاراً وذروات مفاجئة.',
        },
        {
          title: 'خطة عمل تنفيذية',
          prompt: 'حوّل هدف "رفع معدل إتمام تهيئة العملاء الجدد من 58% إلى 75% خلال 90 يوماً" إلى خطة من ثلاث مراحل مع مؤشرات قياس واضحة.',
        },
      ],
      thinking: 'جارٍ التفكير…',
      switchToSummary: 'هل لديك مستند طويل؟ انتقل إلى ملخص المستندات',
    },
    summary: {
      pageTitle: 'ملخص المستندات',
      subtitle: 'الصق أي تقرير أو مقال أو محضر اجتماع لاستخراج ملخص تنفيذي واضح، أبرز النقاط، المهام التنفيذية، والأسئلة الشائعة.',
      inputLabel: 'النص المصدر',
      placeholder: 'الصق المستند أو المقال أو سلسلة الرسائل أو ملاحظات الاجتماع هنا…',
      modeLabel: 'نمط الملخص',
      modeOptions: {
        executive: {label: 'تنفيذي', desc: 'نظرة عامة متوازنة وأبرز الخلاصات الاستراتيجية'},
        bullets: {label: 'أهم النقاط', desc: 'نقاط مركزة سهلة المسح مرتبة حسب الأهمية'},
        actions: {label: 'خطة عمل', desc: 'خطوات عملية واضحة وقابلة للتنفيذ الفوري'},
        qa: {label: 'أسئلة وأجوبة', desc: 'أسئلة متوقعة للقارئ مع إجابات دقيقة'},
      },
      outputLangLabel: 'لغة الملخص',
      outputLangOptions: {
        auto: 'مطابقة النص',
        en: 'الإنجليزية',
        ar: 'العربية',
      },
      loadSample: 'تجربة نموذج',
      uploadFile: 'رفع .txt / .md',
      clearText: 'مسح',
      summarizeAction: 'إنشاء الملخص',
      summarizing: 'جارٍ تحليل المستند…',
      words: 'كلمة',
      chars: 'حرف',
      minRead: 'دقيقة قراءة',
      detected: 'لغة المصدر',
      emptyTitle: 'جاهز للتلخيص',
      emptyDesc: 'الصق النص أو استخدم النموذج الجاهز، ثم اختر نمط الملخص المطلوب واضغط على إنشاء الملخص.',
      overviewHeading: 'الملخص التنفيذي',
      keyPointsHeading: 'أبرز النقاط المستخلصة',
      actionsHeading: 'المهام والخطوات المقترحة',
      qaHeading: 'أسئلة وأجوبة',
      copyMarkdown: 'نسخ التقرير',
      downloadMarkdown: 'تنزيل .md',
      copied: 'تم النسخ',
      discussInChat: 'مناقشة في المساعد الذكي',
      savedToast: 'تم الحفظ في السجل',
      fileError: 'يرجى رفع ملف نصي (.txt أو .md أو .csv) بحجم أقل من 150 كيلوبايت.',
      minLengthError: 'يرجى إدخال نص لا يقل عن 30 حرفاً لإتمام التلخيص.',
      sampleDocument: `موجز العمليات الإقليمية الفصلي — مراجعة الربع الرابع

السياق التنفيذي:
شهدت مكاتبنا الإقليمية الثلاثة (دبي والرياض ولندن) نمواً بنسبة 24% في حجم تهيئة عملاء المؤسسات مقارنة بالربع السابق، مدفوعاً بالطلب القوي من شركات الخدمات اللوجستية والتقنية المالية المتوسطة. وعلى الرغم من تجاوز سرعة استقطاب العملاء للتوقعات، ارتفع متوسط مدة التنفيذ من 11 يوم عمل إلى 16 يوم عمل نتيجة المراجعات اليدوية للامتثال وتشتت تسليم المستندات بين فرق المبيعات وهندسة الحلول.

أبرز النتائج التشغيلية:
1. فجوة أتمتة استقبال البيانات: تأخرت أكثر من 62% من عمليات التهيئة المتعثرة خلال مرحلة التحقق الأولي ومراجعة العقود باللغتين العربية والإنجليزية بسبب الاعتماد على مرفقات البريد الإلكتروني بدلاً من بوابة موحدة.
2. كفاءة فريق الدعم الفني: تحسن وقت حل التذاكر من المستوى الأول بنسبة 19% بعد إطلاق قاعدة المعرفة ثنائية اللغة، لينخفض متوسط وقت الاستجابة الأولى إلى 42 دقيقة.
3. أداء البنية السحابية: تضاعفت حركة البيانات خلال أسبوع العروض في نوفمبر دون أي انقطاع في الخدمة، إلا أن بيئات الاختبار غير المستغلة شكلت نحو 18% من الإنفاق السحابي الشهري غير الضروري.
4. مؤشر الاحتفاظ بالعملاء: حققت الحسابات التي أتمت التهيئة خلال 10 أيام عمل نسبة نية تجديد بلغت 94% مقارنة بـ 78% للحسابات التي تجاوزت ثلاثة أسابيع.

المبادرات المعتمدة للربع الأول:
- إطلاق قائمة تحقق رقمية موحدة لتهيئة العملاء بحلول 15 فبراير لخفض زمن مراجعة الامتثال بنسبة 35% على الأقل.
- تعيين مختصين ثنائيي اللغة في مكتبي الرياض ودبي لتقليل التأخير الناتج عن ترجمة العقود المؤسسية.
- تفعيل جدولة إيقاف تلقائي للبيئات السحابية غير الإنتاجية خارج ساعات العمل لتوفير ما يعادل 14,000 دولار شهرياً.
- توحيد اجتماعات التسليم الأسبوعية بين مديري المبيعات وقادة التنفيذ كل صباح يوم الاثنين.`,
    },
    logo: {
      pageTitle: 'استوديو الشعارات المتجهية',
      subtitle: 'صف علامتك التجارية أو رمزك لإنشاء شعارات متجهية احترافية بصيغة SVG بدقة لا نهائية مدعومة بـ Gemini، مع إمكانية التنزيل بصيغة SVG أو PNG.',
      brandNameLabel: 'اسم العلامة (اختياري)',
      brandNamePlaceholder: 'مثال: قنطرة، مسار، جذور…',
      promptLabel: 'وصف الشعار',
      promptPlaceholder: 'صف الرمز والشكل الهندسي والطابع الذي ترغب به…',
      aspectLabel: 'نسبة الأبعاد',
      aspectOptions: {
        '1:1': {label: '1:1 مربع', desc: 'أيقونة، شعار، صورة شخصية'},
        '16:9': {label: '16:9 عريض', desc: 'لافتة، ترويسة، شعار أفقي'},
      },
      styleLabel: 'النمط البصري',
      styleOptions: {
        minimal: 'بسيط وعصري',
        geometric: 'هندسي',
        luxury: 'ختم فاخر',
        tech: 'تقني حديث',
      },
      paletteLabel: 'لوحة الألوان',
      paletteOptions: {
        navy_gold: 'كحلي وذهبي',
        cyan_midnight: 'سماوي وداكن',
        ivory_mono: 'أحادي عاجي',
        emerald_slate: 'زمردي ورمادي',
        auto: 'تلقائي',
      },
      startersLabel: 'أفكار جاهزة',
      starters: [
        {
          title: 'شعار بوصلة تقنية مالية',
          brandName: '',
          aspect: '1:1',
          prompt: 'نجمة بوصلة هندسية دقيقة داخل درع سداسي ترمز للثقة وإدارة الثروات والتوجيه العالمي.',
        },
        {
          title: 'لافتة منصة ذكاء اصطناعي',
          brandName: 'JuzoorPlay',
          aspect: '16:9',
          prompt: 'رمز منشور هندسي متداخل على اليسار يعبر عن تكامل الذكاء، بجانب اسم علامة نظيف وحديث.',
        },
        {
          title: 'ختم فاخر بغصن زيتون',
          brandName: '',
          aspect: '1:1',
          prompt: 'شعار دائري بسيط يضم غصن زيتون متماثل يحتضن هلالاً أنيقاً بخطوط ذهبية رفيعة.',
        },
        {
          title: 'شعار لوجستيات وسرعة',
          brandName: 'Masar',
          aspect: '16:9',
          prompt: 'سهم ديناميكي مائل للأمام مكون من ثلاثة خطوط متوازية يرمز لسرعة الشحن والمسارات الإقليمية.',
        },
      ],
      generateAction: 'إنشاء الشعار · 2 رصيد',
      generating: 'جارٍ تصميم الشعار المتجهي…',
      costHint: 'رصيدان مقابل كل شعار SVG / PNG',
      notEnoughTitle: 'يلزم توفر رصيدَين على الأقل',
      notEnoughDesc: 'تكلفة تصميم الشعار الواحد رصيدان. سجّل الدخول مجاناً أو راجع رصيدك للمتابعة.',
      emptyTitle: 'مساحة التصميم جاهزة',
      emptyDesc: 'اختر نسبة الأبعاد وصف فكرة شعارك لإنشاء تصميم متجهي حقيقي قابل للتنزيل بصيغة SVG وPNG.',
      previewBgLabel: 'خلفية المعاينة',
      bgOriginal: 'الأصلية',
      bgLight: 'إطار فاتح',
      bgDark: 'إطار داكن',
      paletteUsed: 'الألوان المستخدمة',
      downloadSvg: 'تنزيل SVG',
      downloadPng: 'تنزيل PNG',
      copySvg: 'نسخ SVG',
      copied: 'تم النسخ',
      savedToast: 'تم الحفظ في السجل',
      minLengthError: 'يرجى كتابة وصف من 6 أحرف على الأقل للشعار.',
    },
    history: {
      pageTitle: 'السجل المحفوظ',
      subtitle: 'تُحفظ محادثاتك وملخصاتك وشعاراتك السابقة محلياً في هذا المتصفح للرجوع إليها في أي وقت.',
      filterAll: 'الكل',
      filterChats: 'المحادثات',
      filterSummaries: 'الملخصات',
      filterLogos: 'الشعارات',
      searchPlaceholder: 'ابحث في السجل…',
      emptyTitle: 'لا توجد عناصر محفوظة بعد',
      emptyDesc: 'ابدأ محادثة أو لخّص مستنداً أو صمّم شعاراً لبناء مكتبتك المحلية.',
      open: 'فتح',
      delete: 'حذف',
      clearAll: 'مسح السجل',
      chatType: 'محادثة ذكية',
      summaryType: 'ملخص مستند',
      logoType: 'شعار متجهي',
      messagesCount: 'رسائل',
      wordsCount: 'كلمة',
      confirmClearAll: 'هل تريد حذف جميع المحادثات والملخصات والشعارات المحفوظة في هذا المتصفح؟',
      cancel: 'إلغاء',
      confirm: 'مسح الكل',
    },
  },
};
