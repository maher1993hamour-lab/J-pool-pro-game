export type AcademyLangId = 'de' | 'en' | 'fr' | 'es' | 'tr';

export type AcademySpeechCode = 'de-DE' | 'en-US' | 'fr-FR' | 'es-ES' | 'tr-TR';

export type AcademyCefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export type GermanGender = 'der' | 'die' | 'das';

export interface AcademyVocabItem {
  id: string;
  target: string;
  ar: string;
  en: string;
  phonetic: string;
  exampleTarget: string;
  exampleAr: string;
  exampleEn: string;
  gender?: GermanGender;
}

export interface AcademySentenceItem {
  id: string;
  target: string;
  tokens: string[];
  ar: string;
  en: string;
  phonetic: string;
}

export interface RoleplayReplyOption {
  id: string;
  target: string;
  ar: string;
  en: string;
  phonetic: string;
  quality: 'best' | 'okay' | 'wrong';
  feedbackAr: string;
  feedbackEn: string;
}

export interface RoleplayTurn {
  id: string;
  npcTarget: string;
  npcAr: string;
  npcEn: string;
  npcPhonetic: string;
  options: [RoleplayReplyOption, RoleplayReplyOption, RoleplayReplyOption];
}

export interface AcademyRoleplayScenario {
  settingAr: string;
  settingEn: string;
  characterNameAr: string;
  characterNameEn: string;
  characterAvatar: string;
  turns: [RoleplayTurn, RoleplayTurn, RoleplayTurn];
}

export interface AcademyStage {
  id: string;
  number: number;
  cefr: AcademyCefrLevel;
  titleAr: string;
  titleEn: string;
  badgeAr: string;
  badgeEn: string;
  accentHex: string;
  grammarTipAr?: string;
  grammarTipEn?: string;
  vocab: AcademyVocabItem[];
  sentences: AcademySentenceItem[];
  roleplay: AcademyRoleplayScenario;
}

export interface AcademyLanguagePack {
  id: AcademyLangId;
  speechCode: AcademySpeechCode;
  flag: string;
  nameAr: string;
  nameEn: string;
  nativeName: string;
  accentHex: string;
  tutorPromptAr: string;
  tutorPromptEn: string;
  stages: AcademyStage[];
}

export interface StoryQuestion {
  promptAr: string;
  promptEn: string;
  options: Array<{
    id: string;
    labelAr: string;
    labelEn: string;
    targetSample?: string;
    isCorrect: boolean;
    explanationAr: string;
    explanationEn: string;
  }>;
}

export interface StoryTurn {
  id: string;
  speaker: 'npc' | 'learner';
  speakerNameAr: string;
  speakerNameEn: string;
  avatar: string;
  textTarget: string;
  textAr: string;
  textEn: string;
  phonetic: string;
  question?: StoryQuestion;
}

export interface InteractiveStory {
  id: string;
  langId: AcademyLangId;
  cefr: AcademyCefrLevel;
  category: 'job' | 'doctor' | 'housing' | 'airport' | 'jobcenter';
  icon: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  durationLabelAr: string;
  durationLabelEn: string;
  turns: StoryTurn[];
  keyVocab: AcademyVocabItem[];
}

export type VocabMasteryStatus = 'new' | 'review' | 'mastered';

export interface SavedVocabEntry {
  id: string;
  langId: AcademyLangId;
  cefr: AcademyCefrLevel;
  unitNumber: number;
  unitTitleAr: string;
  unitTitleEn: string;
  target: string;
  ar: string;
  en: string;
  phonetic: string;
  exampleTarget: string;
  exampleAr: string;
  exampleEn: string;
  gender?: GermanGender;
  status: VocabMasteryStatus;
  reviewCount: number;
  savedAt: number;
}
