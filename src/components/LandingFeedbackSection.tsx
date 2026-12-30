import {useCallback, useEffect, useRef, useState} from 'react';
import {
  Info,
  Sparkles,
  Star,
  Trophy,
  User,
} from 'lucide-react';
import type {Language} from '../types';
import {supabase} from '../lib/supabase';

export interface FeedbackRecord {
  id: string;
  author_name: string;
  rating: number;
  content: string;
  admin_reply?: string | null;
  created_at: string;
}

interface LandingFeedbackSectionProps {
  lang: Language;
  /** Retained for backwards prop compatibility; client-side credit self-grant is disabled for security. */
  onAddBonusCredits?: (amount: number) => void;
}

const STORAGE_LOCAL_FEEDBACK = 'juzoor_community_feedback_v1';
const LEGACY_SAMPLE_IDS = new Set(['fb-1', 'fb-2']);

function hasExternalLink(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes('http://') ||
    lower.includes('https://') ||
    lower.includes('www.') ||
    lower.includes('bit.ly') ||
    lower.includes('tinyurl') ||
    lower.includes('t.me/') ||
    /\.(com|net|org|xyz|me|io|gg|app|dev|link|info|ru|tk)\b/.test(lower)
  );
}

function getIllustrativeSamples(isAr: boolean): FeedbackRecord[] {
  return [
    {
      id: 'sample-fb-1',
      author_name: isAr ? 'انطباع توضيحي عام' : 'General Illustrative Sample',
      rating: 5,
      content: isAr
        ? 'منصة ألعاب وتصميم سيبراني عالمية المستوى! تجربة ممتعة في لعبة سباق الدريفت الملكي وحامي المجرة بالليزر 🎮✨'
        : 'World-class cyber art direction and gaming portal! Immersive 3D drift and laser defender gameplay 🎮✨',
      admin_reply: isAr
        ? 'نسعى دائماً لتقديم ألعاب بمستوى استوديوهات الكونسول 🏆'
        : 'We always strive for console-grade arcade experiences 🏆',
      created_at: '2026-12-26T00:00:00.000Z',
    },
    {
      id: 'sample-fb-2',
      author_name: isAr ? 'انطباع توضيحي عام' : 'General Illustrative Sample',
      rating: 5,
      content: isAr
        ? 'منصة تجمع الألعاب وأدوات الذكاء الاصطناعي وتعلّم اللغات في مكان واحد بسهولة ووضوح 🌟'
        : 'A unified platform bringing together instant games, AI tools, and language learning in one place 🌟',
      admin_reply: null,
      created_at: '2026-12-26T00:00:00.000Z',
    },
  ];
}

export function LandingFeedbackSection({
  lang,
}: LandingFeedbackSectionProps) {
  const isAr = lang === 'ar';
  const sectionRef = useRef<HTMLElement | null>(null);

  const [feedbackList, setFeedbackList] = useState<FeedbackRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successToast, setSuccessToast] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sectionInView, setSectionInView] = useState(false);

  const illustrativeSamples = getIllustrativeSamples(isAr);

  // Hide the floating "💬 رأيك يهمنا" button automatically whenever this section is visible
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        setSectionInView(entry.isIntersecting);
      },
      {threshold: 0.08}
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const fetchFeedback = useCallback(async () => {
    setLoading(true);
    try {
      if (supabase) {
        const {data, error} = await supabase
          .from('comments')
          .select('id, author_name, rating, content, admin_reply, created_at')
          .order('created_at', {ascending: false})
          .limit(20);
        if (!error && data && data.length > 0) {
          setFeedbackList(data as FeedbackRecord[]);
          setLoading(false);
          return;
        }
        // Fallback if admin_reply column does not exist yet on comments table
        const {data: basicData, error: basicError} = await supabase
          .from('comments')
          .select('id, author_name, rating, content, created_at')
          .order('created_at', {ascending: false})
          .limit(20);
        if (!basicError && basicData && basicData.length > 0) {
          setFeedbackList(basicData as FeedbackRecord[]);
          setLoading(false);
          return;
        }
      }
    } catch {
      // Fall back to user-submitted local feedback only (never mix illustrative samples into storage)
    }

    try {
      if (typeof window !== 'undefined') {
        const local = window.localStorage.getItem(STORAGE_LOCAL_FEEDBACK);
        if (local) {
          const parsed = JSON.parse(local) as FeedbackRecord[];
          if (Array.isArray(parsed)) {
            // Technically separate legacy seeded sample IDs from real user entries without deleting storage
            const userEntries = parsed.filter(
              (item) => item && typeof item.id === 'string' && !LEGACY_SAMPLE_IDS.has(item.id)
            );
            setFeedbackList(userEntries);
            setLoading(false);
            return;
          }
        }
      }
    } catch {
      // ignore
    }

    setFeedbackList([]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchFeedback();
  }, [fetchFeedback]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const nameClean = authorName.trim();
    const textClean = content.trim();

    if (!nameClean) {
      setErrorMsg(isAr ? 'الرجاء إدخال الاسم أو اللقب' : 'Please enter your name');
      return;
    }
    if (nameClean.length > 40) {
      setErrorMsg(isAr ? 'الاسم طويل جداً (40 حرفاً كحد أقصى)' : 'Name cannot exceed 40 characters');
      return;
    }
    if (textClean.length < 5) {
      setErrorMsg(
        isAr ? 'التعليق قصير جداً (5 أحرف على الأقل)' : 'Review must be at least 5 characters'
      );
      return;
    }
    if (textClean.length > 250) {
      setErrorMsg(
        isAr ? 'التعليق يجب ألا يتجاوز 250 حرفاً' : 'Review cannot exceed 250 characters'
      );
      return;
    }
    if (hasExternalLink(textClean) || hasExternalLink(nameClean)) {
      setErrorMsg(
        isAr
          ? 'عذراً، لا يُسمح بإدراج الروابط الخارجية في التعليقات لأسباب أمنية.'
          : 'External links are not allowed in comments for security reasons.'
      );
      return;
    }

    const safeRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
    setSubmitting(true);

    const newRecord: FeedbackRecord = {
      id: `fb-${Date.now()}`,
      author_name: nameClean,
      rating: safeRating,
      content: textClean,
      admin_reply: null,
      created_at: new Date().toISOString(),
    };

    let savedRemote = false;
    try {
      if (supabase) {
        const {error} = await supabase.from('comments').insert({
          author_name: nameClean,
          rating: safeRating,
          content: textClean,
        });
        if (!error) savedRemote = true;
      }
    } catch {
      // ignore and persist locally so user input is not lost
    }

    if (!savedRemote) {
      try {
        const existingRaw = window.localStorage.getItem(STORAGE_LOCAL_FEEDBACK);
        const existing = existingRaw ? (JSON.parse(existingRaw) as FeedbackRecord[]) : [];
        const safeExisting = Array.isArray(existing) ? existing : [];
        const updatedLocal = [newRecord, ...safeExisting].slice(0, 30);
        window.localStorage.setItem(STORAGE_LOCAL_FEEDBACK, JSON.stringify(updatedLocal));
      } catch {
        // ignore
      }
      setFeedbackList((prev) => [newRecord, ...prev]);
    }

    setSubmitting(false);
    setSuccessToast(true);
    setContent('');
    window.setTimeout(() => setSuccessToast(false), 4500);
    if (savedRemote) {
      void fetchFeedback();
    }
  };

  const scrollToForm = () => {
    const el = document.getElementById('landing-feedback-form');
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'center'});
    }
  };

  return (
    <section ref={sectionRef} className="space-y-2.5 pt-2">
      {/* Compact Bilingual Promo Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-700/50 bg-[#151F32] p-3.5 shadow-lg">
        <div className="relative flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
          <div className="space-y-1 sm:max-w-xl">
            <h3 className="text-xs font-black tracking-tight text-white sm:text-sm">
              {isAr
                ? '💡 رأيك يهمنا لتحسين المنصة! شاركنا تقييمك أو اقتراحك للتطوير'
                : '💡 Your feedback matters! Share your rating or suggestion to improve the platform'}
            </h3>
          </div>

          <button
            type="button"
            onClick={scrollToForm}
            className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#F59E0B] px-3.5 text-xs font-black text-[#0B1120] shadow-md transition hover:bg-[#FBBF24] active:scale-95"
          >
            <Sparkles className="h-3 w-3 shrink-0 fill-current" />
            <span>{isAr ? 'شارك برأيك' : 'Share Feedback'}</span>
          </button>
        </div>
      </div>

      {/* Compact Suggestion Form */}
      <div
        id="landing-feedback-form"
        className="rounded-2xl border border-slate-700/50 bg-[#151F32] p-3.5 shadow-xl"
      >
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-black text-white sm:text-sm">
              {isAr ? '⭐ اترك تقييمك أو اقتراحك لتحسين الموقع' : '⭐ Leave Feedback & Suggestions'}
            </h4>
          </div>

          {successToast && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/20 p-2.5 text-emerald-100 shadow-md">
              <Trophy className="h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <p className="text-xs font-black">
                  {isAr ? '🎉 شكراً لتجربتك واقتراحك القيم!' : '🎉 Thank you for your feedback!'}
                </p>
                <p className="text-[10px] text-emerald-200/90">
                  {isAr
                    ? 'تم حفظ مشاركتك بنجاح.'
                    : 'Your feedback has been saved successfully.'}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-2.5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="landing-feedback-name"
                  className="block text-[10px] font-bold text-slate-300"
                >
                  {isAr ? 'الاسم أو اللقب (مطلوب)' : 'Your Name (Required)'}
                </label>
                <div className="relative flex items-center">
                  <User className="absolute start-2.5 h-3 w-3 text-slate-400" />
                  <input
                    id="landing-feedback-name"
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder={isAr ? 'اكتب اسمك أو لقبك' : 'Enter your name or nickname'}
                    maxLength={40}
                    className="h-8 w-full rounded-lg border border-slate-700/80 bg-[#0B1120] ps-8 pe-2.5 text-xs font-bold text-white placeholder-slate-500 focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-[10px] font-bold text-slate-300">
                  {isAr ? 'التقييم العام' : 'Overall Rating'}
                </span>
                <div className="flex h-8 items-center gap-1 rounded-lg border border-slate-700/80 bg-[#0B1120] px-2.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="transition hover:scale-110 focus:outline-none"
                      aria-label={isAr ? `${star} نجوم` : `${star} stars`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          star <= rating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ms-auto font-mono text-xs font-bold text-[#FBBF24]">
                    {rating}/5
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="landing-feedback-content"
                  className="block text-[10px] font-bold text-slate-300"
                >
                  {isAr ? 'اقتراحك أو تعليقك (5-250 حرف)' : 'Your suggestion (5-250 chars)'}
                </label>
                <span
                  className={`font-mono text-[10px] ${
                    content.length > 250 ? 'font-bold text-rose-400' : 'text-slate-400'
                  }`}
                >
                  {content.length}/250
                </span>
              </div>
              <textarea
                id="landing-feedback-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={
                  isAr ? 'اكتب اقتراحك هنا لتطوير المنصة...' : 'Write your suggestion here...'
                }
                rows={2}
                maxLength={250}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0B1120] p-2 text-xs font-medium text-white placeholder-slate-500 focus:border-[#F59E0B] focus:outline-none"
              />
            </div>

            {errorMsg && <p className="text-[10px] font-bold text-rose-400">{errorMsg}</p>}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <p className="text-[10px] text-slate-400">
                {isAr
                  ? 'لا يُسمح بالروابط الخارجية داخل التعليقات حفاظاً على أمان المستخدمين.'
                  : 'External links are blocked in comments for user safety.'}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-[#F59E0B] px-3.5 text-xs font-black text-[#0B1120] shadow-md transition hover:bg-[#FBBF24] active:scale-95 disabled:opacity-50"
              >
                <Sparkles className="h-3 w-3 fill-current" />
                <span>
                  {submitting
                    ? isAr
                      ? 'جاري الإرسال...'
                      : 'Submitting...'
                    : isAr
                      ? 'إرسال الاقتراح'
                      : 'Submit'}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Real User Comments Section (technically separated from illustrative samples) */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h4 className="text-xs font-black text-white sm:text-sm">
              {isAr ? '💬 مشاركات واقتراحات المستخدمين' : '💬 User Feedback & Suggestions'}
            </h4>
            <span className="rounded-full border border-cyan-400/30 bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
              {feedbackList.length}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-4">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
          </div>
        ) : feedbackList.length === 0 ? (
          <div className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-3.5 text-center text-xs text-slate-400">
            {isAr
              ? 'لا توجد مشاركات مستخدمين بعد. كن أول من يضيف رأيه!'
              : 'No user feedback yet. Be the first to share your thoughts!'}
          </div>
        ) : (
          <div className="max-h-56 space-y-2 overflow-y-auto pe-1">
            {feedbackList.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-1.5 rounded-xl border border-slate-700/50 bg-[#0B142C]/85 p-2.5 shadow-sm backdrop-blur-md transition hover:border-cyan-400/40"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-500/20 text-xs font-bold text-cyan-200">
                        {item.author_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h5 className="text-[11px] font-black text-white">{item.author_name}</h5>
                        <p className="text-[9px] text-slate-400">
                          {new Date(item.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5">
                      <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                      <span className="font-mono text-[10px] font-extrabold text-amber-200">
                        {item.rating}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] leading-relaxed text-slate-200">{item.content}</p>

                  {item.admin_reply && (
                    <div className="mt-1.5 rounded-lg border border-amber-400/40 bg-gradient-to-r from-amber-500/15 to-yellow-500/10 p-2 text-xs">
                      <div className="mb-0.5 flex items-center gap-1 text-[10px] font-bold text-amber-300">
                        <Crown className="h-3 w-3 text-amber-300" />
                        <span>{isAr ? 'إدارة JuzoorPlay' : 'JuzoorPlay Team'}</span>
                      </div>
                      <p className="ps-3 text-[11px] leading-relaxed text-amber-100/90">
                        {item.admin_reply}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Separated General Illustrative Impressions (no fake personal identities, no rewards) */}
      <div className="space-y-2 pt-2 border-t border-slate-700/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300">
            <Info className="h-3.5 w-3.5 text-sky-300" />
            <span>
              {isAr
                ? 'أمثلة وانطباعات توضيحية عامة'
                : 'General Illustrative Impressions'}
            </span>
          </h4>
          <span className="rounded-md border border-slate-700/60 bg-slate-900/70 px-2 py-0.5 text-[10px] font-medium text-slate-400">
            {isAr ? 'أمثلة عرض عامة' : 'Illustrative Samples'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {illustrativeSamples.map((sample) => (
            <div
              key={sample.id}
              className="flex flex-col justify-between gap-1.5 rounded-xl border border-dashed border-slate-700/60 bg-[#0B142C]/65 p-2.5 shadow-sm"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-600/60 bg-slate-800/80 text-xs font-bold text-slate-300">
                      <Info className="h-3 w-3" />
                    </div>
                    <h5 className="text-[11px] font-bold text-slate-300">{sample.author_name}</h5>
                  </div>

                  <div className="flex items-center gap-1 rounded-full border border-amber-400/25 bg-amber-500/10 px-2 py-0.5">
                    <Star className="h-2.5 w-2.5 fill-amber-400/80 text-amber-400/80" />
                    <span className="font-mono text-[10px] font-bold text-amber-200/90">
                      {sample.rating}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed text-slate-300">{sample.content}</p>

                {sample.admin_reply && (
                  <div className="mt-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 p-2 text-xs">
                    <div className="mb-0.5 flex items-center gap-1 text-[10px] font-bold text-amber-300/90">
                      <Crown className="h-3 w-3 text-amber-300/90" />
                      <span>{isAr ? 'رسالة فريق المنصة' : 'Platform Team Note'}</span>
                    </div>
                    <p className="ps-3 text-[11px] leading-relaxed text-amber-100/85">
                      {sample.admin_reply}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Auto-Hiding Floating Feedback Button — disappears when Feedback section scrolls into view */}
      <button
        type="button"
        onClick={scrollToForm}
        aria-hidden={sectionInView}
        tabIndex={sectionInView ? -1 : 0}
        className={`fixed bottom-3 left-3 z-40 inline-flex scale-90 items-center gap-1.5 rounded-full border border-[#F59E0B]/60 bg-[#151F32]/95 px-3.5 py-1.5 text-xs font-black text-[#FBBF24] shadow-2xl backdrop-blur-md transition-all duration-300 hover:scale-95 hover:border-[#F59E0B] active:scale-90 sm:text-sm ${
          sectionInView ? 'pointer-events-none translate-y-6 opacity-0' : 'translate-y-0 opacity-100'
        }`}
        aria-label={isAr ? '💬 رأيك يهمنا' : '💬 Feedback'}
      >
        <span>{isAr ? '💬 رأيك يهمنا' : '💬 Feedback'}</span>
      </button>
    </section>
  );
}

function Crown({className}: {className?: string}) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
    </svg>
  );
}
