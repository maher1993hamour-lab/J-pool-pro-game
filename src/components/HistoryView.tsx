import {useEffect, useMemo, useState} from 'react';
import {Clock, FileText, MessageSquare, PenTool, Search, Trash2} from 'lucide-react';
import type {Translations} from '../i18n';
import type {ChatSession, Language, SavedLogoRecord, SavedSummaryRecord} from '../types';

type HistoryFilter = 'all' | 'chat' | 'summary' | 'logo';

interface HistoryViewProps {
  t: Translations;
  lang: Language;
  chatSessions: ChatSession[];
  summaries: SavedSummaryRecord[];
  logos: SavedLogoRecord[];
  onOpenChat: (session: ChatSession) => void;
  onDeleteChat: (id: string) => void;
  onOpenSummary: (record: SavedSummaryRecord) => void;
  onDeleteSummary: (id: string) => void;
  onOpenLogo: (record: SavedLogoRecord) => void;
  onDeleteLogo: (id: string) => void;
  onClearAll: () => void;
}

function LogoThumb({svg, alt}: {svg: string; alt: string}) {
  const url = useMemo(() => {
    const blob = new Blob([svg], {type: 'image/svg+xml;charset=utf-8'});
    return URL.createObjectURL(blob);
  }, [svg]);

  useEffect(() => {
    return () => URL.revokeObjectURL(url);
  }, [url]);

  return (
    <img
      src={url}
      alt={alt}
      width={40}
      height={40}
      loading="lazy"
      decoding="async"
      className="h-10 w-10 shrink-0 rounded-lg border border-slate-700/45 bg-[#070D1F] object-contain"
    />
  );
}

export function HistoryView({
  t,
  lang,
  chatSessions,
  summaries,
  logos,
  onOpenChat,
  onDeleteChat,
  onOpenSummary,
  onDeleteSummary,
  onOpenLogo,
  onDeleteLogo,
  onClearAll,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [search, setSearch] = useState('');
  const [confirmingClear, setConfirmingClear] = useState(false);

  const items = useMemo(() => {
    const merged: Array<
      | {kind: 'chat'; id: string; title: string; preview: string; timestamp: number; countLabel: string; raw: ChatSession}
      | {kind: 'summary'; id: string; title: string; preview: string; timestamp: number; countLabel: string; raw: SavedSummaryRecord}
      | {kind: 'logo'; id: string; title: string; preview: string; timestamp: number; countLabel: string; raw: SavedLogoRecord}
    > = [];

    if (filter === 'all' || filter === 'chat') {
      chatSessions.forEach((s) => {
        const lastText = s.messages[s.messages.length - 1]?.text ?? '';
        merged.push({
          kind: 'chat',
          id: s.id,
          title: s.title,
          preview: lastText.slice(0, 140),
          timestamp: s.updatedAt,
          countLabel: `${s.messages.length} ${t.history.messagesCount}`,
          raw: s,
        });
      });
    }

    if (filter === 'all' || filter === 'summary') {
      summaries.forEach((s) => {
        merged.push({
          kind: 'summary',
          id: s.id,
          title: s.result.title,
          preview: s.result.overview.slice(0, 140),
          timestamp: s.createdAt,
          countLabel: `${s.result.wordCount} ${t.history.wordsCount}`,
          raw: s,
        });
      });
    }

    if (filter === 'all' || filter === 'logo') {
      logos.forEach((l) => {
        merged.push({
          kind: 'logo',
          id: l.id,
          title: l.result.title,
          preview: l.prompt.slice(0, 140),
          timestamp: l.createdAt,
          countLabel: `${l.result.aspectRatio} · SVG`,
          raw: l,
        });
      });
    }

    const q = search.trim().toLowerCase();
    return merged
      .filter((item) => !q || item.title.toLowerCase().includes(q) || item.preview.toLowerCase().includes(q))
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [chatSessions, summaries, logos, filter, search, t]);

  const formatDate = (ts: number) =>
    new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));

  const totalCount = chatSessions.length + summaries.length + logos.length;

  return (
    <div className="min-h-full overflow-y-auto px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6 pb-[calc(env(safe-area-inset-bottom,0px)+5rem)] sm:pb-14">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-700/35 pb-5">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[#F8FAFC] sm:text-2xl">
              {t.history.pageTitle}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[#9FB0C9]">{t.history.subtitle}</p>
          </div>

          {totalCount > 0 && !confirmingClear && (
            <button
              type="button"
              onClick={() => setConfirmingClear(true)}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700/40 bg-[#0B142C] px-3 text-xs font-medium text-[#9FB0C9] transition-colors hover:border-rose-500/40 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t.history.clearAll}</span>
            </button>
          )}
        </div>

        {confirmingClear && (
          <div className="animate-soft-reveal flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-950/20 px-4 py-3 text-sm">
            <span className="text-rose-200">{t.history.confirmClearAll}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmingClear(false)}
                className="rounded-lg border border-slate-700/45 bg-[#0F1A36] px-3 py-1.5 text-xs font-medium text-[#E2E8F0] hover:bg-[#152242]"
              >
                {t.history.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmingClear(false);
                }}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
              >
                {t.history.confirm}
              </button>
            </div>
          </div>
        )}

        {/* Search & segmented filter bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center rounded-lg border border-slate-700/40 bg-[#0B142C] p-0.5">
            {([
              ['all', t.history.filterAll],
              ['chat', t.history.filterChats],
              ['summary', t.history.filterSummaries],
              ['logo', t.history.filterLogos],
            ] as const).map(([key, label]) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                    active ? 'bg-[#152242] text-[#7DD3FC]' : 'text-[#9FB0C9] hover:text-[#F1F5F9]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-[#7084A3]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.history.searchPlaceholder}
              className="h-9 w-full rounded-lg border border-slate-700/40 bg-[#0B142C] ps-9 pe-3 text-sm text-[#F1F5F9] placeholder:text-[#7084A3] focus:border-[#38BDF8]/60 focus:outline-none"
            />
          </div>
        </div>

        {/* List */}
        {items.length === 0 ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-slate-700/35 bg-[#0B142C] px-6 py-12 text-center">
            <Clock className="mb-3 h-7 w-7 text-[#7084A3]" />
            <h3 className="text-base font-semibold text-[#F1F5F9]">{t.history.emptyTitle}</h3>
            <p className="mt-1.5 max-w-sm text-sm text-[#9FB0C9]">{t.history.emptyDesc}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-700/30 rounded-2xl border border-slate-700/40 bg-[#0B142C]">
            {items.map((item) => (
              <div
                key={`${item.kind}-${item.id}`}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#0F1A36]/70 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  {item.kind === 'logo' ? (
                    <LogoThumb svg={item.raw.result.svg} alt={item.title} />
                  ) : (
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                        item.kind === 'chat'
                          ? 'border-[#38BDF8]/25 bg-[#38BDF8]/10 text-[#38BDF8]'
                          : 'border-[#E6B35A]/25 bg-[#E6B35A]/10 text-[#E6B35A]'
                      }`}
                    >
                      {item.kind === 'chat' ? (
                        <MessageSquare className="h-4 w-4" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 dir="auto" className="truncate text-sm font-semibold text-[#F8FAFC]">
                      {item.title}
                    </h3>
                    {item.preview && (
                      <p dir="auto" className="mt-0.5 line-clamp-1 text-xs text-[#9FB0C9]">
                        {item.preview}
                      </p>
                    )}
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#7084A3]">
                      <span className="inline-flex items-center gap-1">
                        {item.kind === 'logo' && <PenTool className="h-3 w-3 text-[#E6B35A]" />}
                        {item.kind === 'chat'
                          ? t.history.chatType
                          : item.kind === 'summary'
                            ? t.history.summaryType
                            : t.history.logoType}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.countLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatDate(item.timestamp)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() =>
                      item.kind === 'chat'
                        ? onOpenChat(item.raw)
                        : item.kind === 'summary'
                          ? onOpenSummary(item.raw)
                          : onOpenLogo(item.raw)
                    }
                    className="whitespace-nowrap rounded-lg border border-slate-700/45 bg-[#152242] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#38BDF8]/50 hover:text-[#7DD3FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                  >
                    {t.history.open}
                  </button>
                  <button
                    type="button"
                    aria-label={t.history.delete}
                    onClick={() =>
                      item.kind === 'chat'
                        ? onDeleteChat(item.id)
                        : item.kind === 'summary'
                          ? onDeleteSummary(item.id)
                          : onDeleteLogo(item.id)
                    }
                    className="rounded-lg p-2 text-[#7084A3] transition-colors hover:bg-[#152242] hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
