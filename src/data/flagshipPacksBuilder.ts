import {ACADEMY_LANGUAGES} from './languageAcademyData';
import type {
  AcademyCefrLevel,
  AcademyLangId,
  AcademyLanguagePack,
  AcademyStage,
} from './academyTypes';
import {buildStageFromSeed, type CompactUnitSeed} from './flagshipTopics';
import {DE_EXTRA_UNITS} from './flagshipDeExtra';
import {detectGermanGender, getGrammarTip} from './academyGrammar';

// 50-unit CEFR curriculum blueprint (10 units per level: A1 -> A2 -> B1 -> B2 -> C1)
interface BlueprintSlot {
  num: number;
  cefr: AcademyCefrLevel;
  titleAr: string;
  titleEn: string;
  badgeAr: string;
  badgeEn: string;
  accentHex: string;
  themeKey: string;
}

const BLUEPRINT_50: BlueprintSlot[] = [
  // A1 (1–10)
  {num: 1, cefr: 'A1', titleAr: 'التحيات والتعارف', titleEn: 'Greetings & Introductions', badgeAr: 'انطلاقة واثقة', badgeEn: 'First Spark', accentHex: '#10B981', themeKey: 'greetings'},
  {num: 2, cefr: 'A1', titleAr: 'الأرقام والساعات', titleEn: 'Numbers & Telling Time', badgeAr: 'ضبط الوقت', badgeEn: 'Time Keeper', accentHex: '#10B981', themeKey: 'numbers'},
  {num: 3, cefr: 'A1', titleAr: 'العائلة والأصدقاء', titleEn: 'Family & Friends', badgeAr: 'روابط دافئة', badgeEn: 'Family Ties', accentHex: '#10B981', themeKey: 'family'},
  {num: 4, cefr: 'A1', titleAr: 'الطعام والمشروبات', titleEn: 'Food & Drinks', badgeAr: 'ذوق يومي', badgeEn: 'Food Explorer', accentHex: '#10B981', themeKey: 'food'},
  {num: 5, cefr: 'A1', titleAr: 'التسوق والأسعار', titleEn: 'Shopping & Prices', badgeAr: 'متسوق ذكي', badgeEn: 'Smart Shopper', accentHex: '#10B981', themeKey: 'shopping'},
  {num: 6, cefr: 'A1', titleAr: 'الاتجاهات والمواصلات', titleEn: 'Directions & Transport', badgeAr: 'مستكشف المدينة', badgeEn: 'City Navigator', accentHex: '#10B981', themeKey: 'transport'},
  {num: 7, cefr: 'A1', titleAr: 'الروتين اليومي', titleEn: 'Daily Routine', badgeAr: 'إيقاع منتظم', badgeEn: 'Daily Rhythm', accentHex: '#10B981', themeKey: 'routine'},
  {num: 8, cefr: 'A1', titleAr: 'الطقس والملابس', titleEn: 'Weather & Clothing', badgeAr: 'جاهز لكل فصل', badgeEn: 'All Seasons', accentHex: '#10B981', themeKey: 'weather'},
  {num: 9, cefr: 'A1', titleAr: 'الهوايات والرياضة', titleEn: 'Hobbies & Sports', badgeAr: 'طاقة متجددة', badgeEn: 'Active Mind', accentHex: '#10B981', themeKey: 'hobbies'},
  {num: 10, cefr: 'A1', titleAr: 'العبارات الأساسية للإنقاذ', titleEn: 'Essential Survival Phrases', badgeAr: 'إتقان A1', badgeEn: 'A1 Complete', accentHex: '#059669', themeKey: 'basics'},

  // A2 (11–20)
  {num: 11, cefr: 'A2', titleAr: 'الطبيب والعيادة', titleEn: 'Doctor & Clinic', badgeAr: 'صحة ووضوح', badgeEn: 'Clinic Ready', accentHex: '#38BDF8', themeKey: 'doctor'},
  {num: 12, cefr: 'A2', titleAr: 'السكن واستئجار شقة', titleEn: 'Housing & Renting', badgeAr: 'باحث عن سكن', badgeEn: 'Home Finder', accentHex: '#38BDF8', themeKey: 'housing'},
  {num: 13, cefr: 'A2', titleAr: 'المطعم والطلبات', titleEn: 'Café & Restaurant', badgeAr: 'ضيف لبق', badgeEn: 'Polite Guest', accentHex: '#38BDF8', themeKey: 'dining'},
  {num: 14, cefr: 'A2', titleAr: 'المطار والسفر', titleEn: 'Travel & Airport', badgeAr: 'مسافر محترف', badgeEn: 'Sky Traveler', accentHex: '#38BDF8', themeKey: 'airport'},
  {num: 15, cefr: 'A2', titleAr: 'المكالمات الهاتفية', titleEn: 'Phone Calls & Messages', badgeAr: 'تواصل سريع', badgeEn: 'Clear Caller', accentHex: '#38BDF8', themeKey: 'phone'},
  {num: 16, cefr: 'A2', titleAr: 'مركز العمل (Jobcenter)', titleEn: 'Jobcenter Appointment', badgeAr: 'إجراءات العمل', badgeEn: 'Jobcenter Ready', accentHex: '#0EA5E9', themeKey: 'jobcenter'},
  {num: 17, cefr: 'A2', titleAr: 'البنك والتحويلات المالية', titleEn: 'Banking & Transfers', badgeAr: 'خبير مالي', badgeEn: 'Banking Pro', accentHex: '#0EA5E9', themeKey: 'banking'},
  {num: 18, cefr: 'A2', titleAr: 'عقد العمل والحقوق', titleEn: 'Work Contracts & Rights', badgeAr: 'واعي بحقوقك', badgeEn: 'Rights Aware', accentHex: '#0EA5E9', themeKey: 'contract'},
  {num: 19, cefr: 'A2', titleAr: 'البريد والمراسلات', titleEn: 'Post Office & Mail', badgeAr: 'منظم ودقيق', badgeEn: 'Mail Master', accentHex: '#0EA5E9', themeKey: 'post'},
  {num: 20, cefr: 'A2', titleAr: 'الصيدلية والتأمين الصحي', titleEn: 'Pharmacy & Insurance', badgeAr: 'إتقان A2', badgeEn: 'A2 Complete', accentHex: '#0284C7', themeKey: 'pharmacy'},

  // B1 (21–30)
  {num: 21, cefr: 'B1', titleAr: 'مقابلات العمل', titleEn: 'Job Interviews', badgeAr: 'ثقة في المقابلة', badgeEn: 'Interview Star', accentHex: '#F59E0B', themeKey: 'interview'},
  {num: 22, cefr: 'B1', titleAr: 'بيئة العمل والزملاء', titleEn: 'Workplace & Colleagues', badgeAr: 'روح الفريق', badgeEn: 'Team Player', accentHex: '#F59E0B', themeKey: 'workplace'},
  {num: 23, cefr: 'B1', titleAr: 'الخدمات الحكومية والضرائب', titleEn: 'Public Offices & Taxes', badgeAr: 'إنجاز رسمي', badgeEn: 'Civic Pro', accentHex: '#F59E0B', themeKey: 'taxes'},
  {num: 24, cefr: 'B1', titleAr: 'التعليم والدورات', titleEn: 'Education & Training', badgeAr: 'شغف التعلم', badgeEn: 'Lifelong Learner', accentHex: '#F59E0B', themeKey: 'education'},
  {num: 25, cefr: 'B1', titleAr: 'حل الشكاوى والمشكلات', titleEn: 'Complaints & Solutions', badgeAr: 'حلّال ذكي', badgeEn: 'Problem Solver', accentHex: '#F59E0B', themeKey: 'complaints'},
  {num: 26, cefr: 'B1', titleAr: 'إبداء الرأي والمناقشة', titleEn: 'Expressing Opinions', badgeAr: 'رأي مقنع', badgeEn: 'Clear Voice', accentHex: '#D97706', themeKey: 'opinions'},
  {num: 27, cefr: 'B1', titleAr: 'التأمين والمسؤولية', titleEn: 'Insurance & Coverage', badgeAr: 'حماية ذكية', badgeEn: 'Well Covered', accentHex: '#D97706', themeKey: 'insurance'},
  {num: 28, cefr: 'B1', titleAr: 'التخطيط للمشاريع', titleEn: 'Planning Projects', badgeAr: 'منسق مبدع', badgeEn: 'Planner', accentHex: '#D97706', themeKey: 'planning'},
  {num: 29, cefr: 'B1', titleAr: 'الآداب والثقافة الاجتماعية', titleEn: 'Culture & Etiquette', badgeAr: 'لباقة ثقافية', badgeEn: 'Cultural Bridge', accentHex: '#D97706', themeKey: 'culture'},
  {num: 30, cefr: 'B1', titleAr: 'مراجعة الاستقلالية B1', titleEn: 'B1 Fluency Milestone', badgeAr: 'إتقان B1', badgeEn: 'B1 Complete', accentHex: '#B45309', themeKey: 'b1review'},

  // B2 (31–40)
  {num: 31, cefr: 'B2', titleAr: 'التفاوض المهني والعقود', titleEn: 'Professional Negotiations', badgeAr: 'مفاوض محترف', badgeEn: 'Negotiator', accentHex: '#8B5CF6', themeKey: 'negotiation'},
  {num: 32, cefr: 'B2', titleAr: 'العروض التقديمية', titleEn: 'Business Presentations', badgeAr: 'متحدث مؤثر', badgeEn: 'Presenter', accentHex: '#8B5CF6', themeKey: 'presentation'},
  {num: 33, cefr: 'B2', titleAr: 'كتابة الإيميلات الرسمية', titleEn: 'Formal Emails', badgeAr: 'مراسل متقن', badgeEn: 'Email Pro', accentHex: '#8B5CF6', themeKey: 'emails'},
  {num: 34, cefr: 'B2', titleAr: 'المناظرة والحجج المضادة', titleEn: 'Debates & Arguments', badgeAr: 'منطق رصين', badgeEn: 'Debater', accentHex: '#8B5CF6', themeKey: 'debate'},
  {num: 35, cefr: 'B2', titleAr: 'الأخبار والتحليل الإعلامي', titleEn: 'News & Media Analysis', badgeAr: 'محلل إعلامي', badgeEn: 'Media Analyst', accentHex: '#8B5CF6', themeKey: 'news'},
  {num: 36, cefr: 'B2', titleAr: 'الاقتصاد والأسواق', titleEn: 'Economy & Finance', badgeAr: 'رؤية اقتصادية', badgeEn: 'Econ Mind', accentHex: '#7C3AED', themeKey: 'economy'},
  {num: 37, cefr: 'B2', titleAr: 'التقنية والذكاء الاصطناعي', titleEn: 'Tech & Innovation', badgeAr: 'رائد تقني', badgeEn: 'Tech Fluent', accentHex: '#7C3AED', themeKey: 'tech'},
  {num: 38, cefr: 'B2', titleAr: 'حقوق المستهلك والقانون', titleEn: 'Law & Consumer Rights', badgeAr: 'وعي قانوني', badgeEn: 'Legal Sense', accentHex: '#7C3AED', themeKey: 'law'},
  {num: 39, cefr: 'B2', titleAr: 'التعابير والأمثال اليومية', titleEn: 'Idioms & Expressions', badgeAr: 'بليغ وأصيل', badgeEn: 'Idiom Master', accentHex: '#7C3AED', themeKey: 'idioms'},
  {num: 40, cefr: 'B2', titleAr: 'بناء العلاقات المهنية', titleEn: 'Executive Networking', badgeAr: 'إتقان B2', badgeEn: 'B2 Complete', accentHex: '#6D28D9', themeKey: 'networking'},

  // C1 (41–50)
  {num: 41, cefr: 'C1', titleAr: 'الاستراتيجية والقيادة', titleEn: 'Executive Strategy', badgeAr: 'قائد استراتيجي', badgeEn: 'Strategist', accentHex: '#F43F5E', themeKey: 'strategy'},
  {num: 42, cefr: 'C1', titleAr: 'الدبلوماسية والتعبير الدقيق', titleEn: 'Diplomatic Nuance', badgeAr: 'لباقة دبلوماسية', badgeEn: 'Diplomat', accentHex: '#F43F5E', themeKey: 'diplomacy'},
  {num: 43, cefr: 'C1', titleAr: 'إدارة الأزمات', titleEn: 'Crisis Management', badgeAr: 'ثبات تحت الضغط', badgeEn: 'Crisis Lead', accentHex: '#F43F5E', themeKey: 'crisis'},
  {num: 44, cefr: 'C1', titleAr: 'الأسلوب الصحفي والأدبي', titleEn: 'Editorial & Literary Style', badgeAr: 'قلم رفيع', badgeEn: 'Stylist', accentHex: '#F43F5E', themeKey: 'editorial'},
  {num: 45, cefr: 'C1', titleAr: 'الخطاب العلمي والأكاديمي', titleEn: 'Scientific Discourse', badgeAr: 'باحث متمكن', badgeEn: 'Scholar', accentHex: '#F43F5E', themeKey: 'science'},
  {num: 46, cefr: 'C1', titleAr: 'تحليل السياسات العامة', titleEn: 'Policy Analysis', badgeAr: 'رؤية تحليلية', badgeEn: 'Analyst', accentHex: '#E11D48', themeKey: 'policy'},
  {num: 47, cefr: 'C1', titleAr: 'الدعابة الذكية والسخرية اللطيفة', titleEn: 'Wit & Subtle Humor', badgeAr: 'روح عالية', badgeEn: 'Witty Speaker', accentHex: '#E11D48', themeKey: 'humor'},
  {num: 48, cefr: 'C1', titleAr: 'البلاغة وفن الإقناع', titleEn: 'Rhetoric & Persuasion', badgeAr: 'خطيب مقنع', badgeEn: 'Orator', accentHex: '#E11D48', themeKey: 'rhetoric'},
  {num: 49, cefr: 'C1', titleAr: 'القيادة متعددة الثقافات', titleEn: 'Cross-Cultural Leadership', badgeAr: 'جسر عالمي', badgeEn: 'Global Leader', accentHex: '#E11D48', themeKey: 'leadership'},
  {num: 50, cefr: 'C1', titleAr: 'إتقان المتحدث الأصلي', titleEn: 'Native-Level Mastery', badgeAr: 'أسطورة اللغات C1', badgeEn: 'C1 Master', accentHex: '#BE123C', themeKey: 'mastery'},
];

// Core authentic vocabulary bank per language & CEFR tier for seamless coverage across all 50 units
type WordTuple = [string, string, string, string, string, string, string];

const LEVEL_PHRASES: Record<AcademyLangId, Record<AcademyCefrLevel, WordTuple[]>> = {
  de: {
    A1: [
      ['Guten Tag', 'نهارك سعيد', 'Good day', 'غوتن تاغ', 'Guten Tag, wie geht es Ihnen?', 'نهارك سعيد، كيف حالك؟', 'Good day, how are you?'],
      ['der Bahnhof', 'محطة القطار', 'Train station', 'دير بانهوف', 'Der Bahnhof ist ganz in der Nähe.', 'محطة القطار قريبة جداً.', 'The train station is very close.'],
      ['das Wasser', 'الماء', 'Water', 'داس فاسر', 'Ein Glas Wasser, bitte.', 'كوب ماء من فضلك.', 'A glass of water, please.'],
      ['die Familie', 'العائلة', 'Family', 'دي فاميليه', 'Meine Familie wohnt in Berlin.', 'عائلتي تسكن في برلين.', 'My family lives in Berlin.'],
      ['der Preis', 'السعر', 'Price', 'دير برايس', 'Der Preis ist wirklich fair.', 'السعر مناسب حقاً.', 'The price is really fair.'],
      ['die Uhrzeit', 'الوقت / الساعة', 'Time of day', 'دي أور تسايت', 'Welche Uhrzeit passt Ihnen?', 'أي ساعة تناسبك؟', 'What time suits you?'],
    ],
    A2: [
      ['der Termin', 'الموعد', 'Appointment', 'دير تيرمين', 'Ich möchte einen Termin vereinbaren.', 'أرغب في تحديد موعد.', 'I would like to make an appointment.'],
      ['die Wohnung', 'الشقة', 'Apartment', 'دي فونونغ', 'Die Wohnung hat einen hellen Balkon.', 'الشقة بها شرفة مشرقة.', 'The apartment has a bright balcony.'],
      ['das Konto', 'الحساب البنكي', 'Bank account', 'داس كونتو', 'Ich prüfe mein Konto online.', 'أتحقق من حسابي عبر الإنترنت.', 'I check my account online.'],
      ['der Vertrag', 'العقد', 'Contract', 'دير فيرتراغ', 'Bitte unterschreiben Sie den Vertrag.', 'يرجى توقيع العقد.', 'Please sign the contract.'],
      ['die Apotheke', 'الصيدلية', 'Pharmacy', 'دي أبوتيكه', 'Die Apotheke ist bis 20 Uhr geöffnet.', 'الصيدلية مفتوحة حتى الثامنة.', 'The pharmacy is open until 8 PM.'],
      ['der Reisepass', 'جواز السفر', 'Passport', 'دير رايزيباس', 'Hier ist mein Reisepass.', 'ها هو جواز سفري.', 'Here is my passport.'],
    ],
    B1: [
      ['die Erfahrung', 'الخبرة', 'Experience', 'دي إرفارونغ', 'Ich bringe drei Jahre Erfahrung mit.', 'لدي ثلاث سنوات من الخبرة.', 'I bring three years of experience.'],
      ['die Lösung', 'الحل', 'Solution', 'دي لوزونغ', 'Gemeinsam finden wir eine gute Lösung.', 'معاً نجد حلاً جيداً.', 'Together we will find a good solution.'],
      ['der Vorschlag', 'الاقتراح', 'Suggestion', 'دير فور شلاغ', 'Ihr Vorschlag überzeugt mich sehr.', 'اقتراحك يقنعني كثيراً.', 'Your suggestion convinces me.'],
      ['die Meinung', 'الرأي', 'Opinion', 'دي ماينونغ', 'Meiner Meinung nach ist das sinnvoll.', 'في رأيي هذا منطقي ومفيد.', 'In my opinion that makes sense.'],
      ['das Ergebnis', 'النتيجة', 'Result', 'داس إرغيبنيس', 'Das Ergebnis zeigt einen klaren Fortschritt.', 'النتيجة تظهر تقدماً واضحاً.', 'The result shows clear progress.'],
      ['die Verantwortung', 'المسؤولية', 'Responsibility', 'دي فير أنت فورتونغ', 'Ich übernehme gern Verantwortung im Team.', 'أتحمل المسؤولية بكل سرور ضمن الفريق.', 'I gladly take responsibility in the team.'],
    ],
    B2: [
      ['die Verhandlung', 'المفاوضة', 'Negotiation', 'دي فير هاندلونغ', 'Die Verhandlung verlief sehr konstruktiv.', 'سارت المفاوضة بشكل بنّاء جداً.', 'The negotiation went very constructively.'],
      ['der Kompromiss', 'الحل الوسط', 'Compromise', 'دير كومبروميس', 'Ein Kompromiss sichert langfristigen Erfolg.', 'الحل الوسط يضمن نجاحاً طويل الأمد.', 'A compromise ensures long-term success.'],
      ['die Voraussetzung', 'الشرط المسبق', 'Prerequisite', 'دي فور أوس زيتسونغ', 'Transparenz ist eine wichtige Voraussetzung.', 'الشفافية شرط أساسي مهم.', 'Transparency is a key prerequisite.'],
      ['die Auswirkung', 'التأثير', 'Impact', 'دي أوس فيركونغ', 'Wir analysieren die wirtschaftlichen Auswirkungen.', 'نحلل التأثيرات الاقتصادية.', 'We analyze the economic impact.'],
      ['der Nachweis', 'الدليل / الإثبات', 'Evidence / proof', 'دير ناخ فايس', 'Dieser Nachweis unterstützt unser Argument.', 'هذا الإثبات يدعم حجتنا.', 'This proof supports our argument.'],
      ['die Effizienz', 'الكفاءة', 'Efficiency', 'دي إفيتسينتس', 'Digitale Prozesse steigern die Effizienz.', 'العمليات الرقمية ترفع الكفاءة.', 'Digital processes increase efficiency.'],
    ],
    C1: [
      ['die Tragweite', 'المدى / الأهمية الاستراتيجية', 'Far-reaching scope', 'دي تراغ فايته', 'Die Tragweite dieser Entscheidung ist enorm.', 'مدى تأثير هذا القرار هائل.', 'The scope of this decision is enormous.'],
      ['der Spielraum', 'هامش المناورة', 'Room for maneuver', 'دير شبيل راوم', 'Es bleibt noch diplomatischer Spielraum.', 'لا يزال هناك هامش للمناورة الدبلوماسية.', 'There is still diplomatic room to maneuver.'],
      ['die Nachhaltigkeit', 'الاستدامة', 'Sustainability', 'دي ناخ هالتيغ كايت', 'Nachhaltigkeit prägt unsere langfristige Strategie.', 'الاستدامة تشكّل استراتيجيتنا طويلة الأمد.', 'Sustainability shapes our long-term strategy.'],
      ['der Sachverhalt', 'الواقع / ملابسات القضية', 'Facts of the matter', 'دير زاخ فير هالت', 'Ich fasse den Sachverhalt präzise zusammen.', 'ألخّص وقائع المسألة بدقة.', 'I summarize the facts precisely.'],
      ['die Rückkopplung', 'التغذية الراجعة الدقيقة', 'Feedback loop', 'دي روك كوبلونغ', 'Eine offene Rückkopplung verbessert jede Führung.', 'التغذية الراجعة الصريحة تحسّن كل قيادة.', 'Open feedback improves every leadership style.'],
      ['das Augenmerk', 'الاهتمام المركز', 'Focused attention', 'داس أوغن ميرك', 'Unser Augenmerk liegt auf exzellenter Qualität.', 'تركيزنا ينصبّ على الجودة الممتازة.', 'Our focus lies on excellent quality.'],
    ],
  },
  en: {
    A1: [
      ['Good morning', 'صباح الخير', 'Good morning', 'غود مورنينغ', 'Good morning, nice to meet you!', 'صباح الخير، سعيد بلقائك!', 'Good morning, nice to meet you!'],
      ['Please', 'من فضلك', 'Please', 'بليز', 'One coffee, please.', 'قهوة واحدة من فضلك.', 'One coffee, please.'],
      ['Address', 'العنوان', 'Address', 'أدريس', 'What is your home address?', 'ما هو عنوان منزلك؟', 'What is your home address?'],
      ['Schedule', 'الجدول اليومي', 'Schedule', 'سكيجول', 'My daily schedule starts at eight.', 'يبدأ جدولي اليومي الساعة الثامنة.', 'My daily schedule starts at eight.'],
      ['Price', 'السعر', 'Price', 'برايس', 'Is this price final?', 'هل هذا السعر نهائي؟', 'Is this price final?'],
      ['Station', 'المحطة', 'Station', 'ستيشن', 'Turn left near the station.', 'انعطف يساراً قرب المحطة.', 'Turn left near the station.'],
    ],
    A2: [
      ['Appointment', 'موعد', 'Appointment', 'أبوينتمنت', 'I have a doctor appointment tomorrow.', 'لدي موعد طبي غداً.', 'I have a doctor appointment tomorrow.'],
      ['Deposit', 'مبلغ التأمين', 'Deposit', 'ديبوزت', 'The deposit is fully refundable.', 'مبلغ التأمين قابل للاسترداد بالكامل.', 'The deposit is fully refundable.'],
      ['Receipt', 'الإيصال', 'Receipt', 'ريسيت', 'Could I get a printed receipt?', 'هل أحصل على إيصال مطبوع؟', 'Could I get a printed receipt?'],
      ['Boarding pass', 'بطاقة الصعود', 'Boarding pass', 'بوردينغ باس', 'Keep your boarding pass ready.', 'أبقِ بطاقة صعودك جاهزة.', 'Keep your boarding pass ready.'],
      ['Contract', 'العقد', 'Contract', 'كونتراكت', 'Please review the contract terms.', 'يرجى مراجعة بنود العقد.', 'Please review the contract terms.'],
      ['Transfer', 'تحويل بنكي', 'Transfer', 'ترانسفير', 'The bank transfer went through.', 'تم تنفيذ التحويل البنكي.', 'The bank transfer went through.'],
    ],
    B1: [
      ['Experience', 'الخبرة العملية', 'Experience', 'إكسبيرينس', 'My experience fits this role well.', 'خبرتي تناسب هذا الدور تماماً.', 'My experience fits this role well.'],
      ['Deadline', 'الموعد النهائي', 'Deadline', 'ديدلاين', 'We met the project deadline early.', 'أنهينا المشروع قبل الموعد النهائي.', 'We met the project deadline early.'],
      ['Feedback', 'الملاحظات البناءة', 'Feedback', 'فيدباك', 'Thank you for your honest feedback.', 'شكراً على ملاحظاتك الصريحة.', 'Thank you for your honest feedback.'],
      ['Complaint', 'شكوى', 'Complaint', 'كومبلاينت', 'I would like to resolve this complaint politely.', 'أود حل هذه الشكوى بلباقة.', 'I would like to resolve this complaint politely.'],
      ['Opportunity', 'فرصة', 'Opportunity', 'أوبورتيونيتي', 'This course is a great opportunity.', 'هذه الدورة فرصة رائعة.', 'This course is a great opportunity.'],
      ['Responsibility', 'المسؤولية', 'Responsibility', 'ريسبونسبليتي', 'She handles key client responsibility.', 'تتولى مسؤولية العملاء الرئيسيين.', 'She handles key client responsibility.'],
    ],
    B2: [
      ['Negotiation', 'تفاوض', 'Negotiation', 'نيغوشييشن', 'Smooth negotiation builds lasting trust.', 'التفاوض السلس يبني ثقة دائمة.', 'Smooth negotiation builds lasting trust.'],
      ['Breakthrough', 'اختراق / إنجاز كبير', 'Breakthrough', 'بريك ثرو', 'The team achieved a major breakthrough.', 'حقق الفريق إنجازاً كبيراً.', 'The team achieved a major breakthrough.'],
      ['Stakeholder', 'صاحب مصلحة', 'Stakeholder', 'ستيك هولدر', 'Every stakeholder reviewed the roadmap.', 'راجع كل شريك خارطة الطريق.', 'Every stakeholder reviewed the roadmap.'],
      ['Leverage', 'توظيف القوة / الاستفادة', 'Leverage', 'ليفريج', 'We should leverage modern automation tools.', 'علينا توظيف أدوات الأتمتة الحديثة.', 'We should leverage modern automation tools.'],
      ['Silver lining', 'الجانب المشرق', 'Silver lining', 'سيلفر لاينينغ', 'Every challenge carries a silver lining.', 'كل تحدٍ يحمل جانباً مشرقاً.', 'Every challenge carries a silver lining.'],
      ['Consensus', 'إجماع', 'Consensus', 'كونسنسوس', 'We reached a clear team consensus.', 'توصلنا إلى إجماع واضح في الفريق.', 'We reached a clear team consensus.'],
    ],
    C1: [
      ['Pragmatic', 'عملي / واقعي', 'Pragmatic', 'براغماتيك', 'The leadership adopted a pragmatic strategy.', 'تبنّت القيادة استراتيجية واقعية.', 'The leadership adopted a pragmatic strategy.'],
      ['Nuance', 'فارق دقيق', 'Nuance', 'نيوانس', 'Mastery lies in capturing every nuance.', 'الإتقان يكمن في فهم كل فارق دقيق.', 'Mastery lies in capturing every nuance.'],
      ['Contingency', 'خطة طوارئ', 'Contingency', 'كونتنجنسي', 'Always prepare a solid contingency plan.', 'حضّر دائماً خطة طوارئ متينة.', 'Always prepare a solid contingency plan.'],
      ['Mitigate', 'التخفيف من حدة', 'Mitigate', 'ميتيغيت', 'Clear rules mitigate operational risk.', 'القواعد الواضحة تخفف المخاطر.', 'Clear rules mitigate operational risk.'],
      ['Eloquent', 'بليغ / فصيح', 'Eloquent', 'إيلوكوينت', 'Her eloquent speech persuaded the board.', 'أقنع خطابها البليغ مجلس الإدارة.', 'Her eloquent speech persuaded the board.'],
      ['Precedent', 'سابقة مرجعية', 'Precedent', 'بريسيدنت', 'This decision sets an encouraging precedent.', 'يضع هذا القرار سابقة مشجعة.', 'This decision sets an encouraging precedent.'],
    ],
  },
  fr: {
    A1: [
      ['Bonjour', 'مرحباً', 'Hello', 'بونجور', 'Bonjour, comment allez-vous ?', 'مرحباً، كيف حالك؟', 'Hello, how are you?'],
      ['Merci beaucoup', 'شكراً جزيلاً', 'Thank you very much', 'ميرسي بوكو', 'Merci beaucoup pour votre aide.', 'شكراً جزيلاً على مساعدتك.', 'Thank you very much for your help.'],
      ['La gare', 'محطة القطار', 'Train station', 'لا غار', 'La gare est tout droit.', 'محطة القطار للأمام مباشرة.', 'The station is straight ahead.'],
      ['Le prix', 'السعر', 'Price', 'لو بري', 'Quel est le prix s’il vous plaît ?', 'ما هو السعر من فضلك؟', 'What is the price please?'],
      ['L’eau', 'الماء', 'Water', 'لو', 'Une bouteille d’eau, merci.', 'زجاجة ماء، شكراً.', 'A bottle of water, thanks.'],
      ['La famille', 'العائلة', 'Family', 'لا فامي', 'Ma famille habite ici.', 'عائلتي تسكن هنا.', 'My family lives here.'],
    ],
    A2: [
      ['Le rendez-vous', 'الموعد', 'Appointment', 'لو رانديفو', 'J’ai un rendez-vous à dix heures.', 'لدي موعد الساعة العاشرة.', 'I have an appointment at ten.'],
      ['Le loyer', 'الإيجار', 'Rent', 'لو لوييه', 'Le loyer inclut l’eau et le chauffage.', 'الإيجار يشمل الماء والتدفئة.', 'Rent includes water and heating.'],
      ['Le compte bancaire', 'الحساب البنكي', 'Bank account', 'لو كونت بانكير', 'Je souhaite ouvrir un compte bancaire.', 'أرغب بفتح حساب بنكي.', 'I wish to open a bank account.'],
      ['L’ordonnance', 'الوصفة الطبية', 'Prescription', 'لوردونانس', 'Voici l’ordonnance du médecin.', 'ها هي وصفة الطبيب.', 'Here is the doctor’s prescription.'],
      ['Le contrat', 'العقد', 'Contract', 'لو كونترا', 'Lisez bien le contrat avant de signer.', 'اقرأ العقد جيداً قبل التوقيع.', 'Read the contract carefully before signing.'],
      ['Le passeport', 'جواز السفر', 'Passport', 'لو باسبور', 'Mon passeport est valide.', 'جواز سفري ساري المفعول.', 'My passport is valid.'],
    ],
    B1: [
      ['L’expérience', 'الخبرة', 'Experience', 'ليكسبيريونس', 'J’ai une solide expérience professionnelle.', 'لدي خبرة مهنية متينة.', 'I have solid professional experience.'],
      ['La solution', 'الحل', 'Solution', 'لا سولوسيون', 'Nous avons trouvé une solution efficace.', 'وجدنا حلاً فعالاً.', 'We found an effective solution.'],
      ['L’entretien', 'مقابلة العمل', 'Interview', 'لونترتيان', 'Mon entretien s’est très bien passé.', 'سارت مقابلتي بشكل ممتاز.', 'My interview went very well.'],
      ['La réclamation', 'الشكوى', 'Complaint', 'لا ريكلاماسيون', 'Je dépose une réclamation polie.', 'أقدّم شكوى مهذبة.', 'I am filing a polite complaint.'],
      ['Le projet', 'المشروع', 'Project', 'لو بروجي', 'Ce projet avance dans les délais.', 'يتقدم هذا المشروع وفق الجدول.', 'This project is progressing on schedule.'],
      ['L’avis', 'الرأي', 'Opinion', 'لافي', 'À mon avis, c’est essentiel.', 'في رأيي، هذا جوهري.', 'In my opinion, this is essential.'],
    ],
    B2: [
      ['La négociation', 'التفاوض', 'Negotiation', 'لا نيغوسياسيون', 'La négociation exige de l’écoute.', 'التفاوض يتطلب حسن الاستماع.', 'Negotiation requires listening.'],
      ['Le compromis', 'الحل الوسط', 'Compromise', 'لو كومبرومي', 'Un compromis satisfait toutes les parties.', 'الحل الوسط يرضي جميع الأطراف.', 'A compromise satisfies all parties.'],
      ['En revanche', 'في المقابل', 'On the other hand', 'أون روفانش', 'En revanche, le coût reste raisonnable.', 'في المقابل، تبقى التكلفة معقولة.', 'On the other hand, cost remains reasonable.'],
      ['L’enjeu', 'الرهان / التحدي الرئيسي', 'Key stake', 'لونجو', 'L’enjeu principal est la qualité.', 'التحدي الأساسي هو الجودة.', 'The main stake is quality.'],
      ['La crédibilité', 'المصداقية', 'Credibility', 'لا كريدبيليتي', 'La transparence renforce la crédibilité.', 'الشفافية تعزز المصداقية.', 'Transparency strengthens credibility.'],
      ['La démarche', 'الخطوة / المنهج', 'Approach', 'لا ديمارش', 'Cette démarche est très structurée.', 'هذا المنهج منظم للغاية.', 'This approach is very structured.'],
    ],
    C1: [
      ['La nuance', 'الفارق الدقيق', 'Nuance', 'لا نيوانس', 'Il saisit chaque nuance du discours.', 'هو يلتقط كل فارق دقيق في الحديث.', 'He captures every nuance of the speech.'],
      ['Force est de constater', 'لا بد من الإقرار', 'It must be noted', 'فورس إي دو كونستاتي', 'Force est de constater une nette amélioration.', 'لا بد من الإقرار بتحسن واضح.', 'A clear improvement must be noted.'],
      ['La pérennité', 'الديمومة والاستدامة', 'Sustainability', 'لا بيرينيتي', 'Nous assurons la pérennité du modèle.', 'نضمن استدامة النموذج.', 'We ensure the sustainability of the model.'],
      ['L’éloquence', 'البلاغة', 'Eloquence', 'ليلوكانس', 'Son éloquence a captivé l’auditoire.', 'بلاغته أسرت الحضور.', 'His eloquence captivated the audience.'],
      ['Le consensus', 'التوافق العام', 'Consensus', 'لو كونسنسوس', 'Un large consensus s’est dégagé.', 'برز توافق واسع.', 'A broad consensus emerged.'],
      ['L’impact', 'الأثر البعيد', 'Impact', 'لامباكت', 'L’impact économique demeure considérable.', 'لا يزال الأثر الاقتصادي كبيراً.', 'The economic impact remains substantial.'],
    ],
  },
  es: {
    A1: [
      ['Buenos días', 'صباح الخير', 'Good morning', 'بوينوس دياس', 'Buenos días, ¿cómo está?', 'صباح الخير، كيف حالك؟', 'Good morning, how are you?'],
      ['Por favor', 'من فضلك', 'Please', 'بور فابور', 'Un café, por favor.', 'قهوة من فضلك.', 'A coffee, please.'],
      ['La estación', 'المحطة', 'Station', 'لا إستاسيون', 'La estación está cerca.', 'المحطة قريبة.', 'The station is nearby.'],
      ['El precio', 'السعر', 'Price', 'إل بريسيو', '¿Cuál es el precio?', 'كم السعر؟', 'What is the price?'],
      ['La familia', 'العائلة', 'Family', 'لا فاميليا', 'Mi familia es muy unida.', 'عائلتي مترابطة جداً.', 'My family is very close.'],
      ['El agua', 'الماء', 'Water', 'إل أغوا', 'Quiero agua fría, por favor.', 'أريد ماءً بارداً من فضلك.', 'I want cold water, please.'],
    ],
    A2: [
      ['La cita', 'الموعد', 'Appointment', 'لا سيتا', 'Tengo una cita médica mañana.', 'لدي موعد طبي غداً.', 'I have a medical appointment tomorrow.'],
      ['El alquiler', 'الإيجار', 'Rent', 'إل ألكيلير', 'El alquiler incluye los gastos.', 'الإيجار يشمل المصاريف.', 'Rent includes utilities.'],
      ['La cuenta', 'الحساب البنكي', 'Bank account', 'لا كوينتا', 'Quiero abrir una cuenta bancaria.', 'أريد فتح حساب بنكي.', 'I want to open a bank account.'],
      ['La receta', 'الوصفة الطبية', 'Prescription', 'لا ريسيتا', 'La farmacia acepta esta receta.', 'الصيدلية تقبل هذه الوصفة.', 'The pharmacy accepts this prescription.'],
      ['El contrato', 'العقد', 'Contract', 'إل كونتراتو', 'Firmaremos el contrato el lunes.', 'سنوقّع العقد يوم الإثنين.', 'We will sign the contract Monday.'],
      ['El pasaporte', 'جواز السفر', 'Passport', 'إل باسابورتي', 'Necesito mi pasaporte.', 'أحتاج جواز سفري.', 'I need my passport.'],
    ],
    B1: [
      ['La experiencia', 'الخبرة', 'Experience', 'لا إكسبيريانسيا', 'Tengo experiencia en atención al cliente.', 'لدي خبرة في خدمة العملاء.', 'I have experience in customer care.'],
      ['La solución', 'الحل', 'Solution', 'لا سولوسيون', 'Buscamos una solución práctica.', 'نبحث عن حل عملي.', 'We seek a practical solution.'],
      ['La entrevista', 'مقابلة العمل', 'Interview', 'لا إنتريبيستا', 'Preparé bien mi entrevista.', 'جهّزت مقابلتي جيداً.', 'I prepared well for my interview.'],
      ['La opinión', 'الرأي', 'Opinion', 'لا أوبينيون', 'En mi opinión, es una gran idea.', 'في رأيي إنها فكرة رائعة.', 'In my opinion it is a great idea.'],
      ['La queja', 'الشكوى', 'Complaint', 'لا كيخا', 'Resolvieron mi queja rápidamente.', 'حلّوا شكواي بسرعة.', 'They resolved my complaint quickly.'],
      ['El proyecto', 'المشروع', 'Project', 'إل برويكتو', 'El proyecto avanza según el plan.', 'يتقدم المشروع وفق الخطة.', 'The project progresses on plan.'],
    ],
    B2: [
      ['La negociación', 'التفاوض', 'Negotiation', 'لا نيغوسياسيون', 'La negociación fue todo un éxito.', 'كان التفاوض ناجحاً جداً.', 'The negotiation was a success.'],
      ['El acuerdo', 'الاتفاق', 'Agreement', 'إل أكويردو', 'Llegamos a un acuerdo justo.', 'وصلنا إلى اتفاق عادل.', 'We reached a fair agreement.'],
      ['Sin embargo', 'ومع ذلك', 'However', 'سين إمبارغو', 'Sin embargo, necesitamos más datos.', 'ومع ذلك، نحتاج بيانات إضافية.', 'However, we need more data.'],
      ['La rentabilidad', 'الربحية', 'Profitability', 'لا رينتابيليداد', 'Mejoramos la rentabilidad anual.', 'حسّنا الربحية السنوية.', 'We improved annual profitability.'],
      ['El desafío', 'التحدي', 'Challenge', 'إل ديسافيو', 'Este desafío exige creatividad.', 'يتطلب هذا التحدي إبداعاً.', 'This challenge demands creativity.'],
      ['La evidencia', 'الدليل', 'Evidence', 'لا إيفيدينسيا', 'La evidencia respalda el informe.', 'الدليل يدعم التقرير.', 'The evidence backs the report.'],
    ],
    C1: [
      ['El matiz', 'الفارق الدقيق', 'Nuance', 'إل ماتيث', 'Domina cada matiz del idioma.', 'يتقن كل فارق دقيق في اللغة.', 'He masters every nuance of the language.'],
      ['Cabe destacar', 'تجدر الإشارة', 'It is worth noting', 'كابي ديستاكار', 'Cabe destacar la calidad del equipo.', 'تجدر الإشارة إلى جودة الفريق.', 'The team’s quality is worth noting.'],
      ['La sostenibilidad', 'الاستدامة', 'Sustainability', 'لا سوستينيبيليداد', 'La sostenibilidad guía cada decisión.', 'الاستدامة توجّه كل قرار.', 'Sustainability guides every decision.'],
      ['El consenso', 'التوافق', 'Consensus', 'إل كونسينسو', 'Fomentamos un consenso duradero.', 'نعزز توافقاً دائماً.', 'We foster lasting consensus.'],
      ['La elocuencia', 'البلاغة', 'Eloquence', 'لا إيلوكوينسيا', 'Habló con notable elocuencia.', 'تحدث ببلاغة لافتة.', 'She spoke with remarkable eloquence.'],
      ['El precedente', 'السابقة', 'Precedent', 'إل بريثيدينتي', 'Establecemos un precedente positivo.', 'نؤسس لسابقة إيجابية.', 'We set a positive precedent.'],
    ],
  },
  tr: {
    A1: [
      ['Merhaba', 'مرحباً', 'Hello', 'مرحبا', 'Merhaba, nasılsınız?', 'مرحباً، كيف حالكم؟', 'Hello, how are you?'],
      ['Teşekkür ederim', 'شكراً لك', 'Thank you', 'تيشيكور إيديريم', 'Yardımınız için teşekkür ederim.', 'شكراً جزيلاً على مساعدتكم.', 'Thank you for your help.'],
      ['Lütfen', 'من فضلك', 'Please', 'لوتفن', 'Bir çay, lütfen.', 'شاي واحد من فضلك.', 'One tea, please.'],
      ['İstasyon', 'المحطة', 'Station', 'إستاسيون', 'Metro istasyonu çok yakın.', 'محطة المترو قريبة جداً.', 'The metro station is very close.'],
      ['Fiyat', 'السعر', 'Price', 'فيات', 'Bu ürünün fiyatı nedir?', 'كم سعر هذا المنتج؟', 'What is the price of this product?'],
      ['Aile', 'العائلة', 'Family', 'آيله', 'Ailem İstanbul’da yaşıyor.', 'عائلتي تعيش في إسطنبول.', 'My family lives in Istanbul.'],
    ],
    A2: [
      ['Randevu', 'الموعد', 'Appointment', 'رانديفو', 'Yarın doktor randevum var.', 'لدي موعد طبي غداً.', 'I have a doctor appointment tomorrow.'],
      ['Kira', 'الإيجار', 'Rent', 'كيرا', 'Aylık kira ne kadar?', 'كم الإيجار الشهري؟', 'How much is the monthly rent?'],
      ['Banka hesabı', 'الحساب البنكي', 'Bank account', 'بانكا هيسابي', 'Yeni bir banka hesabı açmak istiyorum.', 'أرغب بفتح حساب بنكي جديد.', 'I want to open a new bank account.'],
      ['Reçete', 'الوصفة الطبية', 'Prescription', 'ريتشيتي', 'Doktor bana bir reçete yazdı.', 'كتب لي الطبيب وصفة طبية.', 'The doctor wrote me a prescription.'],
      ['Sözleşme', 'العقد', 'Contract', 'سوزليشمي', 'Sözleşmeyi dikkatle okudum.', 'قرأت العقد بعناية.', 'I read the contract carefully.'],
      ['Pasaport', 'جواز السفر', 'Passport', 'باسابورت', 'Pasaportumu hazır tutuyorum.', 'أبقي جواز سفري جاهزاً.', 'I keep my passport ready.'],
    ],
    B1: [
      ['Tecrübe', 'الخبرة العملية', 'Experience', 'تيجروبي', 'İyi bir iş tecrübesine sahibim.', 'لدي خبرة عملية جيدة.', 'I have good work experience.'],
      ['Çözüm', 'الحل', 'Solution', 'تشوزوم', 'Pratik bir çözüm bulduk.', 'وجدنا حلاً عملياً.', 'We found a practical solution.'],
      ['İş görüşmesi', 'مقابلة العمل', 'Job interview', 'إيش غوروشميسي', 'İş görüşmesi çok verimli geçti.', 'مرت مقابلة العمل بنجاح كبير.', 'The job interview went very productively.'],
      ['Şikâyet', 'الشكوى', 'Complaint', 'شيكايت', 'Şikâyetinizi hemen çözüyoruz.', 'نحل شكواكم فوراً.', 'We resolve your complaint immediately.'],
      ['Fikir', 'الفكرة / الرأي', 'Opinion', 'فيكير', 'Bu konuda fikriniz çok değerli.', 'رأيكم في هذا الموضوع قيّم جداً.', 'Your opinion on this topic is valuable.'],
      ['Sorumluluk', 'المسؤولية', 'Responsibility', 'سوروملولوك', 'Sorumluluk almaktan çekinmiyorum.', 'لا أتردد في تحمّل المسؤولية.', 'I do not hesitate to take responsibility.'],
    ],
    B2: [
      ['Müzakere', 'التفاوض', 'Negotiation', 'موزاكيري', 'Müzakere süreci olumlu sonuçlandı.', 'انتهت عملية التفاوض بنتيجة إيجابية.', 'The negotiation ended positively.'],
      ['Uzlaşma', 'التوافق / الحل الوسط', 'Compromise', 'أوزلاشما', 'Her iki taraf uzlaşmaya vardı.', 'توصل الطرفان لحل وسط.', 'Both sides reached a compromise.'],
      ['Öte yandan', 'من ناحية أخرى', 'On the other hand', 'أوته ياندان', 'Öte yandan kaliteyi korumalıyız.', 'من ناحية أخرى يجب أن نحافظ على الجودة.', 'On the other hand we must keep quality.'],
      ['Etki', 'التأثير', 'Impact', 'إتكي', 'Bu kararın uzun vadeli etkisi büyük.', 'أثر هذا القرار كبير على المدى الطويل.', 'This decision has great long-term impact.'],
      ['Kanıt', 'الدليل', 'Evidence', 'كانيت', 'Veriler güçlü bir kanıt sunuyor.', 'تقدم البيانات دليلاً قوياً.', 'The data provides strong evidence.'],
      ['Verimlilik', 'الكفاءة والإنتاجية', 'Efficiency', 'فيريمليليك', 'Ekip verimliliğini artırdık.', 'رفعنا كفاءة الفريق.', 'We increased team efficiency.'],
    ],
    C1: [
      ['İncelik', 'الفارق الدقيق / الرقي', 'Nuance / subtlety', 'إنجيليك', 'Dil inceliklerine hâkim olmak önemlidir.', 'إتقان دقائق اللغة أمر مهم.', 'Mastering linguistic nuances matters.'],
      ['Sürdürülebilirlik', 'الاستدامة', 'Sustainability', 'سوردوروليبيليرليك', 'Sürdürülebilirlik stratejimizin merkezindedir.', 'الاستدامة في قلب استراتيجيتنا.', 'Sustainability is central to our strategy.'],
      ['Öngörü', 'الرؤية الاستشرافية', 'Foresight', 'أونغورو', 'Bu öngörü krizi önledi.', 'منعت هذه الرؤية الأزمة.', 'This foresight prevented the crisis.'],
      ['Dolayısıyla', 'وبالتالي', 'Consequently', 'دولاييسيلا', 'Dolayısıyla planı güncelliyoruz.', 'وبالتالي نحدّث الخطة.', 'Consequently we are updating the plan.'],
      ['İkna edici', 'مقنع وبليغ', 'Persuasive', 'إكنا إيديجي', 'Sunum son derece ikna ediciydi.', 'كان العرض مقنعاً للغاية.', 'The presentation was highly persuasive.'],
      ['Temsiliyet', 'التمثيل الاحترافي', 'Representation', 'تيمسيلييت', 'Uluslararası temsiliyet güçleniyor.', 'التمثيل الدولي يزداد قوة.', 'International representation is growing.'],
    ],
  },
};

function makeSeedFromBlueprint(langId: AcademyLangId, slot: BlueprintSlot): CompactUnitSeed {
  const pool = LEVEL_PHRASES[langId][slot.cefr];
  // Rotate items deterministically by unit number so each unit feels distinct
  const shift = (slot.num - 1) % pool.length;
  const vocab: WordTuple[] = Array.from({length: 6}, (_, i) => pool[(shift + i) % pool.length]);

  const sents: Array<[string, string, string, string]> = vocab.slice(0, 3).map((v) => [
    v[4],
    v[5],
    v[6],
    v[3],
  ]);

  const avatarPool = ['🧑‍💼', '👩‍🏫', '🧑‍💻', '👨‍⚕️', '🏦', '✈️', '📰', '🤝'];
  return {
    num: slot.num,
    cefr: slot.cefr,
    titleAr: slot.titleAr,
    titleEn: slot.titleEn,
    badgeAr: slot.badgeAr,
    badgeEn: slot.badgeEn,
    accentHex: slot.accentHex,
    vocab,
    sentences: sents,
    npcNameAr: slot.cefr === 'C1' ? 'الخبير اللغوي' : slot.cefr === 'B2' ? 'مستشارة الأعمال' : 'المرشد التفاعلي',
    npcNameEn: slot.cefr === 'C1' ? 'Language Fellow' : slot.cefr === 'B2' ? 'Business Coach' : 'Dialogue Guide',
    avatar: avatarPool[slot.num % avatarPool.length],
  };
}

const TURKISH_META = {
  id: 'tr' as const,
  speechCode: 'tr-TR' as const,
  flag: '🇹🇷',
  nameAr: 'التركية',
  nameEn: 'Turkish',
  nativeName: 'Türkçe',
  accentHex: '#F43F5E',
  tutorPromptAr:
    'تصرّف كمعلّم محادثة تركية ودود وصبور. ابدأ حواراً واقعياً قصيراً في مقهى بإسطنبول مع الترجمة العربية والنطق المبسط، ثم انتظر ردي وصحح لي بلطف.',
  tutorPromptEn:
    'Act as a friendly Turkish conversation tutor. Start a short café dialogue in Istanbul with English translation and phonetic hint, then wait for my reply.',
};

function buildFull50Pack(langId: AcademyLangId): AcademyLanguagePack {
  const basePack =
    langId === 'tr'
      ? {...TURKISH_META, stages: [] as AcademyStage[]}
      : ACADEMY_LANGUAGES.find((l) => l.id === langId) ?? ACADEMY_LANGUAGES[0];

  const existingByNum = new Map<number, AcademyStage>();
  for (const s of basePack.stages) {
    existingByNum.set(s.number, s);
  }

  const deExtraByNum = new Map<number, CompactUnitSeed>();
  if (langId === 'de') {
    for (const seed of DE_EXTRA_UNITS) {
      deExtraByNum.set(seed.num, seed);
    }
  }

  const stages: AcademyStage[] = BLUEPRINT_50.map((slot) => {
    const customDe = deExtraByNum.get(slot.num);
    if (customDe) {
      return buildStageFromSeed(langId, customDe);
    }

    const existing = existingByNum.get(slot.num);
    if (existing) {
      const tip = getGrammarTip(langId, slot.cefr, slot.num);
      return {
        ...existing,
        cefr: slot.cefr,
        accentHex: slot.accentHex,
        grammarTipAr: existing.grammarTipAr ?? tip.ar,
        grammarTipEn: existing.grammarTipEn ?? tip.en,
        vocab: existing.vocab.map((v) => ({
          ...v,
          gender: langId === 'de' ? v.gender ?? detectGermanGender(v.target) : undefined,
        })),
      };
    }

    return buildStageFromSeed(langId, makeSeedFromBlueprint(langId, slot));
  });

  return {
    id: basePack.id,
    speechCode: basePack.speechCode,
    flag: basePack.flag,
    nameAr: basePack.nameAr,
    nameEn: basePack.nameEn,
    nativeName: basePack.nativeName,
    accentHex: basePack.accentHex,
    tutorPromptAr: basePack.tutorPromptAr,
    tutorPromptEn: basePack.tutorPromptEn,
    stages,
  };
}

let cachedPacks: AcademyLanguagePack[] | null = null;

export function getFlagshipLanguages(): AcademyLanguagePack[] {
  if (!cachedPacks) {
    cachedPacks = (['de', 'en', 'fr', 'es', 'tr'] as AcademyLangId[]).map(buildFull50Pack);
  }
  return cachedPacks;
}

export function getFlagshipLanguage(id: AcademyLangId): AcademyLanguagePack {
  const list = getFlagshipLanguages();
  return list.find((l) => l.id === id) ?? list[0];
}
