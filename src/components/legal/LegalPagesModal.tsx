import {useEffect, useState} from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Info,
  Mail,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {Language} from '../../types';
import {LEGAL_CONTENT, SUPPORT_EMAIL, type LegalPageId} from './legalContent';

interface LegalPagesModalProps {
  page: LegalPageId | null;
  lang: Language;
  onSelectPage: (page: LegalPageId) => void;
  onClose: () => void;
}

const PAGE_ICONS: Record<LegalPageId, typeof ShieldCheck> = {
  privacy: ShieldCheck,
  terms: FileText,
  about: Info,
  contact: Mail,
};

const TAB_ORDER: LegalPageId[] = ['privacy', 'terms', 'about', 'contact'];

export function LegalPagesModal({page, lang, onSelectPage, onClose}: LegalPagesModalProps) {
  const isAr = lang === 'ar';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('general');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (!page) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [page, onClose]);

  useEffect(() => {
    setFormError('');
    setSubmitted(false);
  }, [page]);

  if (!page) return null;

  const dict = LEGAL_CONTENT[lang];
  const content = dict[page];
  const ActiveIcon = PAGE_ICONS[page];

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Fallback ignored safely
    }
  };

  const buildMailtoHref = () => {
    const topicLabels: Record<string, string> = isAr
      ? {
          general: 'استفسار عام',
          support: 'دعم فني / عطل في لعبة',
          ads: 'الخصوصية والإعلانات',
          suggestion: 'اقتراح لعبة جديدة',
        }
      : {
          general: 'General Inquiry',
          support: 'Game Bug / Technical Support',
          ads: 'Privacy & AdSense',
          suggestion: 'New Game Request',
        };
    const subject = encodeURIComponent(`[JuzoorPlay] ${topicLabels[topic] || topic}`);
    const body = encodeURIComponent(
      `${isAr ? 'الاسم' : 'Name'}: ${name || '-'}\n${isAr ? 'البريد' : 'Email'}: ${email || '-'}\n\n${message}`
    );
    return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
  };

  const handleSubmitContact = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMsg = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMsg) {
      setFormError(
        isAr
          ? 'يرجى تعبئة الاسم والبريد الإلكتروني ونص الرسالة.'
          : 'Please complete your name, email address, and message.'
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError(
        isAr ? 'يرجى إدخال عنوان بريد إلكتروني صحيح.' : 'Please enter a valid email address.'
      );
      return;
    }
    setFormError('');
    setSubmitted(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="juzoor-legal-title"
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#F59E0B]/30 bg-[#151F32] text-[#F8FAFC] shadow-2xl shadow-black/75"
      >
        {/* Top Modal Bar */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-700/50 bg-[#0B1120]/95 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]">
              <ActiveIcon className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <h2
                id="juzoor-legal-title"
                className="truncate text-base font-extrabold text-[#F8FAFC] sm:text-lg"
              >
                {content.title}
              </h2>
              {content.updatedAt && (
                <p className="text-[11px] text-slate-400">{content.updatedAt}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق النافذة' : 'Close dialog'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/60 bg-[#151F32] text-slate-300 transition-colors hover:border-[#F59E0B]/50 hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-700/40 bg-[#0F172A] px-4 py-2.5 sm:px-6">
          {TAB_ORDER.map((tabId) => {
            const Icon = PAGE_ICONS[tabId];
            const active = tabId === page;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => onSelectPage(tabId)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? 'border border-[#F59E0B]/50 bg-[#F59E0B] text-[#0B1120]'
                    : 'border border-transparent bg-[#151F32] text-slate-300 hover:bg-[#1C2942] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{dict[tabId].navLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          <p className="rounded-2xl border border-slate-700/45 bg-[#0B1120]/70 px-4 py-3 text-sm leading-relaxed text-slate-200">
            {content.subtitle}
          </p>

          {content.sections.map((section) => (
            <section
              key={section.heading}
              className="space-y-2.5 rounded-2xl border border-slate-700/40 bg-[#0B1120]/75 p-4 sm:p-5"
            >
              <h3 className="text-sm font-bold text-[#F59E0B] sm:text-base">{section.heading}</h3>
              {section.paragraphs.map((p, idx) => (
                <p key={idx} className="text-xs leading-7 text-slate-300 sm:text-sm">
                  {p}
                </p>
              ))}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="list-disc space-y-1.5 ps-5 text-xs leading-6 text-slate-300 sm:text-sm">
                  {section.bullets.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>
              )}
              {section.links && section.links.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {section.links.map((lnk) => (
                    <a
                      key={lnk.href}
                      href={lnk.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition-colors hover:bg-cyan-500/20"
                    >
                      <span>{lnk.label}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ))}
                </div>
              )}
            </section>
          ))}

          {/* Interactive Contact Card on Contact Tab */}
          {page === 'contact' && (
            <section className="space-y-4 rounded-2xl border border-[#F59E0B]/35 bg-[#0B1120] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/50 bg-[#151F32] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4.5 w-4.5 shrink-0 text-[#F59E0B]" />
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">
                      {isAr ? 'البريد الإلكتروني الرسمي' : 'Official Support Email'}
                    </p>
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      dir="ltr"
                      className="text-sm font-bold text-[#FBBF24] hover:underline"
                    >
                      {SUPPORT_EMAIL}
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyEmail()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600/70 bg-[#0B1120] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-[#F59E0B]/50 hover:text-white"
                >
                  {copiedEmail ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{isAr ? 'نسخ البريد' : 'Copy Email'}</span>
                    </>
                  )}
                </button>
              </div>

              {submitted ? (
                <div className="space-y-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
                  <h4 className="text-sm font-bold text-emerald-200 sm:text-base">
                    {isAr
                      ? 'تم تجهيز رسالتك بنجاح!'
                      : 'Your message draft is ready!'}
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
                    {isAr
                      ? `لضمان وصول رسالتك فوراً لصندوق الدعم في ${SUPPORT_EMAIL}، اضغط على الزر أدناه لفتح تطبيق البريد برسالتك جاهزة، أو راسلنا مباشرة على نفس العنوان.`
                      : `Click below to send your pre-filled message directly to ${SUPPORT_EMAIL} via your email client, or email us directly at the address above.`}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <a
                      href={buildMailtoHref()}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-2 text-xs font-extrabold text-[#0B1120] shadow-md transition-colors hover:bg-[#FBBF24] active:scale-95"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{isAr ? 'إرسال عبر البريد الآن' : 'Send via Email App'}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setMessage('');
                      }}
                      className="rounded-xl border border-slate-600 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                    >
                      {isAr ? 'رسالة جديدة' : 'New Message'}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitContact} className="space-y-3">
                  <h4 className="text-sm font-bold text-[#F59E0B]">
                    {isAr ? 'نموذج التواصل المباشر' : 'Direct Contact Form'}
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">
                        {isAr ? 'الاسم الكامل' : 'Full Name'}
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={isAr ? 'أدخل اسمك' : 'Your name'}
                        className="w-full rounded-xl border border-slate-700/70 bg-[#151F32] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">
                        {isAr ? 'البريد الإلكتروني' : 'Email Address'}
                      </label>
                      <input
                        type="email"
                        dir="ltr"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-slate-700/70 bg-[#151F32] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      {isAr ? 'موضوع الرسالة' : 'Topic'}
                    </label>
                    <select
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full rounded-xl border border-slate-700/70 bg-[#151F32] px-3 py-2 text-sm text-white focus:border-[#F59E0B] focus:outline-none"
                    >
                      <option value="general">{isAr ? 'استفسار عام' : 'General Inquiry'}</option>
                      <option value="support">
                        {isAr ? 'دعم فني أو الإبلاغ عن مشكلة' : 'Technical Support / Bug Report'}
                      </option>
                      <option value="ads">
                        {isAr ? 'الخصوصية والإعلانات' : 'Privacy & Advertising'}
                      </option>
                      <option value="suggestion">
                        {isAr ? 'اقتراح لعبة أو ميزة جديدة' : 'New Game or Feature Suggestion'}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      {isAr ? 'نص الرسالة' : 'Message'}
                    </label>
                    <textarea
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        isAr ? 'اكتب استفسارك أو ملاحظتك بالتفصيل...' : 'Write your question or feedback...'
                      }
                      className="w-full rounded-xl border border-slate-700/70 bg-[#151F32] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                  {formError && <p className="text-xs font-semibold text-rose-400">{formError}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-slate-400">
                      {isAr
                        ? `سيتم الرد عبر ${SUPPORT_EMAIL}`
                        : `Replies sent from ${SUPPORT_EMAIL}`}
                    </span>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-2 text-xs font-extrabold text-[#0B1120] shadow-md transition-colors hover:bg-[#FBBF24] active:scale-95"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{isAr ? 'إرسال الرسالة' : 'Send Message'}</span>
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
