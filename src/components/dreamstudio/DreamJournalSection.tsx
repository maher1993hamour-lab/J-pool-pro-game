import {useState} from 'react';
import {CalendarDays, NotebookPen, Plus, Trash2} from 'lucide-react';
import type {Language} from '../../types';
import {getTodayIsoDate} from './dreamTypes';
import type {DreamJournalEntry} from './dreamTypes';

interface DreamJournalSectionProps {
  lang: Language;
  entries: DreamJournalEntry[];
  onAddEntry: (note: string, date: string) => void;
  onDeleteEntry: (entryId: string) => void;
}

export function DreamJournalSection({
  lang,
  entries,
  onAddEntry,
  onDeleteEntry,
}: DreamJournalSectionProps) {
  const isAr = lang === 'ar';
  const [noteDraft, setNoteDraft] = useState('');
  const [entryDate, setEntryDate] = useState(() => getTodayIsoDate());

  const handleSubmit = () => {
    const trimmed = noteDraft.trim();
    if (!trimmed) return;
    onAddEntry(trimmed, entryDate || getTodayIsoDate());
    setNoteDraft('');
  };

  const sortedEntries = [...entries].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt - a.createdAt;
  });

  return (
    <section
      aria-label={isAr ? 'يوميات الحلم' : 'Daily Dream Journal'}
      className="space-y-4 rounded-2xl border border-slate-700/45 bg-[#0B142C]/85 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/35 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/15 text-[#7DD3FC]">
            <NotebookPen className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#F8FAFC]">
              {isAr ? 'يوميات الحلم والتأمل اليومي' : 'Quick Daily Journal'}
            </h3>
            <p className="text-[11px] text-[#9FB0C9]">
              {isAr
                ? 'دوّن تقدّمك، شعورك، أو فكرتك اليومية مع التاريخ.'
                : 'Capture dated reflections, wins, or small notes for this dream.'}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[#152242] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#7DD3FC]">
          {entries.length} {isAr ? 'تدوينة' : entries.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      {/* Composer */}
      <div className="space-y-2.5 rounded-xl border border-slate-700/40 bg-[#070D1F]/75 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/50 bg-[#0B142C] px-2.5 py-1 text-[11px] text-[#CBD5E1]">
            <CalendarDays className="h-3.5 w-3.5 text-[#E6B35A]" />
            <input
              type="date"
              dir="ltr"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="bg-transparent font-mono text-[11px] text-[#F8FAFC] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <textarea
            dir="auto"
            rows={2}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                handleSubmit();
              }
            }}
            placeholder={
              isAr
                ? 'ماذا أنجزت اليوم تجاه حلمك؟ اكتب ملاحظة سريعة…'
                : 'What moved your dream forward today? Write a quick reflection…'
            }
            className="flex-1 resize-none rounded-xl border border-slate-700/50 bg-[#0B142C] px-3 py-2 text-xs leading-relaxed text-[#F8FAFC] placeholder:text-[#7084A3] focus:border-[#38BDF8]/60 focus:outline-none sm:text-sm"
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!noteDraft.trim()}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-end rounded-xl bg-[#38BDF8] px-4 text-xs font-bold text-[#070D1F] transition hover:bg-[#7DD3FC] disabled:opacity-40 sm:h-auto sm:self-stretch"
          >
            <Plus className="h-4 w-4" />
            <span>{isAr ? 'حفظ اليومية' : 'Save Note'}</span>
          </button>
        </div>
      </div>

      {/* Entries List */}
      {sortedEntries.length === 0 ? (
        <p className="py-3 text-center text-xs text-[#7084A3]">
          {isAr
            ? 'لا توجد تدوينات بعد — اكتب أول خاطرة لتبدأ توثيق رحلتك!'
            : 'No journal entries yet — write your first reflection to start documenting your journey!'}
        </p>
      ) : (
        <div className="max-h-64 space-y-2 overflow-y-auto pe-1">
          {sortedEntries.map((entry) => (
            <div
              key={entry.id}
              className="group flex items-start justify-between gap-3 rounded-xl border border-slate-700/35 bg-[#070D1F]/65 px-3.5 py-2.5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <span className="inline-block rounded-md bg-[#152242] px-2 py-0.5 font-mono text-[10px] font-bold text-[#F2CA7D]">
                  {entry.date}
                </span>
                <p dir="auto" className="whitespace-pre-wrap text-xs leading-relaxed text-[#E2E8F0] sm:text-[13px]">
                  {entry.note}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteEntry(entry.id)}
                aria-label={isAr ? 'حذف التدوينة' : 'Delete journal entry'}
                className="shrink-0 rounded-lg p-1.5 text-[#7084A3] opacity-70 transition hover:bg-rose-500/15 hover:text-rose-300 group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
