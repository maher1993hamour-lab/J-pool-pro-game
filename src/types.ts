export type Language = 'en' | 'ar';

/** Legacy type aliases kept solely for i18n & read-only local history compatibility. */
export type ResponseDepth = 'quick' | 'balanced' | 'deep';
export type SummaryMode = 'executive' | 'bullets' | 'actions' | 'qa';
export type OutputLanguage = 'auto' | 'en' | 'ar';

export type WorkspaceView =
  | 'dashboard'
  | 'games_portal'
  | 'academy'
  | 'brain_gym'
  | 'arcade'
  | 'adrenaline'
  | 'troll_zone'
  | 'strategy_zone'
  | 'card_games'
  | 'ancient_worlds'
  | 'dream_studio'
  | 'history';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  error?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
  depth?: 'quick' | 'balanced' | 'deep';
}

export interface QaPair {
  question: string;
  answer: string;
}

export interface DocumentSummaryResult {
  title: string;
  overview: string;
  keyPoints: string[];
  actionItems: string[];
  qaPairs: QaPair[];
  detectedLanguage: string;
  wordCount: number;
  readingTimeMinutes: number;
  mode?: string;
}

export interface SavedSummaryRecord {
  id: string;
  sourceText: string;
  result: DocumentSummaryResult;
  outputLanguage?: string;
  createdAt: number;
}

export interface LogoResult {
  title: string;
  designNote: string;
  paletteHex: string[];
  svg: string;
  aspectRatio: string;
  style?: string;
  palette?: string;
}

export interface SavedLogoRecord {
  id: string;
  prompt: string;
  brandName: string;
  result: LogoResult;
  createdAt: number;
}
