import React, {useEffect} from 'react';
import {X, BookOpen, Trophy} from 'lucide-react';
import {CARD_GAME_BY_ID, SYRIAN_TREX_CONTRACTS, TARNEEB_VARIANTS} from './catalog';
import type {CardGameId, TarneebVariant} from './types';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
  gameId: CardGameId;
  tarneebVariant?: TarneebVariant;
  isAr: boolean;
}

export const RulesModal: React.FC<RulesModalProps> = ({
  open,
  onClose,
  gameId,
  tarneebVariant = 'classic',
  isAr,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const game = CARD_GAME_BY_ID[gameId];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#0b1727] border border-amber-400/25 text-slate-100 shadow-2xl p-5 sm:p-6"
        dir={isAr ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-white">
                {isAr ? `قواعد ${game.titleAr}` : `${game.titleEn} Rules`}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {isAr
                  ? `${game.playersLabelAr} · ${game.deckLabelAr}`
                  : `${game.playersLabelEn} · ${game.deckLabelEn}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm">
          {/* Core Rules */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
              {isAr ? 'طريقة اللعب' : 'How to Play'}
            </h3>
            <ul className="space-y-2 text-slate-200 leading-relaxed">
              {(isAr ? game.rulesAr : game.rulesEn).map((line, i) => (
                <li key={i} className="flex items-start gap-2.5 bg-white/[0.03] rounded-xl p-2.5 border border-white/5">
                  <span className="w-5 h-5 rounded-md bg-amber-500/20 text-amber-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Scoring */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2 flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              {isAr ? 'حساب النقاط' : 'Scoring'}
            </h3>
            <ul className="space-y-1.5 text-slate-300">
              {(isAr ? game.scoringAr : game.scoringEn).map((line, i) => (
                <li key={i} className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2 text-xs sm:text-sm">
                  {line}
                </li>
              ))}
            </ul>
          </section>

          {/* Tarneeb 5-Variant Distinction */}
          {gameId === 'tarneeb' && (
            <section>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
                {isAr ? 'الفروقات الدقيقة بين نسخ الطرنيب الخمس' : 'Exact Differences Across All 5 Tarneeb Variants'}
              </h3>
              <div className="space-y-2.5">
                {TARNEEB_VARIANTS.map((v) => {
                  const active = v.id === tarneebVariant;
                  return (
                    <div
                      key={v.id}
                      className={`rounded-xl p-3 border ${
                        active
                          ? 'bg-amber-500/12 border-amber-400/50'
                          : 'bg-white/[0.03] border-white/10'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <span className="font-bold text-white">
                          {isAr ? v.nameAr : v.nameEn}
                          {active && (
                            <span className="mx-2 text-[11px] font-bold text-amber-300">
                              ({isAr ? 'النسخة المفعّلة' : 'Active'})
                            </span>
                          )}
                        </span>
                        <span className="text-xs text-slate-400">
                          {isAr ? `الهدف ${v.targetScore}` : `Target ${v.targetScore}`} ·{' '}
                          {v.dealDirection === 'cw'
                            ? isAr
                              ? 'مع عقارب الساعة'
                              : 'Clockwise'
                            : isAr
                              ? 'عكس عقارب الساعة'
                              : 'Counter-Clockwise'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {isAr ? v.summaryAr : v.summaryEn}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Syrian Trex 5 Contracts */}
          {gameId === 'syrian_trex' && (
            <section>
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300 mb-2">
                {isAr ? 'العقود الخمسة في تركس السورية' : 'The 5 Syrian Trex Contracts'}
              </h3>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {SYRIAN_TREX_CONTRACTS.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl p-3 bg-white/[0.03] border border-white/10"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-white">{isAr ? c.nameAr : c.nameEn}</span>
                      <span className="text-xs font-bold text-amber-300">
                        {isAr ? c.pointsLabelAr : c.pointsLabelEn}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {isAr ? c.descriptionAr : c.descriptionEn}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
