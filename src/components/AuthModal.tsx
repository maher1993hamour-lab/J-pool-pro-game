import {useEffect, useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Gift,
  Lock,
  Mail,
  Sparkles,
  X,
} from 'lucide-react';
import {BrandMark} from './BrandMark';
import {supabase, supabaseConfigStatus} from '../lib/supabase';
import type {Language} from '../types';

export type AuthModalMode = 'signin' | 'signup';

interface AuthModalProps {
  open: boolean;
  lang: Language;
  initialMode?: AuthModalMode;
  reason?: 'guest_exhausted' | 'manual';
  onClose: () => void;
  onAuthenticated: () => void;
}

export function AuthModal({
  open,
  lang,
  initialMode = 'signup',
  reason = 'manual',
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
      setSuccessMessage(null);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const isAr = lang === 'ar';

  const translateSupabaseError = (msg: string): string => {
    const lower = msg.toLowerCase();
    if (lower.includes('invalid login credentials')) {
      return isAr
        ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
        : 'Invalid email or password.';
    }
    if (lower.includes('already registered') || lower.includes('user already exists')) {
      return isAr
        ? 'هذا البريد الإلكتروني مسجل مسبقاً. يرجى تسجيل الدخول.'
        : 'This email is already registered. Please sign in instead.';
    }
    if (lower.includes('password should be at least')) {
      return isAr
        ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'
        : 'Password must be at least 6 characters long.';
    }
    if (lower.includes('email not confirmed')) {
      return isAr
        ? 'يرجى تأكيد بريدك الإلكتروني أولاً عبر الرابط المرسل إليك.'
        : 'Please confirm your email address first via the link sent to your inbox.';
    }
    if (lower.includes('rate limit') || lower.includes('too many requests')) {
      return isAr
        ? 'تم إرسال عدة محاولات متتالية. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.'
        : 'Too many attempts. Please wait a moment and try again.';
    }
    return msg;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!supabase) {
      setError(
        isAr
          ? 'لم يكتمل ربط رابط مشروع Supabase الفريد بعد. يرجى ضبط VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY.'
          : 'Supabase project URL is not fully configured yet. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
      );
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(
        isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    if (password.length < 6) {
      setError(
        isAr
          ? 'يجب أن تكون كلمة المرور 6 أحرف على الأقل.'
          : 'Password must be at least 6 characters.'
      );
      return;
    }

    if (mode === 'signup' && password !== confirmPassword) {
      setError(
        isAr
          ? 'كلمتا المرور غير متطابقتين.'
          : 'Passwords do not match.'
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const {data, error: signUpError} = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (signUpError) {
          setError(translateSupabaseError(signUpError.message));
          return;
        }
        if (data.session) {
          onAuthenticated();
          onClose();
          return;
        }
        setSuccessMessage(
          isAr
            ? 'تم إنشاء الحساب بنجاح! تفقد بريدك الإلكتروني لتأكيد الحساب وتسجيل الدخول.'
            : 'Account created! Please check your email inbox to confirm your account and sign in.'
        );
      } else {
        const {error: signInError} = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signInError) {
          setError(translateSupabaseError(signInError.message));
          return;
        }
        onAuthenticated();
        onClose();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? translateSupabaseError(err.message)
          : isAr
            ? 'تعذر الاتصال بخدمة المصادقة.'
            : 'Unable to reach authentication service.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-soft-reveal relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-700/55 bg-[#0B142C] shadow-2xl shadow-black/50">
        {/* Top Accent Bar */}
        <div className="h-1 w-full bg-gradient-to-r from-[#E6B35A] via-[#38BDF8] to-[#E6B35A]" />

        <button
          type="button"
          aria-label={isAr ? 'إغلاق' : 'Close'}
          onClick={onClose}
          className="absolute end-4 top-4 rounded-lg p-1.5 text-[#9FB0C9] transition-colors hover:bg-[#152242] hover:text-[#F8FAFC]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="space-y-5 p-6 sm:p-7">
          {/* Header */}
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex items-center gap-2.5">
              <BrandMark className="h-9 w-9 shrink-0" />
              <span className="text-2xl font-bold tracking-tight text-[#E6B35A]">
                JuzoorPlay
              </span>
            </div>
            <h2 id="auth-modal-title" className="text-lg font-semibold text-[#F8FAFC]">
              {mode === 'signup'
                ? isAr
                  ? 'أنشئ حسابك المجاني في JuzoorPlay'
                  : 'Create your free JuzoorPlay account'
                : isAr
                  ? 'تسجيل الدخول إلى حسابك'
                  : 'Sign in to your account'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#9FB0C9]">
              {isAr
                ? 'المنصة مجانية 100% بالكامل. يتيح لك الحساب الاحتفاظ بسجلاتك وأي رصيد سابق محفوظ بأمان.'
                : 'The platform is 100% free. Your account safely preserves your profile and any existing saved balance.'}
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#E6B35A]/40 bg-[#E6B35A]/12 px-3 py-1.5 text-xs font-semibold text-[#F2CA7D] shadow-sm shadow-[#E6B35A]/10">
              <Gift className="h-3.5 w-3.5 shrink-0 text-[#E6B35A]" />
              <span>
                {isAr
                  ? 'حساب مجاني بالكامل — بدون اشتراكات'
                  : 'Completely free account — no subscriptions'}
              </span>
            </div>
          </div>

          {/* Optional Auth Prompt Banner */}
          {reason === 'guest_exhausted' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E6B35A]/45 bg-[#E6B35A]/12 px-3.5 py-2.5 text-xs leading-relaxed text-[#F2CA7D]">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#E6B35A]" />
              <span>
                {isAr
                  ? 'سجّل الدخول أو أنشئ حساباً مجانياً للمتابعة وحفظ بيانات حسابك بأمان.'
                  : 'Sign in or create a free account to continue and keep your account details saved safely.'}
              </span>
            </div>
          )}

          {/* Supabase Config Notice (e.g. if generic https://supabase.co URL is missing project ref) */}
          {!supabaseConfigStatus.isConfigured && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3.5 py-3 text-xs leading-relaxed text-[#BAE6FD]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
              <div className="space-y-1">
                <p className="font-semibold text-[#F8FAFC]">
                  {isAr ? 'يلزم استكمال رابط مشروع Supabase' : 'Supabase project URL needed'}
                </p>
                <p>
                  {supabaseConfigStatus.urlIssue === 'generic_root'
                    ? isAr
                      ? 'الرابط https://supabase.co عام ولا يحتوي على معرّف مشروعك. انسخ رابط مشروعك الفريد (https://YOUR-REF.supabase.co) وأضفه في VITE_SUPABASE_URL مع المفتاح في VITE_SUPABASE_ANON_KEY.'
                      : 'https://supabase.co is the generic Supabase domain. Copy your unique Project URL (https://YOUR-REF.supabase.co) from Settings → API and set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
                    : isAr
                      ? 'يرجى ضبط VITE_SUPABASE_URL (رابط مشروعك الكامل) و VITE_SUPABASE_ANON_KEY في إعدادات البيئة.'
                      : 'Please set VITE_SUPABASE_URL (your unique project URL) and VITE_SUPABASE_ANON_KEY in Settings → Secrets.'}
                </p>
              </div>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-700/45 bg-[#070D1F] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
                setSuccessMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-[#152242] text-[#F2CA7D]'
                  : 'text-[#9FB0C9] hover:text-[#F8FAFC]'
              }`}
            >
              {isAr ? 'إنشاء حساب' : 'Sign Up'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
                setSuccessMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'signin'
                  ? 'bg-[#152242] text-[#7DD3FC]'
                  : 'text-[#9FB0C9] hover:text-[#F8FAFC]'
              }`}
            >
              {isAr ? 'تسجيل الدخول' : 'Sign In'}
            </button>
          </div>

          {/* Form */}
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="text-xs font-medium text-[#CBD5E1]">
                {isAr ? 'البريد الإلكتروني' : 'Email address'}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7084A3]" />
                <input
                  id="auth-email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-11 w-full rounded-xl border border-slate-700/50 bg-[#070D1F] ps-10 pe-3.5 text-sm text-[#F8FAFC] placeholder:text-[#7084A3] focus:border-[#38BDF8]/65 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-password" className="text-xs font-medium text-[#CBD5E1]">
                {isAr ? 'كلمة المرور' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7084A3]" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-xl border border-slate-700/50 bg-[#070D1F] ps-10 pe-10 text-sm text-[#F8FAFC] placeholder:text-[#7084A3] focus:border-[#38BDF8]/65 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={showPassword ? (isAr ? 'إخفاء كلمة المرور' : 'Hide password') : (isAr ? 'إظهار كلمة المرور' : 'Show password')}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-[#7084A3] hover:text-[#F8FAFC]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-confirm" className="text-xs font-medium text-[#CBD5E1]">
                  {isAr ? 'تأكيد كلمة المرور' : 'Confirm password'}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7084A3]" />
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 w-full rounded-xl border border-slate-700/50 bg-[#070D1F] ps-10 pe-3.5 text-sm text-[#F8FAFC] placeholder:text-[#7084A3] focus:border-[#38BDF8]/65 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/35 px-3 py-2.5 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            {successMessage && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/35 px-3 py-2.5 text-xs text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>{successMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !supabaseConfigStatus.isConfigured}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E6B35A] to-[#D99B38] px-4 text-sm font-semibold text-[#070D1F] transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>
                {loading
                  ? isAr
                    ? 'جارٍ المعالجة…'
                    : 'Please wait…'
                  : mode === 'signup'
                    ? isAr
                      ? 'إنشاء حساب مجاني'
                      : 'Create Free Account'
                    : isAr
                      ? 'تسجيل الدخول'
                      : 'Sign In'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
