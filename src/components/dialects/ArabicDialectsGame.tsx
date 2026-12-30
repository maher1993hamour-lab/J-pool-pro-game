import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Flame,
  Globe2,
  Heart,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ARAB_COUNTRIES,
  ARAB_REGIONS,
  buildDialectRoundQuestions,
  COUNTRY_BY_ID,
  DIALECTS_DATA,
  getDialectComedyRank,
  getFilteredDialectEntries,
} from '../../data/dialectsData';
import type {
  ArabCountryId,
  ArabRegionId,
  DialectFilter,
  DialectQuestionMode,
  DialectRoundQuestion,
} from '../../data/dialectsData';
import {useUnifiedFullscreen} from '../../hooks/useUnifiedFullscreen';
import {
  STUDIO_FILTER_CLASSES,
  STUDIO_GLOW_CLASSES,
  useStudioMode,
} from '../../hooks/useStudioMode';
import type {Language} from '../../types';
import {copyTextToClipboard, showAppToast} from '../../utils/clipboardToast';
import {buildDirectInviteUrl} from '../../utils/deepLinks';
import {ConfettiBurst} from '../academy/ConfettiBurst';
import {useGameExit} from '../campaign/GameExitContext';
import {DeepLinkShareButton} from '../common/DeepLinkShareButton';
import {StudioModeButton} from '../common/StudioModeButton';
import {UnifiedFullscreenButton} from '../common/UnifiedFullscreenButton';
import {ArabTravelerMascot} from './ArabTravelerMascot';
import type {TravelerMood} from './ArabTravelerMascot';
import {
  getDialectsAudioCtx,
  playCorrectFanfare,
  playDialectVictoryJingle,
  playTickSound,
  playWahWahWrong,
  speakArabicDialectWord,
  stopDialectSpeech,
  unlockDialectsAudio,
} from './dialectsAudio';

const DIALECT_BEST_KEY = 'juzoor_arabic_dialects_best_v1';
const QUESTION_SECONDS = 8.0;
const MAX_LIVES = 3;

type GamePhase = 'IDLE' | 'PLAYING' | 'RESULT';

interface ArabicDialectsGameProps {
  lang: Language;
  muted?: boolean;
  onToggleMute?: () => void;
  onFinishGame?: (score: number) => boolean;
}

function loadLocalBest(): number {
  try {
    const raw = window.localStorage.getItem(DIALECT_BEST_KEY);
    if (!raw) return 0;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function saveLocalBest(score: number): void {
  try {
    window.localStorage.setItem(DIALECT_BEST_KEY, String(Math.floor(score)));
  } catch {
    // Ignore storage quota errors
  }
}

export function ArabicDialectsGame({
  lang,
  muted: externalMuted,
  onToggleMute,
  onFinishGame,
}: ArabicDialectsGameProps) {
  const isAr = lang === 'ar';
  const [internalMuted, setInternalMuted] = useState(false);
  const muted = externalMuted ?? internalMuted;

  const toggleMute = () => {
    if (onToggleMute) {
      onToggleMute();
    } else {
      setInternalMuted((m) => !m);
    }
  };

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const fs = useUnifiedFullscreen({
    targetRef: containerRef,
    isFullscreen,
    onChange: setIsFullscreen,
  });
  const exitToGames = useGameExit();
  const {studioMode} = useStudioMode();

  // Filter & Setup State
  const [regionTab, setRegionTab] = useState<ArabRegionId>('all');
  const [selectedCountry, setSelectedCountry] = useState<ArabCountryId | 'all'>('all');
  const [questionMode, setQuestionMode] = useState<DialectQuestionMode>('mixed');

  const activeFilter: DialectFilter = useMemo(() => {
    if (selectedCountry !== 'all') {
      return {type: 'country', country: selectedCountry};
    }
    if (regionTab !== 'all') {
      return {type: 'region', region: regionTab};
    }
    return {type: 'all'};
  }, [regionTab, selectedCountry]);

  const availableCountriesInTab = useMemo(() => {
    if (regionTab === 'all') return ARAB_COUNTRIES;
    return ARAB_COUNTRIES.filter((c) => c.region === regionTab);
  }, [regionTab]);

  const filteredPoolCount = useMemo(
    () => getFilteredDialectEntries(activeFilter).length,
    [activeFilter]
  );

  // Gameplay State
  const [phase, setPhase] = useState<GamePhase>('IDLE');
  const [deck, setDeck] = useState<DialectRoundQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => loadLocalBest());
  const [isNewBest, setIsNewBest] = useState(false);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);

  const [timeLeft, setTimeLeft] = useState<number>(QUESTION_SECONDS);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [feedbackState, setFeedbackState] = useState<'none' | 'correct' | 'wrong' | 'timeout'>('none');
  const [confettiKey, setConfettiKey] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(false);
  const [pointsFlash, setPointsFlash] = useState<string | null>(null);

  const lastTickIntRef = useRef<number>(Math.ceil(QUESTION_SECONDS));
  const advanceTimerRef = useRef<number | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const currentQ = deck[qIndex] ?? null;

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const resetSpeech = useCallback(() => {
    stopDialectSpeech();
    setIsSpeaking(false);
    setMouthOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      clearAdvanceTimer();
      stopDialectSpeech();
    };
  }, []);

  const triggerScreenShake = useCallback(() => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 460);
  }, []);

  const finishRound = useCallback(
    (finalScore: number, completedWin: boolean) => {
      clearAdvanceTimer();
      resetSpeech();
      setPhase('RESULT');
      const prevBest = loadLocalBest();
      const beatLocal = finalScore > prevBest;
      if (beatLocal) {
        saveLocalBest(finalScore);
        setBestScore(finalScore);
      }
      const parentNewBest = onFinishGame ? onFinishGame(finalScore) : false;
      setIsNewBest(beatLocal || parentNewBest);
      if (completedWin && finalScore > 0) {
        setConfettiKey((k) => k + 1);
        playDialectVictoryJingle(mutedRef.current);
      }
    },
    [onFinishGame, resetSpeech]
  );

  const startRound = useCallback(() => {
    clearAdvanceTimer();
    resetSpeech();
    unlockDialectsAudio();

    const poolSize = getFilteredDialectEntries(activeFilter).length;
    const deckSize = Math.min(18, Math.max(1, poolSize));
    const built = buildDialectRoundQuestions(activeFilter, questionMode, deckSize);

    setDeck(built);
    setQIndex(0);
    setLives(MAX_LIVES);
    setScore(0);
    setIsNewBest(false);
    setCombo(0);
    setBestCombo(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setTimeLeft(QUESTION_SECONDS);
    setSelectedIdx(null);
    setFeedbackState('none');
    setPointsFlash(null);
    lastTickIntRef.current = Math.ceil(QUESTION_SECONDS);
    setPhase('PLAYING');
  }, [activeFilter, questionMode, resetSpeech]);

  const scheduleNextOrEnd = useCallback(
    (nextLives: number, nextScore: number, currentIdx: number, totalLen: number, delayMs: number) => {
      clearAdvanceTimer();
      advanceTimerRef.current = window.setTimeout(() => {
        if (nextLives <= 0) {
          finishRound(nextScore, false);
          return;
        }
        if (currentIdx + 1 >= totalLen) {
          finishRound(nextScore, true);
          return;
        }
        setQIndex(currentIdx + 1);
        setTimeLeft(QUESTION_SECONDS);
        setSelectedIdx(null);
        setFeedbackState('none');
        setPointsFlash(null);
        lastTickIntRef.current = Math.ceil(QUESTION_SECONDS);
      }, delayMs);
    },
    [finishRound]
  );

  // Countdown Timer loop during active question
  useEffect(() => {
    if (phase !== 'PLAYING' || feedbackState !== 'none' || !currentQ) return;

    const startTs = performance.now();

    const interval = window.setInterval(() => {
      const elapsed = (performance.now() - startTs) / 1000;
      const next = Math.max(0, QUESTION_SECONDS - elapsed);
      setTimeLeft(next);

      const tickBucket = next <= 3 ? Math.ceil(next * 2) : Math.ceil(next);
      if (tickBucket !== lastTickIntRef.current && next > 0.1) {
        lastTickIntRef.current = tickBucket;
        playTickSound(mutedRef.current, next <= 3.05);
      }

      if (next <= 0) {
        window.clearInterval(interval);
        const nextLives = Math.max(0, lives - 1);
        setFeedbackState('timeout');
        setLives(nextLives);
        setCombo(0);
        setAnsweredCount((c) => c + 1);
        triggerScreenShake();
        playWahWahWrong(mutedRef.current);
        scheduleNextOrEnd(nextLives, score, qIndex, deck.length, 1550);
      }
    }, 60);

    return () => window.clearInterval(interval);
  }, [phase, feedbackState, currentQ, qIndex, deck.length, lives, score, scheduleNextOrEnd, triggerScreenShake]);

  const handleSelectOption = (idx: number) => {
    if (phase !== 'PLAYING' || feedbackState !== 'none' || !currentQ) return;
    unlockDialectsAudio();
    setSelectedIdx(idx);
    setAnsweredCount((c) => c + 1);

    if (idx === currentQ.correctIndex) {
      const nextCombo = combo + 1;
      const speedBonus = Math.round(timeLeft * 12);
      const comboMul = Math.min(4, 1 + Math.floor((nextCombo - 1) / 2) * 0.5);
      const gained = Math.round((100 + speedBonus) * comboMul);
      const nextScore = score + gained;

      setFeedbackState('correct');
      setScore(nextScore);
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setCorrectCount((c) => c + 1);
      setPointsFlash(`+${gained}${nextCombo >= 2 ? ` 🔥 x${nextCombo}` : ''}`);
      setConfettiKey((k) => k + 1);
      playCorrectFanfare(muted, nextCombo);

      scheduleNextOrEnd(lives, nextScore, qIndex, deck.length, 1150);
    } else {
      const nextLives = Math.max(0, lives - 1);
      setFeedbackState('wrong');
      setLives(nextLives);
      setCombo(0);
      triggerScreenShake();
      playWahWahWrong(muted);

      scheduleNextOrEnd(nextLives, score, qIndex, deck.length, 1650);
    }
  };

  const handleSpeakTerm = () => {
    unlockDialectsAudio();
    if (!currentQ) return;
    const text = currentQ.entry.speechText || currentQ.entry.term;
    const ok = speakArabicDialectWord(text, setIsSpeaking, setMouthOpen);
    if (!ok) {
      showAppToast(
        isAr
          ? 'تعذّر تشغيل الصوت الكرتوني على هذا الجهاز'
          : 'Cartoon voice audio is unavailable on this browser',
        'warn'
      );
    }
  };

  const handleShareResult = async () => {
    const rank = getDialectComedyRank(score, correctCount, answeredCount);
    const url = buildDirectInviteUrl('arabic_dialects');
    const summary = isAr
      ? `${rank.emoji} حققت ${score} نقطة (${correctCount}/${answeredCount}) بلقب "${rank.titleAr}" في تحدي اللهجات العربية على JuzoorPlay! هل تقدر تهزمني؟\n${url}`
      : `${rank.emoji} I scored ${score} pts (${correctCount}/${answeredCount}) as "${rank.titleEn}" in Arabic Dialects Challenge!\n${url}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: isAr ? 'تحدي اللهجات العربية' : 'Arabic Dialects Challenge',
          text: summary,
          url,
        });
        return;
      } catch {
        // User canceled or Web Share unsupported -> fallback to clipboard
      }
    }
    await copyTextToClipboard(summary);
    showAppToast(
      isAr ? 'تم نسخ نتيجتك ورابط التحدي! شاركها مع أصدقائك 🔥' : 'Result & challenge link copied! 🔥',
      'success'
    );
  };

  const mood: TravelerMood =
    feedbackState === 'correct'
      ? 'happy'
      : feedbackState === 'wrong' || feedbackState === 'timeout'
        ? 'facepalm'
        : timeLeft <= 3.05
          ? 'urgent'
          : 'thinking';

  const timerPct = Math.max(0, Math.min(100, (timeLeft / QUESTION_SECONDS) * 100));
  const rank = getDialectComedyRank(score, correctCount, answeredCount);
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  return (
    <div
      ref={containerRef}
      onPointerDown={() => unlockDialectsAudio()}
      onTouchStart={() => unlockDialectsAudio()}
      className={
        isFullscreen
          ? 'juzoor-fs-active flex h-full w-full items-center justify-center bg-[#0B1120] p-2 sm:p-4'
          : 'flex w-full justify-center py-1'
      }
    >
      <div
        className={`relative flex flex-col overflow-hidden bg-[#0B1120] select-none transition-all duration-300 ${
          isFullscreen
            ? 'aspect-[9/16] h-full max-h-[100dvh] w-auto max-w-full rounded-2xl border-2 border-[#F59E0B]/60 shadow-[0_0_80px_rgba(245,158,11,0.2)]'
            : 'aspect-[9/16] w-full max-w-[420px] rounded-3xl border-2 border-[#1E293B] shadow-[0_24px_80px_rgba(11,17,32,0.75)]'
        } ${studioMode ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}` : ''} ${
          shaking ? 'translate-x-1.5 rotate-[0.8deg] ring-4 ring-rose-500/70' : ''
        }`}
      >
        <ConfettiBurst triggerKey={confettiKey} />

        {/* Subtle Royal Gold & Ocean Depth Backdrop */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
            studioMode
              ? 'bg-[radial-gradient(circle_at_22%_18%,rgba(245,158,11,0.24),transparent_48%),radial-gradient(circle_at_80%_78%,rgba(56,189,248,0.2),transparent_50%)] opacity-85'
              : 'bg-[radial-gradient(circle_at_20%_20%,rgba(245,158,11,0.16),transparent_45%),radial-gradient(circle_at_82%_76%,rgba(56,189,248,0.12),transparent_48%)] opacity-60'
          }`}
        />

        {/* Top Floating Portrait HUD */}
        <div className="relative z-20 flex flex-col gap-1.5 px-2.5 pt-2.5">
          <div className="flex items-center justify-between gap-1.5">
            {/* Score + Lives */}
            <div className="flex items-center gap-1.5 rounded-2xl border border-[#1E293B] bg-[#151F32]/90 px-2 py-1.5 backdrop-blur-md">
              <div className="flex items-center gap-0.5" aria-label={isAr ? `الأرواح: ${lives}` : `Lives: ${lives}`}>
                {Array.from({length: MAX_LIVES}).map((_, idx) => (
                  <Heart
                    key={idx}
                    className={`h-3.5 w-3.5 transition-all ${
                      idx < lives
                        ? 'fill-rose-500 text-rose-400 drop-shadow-[0_0_6px_rgba(244,63,94,0.85)]'
                        : 'fill-slate-800 text-slate-700 scale-90'
                    }`}
                  />
                ))}
              </div>
              <span className="h-3.5 w-px bg-white/20" />
              <span className="font-mono text-xs font-black text-amber-300 tabular-nums">
                {score}
              </span>
              {combo >= 2 && phase === 'PLAYING' && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                  <Flame className="h-2.5 w-2.5 fill-current" />x{combo}
                </span>
              )}
            </div>

            {/* Utility Controls */}
            <div className="flex items-center gap-1">
              <StudioModeButton lang={lang} compact />

              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : isAr ? 'كتم الصوت' : 'Mute'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#1E293B] bg-[#151F32]/90 text-slate-100 backdrop-blur-md transition hover:border-[#F59E0B] active:scale-95"
              >
                {muted ? (
                  <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-amber-300" />
                )}
              </button>

              <DeepLinkShareButton
                lang={lang}
                gameId="arabic_dialects"
                compact
                variant="hud"
                className="h-8 w-8"
              />

              <UnifiedFullscreenButton
                lang={lang}
                isFullscreen={isFullscreen}
                mode={fs.mode}
                supportsNative={fs.supportsNative}
                onClick={() => void fs.toggle()}
                variant="floating"
                compact
                className="h-8 w-8"
              />

              {isFullscreen && (
                <button
                  type="button"
                  onClick={() => {
                    resetSpeech();
                    setIsFullscreen(false);
                    if (phase === 'IDLE') exitToGames?.();
                  }}
                  aria-label={isAr ? 'إغلاق ملء الشاشة' : 'Close fullscreen'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-400/50 bg-rose-500/25 text-rose-100 backdrop-blur-md transition hover:bg-rose-500/40 active:scale-95"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* 8-Second Countdown Timer Strip (During Play) */}
          {phase === 'PLAYING' && currentQ && (
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/75 px-2.5 py-1 backdrop-blur-md">
              <span className="font-mono text-[10px] font-bold text-slate-300 tabular-nums">
                {qIndex + 1}/{deck.length}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-75 ${
                    timeLeft <= 3
                      ? 'animate-pulse bg-gradient-to-r from-rose-500 to-orange-400'
                      : 'bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300'
                  }`}
                  style={{width: `${timerPct}%`}}
                />
              </div>
              <span
                className={`font-mono text-[11px] font-black tabular-nums ${
                  timeLeft <= 3 ? 'text-rose-400' : 'text-cyan-200'
                }`}
              >
                {timeLeft.toFixed(1)}s
              </span>
            </div>
          )}
        </div>

        {/* ==================== IDLE / LOBBY SCREEN ==================== */}
        {phase === 'IDLE' && (
          <div className="relative z-10 flex flex-1 flex-col justify-between overflow-y-auto px-4 pb-4 pt-2">
            <div className="space-y-3">
              {/* Mascot + Title */}
              <div className="flex flex-col items-center text-center">
                <ArabTravelerMascot mood="thinking" combo={0} lang={lang} />
                <h2 className="mt-0.5 text-xl font-black tracking-tight text-white">
                  {isAr ? 'تحدي اللهجات العربية' : 'Arabic Dialects Challenge'}
                </h2>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  {isAr
                    ? `${DIALECTS_DATA.length} مصطلحاً ومثلاً شعبياً من 19 دولة عربية · 3 أرواح و 8 ثوانٍ لكل كلمة!`
                    : `${DIALECTS_DATA.length} funny idioms across 19 Arab countries · 3 hearts & 8s per word!`}
                </p>
              </div>

              {/* Quick Filter Card */}
              <div className="space-y-2.5 rounded-2xl border border-[#1E293B] bg-[#151F32]/95 p-3 backdrop-blur-md">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="flex items-center gap-1.5 text-[#F59E0B]">
                    <Globe2 className="h-3.5 w-3.5" />
                    {isAr ? 'اختر المنطقة أو الدولة' : 'Filter Region or Country'}
                  </span>
                  <span className="font-mono text-cyan-300 tabular-nums">
                    {filteredPoolCount} {isAr ? 'كلمة' : 'terms'}
                  </span>
                </div>

                {/* Region Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {ARAB_REGIONS.map((reg) => {
                    const active = regionTab === reg.id && selectedCountry === 'all';
                    return (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => {
                          setRegionTab(reg.id);
                          setSelectedCountry('all');
                        }}
                        className={`inline-flex min-h-[30px] items-center gap-1 rounded-xl border px-2.5 py-1 text-[10px] font-bold transition ${
                          active
                            ? 'border-[#F59E0B] bg-[#F59E0B] text-[#0B1120] shadow'
                            : 'border-[#1E293B] bg-[#0B1120]/80 text-slate-200 hover:border-[#F59E0B]/60'
                        }`}
                      >
                        <span>{reg.emoji}</span>
                        <span>{isAr ? reg.nameAr : reg.nameEn}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Specific Country Selector */}
                <div className="flex max-h-[88px] flex-wrap gap-1 overflow-y-auto rounded-xl border border-[#1E293B] bg-[#0B1120]/90 p-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCountry('all')}
                    className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                      selectedCountry === 'all'
                        ? 'bg-[#F59E0B] text-[#0B1120]'
                        : 'bg-[#151F32] text-slate-200 hover:bg-[#1E293B]'
                    }`}
                  >
                    {isAr ? '✨ الكل' : '✨ All'}
                  </button>
                  {availableCountriesInTab.map((c) => {
                    const active = selectedCountry === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCountry(c.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                          active
                            ? 'bg-[#F59E0B] text-[#0B1120] shadow'
                            : 'bg-[#151F32]/70 text-slate-300 hover:bg-[#1E293B]'
                        }`}
                      >
                        <span>{c.flag}</span>
                        <span>{isAr ? c.nameAr : c.nameEn}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Question Type Mode */}
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      {id: 'mixed', ar: '🎲 مختلط', en: '🎲 Mixed'},
                      {id: 'meaning', ar: '💡 المعنى', en: '💡 Meaning'},
                      {id: 'country', ar: '🏳️ الدولة', en: '🏳️ Country'},
                    ] as const
                  ).map((m) => {
                    const disabled = selectedCountry !== 'all' && m.id === 'country';
                    const active = (selectedCountry !== 'all' ? 'meaning' : questionMode) === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => setQuestionMode(m.id)}
                        className={`h-8 rounded-xl border text-[10px] font-bold transition ${
                          disabled
                            ? 'cursor-not-allowed border-[#1E293B]/60 bg-[#0B1120]/40 text-slate-600'
                            : active
                              ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#F59E0B]'
                              : 'border-[#1E293B] bg-[#0B1120]/70 text-slate-300 hover:border-[#F59E0B]/40'
                        }`}
                      >
                        {isAr ? m.ar : m.en}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Start CTA + Local High Score */}
            <div className="mt-3 space-y-2">
              {bestScore > 0 && (
                <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-amber-300">
                  <Trophy className="h-3.5 w-3.5" />
                  <span className="tabular-nums">
                    {isAr ? `أعلى نتيجة محفوظة: ${bestScore}` : `Best Score: ${bestScore}`}
                  </span>
                </div>
              )}

              <button
                type="button"
                onPointerDown={() => unlockDialectsAudio()}
                onClick={startRound}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] px-6 text-base font-black text-[#0B1120] shadow-xl shadow-[#F59E0B]/20 transition hover:bg-[#FBBF24] active:scale-95"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>{isAr ? 'انطلق في الرحلة العربية!' : 'Start Dialect Rush!'}</span>
              </button>
            </div>
          </div>
        )}

        {/* ==================== PLAYING STAGE ==================== */}
        {phase === 'PLAYING' && currentQ && (
          <div className="relative z-10 flex flex-1 flex-col justify-between px-3.5 pb-3.5 pt-1">
            {/* Top Mascot Stage */}
            <div className="relative flex flex-col items-center justify-center pt-1">
              <ArabTravelerMascot
                mood={mood}
                combo={combo}
                countryFlag={
                  currentQ.questionKind === 'meaning' || feedbackState !== 'none'
                    ? currentQ.countryMeta.flag
                    : undefined
                }
                countryName={
                  currentQ.questionKind === 'meaning' || feedbackState !== 'none'
                    ? isAr
                      ? currentQ.countryMeta.nameAr
                      : currentQ.countryMeta.nameEn
                    : undefined
                }
                lang={lang}
                isSpeaking={isSpeaking}
                mouthOpen={mouthOpen}
              />

              {/* Floating Score Pop */}
              {pointsFlash && feedbackState === 'correct' && (
                <div className="animate-bounce rounded-full border border-emerald-300/80 bg-emerald-500/35 px-3 py-0.5 font-mono text-xs font-black text-emerald-100 shadow-lg">
                  {pointsFlash}
                </div>
              )}
            </div>

            {/* Word & Pronunciation Prompt Card */}
            <div className="my-auto rounded-2xl border border-[#1E293B] bg-[#151F32]/95 p-3.5 text-center shadow-lg backdrop-blur-md">
              <p className="text-[11px] font-bold text-cyan-200">
                {isAr ? currentQ.promptAr : currentQ.promptEn}
              </p>

              <div className="mt-2 flex items-center justify-center gap-2.5">
                <h3
                  dir="rtl"
                  className="text-2xl font-black leading-snug tracking-tight text-white sm:text-[26px]"
                >
                  {currentQ.entry.term}
                </h3>

                <button
                  type="button"
                  onPointerDown={() => unlockDialectsAudio()}
                  onClick={handleSpeakTerm}
                  aria-label={isAr ? 'استمع لصوت الكلمة الكرتوني' : 'Play cartoon voice'}
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition active:scale-95 ${
                    isSpeaking
                      ? 'animate-pulse border-cyan-200 bg-cyan-300 text-slate-950 shadow-lg shadow-cyan-400/50'
                      : 'border-amber-300/60 bg-amber-400/25 text-amber-200 hover:bg-amber-400/40'
                  }`}
                >
                  <Volume2 className="h-5 w-5" />
                </button>
              </div>

              {/* Educational Example Reveal After Answer */}
              {feedbackState !== 'none' ? (
                <p
                  dir="rtl"
                  className={`mt-2 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold leading-relaxed ${
                    feedbackState === 'correct'
                      ? 'border-emerald-300/60 bg-emerald-500/25 text-emerald-100'
                      : 'border-rose-300/60 bg-rose-500/25 text-rose-100'
                  }`}
                >
                  {currentQ.countryMeta.flag} {currentQ.entry.exampleAr}
                </p>
              ) : (
                <p className="mt-1.5 text-[10px] text-sky-200/85">
                  {isAr ? 'اضغط 🔊 لسماع الصوت الكرتوني واختر بسرعة!' : 'Tap 🔊 for cartoon voice & answer fast!'}
                </p>
              )}
            </div>

            {/* 4 Large Thumb-Zone Choices */}
            <div className="grid grid-cols-1 gap-2">
              {currentQ.options.map((opt, idx) => {
                const isRevealed = feedbackState !== 'none';
                const isCorrectOpt = idx === currentQ.correctIndex;
                const isPicked = idx === selectedIdx;

                let btnStyle =
                  'border-[#1E293B] bg-[#151F32]/90 text-white hover:border-[#F59E0B] hover:bg-[#1E293B]';
                if (isRevealed) {
                  if (isCorrectOpt) {
                    btnStyle =
                      'border-emerald-300 bg-emerald-500/35 text-emerald-50 shadow-[0_0_24px_rgba(16,185,129,0.48)]';
                  } else if (isPicked) {
                    btnStyle = 'border-rose-400 bg-rose-500/35 text-rose-100';
                  } else {
                    btnStyle = 'border-[#1E293B] bg-[#151F32]/60 text-slate-400 opacity-70';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isRevealed}
                    onPointerDown={() => unlockDialectsAudio()}
                    onClick={() => handleSelectOption(idx)}
                    className={`flex min-h-[48px] w-full touch-manipulation items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-start text-xs font-bold transition active:scale-[0.98] ${btnStyle}`}
                  >
                    <span className="leading-snug">{isAr ? opt.labelAr : opt.labelEn}</span>
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/15 font-mono text-[11px] font-black text-white">
                      {idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== FINAL COMEDY RESULT SCREEN ==================== */}
        {phase === 'RESULT' && (
          <div className="relative z-20 flex flex-1 flex-col items-center justify-between overflow-y-auto px-4 pb-4 pt-2 text-center">
            <div className="flex flex-col items-center">
              <ArabTravelerMascot
                mood={lives > 0 || correctCount >= 5 ? 'happy' : 'facepalm'}
                combo={bestCombo}
                lang={lang}
              />

              {isNewBest && score > 0 && (
                <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-500/20 px-3 py-0.5 text-[11px] font-black text-amber-300">
                  <Sparkles className="h-3 w-3" />
                  <span>{isAr ? 'رقم قياسي جديد! 🎉' : 'New Personal Best! 🎉'}</span>
                </span>
              )}

              <div
                className={`mt-2 inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r px-4 py-1.5 text-xs font-black shadow-lg ${rank.badgeColor}`}
              >
                <span className="text-base">{rank.emoji}</span>
                <span>{isAr ? rank.titleAr : rank.titleEn}</span>
              </div>

              <p className="mt-2 max-w-[290px] text-xs leading-relaxed text-slate-200">
                {isAr ? rank.subAr : rank.subEn}
              </p>
            </div>

            {/* Stats Summary Card */}
            <div className="my-3 grid w-full grid-cols-3 gap-2 rounded-2xl border border-[#1E293B] bg-[#151F32]/95 p-3 backdrop-blur-md">
              <div>
                <span className="block text-[10px] text-slate-400">{isAr ? 'النقاط' : 'Score'}</span>
                <strong className="font-mono text-base font-black text-amber-300 tabular-nums">
                  {score}
                </strong>
              </div>
              <div>
                <span className="block text-[10px] text-slate-400">{isAr ? 'الدقة' : 'Accuracy'}</span>
                <strong className="font-mono text-base font-black text-emerald-300 tabular-nums">
                  {accuracy}%
                </strong>
              </div>
              <div>
                <span className="block text-[10px] text-slate-400">{isAr ? 'أقوى كومبو' : 'Max Combo'}</span>
                <strong className="font-mono text-base font-black text-orange-300 tabular-nums">
                  🔥 x{bestCombo}
                </strong>
              </div>
            </div>

            {/* Replay & Share Actions */}
            <div className="w-full space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onPointerDown={() => unlockDialectsAudio()}
                  onClick={startRound}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] px-4 text-sm font-black text-[#0B1120] shadow-xl transition hover:bg-[#FBBF24] active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'إعادة اللعب فوراً' : 'Instant Replay'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShareResult()}
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-cyan-400/50 bg-cyan-500/20 px-4 text-xs font-black text-cyan-100 transition hover:bg-cyan-500/30 active:scale-95"
                >
                  <Share2 className="h-4 w-4" />
                  <span>{isAr ? 'شارك النتيجة' : 'Share'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPhase('IDLE')}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 text-xs font-bold text-slate-200 transition hover:bg-white/10"
              >
                <Globe2 className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  {selectedCountry !== 'all'
                    ? isAr
                      ? `تغيير الدولة (${COUNTRY_BY_ID[selectedCountry].flag} ${COUNTRY_BY_ID[selectedCountry].nameAr})`
                      : `Change Filter (${COUNTRY_BY_ID[selectedCountry].nameEn})`
                    : isAr
                      ? 'تغيير المنطقة أو الدولة'
                      : 'Change Region / Country'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
