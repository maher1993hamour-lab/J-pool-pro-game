import {useCallback, useEffect, useState} from 'react';
import {Info, MessageSquare, Sparkles, Star, Trophy, User} from 'lucide-react';
import type {Language} from '../types';
import {supabase} from '../lib/supabase';

interface CommentRecord {
  id: string;
  created_at: string;
  author_name: string;
  rating: number;
  content: string;
}

interface CommunityCommentsSectionProps {
  lang: Language;
  /** Retained for backwards prop compatibility; client-side credit self-grant is disabled for security. */
  onAddBonusCredits?: (amount: number) => void;
}

const STORAGE_LOCAL_REVIEWS = 'juzoor_local_reviews';
const LEGACY_SAMPLE_IDS = new Set(['1', '2', '3']);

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

function getIllustrativeSamples(isAr: boolean): CommentRecord[] {
  return [
    {
      id: 'sample-cc-1',
      created_at: '2026-12-26T00:00:00.000Z',
      author_name: isAr ? 'انطباع توضيحي عام' : 'General Illustrative Sample',
      rating: 5,
      content: isAr
        ? 'لعبة الهروب من الحمم المطوّرة سريعة وممتعة مع حركة سلسة وألوان نيون واضحة 🔥'
        : 'The upgraded Floor is Lava game offers smooth motion, crisp neon visuals, and fast arcade action 🔥',
    },
    {
      id: 'sample-cc-2',
      created_at: '2026-12-26T00:00:00.000Z',
      author_name: isAr ? 'انطباع توضيحي عام' : 'General Illustrative Sample',
      rating: 5,
      content: isAr
        ? 'منصة ألعاب وتصميم سيبراني متناسق مع إمكانية تحدي الأصدقاء ونسخ الروابط المباشرة 🎮✨'
        : 'Cohesive cyber art direction and gaming portal with easy friend challenges and direct game links 🎮✨',
    },
    {
      id: 'sample-cc-3',
      created_at: '2026-12-26T00:00:00.000Z',
      author_name: isAr ? 'انطباع توضيحي عام' : 'General Illustrative Sample',
      rating: 5,
      content: isAr
        ? 'منصة متكاملة تجمع أدوات الذكاء الاصطناعي وألعاباً ممتعة في واجهة واحدة سهلة الاستخدام ⭐'
        : 'An all-in-one suite combining AI productivity tools and arcade games in a clean interface ⭐',
    },
  ];
}

export function CommunityCommentsSection({lang}: CommunityCommentsSectionProps) {
  const isAr = lang === 'ar';

  const [comments, setComments] = useState<CommentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState(false);

  const illustrativeSamples = getIllustrativeSamples(isAr);

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      if (supabase) {
        const {data, error} = await supabase
          .from('comments')
          .select('id, created_at, author_name, rating, content')
          .order('created_at', {ascending: false})
          .limit(20);

        if (!error && data && data.length > 0) {
          setComments(data as CommentRecord[]);
          setLoading(false);
          return;
        }
      }
    } catch {
      // Ignore Supabase errors and fall back to user-submitted local entries only
    }

    try {
      const local = localStorage.getItem(STORAGE_LOCAL_REVIEWS);
      if (local) {
        const parsed = JSON.parse(local) as CommentRecord[];
        if (Array.isArray(parsed)) {
          // Technically separate legacy seeded sample IDs from real user entries without deleting storage
          const userEntries = parsed.filter(
            (item) => item && typeof item.id === 'string' && !LEGACY_SAMPLE_IDS.has(item.id)
          );
          setComments(userEntries);
          setLoading(false);
          return;
        }
      }
    } catch {
      // ignore
    }

    setComments([]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedAuthor = authorName.trim();
    const trimmedContent = content.trim();

    if (!trimmedAuthor) {
      setErrorMsg(isAr ? 'الرجاء إدخال الاسم أو اللقب.' : 'Please enter your nickname.');
      return;
    }

    if (trimmedAuthor.length > 40) {
      setErrorMsg(isAr ? 'الاسم طويل جداً (الحد الأقصى 40 حرفاً).' : 'Name cannot exceed 40 characters.');
      return;
    }

    if (trimmedContent.length < 5) {
      setErrorMsg(
        isAr ? 'الرجاء كتابة تعليق لا يقل عن 5 أحرف قبل الإرسال.' : 'Please enter at least 5 characters.'
      );
      return;
    }

    if (trimmedContent.length > 250) {
      setErrorMsg(isAr ? 'التعليق طويل جداً (الحد الأقصى 250 حرف).' : 'Comment is too long (max 250 characters).');
      return;
    }

    if (hasExternalLink(trimmedContent) || hasExternalLink(trimmedAuthor)) {
      setErrorMsg(
        isAr
          ? 'عذراً، لا يُسمح بإدراج الروابط الخارجية في التعليقات لأسباب أمنية.'
          : 'Sorry, external links are not allowed in comments.'
      );
      return;
    }

    const safeRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
    setSubmitting(true);

    const newRecord: CommentRecord = {
      id: `rev-${Date.now()}`,
      created_at: new Date().toISOString(),
      author_name: trimmedAuthor,
      rating: safeRating,
      content: trimmedContent,
    };

    let savedToSupabase = false;
    try {
      if (supabase) {
        const {error} = await supabase.from('comments').insert({
          author_name: trimmedAuthor,
          rating: safeRating,
          content: trimmedContent,
        });
        if (!error) {
          savedToSupabase = true;
        }
      }
    } catch {
      // ignore
    }

    if (!savedToSupabase) {
      try {
        const existingRaw = localStorage.getItem(STORAGE_LOCAL_REVIEWS);
        const existing = existingRaw ? (JSON.parse(existingRaw) as CommentRecord[]) : [];
        const safeExisting = Array.isArray(existing) ? existing : [];
        const updatedLocal = [newRecord, ...safeExisting].slice(0, 30);
        localStorage.setItem(STORAGE_LOCAL_REVIEWS, JSON.stringify(updatedLocal));
      } catch {
        // ignore
      }
      setComments((prev) => [newRecord, ...prev]);
    }

    setContent('');
    setSubmitting(false);
    setSuccessToast(true);

    window.setTimeout(() => {
      setSuccessToast(false);
    }, 4500);

    if (savedToSupabase) {
      void fetchComments();
    }
  };

  const scrollToReviewBox = () => {
    const el = document.getElementById('community-review-form');
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'center'});
    }
  };

  return (
    <section id="community-reviews-section" className="space-y-6 pt-4">
      {/* 1. Promo Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-cyan-400/40 bg-gradient-to-br from-cyan-950/80 via-slate-900/90 to-fuchsia-950/70 p-5 shadow-[0_12px_45px_-12px_rgba(56,189,248,0.35)] sm:p-7">
        <span aria-hidden="true" className="pointer-events-none absolute -top-24 -end-16 h-56 w-56 rounded-full bg-cyan-500/20 blur-3xl" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 -start-16 h-56 w-56 rounded-full bg-fuchsia-500/20 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-3 lg:max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/25">
                <MessageSquare className="h-5 w-5 text-cyan-200" />
              </div>
            </div>

            <h3 className="text-xl font-black tracking-tight text-white sm:text-2xl">
              {isAr
                ? '💬 رأيك يهمنا! شاركنا تعليقك وتقييمك لتطوير المنصة'
                : '💬 Your feedback matters! Share your review and rating'}
            </h3>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              {isAr
                ? 'انضم إلى مجتمع اللاعبين والمبدعين، وأضف انطباعك عن الألعاب أو أدوات الذكاء الاصطناعي للمساعدة في تحسين التجربة.'
                : 'Join our gaming & AI community and leave your honest impression of the games or AI tools.'}
            </p>
          </div>

          <div className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={scrollToReviewBox}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-400 px-6 text-sm font-black text-slate-950 shadow-xl transition hover:scale-[1.03] active:scale-95"
            >
              <Sparkles className="h-4 w-4 shrink-0 fill-current" />
              <span>{isAr ? 'أضف تعليقك الآن' : 'Add Review Now'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Floating Badge (Bottom Corner Quick Scroll) */}
      <button
        type="button"
        onClick={scrollToReviewBox}
        className="fixed bottom-5 end-5 z-40 inline-flex items-center gap-2 rounded-full border border-cyan-400/60 bg-slate-950/90 px-4 py-2.5 text-xs font-black text-cyan-200 shadow-2xl backdrop-blur-md transition-all hover:scale-105 hover:border-cyan-300 hover:bg-slate-900 active:scale-95 sm:text-sm"
        aria-label={isAr ? 'شاركنا تقييمك' : 'Share your review'}
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-500" />
        </span>
        <span>💬 {isAr ? 'قيّمنا' : 'Rate Us'}</span>
      </button>

      {/* 2. Interactive Review Box & Toast */}
      <div id="community-review-form" className="rounded-3xl border border-cyan-400/35 bg-[#0B142C]/90 p-5 shadow-xl sm:p-7">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-lg font-black text-white sm:text-xl">
              {isAr ? '⭐ كتابة تقييم وتعليق جديد' : '⭐ Write a Review & Rating'}
            </h4>
          </div>

          {successToast && (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-400/50 bg-emerald-500/20 p-4 text-emerald-100 shadow-lg animate-fade-in">
              <Trophy className="h-6 w-6 shrink-0 text-amber-300" />
              <div>
                <p className="text-sm font-black">
                  {isAr ? '🎉 تم إرسال تعليقك بنجاح!' : '🎉 Review submitted successfully!'}
                </p>
                <p className="text-xs text-emerald-200/90">
                  {isAr
                    ? 'شكراً لمشاركتك رأيك معنا.'
                    : 'Thank you for sharing your feedback with us.'}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="community-review-name"
                  className="block text-xs font-bold text-slate-300"
                >
                  {isAr ? 'الاسم أو اللقب (مطلوب)' : 'Nickname (Required)'}
                </label>
                <div className="relative flex items-center">
                  <User className="absolute start-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="community-review-name"
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder={isAr ? 'اكتب اسمك أو لقبك' : 'Enter your nickname'}
                    maxLength={40}
                    className="h-11 w-full rounded-xl border border-slate-700/80 bg-slate-950/85 ps-10 pe-4 text-xs font-bold text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none sm:text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-slate-300">
                  {isAr ? 'التقييم بالنجوم' : 'Star Rating'}
                </span>
                <div className="flex h-11 items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-950/85 px-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="transition hover:scale-110 focus:outline-none"
                      aria-label={isAr ? `${star} نجوم` : `${star} stars`}
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ms-auto font-mono text-xs font-bold text-amber-300">
                    {rating} / 5
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="community-review-content"
                  className="block text-xs font-bold text-slate-300"
                >
                  {isAr ? 'تعليقك أو انطباعك (حد أقصى 250 حرف)' : 'Your Review / Comment (Max 250 chars)'}
                </label>
                <span className={`font-mono text-[11px] ${content.length > 250 ? 'text-rose-400 font-bold' : 'text-slate-400'}`}>
                  {content.length}/250
                </span>
              </div>
              <textarea
                id="community-review-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={
                  isAr
                    ? 'شاركنا رأيك في الألعاب، أو الأداء، أو أدوات الذكاء الاصطناعي...'
                    : 'Share your thoughts on the games, performance, or AI tools...'
                }
                rows={3}
                maxLength={250}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/85 p-3.5 text-xs font-medium text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none sm:text-sm"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-bold text-rose-400">{errorMsg}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-slate-400">
                {isAr
                  ? 'لا يُسمح بإدراج الروابط الخارجية داخل التعليقات حفاظاً على الأمان.'
                  : 'External links are blocked in comments for safety.'}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-300 px-6 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 active:scale-95 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4 fill-current" />
                <span>{submitting ? (isAr ? 'جاري الإرسال...' : 'Submitting...') : (isAr ? 'إرسال التقييم والتعليق' : 'Submit Review')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* 3. Real User Comments Feed (technically separated from illustrative samples) */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <h4 className="text-lg font-black text-white sm:text-xl">
            {isAr ? '💬 آراء وتقييمات اللاعبين والمجتمع' : '💬 User Reviews'}
          </h4>
          <span className="rounded-full border border-cyan-400/30 bg-cyan-500/15 px-3 py-1 font-mono text-xs font-bold text-cyan-200">
            {comments.length} {isAr ? 'تقييم' : 'reviews'}
          </span>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
          </div>
        ) : comments.length === 0 ? (
          <div className="rounded-2xl border border-slate-700/60 bg-slate-900/60 p-8 text-center text-slate-400">
            {isAr
              ? 'لا توجد تعليقات مستخدمين بعد. كن أول المشاركين!'
              : 'No user reviews yet. Be the first to share your thoughts!'}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {comments.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-700/50 bg-[#0B142C]/80 p-4 shadow-md backdrop-blur-md transition hover:border-cyan-400/40"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/20 text-xs font-bold text-cyan-200">
                        {item.author_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h5 className="text-xs font-black text-white sm:text-sm">{item.author_name}</h5>
                        <p className="text-[10px] text-slate-400">
                          {new Date(item.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-1">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <span className="font-mono text-xs font-extrabold text-amber-200">{item.rating}</span>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
                    {item.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Separated General Illustrative Impressions (no fake personal identities, no rewards) */}
      <div className="space-y-3 border-t border-slate-700/40 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="inline-flex items-center gap-2 text-sm font-bold text-slate-300">
            <Info className="h-4 w-4 text-sky-300" />
            <span>
              {isAr
                ? 'أمثلة وانطباعات توضيحية عامة'
                : 'General Illustrative Impressions'}
            </span>
          </h4>
          <span className="rounded-md border border-slate-700/60 bg-slate-900/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-400">
            {isAr ? 'أمثلة عرض عامة' : 'Illustrative Samples'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {illustrativeSamples.map((sample) => (
            <div
              key={sample.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-dashed border-slate-700/60 bg-[#0B142C]/65 p-4 shadow-sm"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-600/60 bg-slate-800/80 text-slate-300">
                      <Info className="h-4 w-4" />
                    </div>
                    <h5 className="text-xs font-bold text-slate-300">{sample.author_name}</h5>
                  </div>

                  <div className="flex items-center gap-1 rounded-full border border-amber-400/25 bg-amber-500/10 px-2.5 py-1">
                    <Star className="h-3 w-3 fill-amber-400/80 text-amber-400/80" />
                    <span className="font-mono text-xs font-bold text-amber-200/90">{sample.rating}</span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">{sample.content}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
