import type {AcademyCefrLevel, AcademyLangId, GermanGender} from './academyTypes';

// Detect German article/gender for automatic color-coding: der (Blue), die (Pink/Red), das (Green)
const DER_SET = new Set(['der', 'den', 'dem']);
const DIE_SET = new Set(['die', 'der/die']);
const DAS_SET = new Set(['das']);

export interface GermanTokenSpan {
  text: string;
  gender?: GermanGender;
}

export function detectGermanGender(phrase: string): GermanGender | undefined {
  const lower = phrase.trim().toLowerCase();
  if (/^(der|den|dem)\s+[a-zäöüß]/.test(lower)) return 'der';
  if (/^die\s+[a-zäöüß]/.test(lower)) return 'die';
  if (/^das\s+[a-zäöüß]/.test(lower)) return 'das';
  return undefined;
}

export function tokenizeGermanWithGender(text: string): GermanTokenSpan[] {
  const parts = text.split(/(\s+)/);
  const result: GermanTokenSpan[] = [];
  let pendingGender: GermanGender | undefined;

  for (const part of parts) {
    if (!part) continue;
    if (/^\s+$/.test(part)) {
      result.push({text: part});
      continue;
    }

    const cleaned = part.replace(/^[^A-Za-zÄÖÜäöüß]+|[^A-Za-zÄÖÜäöüß]+$/g, '');
    const lower = cleaned.toLowerCase();

    if (pendingGender && /^[A-ZÄÖÜ]/.test(cleaned) && cleaned.length >= 2) {
      result.push({text: part, gender: pendingGender});
      pendingGender = undefined;
      continue;
    }

    if (DER_SET.has(lower)) {
      pendingGender = 'der';
      result.push({text: part, gender: 'der'});
      continue;
    }
    if (DIE_SET.has(lower)) {
      pendingGender = 'die';
      result.push({text: part, gender: 'die'});
      continue;
    }
    if (DAS_SET.has(lower)) {
      pendingGender = 'das';
      result.push({text: part, gender: 'das'});
      continue;
    }

    pendingGender = undefined;
    result.push({text: part});
  }

  return result;
}

export const GERMAN_GENDER_STYLES: Record<
  GermanGender,
  {labelAr: string; labelEn: string; textClass: string; chipClass: string}
> = {
  der: {
    labelAr: 'der مذكر',
    labelEn: 'der Masc',
    textClass: 'text-sky-300 font-semibold',
    chipClass: 'border-sky-400/45 bg-sky-500/15 text-sky-200',
  },
  die: {
    labelAr: 'die مؤنث / جمع',
    labelEn: 'die Fem / Pl',
    textClass: 'text-rose-300 font-semibold',
    chipClass: 'border-rose-400/45 bg-rose-500/15 text-rose-200',
  },
  das: {
    labelAr: 'das محايد',
    labelEn: 'das Neut',
    textClass: 'text-emerald-300 font-semibold',
    chipClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200',
  },
};

const GRAMMAR_BANK: Record<AcademyLangId, Record<AcademyCefrLevel, {ar: string[]; en: string[]}>> = {
  de: {
    A1: {
      ar: [
        'الأسماء في الألمانية تبدأ دائماً بحرف كبير، واحفظ الأداة مع الاسم: der (أزرق مذكر)، die (وردي مؤنث/جمع)، das (أخضر محايد).',
        'الفعل في الجملة الخبرية يأتي دائماً في المرتبة الثانية (V2): Ich lerne heute Deutsch.',
        'للنفي قبل الاسم النكرة نستخدم kein/keine/keinen، وقبل الفعل أو الصفة نستخدم nicht.',
      ],
      en: [
        'All German nouns are capitalized. Always learn the article with the noun: der (blue masc), die (pink fem/pl), das (green neut).',
        'The conjugated verb always sits in Position 2 (V2) in main statements: Ich lerne heute Deutsch.',
        'Use kein/keine to negate nouns with indefinite/no article, and nicht for verbs or adjectives.',
      ],
    },
    A2: {
      ar: [
        'مع الأفعال المنفصلة (مثل aufstehen / anrufen) ينفصل الجزء الأول ويذهب لآخر الجملة: Ich stehe um 7 Uhr auf.',
        'في الزمن الماضي اليومي (Perfekt) نستخدم haben أو sein في المرتبة الثانية مع التصريف الثالث في آخر الجملة.',
        'الأدوات تتغير في حالة المفعول به (Akkusativ) للمذكر فقط: der تصبح den و ein تصبح einen.',
      ],
      en: [
        'With separable verbs (aufstehen, anrufen), the prefix moves to the end: Ich stehe um 7 Uhr auf.',
        'In conversational past (Perfekt), put haben/sein in Position 2 and the past participle at the very end.',
        'In the accusative case (Akkusativ), only masculine changes: der → den, ein → einen.',
      ],
    },
    B1: {
      ar: [
        'بعد أدوات الربط الفرعية مثل weil, dass, obwohl, wenn ينتقل الفعل المصرف إلى آخر الجملة مباشرة.',
        'لتكوين الطلبات المهذبة استخدم صيغة Konjunktiv II مثل: Könnten Sie… / Ich hätte gern… / Würden Sie…',
        'حرف الجر mit, nach, aus, zu, von, bei يأتي دائماً مع حالة المجرور (Dativ).',
      ],
      en: [
        'After subordinating conjunctions (weil, dass, obwohl, wenn), the conjugated verb moves to the end.',
        'Use Konjunktiv II for polite requests: Könnten Sie…, Ich hätte gern…, Würden Sie…',
        'Prepositions aus, bei, mit, nach, seit, von, zu always take the dative case (Dativ).',
      ],
    },
    B2: {
      ar: [
        'في لغة العمل والمقالات يُفضّل استخدام المبني للمجهول (Passiv): Die Vereinbarung wird heute unterschrieben.',
        'لتنظيم الحوارات المهنية اربط أفكارك بـ einerseits… andererseits… و darüber hinaus… و infolgedessen…',
        'روابط مثل trotz و während و wegen تتبعها عادةً حالة المضاف إليه (Genitiv) في السياقات الرسمية.',
      ],
      en: [
        'In workplace writing, use the passive voice (Passiv): Die Vereinbarung wird heute unterschrieben.',
        'Structure arguments with einerseits… andererseits…, darüber hinaus…, and infolgedessen…',
        'In formal German, trotz, während, and wegen govern the genitive case (Genitiv).',
      ],
    },
    C1: {
      ar: [
        'في المستوى المتقدم (C1) ركّز على الصيغ الاسمية (Nominalstil) بدلاً من الجمل الطويلة لتبدو كتابتك رسمية ودقيقة.',
        'استخدم صيغة Konjunktiv I لنقل الأخبار والتصريحات الصحفية بحياد (مثل: Er sagte, er habe keine Zeit).',
        'أدوات التخفيف والتوكيد (Modalpartikeln) مثل doch, halt, eben, ja تمنح كلامك طابعاً أصيلاً مثل المتحدثين الأصليين.',
      ],
      en: [
        'At C1 level, prefer nominal style (Nominalstil) in formal texts for concise, authoritative phrasing.',
        'Use Konjunktiv I for neutral indirect speech in journalism (e.g., Er sagte, er habe keine Zeit).',
        'Modal particles (doch, halt, eben, ja) add natural nuance and native-like tone to speech.',
      ],
    },
  },
  en: {
    A1: {
      ar: [
        'أضف حرف s للفعل مع he / she / it في المضارع البسيط: She works in an office.',
        'للسؤال عن الوقت أو السعر أو المكان نستخدم do/does قبل الفاعل أو نبدأ بـ What / Where / When.',
      ],
      en: [
        'Add -s to present simple verbs with he / she / it: She works in an office.',
        'Form questions with do/does before the subject or start with What / Where / When.',
      ],
    },
    A2: {
      ar: [
        'قارن بين الماضي البسيط (Yesterday I went…) والمستقبل بـ going to للخطط المؤكدة.',
        'استخدم حروف الجر بدقة: at للساعات، on للأيام، in للشهور والسنوات.',
      ],
      en: [
        'Contrast past simple (Yesterday I went…) with going to for decided future plans.',
        'Use prepositions accurately: at (times), on (days), in (months and years).',
      ],
    },
    B1: {
      ar: [
        'المضارع التام (have/has + V3) يربط الماضي بالحاضر: I have lived here for two years.',
        'الشرط الأول (If + present, will + verb) يصف نتائج حقيقية ومحتملة في المستقبل.',
      ],
      en: [
        'Present perfect (have/has + past participle) connects past to present: I have lived here for two years.',
        'First conditional (If + present, will + base verb) expresses real future possibilities.',
      ],
    },
    B2: {
      ar: [
        'في رسائل العمل استخدم جملاً مهذبة غير مباشرة مثل: I was wondering if you could confirm…',
        'الأفعال المركبة (Phrasal Verbs) مثل follow up, figure out, carry out ترفع طلاقتك اليومية والمهنية.',
      ],
      en: [
        'In business emails, soften requests with indirect phrasing: I was wondering if you could confirm…',
        'Natural phrasal verbs like follow up, figure out, and carry out elevate fluency immediately.',
      ],
    },
    C1: {
      ar: [
        'استخدم القلب النحوي (Inversion) للتأكيد البلاغي: Not only did we meet the deadline, we exceeded expectations.',
        'امزج لغة التلطف (Hedging) مثل arguably, tends to, it appears that في التحليلات والاجتماعات القيادية.',
      ],
      en: [
        'Use negative inversion for rhetorical emphasis: Not only did we meet the deadline, we exceeded expectations.',
        'Apply hedging expressions (arguably, tends to, it appears that) in executive and analytical discourse.',
      ],
    },
  },
  fr: {
    A1: {
      ar: [
        'ميّز بين أدوات المعرفة: le (مذكر)، la (مؤنث)، l’ (قبل حرف علة)، les (جمع).',
        'للنفي ضع ne قبل الفعل و pas بعده: Je ne comprends pas.',
      ],
      en: [
        'Distinguish definite articles: le (masc), la (fem), l’ (before vowel), les (plural).',
        'Wrap the verb with ne…pas to negate: Je ne comprends pas.',
      ],
    },
    A2: {
      ar: [
        'في الزمن الماضي (Passé composé) معظم الأفعال تأخذ avoir وبعض أفعال الحركة تأخذ être.',
        'استخدم صيغة Je voudrais بدلاً من Je veux لجعل طلبك أكثر لباقة في المطاعم والمكاتب.',
      ],
      en: [
        'In Passé composé, most verbs take avoir while key motion/state verbs take être.',
        'Prefer Je voudrais over Je veux for polite requests in cafés and offices.',
      ],
    },
    B1: {
      ar: [
        'الفرق بين Passé composé (حدث مكتمل) و Imparfait (وصف أو عادة في الماضي) أساس الحكي السليم.',
        'استخدم الضميرين y (للمكان) و en (للكميات مع de) لتجنب التكرار.',
      ],
      en: [
        'Contrast Passé composé (completed action) with Imparfait (habit or background description).',
        'Use pronouns y (places) and en (quantities with de) to avoid repetition.',
      ],
    },
    B2: {
      ar: [
        'صيغة Subjonctif تأتي بعد تعبيرات الضرورة والرغبة مثل il faut que و je souhaite que.',
        'اربط فقراتك بأدوات مثل cependant, par conséquent, en revanche لخطاب فرنسي راقٍ.',
      ],
      en: [
        'The subjunctive follows necessity and desire phrases like il faut que and je souhaite que.',
        'Link formal paragraphs with cependant, par conséquent, and en revanche.',
      ],
    },
    C1: {
      ar: [
        'لأسلوب دبلوماسي متقدم استعمل الشرط المهذب (Conditionnel passé) والتركيبات المبنية على الاسم.',
        'وظّف تعبيرات التدرج الدقيق مثل Force est de constater que و Quoi qu’il en soit.',
      ],
      en: [
        'Use Conditionnel passé and nominal structures for diplomatic, executive French.',
        'Deploy nuanced discourse markers like Force est de constater que and Quoi qu’il en soit.',
      ],
    },
  },
  es: {
    A1: {
      ar: [
        'تذكّر الفرق بين ser (صفات دائمة وهوية) و estar (حالة مؤقتة وموقع مكاني).',
        'أدوات المعرفة في الإسبانية: el / los (مذكر) و la / las (مؤنث).',
      ],
      en: [
        'Remember ser (identity & permanent traits) versus estar (location & temporary states).',
        'Definite articles agree in gender and number: el / los (masc), la / las (fem).',
      ],
    },
    A2: {
      ar: [
        'الأفعال الانعكاسية مثل llamarse و levantarse تتغير ضمائرها: me, te, se, nos.',
        'مع ir + a + المصدر تعبّر بسهولة عن الخطط القريبة: Voy a llamar mañana.',
      ],
      en: [
        'Reflexive verbs like llamarse and levantarse require matching pronouns: me, te, se, nos.',
        'Use ir + a + infinitive for near-future plans: Voy a llamar mañana.',
      ],
    },
    B1: {
      ar: [
        'فرّق بين por (السبب / المدة / الوسيلة) و para (الهدف / المستفيد / الموعد النهائي).',
        'استخدم Pretérito indefinido للأحداث المنتهية و Imperfecto للسياق والروتين الماضي.',
      ],
      en: [
        'Distinguish por (cause, duration, route) from para (purpose, recipient, deadline).',
        'Combine Pretérito indefinido (completed events) with Imperfecto (ongoing background).',
      ],
    },
    B2: {
      ar: [
        'استخدم Presente de subjuntivo بعد تعبيرات الرأي المنفي والرغبة: No creo que sea…, Espero que tengas…',
        'روابط النقاش مثل sin embargo, no obstante, por lo tanto ترفع جودة العروض والمقابلات.',
      ],
      en: [
        'Trigger Presente de subjuntivo after negated opinions and wishes: No creo que sea…, Espero que tengas…',
        'Use sin embargo, no obstante, and por lo tanto for structured debates and interviews.',
      ],
    },
    C1: {
      ar: [
        'في الإسبانية المتقدمة استخدم الشرط المركب والأساليب غير الشخصية (se estima que / cabe destacar que).',
        'تحكّم في تدرجات اللهجة الرسمية في التفاوض والإعلام باستخدام تعبيرات اصطلاحية دقيقة.',
      ],
      en: [
        'Apply impersonal analytical structures (se estima que, cabe destacar que) in C1 prose.',
        'Balance diplomacy and persuasion with authentic idiomatic phrasing.',
      ],
    },
  },
  tr: {
    A1: {
      ar: [
        'تعتمد التركية على قاعدة التوافق الصوتي: الحروف الخلفية (a, ı, o, u) تأخذ لواحق خلفية، والأمامية (e, i, ö, ü) تأخذ أمامية.',
        'الفعل في الجملة التركية يأتي دائماً في نهاية الجملة: Ben Türkçe öğreniyorum.',
      ],
      en: [
        'Turkish relies on vowel harmony: back vowels (a, ı, o, u) match back suffixes; front vowels (e, i, ö, ü) match front.',
        'The verb almost always comes at the end of a Turkish sentence: Ben Türkçe öğreniyorum.',
      ],
    },
    A2: {
      ar: [
        'لواحق المكان بسيطة ومنتظمة: -da/-de (في)، -dan/-den (من)، -a/-e (إلى).',
        'لصياغة الطلب المهذب أضف صيغة السؤال mi/mı/mu/mü: Yardım edebilir misiniz?',
      ],
      en: [
        'Location suffixes are super regular: -da/-de (in/at), -dan/-den (from), -a/-e (to).',
        'Soften requests with question particles mi/mı/mu/mü: Yardım edebilir misiniz?',
      ],
    },
    B1: {
      ar: [
        'فرّق بين الماضي الشهودي (-dı/-di) لما شاهدته بنفسك والماضي المنقول (-mış/-miş) لما سمعته.',
        'تعلّم ربط الجمل بـ çünkü (لأن)، ama (لكن)، ve (و)، bu yüzden (لهذا السبب).',
      ],
      en: [
        'Contrast definite past (-dı/-di) with reported/evidential past (-mış/-miş).',
        'Connect ideas naturally with çünkü (because), ama (but), and bu yüzden (therefore).',
      ],
    },
    B2: {
      ar: [
        'في سياقات العمل والمراسلات التركية يُستخدم ضمير الجمع الاحترامي (Siz) مع لاحقة -ınız/-iniz.',
        'استخدم لاحقة -ebilmek/-abilmek للتعبير عن الاستطاعة واللباقة في التفاوض.',
      ],
      en: [
        'In professional Turkish, always address partners with Siz and the -ınız/-iniz polite suffix.',
        'Use -ebilmek/-abilmek to express capability and diplomatic politeness.',
      ],
    },
    C1: {
      ar: [
        'تعتمد التركية الراقية على الأسماء الفعلية والصفات المشتقة (-dığı / -ecek) لدمج الجمل بسلاسة.',
        'وظّف أدوات الصياغة التحليلية مثل öte yandan (من ناحية أخرى) و dolayısıyla (وبالتالي).',
      ],
      en: [
        'C1 Turkish weaves complex clauses smoothly using verbal nouns and participles (-dığı / -ecek).',
        'Refine arguments with analytical connectors like öte yandan and dolayısıyla.',
      ],
    },
  },
};

export function getGrammarTip(
  langId: AcademyLangId,
  cefr: AcademyCefrLevel,
  unitNumber: number
): {ar: string; en: string} {
  const bank = GRAMMAR_BANK[langId][cefr];
  const idx = (unitNumber - 1) % bank.ar.length;
  return {
    ar: bank.ar[idx],
    en: bank.en[idx % bank.en.length],
  };
}
