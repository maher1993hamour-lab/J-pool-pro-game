import type {
  AcademyCefrLevel,
  AcademyRoleplayScenario,
  AcademySentenceItem,
  AcademyStage,
  AcademyVocabItem,
} from './academyTypes';
import {detectGermanGender, getGrammarTip} from './academyGrammar';
import type {AcademyLangId} from './academyTypes';

export interface CompactUnitSeed {
  num: number;
  cefr: AcademyCefrLevel;
  titleAr: string;
  titleEn: string;
  badgeAr: string;
  badgeEn: string;
  accentHex: string;
  vocab: Array<[string, string, string, string, string, string, string]>;
  // [target, ar, en, phonetic, exTarget, exAr, exEn]
  sentences: Array<[string, string, string, string]>;
  // [target, ar, en, phonetic]
  npcNameAr: string;
  npcNameEn: string;
  avatar: string;
}

export function buildStageFromSeed(langId: AcademyLangId, seed: CompactUnitSeed): AcademyStage {
  const vocab: AcademyVocabItem[] = seed.vocab.map((v, idx) => ({
    id: `${langId}-${seed.num}-v${idx + 1}`,
    target: v[0],
    ar: v[1],
    en: v[2],
    phonetic: v[3],
    exampleTarget: v[4],
    exampleAr: v[5],
    exampleEn: v[6],
    gender: langId === 'de' ? detectGermanGender(v[0]) : undefined,
  }));

  const sentences: AcademySentenceItem[] = seed.sentences.map((s, idx) => ({
    id: `${langId}-${seed.num}-s${idx + 1}`,
    target: s[0],
    tokens: s[0].replace(/[?.!,;:]/g, '').split(/\s+/).filter(Boolean),
    ar: s[1],
    en: s[2],
    phonetic: s[3],
  }));

  const tip = getGrammarTip(langId, seed.cefr, seed.num);

  // Build authentic 3-turn roleplay from the unit's own sentences and vocab
  const s0 = sentences[0] ?? {
    id: `${langId}-${seed.num}-fb0`,
    target: vocab[0]?.exampleTarget ?? vocab[0]?.target ?? 'Hello',
    tokens: [],
    ar: vocab[0]?.exampleAr ?? vocab[0]?.ar ?? 'مرحباً',
    en: vocab[0]?.exampleEn ?? vocab[0]?.en ?? 'Hello',
    phonetic: vocab[0]?.phonetic ?? '',
  };
  const s1 = sentences[1] ?? s0;
  const s2 = sentences[2] ?? s0;

  const wrongSamples: Record<AcademyLangId, {target: string; ar: string; en: string; phonetic: string}> = {
    de: {target: 'Nein, ich schlafe später im Park.', ar: 'لا، سأنام لاحقاً في الحديقة.', en: 'No, I will sleep later in the park.', phonetic: 'ناين إش شلافه شبيتر'},
    en: {target: 'No thanks, I am swimming tomorrow.', ar: 'لا شكراً، سأسبح غداً.', en: 'No thanks, I am swimming tomorrow.', phonetic: 'نو ثانكس آي آم سويمينغ'},
    fr: {target: 'Non, je dors dans le jardin.', ar: 'لا، أنا أنام في الحديقة.', en: 'No, I sleep in the garden.', phonetic: 'نو جو دور دون لو جاردان'},
    es: {target: 'No, voy a bailar en la cocina.', ar: 'لا، سأرقص في المطبخ.', en: 'No, I will dance in the kitchen.', phonetic: 'نو بوي أ بايلار'},
    tr: {target: 'Hayır, bahçede uyuyacağım.', ar: 'لا، سأنام في الحديقة.', en: 'No, I will sleep in the garden.', phonetic: 'هاير باهتشيده أويوياجيم'},
  };

  const w = wrongSamples[langId];
  const v0 = vocab[0] ?? vocab[0];
  const v1 = vocab[1] ?? v0;
  const v2 = vocab[2] ?? v0;

  const roleplay: AcademyRoleplayScenario = {
    settingAr: `${seed.titleAr} (${seed.cefr})`,
    settingEn: `${seed.titleEn} (${seed.cefr})`,
    characterNameAr: seed.npcNameAr,
    characterNameEn: seed.npcNameEn,
    characterAvatar: seed.avatar,
    turns: [
      {
        id: `${langId}-${seed.num}-t1`,
        npcTarget: v0.exampleTarget,
        npcAr: v0.exampleAr,
        npcEn: v0.exampleEn,
        npcPhonetic: v0.phonetic,
        options: [
          {
            id: `${langId}-${seed.num}-t1-a`,
            target: s0.target,
            ar: s0.ar,
            en: s0.en,
            phonetic: s0.phonetic,
            quality: 'best',
            feedbackAr: 'رد مثالي وطبيعي جداً في هذا الموقف!',
            feedbackEn: 'Perfect, natural response for this situation!',
          },
          {
            id: `${langId}-${seed.num}-t1-b`,
            target: v1.target,
            ar: v1.ar,
            en: v1.en,
            phonetic: v1.phonetic,
            quality: 'okay',
            feedbackAr: 'رد مقبول، لكن الجملة الكاملة أكثر لباقة ووضوحاً.',
            feedbackEn: 'Acceptable, though a full sentence sounds more natural.',
          },
          {
            id: `${langId}-${seed.num}-t1-c`,
            target: w.target,
            ar: w.ar,
            en: w.en,
            phonetic: w.phonetic,
            quality: 'wrong',
            feedbackAr: 'هذا الرد غير مرتبط بموضوع المحادثة، جرّب خياراً آخر.',
            feedbackEn: 'That reply is off-topic — try another option.',
          },
        ],
      },
      {
        id: `${langId}-${seed.num}-t2`,
        npcTarget: v1.exampleTarget,
        npcAr: v1.exampleAr,
        npcEn: v1.exampleEn,
        npcPhonetic: v1.phonetic,
        options: [
          {
            id: `${langId}-${seed.num}-t2-a`,
            target: s1.target,
            ar: s1.ar,
            en: s1.en,
            phonetic: s1.phonetic,
            quality: 'best',
            feedbackAr: 'أحسنت! استخدمت العبارة المناسبة تماماً.',
            feedbackEn: 'Well done! That fits the conversation perfectly.',
          },
          {
            id: `${langId}-${seed.num}-t2-b`,
            target: v2.target,
            ar: v2.ar,
            en: v2.en,
            phonetic: v2.phonetic,
            quality: 'okay',
            feedbackAr: 'فكرة صحيحة، ويمكنك استخدام الجملة الكاملة لدرجة أعلى.',
            feedbackEn: 'Good meaning — use the full phrase for top score.',
          },
          {
            id: `${langId}-${seed.num}-t2-c`,
            target: w.target,
            ar: w.ar,
            en: w.en,
            phonetic: w.phonetic,
            quality: 'wrong',
            feedbackAr: 'ليس مناسباً للسياق، استمع للجملة وأعد الاختيار.',
            feedbackEn: 'Not suitable here — replay and pick again.',
          },
        ],
      },
      {
        id: `${langId}-${seed.num}-t3`,
        npcTarget: v2.exampleTarget,
        npcAr: v2.exampleAr,
        npcEn: v2.exampleEn,
        npcPhonetic: v2.phonetic,
        options: [
          {
            id: `${langId}-${seed.num}-t3-a`,
            target: s2.target,
            ar: s2.ar,
            en: s2.en,
            phonetic: s2.phonetic,
            quality: 'best',
            feedbackAr: 'ممتاز! أنهيت الحوار باحترافية عالية.',
            feedbackEn: 'Excellent! You wrapped up the dialogue naturally.',
          },
          {
            id: `${langId}-${seed.num}-t3-b`,
            target: v0.target,
            ar: v0.ar,
            en: v0.en,
            phonetic: v0.phonetic,
            quality: 'okay',
            feedbackAr: 'جيد! خيار مختصر لكنه مفهوم.',
            feedbackEn: 'Good — brief but understandable.',
          },
          {
            id: `${langId}-${seed.num}-t3-c`,
            target: w.target,
            ar: w.ar,
            en: w.en,
            phonetic: w.phonetic,
            quality: 'wrong',
            feedbackAr: 'حاول اختيار العبارة التي تناسب نهاية الحوار.',
            feedbackEn: 'Pick the option that best closes the conversation.',
          },
        ],
      },
    ],
  };

  return {
    id: `${langId}-${seed.num}`,
    number: seed.num,
    cefr: seed.cefr,
    titleAr: seed.titleAr,
    titleEn: seed.titleEn,
    badgeAr: seed.badgeAr,
    badgeEn: seed.badgeEn,
    accentHex: seed.accentHex,
    grammarTipAr: tip.ar,
    grammarTipEn: tip.en,
    vocab,
    sentences,
    roleplay,
  };
}

export const CEFR_LEVEL_META: Record<
  AcademyCefrLevel,
  {
    level: AcademyCefrLevel;
    rangeAr: string;
    rangeEn: string;
    titleAr: string;
    titleEn: string;
    colorClass: string;
    activeClass: string;
  }
> = {
  A1: {
    level: 'A1',
    rangeAr: 'الوحدات 1–10',
    rangeEn: 'Units 1–10',
    titleAr: 'مبتدئ أساسي',
    titleEn: 'Beginner',
    colorClass: 'text-emerald-300 border-emerald-400/35 bg-emerald-500/12',
    activeClass: 'border-emerald-400 bg-emerald-500/20 text-emerald-200',
  },
  A2: {
    level: 'A2',
    rangeAr: 'الوحدات 11–20',
    rangeEn: 'Units 11–20',
    titleAr: 'حياة يومية ومؤسسات',
    titleEn: 'Elementary',
    colorClass: 'text-sky-300 border-sky-400/35 bg-sky-500/12',
    activeClass: 'border-sky-400 bg-sky-500/20 text-sky-200',
  },
  B1: {
    level: 'B1',
    rangeAr: 'الوحدات 21–30',
    rangeEn: 'Units 21–30',
    titleAr: 'عمل واستقلالية',
    titleEn: 'Intermediate',
    colorClass: 'text-amber-300 border-amber-400/35 bg-amber-500/12',
    activeClass: 'border-amber-400 bg-amber-500/20 text-amber-200',
  },
  B2: {
    level: 'B2',
    rangeAr: 'الوحدات 31–40',
    rangeEn: 'Units 31–40',
    titleAr: 'تفاوض وأخبار وإتقان',
    titleEn: 'Upper-Int',
    colorClass: 'text-violet-300 border-violet-400/35 bg-violet-500/12',
    activeClass: 'border-violet-400 bg-violet-500/20 text-violet-200',
  },
  C1: {
    level: 'C1',
    rangeAr: 'الوحدات 41–50',
    rangeEn: 'Units 41–50',
    titleAr: 'احتراف وطلاقة متقدمة',
    titleEn: 'Advanced',
    colorClass: 'text-rose-300 border-rose-400/35 bg-rose-500/12',
    activeClass: 'border-rose-400 bg-rose-500/20 text-rose-200',
  },
};

export const CEFR_ORDER: AcademyCefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
