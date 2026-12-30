import {useEffect, useRef, useState} from 'react';
import {Check, Mic, MicOff, Send, Snail, Volume2, X} from 'lucide-react';
import type {AcademySpeechCode} from '../../data/academyTypes';
import {
  comparePronunciation,
  isSpeechRecognitionSupported,
  type PronunciationEvaluation,
  speakPhrase,
  type SpeechSessionHandle,
  startSpeechRecognition,
} from '../../utils/academyAudio';
import type {Language} from '../../types';

interface SpeakingCoachBarProps {
  targetText: string;
  speechCode: AcademySpeechCode;
  lang: Language;
  compact?: boolean;
  onScore?: (score: number) => void;
}

export function SpeakingCoachBar({
  targetText,
  speechCode,
  lang,
  compact = false,
  onScore,
}: SpeakingCoachBarProps) {
  const isAr = lang === 'ar';
  const [speakingRate, setSpeakingRate] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const [evaluation, setEvaluation] = useState<PronunciationEvaluation | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualText, setManualText] = useState('');

  const sessionRef = useRef<SpeechSessionHandle | null>(null);
  const supported = isSpeechRecognitionSupported();

  useEffect(() => {
    setEvaluation(null);
    setErrorMsg(null);
    setManualOpen(false);
    setManualText('');
    if (sessionRef.current) {
      sessionRef.current.stop();
      sessionRef.current = null;
      setListening(false);
    }
  }, [targetText]);

  useEffect(() => {
    return () => {
      sessionRef.current?.stop();
    };
  }, []);

  const handlePlay = (rate: number) => {
    speakPhrase(
      targetText,
      speechCode,
      rate,
      () => setSpeakingRate(rate),
      () => setSpeakingRate(null)
    );
  };

  const evaluateTranscript = (spoken: string) => {
    const trimmed = spoken.trim();
    if (!trimmed) {
      setErrorMsg(
        isAr
          ? 'لم يُلتقط أي صوت. اضغط وحاول التحدث بوضوح.'
          : 'No speech detected. Tap and speak clearly.'
      );
      return;
    }
    const res = comparePronunciation(targetText, trimmed);
    setEvaluation(res);
    setErrorMsg(null);
    onScore?.(res.score);
  };

  const handleToggleMic = () => {
    if (listening) {
      sessionRef.current?.stop();
      sessionRef.current = null;
      setListening(false);
      return;
    }

    if (!supported) {
      setManualOpen(true);
      setErrorMsg(
        isAr
          ? 'متصفحك لا يدعم التعرّف الصوتي مباشرة. اكتب ما تنطقه لاختباره أو استخدم Chrome/Safari.'
          : 'Speech recognition is unavailable in this browser. Type your attempt or use Chrome/Safari.'
      );
      return;
    }

    setErrorMsg(null);
    setEvaluation(null);
    setListening(true);

    sessionRef.current = startSpeechRecognition(speechCode, {
      onResult: (transcript) => {
        evaluateTranscript(transcript);
      },
      onError: (code) => {
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setErrorMsg(
            isAr
              ? 'يرجى السماح بصلاحية الميكروفون من إعدادات المتصفح.'
              : 'Please allow microphone permission in your browser settings.'
          );
        } else if (code === 'no-speech') {
          setErrorMsg(
            isAr
              ? 'لم يتم التقاط صوت. حاول التحدث أقرب للميكروفون.'
              : 'No speech heard. Try speaking closer to the mic.'
          );
        } else {
          setManualOpen(true);
          setErrorMsg(
            isAr
              ? 'تعذر بدء الميكروفون الآن. يمكنك اختبار النطق بكتابة الجملة أيضاً.'
              : 'Could not start mic right now. You can also check by typing below.'
          );
        }
      },
      onEnd: () => {
        setListening(false);
        sessionRef.current = null;
      },
    });
  };

  const handleManualSubmit = () => {
    evaluateTranscript(manualText);
  };

  const btnHeight = compact ? 'h-9 px-3 text-[11px]' : 'h-10 px-3.5 text-xs';

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handlePlay(1.0)}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${btnHeight} ${
            speakingRate === 1.0
              ? 'border-sky-400 bg-sky-500/20 text-sky-200'
              : 'border-slate-700/60 bg-slate-900/70 text-slate-200 hover:border-sky-400/60 hover:text-sky-200'
          }`}
        >
          <Volume2 className="h-3.5 w-3.5 shrink-0" />
          <span>{isAr ? 'استماع 1.0x' : 'Play 1.0x'}</span>
        </button>

        <button
          type="button"
          onClick={() => handlePlay(0.65)}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${btnHeight} ${
            speakingRate === 0.65
              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
              : 'border-slate-700/60 bg-slate-900/70 text-slate-200 hover:border-amber-400/60 hover:text-amber-200'
          }`}
        >
          <Snail className="h-3.5 w-3.5 shrink-0" />
          <span>{isAr ? 'بطيء 0.65x' : 'Slow 0.65x'}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleMic}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${btnHeight} ${
            listening
              ? 'border-rose-400 bg-rose-500/25 text-rose-100'
              : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
          }`}
        >
          {listening ? (
            <>
              <MicOff className="h-3.5 w-3.5 shrink-0" />
              <span>{isAr ? 'جاري الاستماع… إيقاف' : 'Listening… Stop'}</span>
            </>
          ) : (
            <>
              <Mic className="h-3.5 w-3.5 shrink-0" />
              <span>{isAr ? 'انطق الجملة' : 'Speak & Check'}</span>
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <p className="text-xs text-amber-300">{errorMsg}</p>
      )}

      {manualOpen && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            dir="ltr"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleManualSubmit();
            }}
            placeholder={isAr ? 'اكتب الجملة كما تنطقها…' : 'Type what you pronounced…'}
            className="h-9 flex-1 rounded-lg border border-slate-700/60 bg-slate-950/80 px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleManualSubmit}
            className="inline-flex h-9 items-center gap-1 rounded-lg bg-sky-500 px-3 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{isAr ? 'فحص' : 'Check'}</span>
          </button>
        </div>
      )}

      {evaluation && (
        <div className="space-y-2 rounded-xl border border-slate-700/55 bg-slate-950/85 p-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span
              className={`font-bold tabular-nums ${
                evaluation.score >= 80
                  ? 'text-emerald-300'
                  : evaluation.score >= 55
                    ? 'text-amber-300'
                    : 'text-rose-300'
              }`}
            >
              {isAr ? `الدقة: ${evaluation.score}%` : `Accuracy: ${evaluation.score}%`}
            </span>
            <span className="truncate text-[11px] text-slate-400" dir="ltr">
              “{evaluation.spoken}”
            </span>
          </div>

          <div dir="ltr" className="flex flex-wrap gap-1.5 text-xs">
            {evaluation.words.map((w, i) => (
              <span
                key={`${w.word}-${i}`}
                className={`inline-flex items-center gap-1 border-b-2 px-1 py-0.5 font-medium ${
                  w.matched
                    ? 'border-emerald-400/70 text-emerald-200'
                    : 'border-rose-400/80 text-rose-200'
                }`}
              >
                {w.matched ? (
                  <Check className="h-3 w-3 shrink-0 text-emerald-400" />
                ) : (
                  <X className="h-3 w-3 shrink-0 text-rose-400" />
                )}
                <span>{w.word}</span>
              </span>
            ))}
          </div>

          <p className="text-[11px] text-slate-300">
            {isAr ? evaluation.feedbackAr : evaluation.feedbackEn}
          </p>
        </div>
      )}
    </div>
  );
}
