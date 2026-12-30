import {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  ArrowDown,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import type {Language} from '../types';

export type PWAInstallVariant = 'sidebar' | 'compact' | 'hero';

interface PWAInstallButtonProps {
  lang: Language;
  compact?: boolean;
  variant?: PWAInstallVariant;
  onAction?: () => void;
}

export function PWAInstallButton({
  lang,
  compact = false,
  variant,
  onAction,
}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, isAndroid, promptInstall} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const resolvedVariant: PWAInstallVariant = variant ?? (compact ? 'compact' : 'sidebar');

  useEffect(() => {
    if (!showGuide) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [showGuide]);

  // Automatically hide button if user is already running in standalone PWA mode
  if (isInstalled) return null;

  const isAr = lang === 'ar';

  const handleClick = async () => {
    // On Android / Desktop when browser native install prompt is available, launch it immediately
    if (isInstallable && !isIOS) {
      await promptInstall();
      onAction?.();
      return;
    }
    setShowGuide(true);
  };

  const modalNode =
    showGuide && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
            dir={isAr ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[2147483640] flex items-center justify-center bg-black/80 p-3.5 backdrop-blur-md sm:p-4"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="animate-soft-reveal relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#38BDF8]/45 bg-gradient-to-b from-[#0E1935] to-[#081024] p-5 shadow-[0_24px_70px_rgba(56,189,248,0.28)] sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label={isAr ? 'إغلاق' : 'Close'}
                onClick={() => setShowGuide(false)}
                className="absolute top-4 end-4 rounded-xl border border-white/10 bg-white/5 p-1.5 text-[#9FB0C9] transition-colors hover:bg-[#152242] hover:text-[#F8FAFC]"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Header with App Icon */}
              <div className="flex items-center gap-3.5 pe-8">
                <div className="relative shrink-0">
                  <img
                    src="/pwa-192x192.png"
                    alt="JuzoorPlay"
                    width={56}
                    height={56}
                    decoding="async"
                    className="h-14 w-14 rounded-2xl border border-[#E6B35A]/55 bg-[#0F1A36] p-0.5 shadow-lg shadow-[#38BDF8]/20"
                  />
                  <span className="absolute -bottom-1 -end-1 flex h-5 w-5 items-center justify-center rounded-full border border-[#081024] bg-emerald-400 text-[#070D1F]">
                    <Download className="h-3 w-3" />
                  </span>
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#7DD3FC]">
                    <Smartphone className="h-3 w-3" />
                    <span>
                      {isIOS
                        ? isAr
                          ? 'دليل أجهزة iPhone / iPad (Safari)'
                          : 'iPhone & iPad Safari Guide'
                        : isAndroid
                          ? isAr
                            ? 'دليل التثبيت على Android'
                            : 'Android Chrome Install Guide'
                          : isAr
                            ? 'تثبيت كتطبيق مستقل'
                            : 'Install Standalone App'}
                    </span>
                  </span>
                  <h3 id="pwa-guide-title" className="mt-1 text-base font-black text-[#F8FAFC]">
                    {isAr ? 'تثبيت تطبيق JuzoorPlay' : 'Install JuzoorPlay App'}
                  </h3>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#CBD5E1]">
                {isIOS
                  ? isAr
                    ? 'لإضافة التطبيق على شاشة iPhone أو iPad الرئيسية بملء الشاشة وبدون أشرطة متصفح، اتبع الخطوات المصوّرة التالية:'
                    : 'Follow these 3 visual steps in Safari to add JuzoorPlay directly to your iPhone or iPad Home Screen:'
                  : isAr
                    ? 'ثبّت التطبيق على جهازك للوصول الفوري بملء الشاشة:'
                    : 'Install JuzoorPlay directly on your device for instant full-screen play:'}
              </p>

              {isIOS ? (
                <div className="mt-4 space-y-3">
                  {/* Step 1: Safari Bottom Toolbar with highlighted Share button */}
                  <div className="rounded-2xl border border-[#38BDF8]/40 bg-[#070D1F]/95 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#38BDF8]/20 px-2.5 py-0.5 font-mono text-[10px] font-black text-[#7DD3FC]">
                        {isAr ? 'الخطوة 1 من 3' : 'STEP 1 OF 3'}
                      </span>
                      <span className="text-[11px] font-bold text-[#9FB0C9]">Safari</span>
                    </div>
                    <p className="mt-2 text-xs font-extrabold text-[#F8FAFC]">
                      {isAr
                        ? 'اضغط على أيقونة المشاركة في شريط متصفح Safari'
                        : 'Tap the Share icon in the Safari toolbar'}
                    </p>

                    {/* Visual Illustration: iOS Safari Toolbar */}
                    <div
                      dir="ltr"
                      aria-hidden="true"
                      className="mt-2.5 flex items-center justify-between rounded-xl border border-slate-700/70 bg-[#111B33] px-4 py-2 text-slate-400"
                    >
                      <ChevronLeft className="h-4 w-4 opacity-50" />
                      <ChevronRight className="h-4 w-4 opacity-40" />
                      <div className="relative flex h-9 w-11 items-center justify-center rounded-xl border-2 border-[#38BDF8] bg-[#38BDF8]/20 text-[#38BDF8] shadow-[0_0_18px_rgba(56,189,248,0.55)]">
                        <Share className="h-4 w-4 animate-bounce" />
                      </div>
                      <BookOpen className="h-4 w-4 opacity-50" />
                      <Copy className="h-4 w-4 opacity-50" />
                    </div>
                  </div>

                  <div className="flex justify-center text-[#38BDF8]/70" aria-hidden="true">
                    <ArrowDown className="h-4 w-4" />
                  </div>

                  {/* Step 2: iOS Share Sheet visual card highlighting Add to Home Screen */}
                  <div className="rounded-2xl border border-[#E6B35A]/45 bg-[#070D1F]/95 p-3.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6B35A]/20 px-2.5 py-0.5 font-mono text-[10px] font-black text-[#F2CA7D]">
                      {isAr ? 'الخطوة 2 من 3' : 'STEP 2 OF 3'}
                    </span>
                    <p className="mt-2 text-xs font-extrabold text-[#F8FAFC]">
                      {isAr
                        ? 'مرّر للأسفل واختر «إضافة إلى الصفحة الرئيسية»'
                        : 'Scroll down and tap "Add to Home Screen"'}
                    </p>

                    {/* Visual Illustration: iOS Share Menu Item */}
                    <div
                      aria-hidden="true"
                      className="mt-2.5 flex items-center justify-between rounded-xl border-2 border-[#E6B35A]/75 bg-[#152242] px-3.5 py-2.5 shadow-[0_0_16px_rgba(230,179,90,0.22)]"
                    >
                      <span className="text-xs font-extrabold text-white">
                        {isAr ? 'إضافة إلى الصفحة الرئيسية' : 'Add to Home Screen'}
                      </span>
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E6B35A]/50 bg-[#E6B35A]/20 text-[#F2CA7D]">
                        <PlusSquare className="h-4 w-4" />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-center text-[#E6B35A]/70" aria-hidden="true">
                    <ArrowDown className="h-4 w-4" />
                  </div>

                  {/* Step 3: Home Screen App Icon Preview */}
                  <div className="rounded-2xl border border-emerald-400/40 bg-[#070D1F]/95 p-3.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-black text-emerald-300">
                      {isAr ? 'الخطوة 3 من 3' : 'STEP 3 OF 3'}
                    </span>
                    <p className="mt-2 text-xs font-extrabold text-[#F8FAFC]">
                      {isAr
                        ? 'اضغط «إضافة» بالأعلى ليظهر التطبيق على شاشتك الرئيسية'
                        : 'Tap "Add" in the corner to save the app on your Home Screen'}
                    </p>

                    {/* Visual Illustration: App icon on Home Screen */}
                    <div
                      aria-hidden="true"
                      className="mt-2.5 flex items-center justify-between rounded-xl border border-emerald-400/30 bg-[#0F1B36] px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src="/pwa-192x192.png"
                          alt=""
                          width={40}
                          height={40}
                          decoding="async"
                          className="h-10 w-10 rounded-xl border border-white/20 shadow-md"
                        />
                        <div>
                          <div className="text-xs font-black text-white">JuzoorPlay</div>
                          <div className="text-[10px] text-emerald-300">
                            {isAr ? 'جاهز للعب بملء الشاشة' : 'Ready on Home Screen'}
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-3 py-1 text-[11px] font-black text-slate-950">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isAr ? 'إضافة' : 'Add'}</span>
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-3 rounded-2xl border border-slate-700/50 bg-[#070D1F]/95 p-4 text-xs leading-relaxed text-[#E2E8F0]">
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/15 text-[#38BDF8]">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <p>
                      {isAr
                        ? '1. تأكد من فتح الموقع في متصفح Chrome أو Edge مباشرة (وليس داخل متصفح داخلي مثل تطبيقات التواصل).'
                        : '1. Make sure you opened JuzoorPlay directly in Chrome or Edge.'}
                    </p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#E6B35A]/40 bg-[#E6B35A]/15 text-[#E6B35A]">
                      <MoreVertical className="h-4 w-4" />
                    </div>
                    <p>
                      {isAr
                        ? '2. اضغط على قائمة المتصفح (⋮) بالأعلى ثم اختر «تثبيت التطبيق» أو «الإضافة إلى الشاشة الرئيسية».'
                        : '2. Tap the browser menu (⋮) at the top corner and select "Install app" or "Add to Home Screen".'}
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 h-11 w-full rounded-2xl bg-gradient-to-r from-[#38BDF8] via-[#60A5FA] to-[#E6B35A] text-xs font-black text-[#070D1F] shadow-lg transition-opacity hover:opacity-95"
              >
                {isAr ? 'حسناً، فهمت ✅' : 'Got it ✅'}
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  const renderButtonContent = () => {
    if (resolvedVariant === 'hero') {
      return (
        <button
          type="button"
          onClick={() => void handleClick()}
          title={isAr ? 'ثبّت تطبيق JuzoorPlay على جهازك' : 'Install JuzoorPlay app on your device'}
          className="group relative inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-600/70 bg-[#0B1120]/80 px-4 text-xs font-bold text-slate-100 transition-all duration-200 hover:border-[#F59E0B]/70 hover:text-[#FBBF24] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] sm:h-11 sm:px-5"
        >
          <Download className="h-4 w-4 shrink-0 text-[#F59E0B] transition-transform group-hover:translate-y-0.5" />
          <span>
            {isAr ? 'ثبّت التطبيق على هاتفك الآن' : 'Install App on Your Device'}
          </span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void handleClick()}
        title={isAr ? 'ثبّت تطبيق JuzoorPlay على جهازك' : 'Install JuzoorPlay app on your device'}
        className={
          resolvedVariant === 'compact'
            ? 'group relative inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-700/60 bg-[#151F32] px-2.5 text-[11px] font-bold text-slate-200 transition-all hover:border-[#F59E0B]/60 hover:text-[#FBBF24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] sm:h-10 sm:px-3.5 sm:text-xs'
            : 'group relative flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#F59E0B]/50 bg-[#151F32] px-4 text-xs font-bold text-[#FBBF24] transition-all hover:border-[#F59E0B] hover:bg-[#1C2942] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]'
        }
      >
        <Download className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
        {resolvedVariant === 'compact' ? (
          <>
            <span className="hidden sm:inline">{isAr ? 'ثبّت التطبيق' : 'Install App'}</span>
            <span className="sm:hidden">{isAr ? 'تثبيت' : 'Install'}</span>
          </>
        ) : (
          <span className="truncate">{isAr ? 'ثبّت التطبيق' : 'Install App'}</span>
        )}
      </button>
    );
  };

  return (
    <>
      {renderButtonContent()}
      {modalNode}
    </>
  );
}
