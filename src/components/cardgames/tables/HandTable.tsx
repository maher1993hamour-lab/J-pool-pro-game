import React, {useEffect, useMemo, useState} from 'react';
import {ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpDown, CheckCircle2, RotateCcw} from 'lucide-react';
import {cardAudio} from '../audio';
import {sortHandByRank, sortHandBySuit} from '../deck';
import {
  findReadyHandMeldsSummary,
  type HandAction,
  type HandViewerState,
} from '../engines/handEngine';
import {PlayingCardView} from '../PlayingCardView';
import type {PlayingCard} from '../types';

interface HandTableProps {
  state: HandViewerState;
  viewerSeat: number;
  isAr: boolean;
  onAction: (action: HandAction) => void;
  onNewMatch: () => void;
}

export const HandTable: React.FC<HandTableProps> = ({
  state,
  viewerSeat,
  isAr,
  onAction,
  onNewMatch,
}) => {
  const rawHand = (state.hands[viewerSeat] ?? []) as PlayingCard[];
  const [customOrder, setCustomOrder] = useState<string[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [declareMode, setDeclareMode] = useState(false);

  // Sync custom ordering whenever cards are added/removed
  useEffect(() => {
    setCustomOrder((prev) => {
      const currentIds = new Set(rawHand.map((c) => c.id));
      const kept = prev.filter((id) => currentIds.has(id));
      const keptSet = new Set(kept);
      const added = rawHand.filter((c) => !keptSet.has(c.id)).map((c) => c.id);
      return [...kept, ...added];
    });
  }, [rawHand]);

  useEffect(() => {
    if (state.phase !== 'discard' || state.currentTurn !== viewerSeat) {
      setDeclareMode(false);
    }
  }, [state.phase, state.currentTurn, viewerSeat]);

  const orderedHand = useMemo(() => {
    const map = new Map(rawHand.map((c) => [c.id, c]));
    return customOrder.map((id) => map.get(id)).filter((c): c is PlayingCard => Boolean(c));
  }, [rawHand, customOrder]);

  const meldSummary = useMemo(() => findReadyHandMeldsSummary(rawHand), [rawHand]);
  const readySet = useMemo(() => new Set(meldSummary.canGoOutWithDiscardIds), [meldSummary]);
  const isMyTurn = state.currentTurn === viewerSeat;
  const canDeclare = isMyTurn && state.phase === 'discard' && meldSummary.canGoOutWithDiscardIds.length > 0;

  const shiftSelected = (dir: -1 | 1) => {
    if (!selectedCardId) return;
    setCustomOrder((prev) => {
      const idx = prev.indexOf(selectedCardId);
      if (idx === -1) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const tmp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = tmp;
      return copy;
    });
    cardAudio.playFlip();
  };

  const handleSortSuit = () => {
    setCustomOrder(sortHandBySuit(rawHand).map((c) => c.id));
    cardAudio.playFlip();
  };

  const handleSortRank = () => {
    setCustomOrder(sortHandByRank(rawHand).map((c) => c.id));
    cardAudio.playFlip();
  };

  const otherSeats = state.players.filter((p) => p.seat !== viewerSeat);

  return (
    <div className="space-y-4">
      {/* Round & Scores Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#1a1608]/90 border border-amber-400/25 px-4 py-2.5 text-xs">
        <div className="font-bold text-amber-200">
          {isAr
            ? `الجولة ${state.roundNumber} من ${state.maxRounds} · أقل مجموع يفوز`
            : `Round ${state.roundNumber} of ${state.maxRounds} · Lowest Score Wins`}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {state.players.map((p) => (
            <span
              key={p.seat}
              className={`font-bold ${
                p.seat === state.currentTurn ? 'text-amber-300' : 'text-slate-300'
              }`}
            >
              {p.name}: <span className="font-mono">{p.score}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Main Felt Arena */}
      <div className="rounded-3xl bg-gradient-to-b from-[#0b3b28] to-[#062116] border border-emerald-400/25 p-4 sm:p-6 shadow-2xl space-y-6">
        {/* Opponents */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {otherSeats.map((p) => {
            const count = state.hands[p.seat]?.length ?? 0;
            const turn = state.currentTurn === p.seat && (state.phase === 'draw' || state.phase === 'discard');
            return (
              <div
                key={p.seat}
                className={`rounded-2xl p-3 border ${
                  turn ? 'bg-amber-500/12 border-amber-400' : 'bg-black/25 border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-bold text-white">{p.name}</span>
                  <span className="text-slate-400 font-mono">
                    {count} {isAr ? 'ورقة' : 'cards'}
                  </span>
                </div>
                <div className="flex justify-center -space-x-5" dir="ltr">
                  {Array.from({length: Math.min(count, 8)}).map((_, i) => (
                    <PlayingCardView
                      key={i}
                      card={{hidden: true, id: `hnd_o_${p.seat}_${i}`}}
                      size="xs"
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Center Draw & Discard Piles */}
        <div className="flex flex-wrap items-center justify-center gap-6 py-3">
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              disabled={!isMyTurn || state.phase !== 'draw'}
              onClick={() => {
                cardAudio.playFlip();
                onAction({type: 'draw_stock'});
              }}
              className="w-[68px] h-[98px] rounded-xl border border-amber-300/45 bg-[#0f2942] flex flex-col items-center justify-center hover:border-amber-300 disabled:opacity-60 transition shadow-lg"
            >
              <div className="w-5 h-5 rotate-45 border border-amber-300/70 bg-amber-400/20 mb-1" />
              <span className="text-xs font-bold text-amber-200">{state.stockCount}</span>
            </button>
            <span className="text-[11px] font-bold text-slate-300">
              {isAr ? 'سحب من المخزون' : 'Draw Stock'}
            </span>
          </div>

          <div className="flex flex-col items-center gap-1.5">
            {state.topDiscard ? (
              <PlayingCardView
                card={state.topDiscard}
                size="lg"
                playable={isMyTurn && state.phase === 'draw'}
                onClick={
                  isMyTurn && state.phase === 'draw'
                    ? () => {
                        cardAudio.playCard();
                        onAction({type: 'draw_discard'});
                      }
                    : undefined
                }
              />
            ) : (
              <div className="w-[66px] h-[94px] sm:w-20 sm:h-28 rounded-xl border border-dashed border-white/20 bg-black/20 flex items-center justify-center text-xs text-white/40">
                {isAr ? 'فارغ' : 'Empty'}
              </div>
            )}
            <span className="text-[11px] font-bold text-slate-300">
              {isAr ? 'الورقة المرمية' : 'Discard Pile'}
            </span>
          </div>
        </div>

        {/* Status Note */}
        <div className="text-center text-xs sm:text-sm font-bold text-amber-200 bg-black/30 border border-white/10 rounded-xl px-4 py-2">
          {isAr ? state.statusNoteAr : state.statusNoteEn}
        </div>

        {/* Hand Organizer & Action Bar */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSortSuit}
                className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white flex items-center gap-1.5"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-amber-300" />
                {isAr ? 'ترتيب بالنوع' : 'Sort Suit'}
              </button>
              <button
                type="button"
                onClick={handleSortRank}
                className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white flex items-center gap-1.5"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-emerald-300" />
                {isAr ? 'ترتيب بالرقم' : 'Sort Rank'}
              </button>
              {selectedCardId && (
                <div className="inline-flex items-center gap-1 bg-black/30 border border-white/10 rounded-xl p-0.5" dir="ltr">
                  <button
                    type="button"
                    onClick={() => shiftSelected(-1)}
                    aria-label="Move card left"
                    className="w-9 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-200"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftSelected(1)}
                    aria-label="Move card right"
                    className="w-9 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-200"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canDeclare && (
                <button
                  type="button"
                  onClick={() => setDeclareMode((d) => !d)}
                  className={`min-h-[40px] px-4 rounded-xl font-black text-xs flex items-center gap-1.5 ${
                    declareMode
                      ? 'bg-emerald-400 text-slate-950 ring-2 ring-white'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {declareMode
                    ? isAr
                      ? 'اختر الورقة الـ 15 للرمي'
                      : 'Tap Closing Discard'
                    : isAr
                      ? 'فرش الهاند! (جاهز)'
                      : 'Lay Down Hand!'}
                </button>
              )}

              {isMyTurn && state.phase === 'discard' && selectedCardId && !declareMode && (
                <button
                  type="button"
                  onClick={() => {
                    cardAudio.playCard();
                    onAction({type: 'discard', cardId: selectedCardId});
                    setSelectedCardId(null);
                  }}
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5"
                >
                  <ArrowDownToLine className="w-4 h-4" />
                  {isAr ? 'ارمِ الورقة المحددة' : 'Discard Selected'}
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-2" dir="ltr">
            {orderedHand.map((card) => {
              const inMeld = meldSummary.matchedIds.has(card.id);
              const isClosingOption = declareMode && readySet.has(card.id);
              const selected = selectedCardId === card.id;
              return (
                <PlayingCardView
                  key={card.id}
                  card={card}
                  size="md"
                  selected={selected}
                  highlighted={isClosingOption || (!declareMode && inMeld)}
                  dimmed={declareMode && !isClosingOption}
                  badge={isClosingOption ? (isAr ? 'إغلاق' : 'WIN') : undefined}
                  onClick={() => {
                    if (declareMode) {
                      if (isClosingOption) {
                        cardAudio.playVictory();
                        onAction({type: 'declare_hand', discardCardId: card.id});
                      } else {
                        cardAudio.playWarn();
                      }
                      return;
                    }
                    setSelectedCardId((prev) => (prev === card.id ? null : card.id));
                    cardAudio.playFlip();
                  }}
                  onDoubleClick={() => {
                    if (!isMyTurn || state.phase !== 'discard') return;
                    if (readySet.has(card.id)) {
                      cardAudio.playVictory();
                      onAction({type: 'declare_hand', discardCardId: card.id});
                    } else {
                      cardAudio.playCard();
                      onAction({type: 'discard', cardId: card.id});
                      setSelectedCardId(null);
                    }
                  }}
                />
              );
            })}
          </div>
          <p className="text-center text-[11px] text-emerald-200/75">
            {isAr
              ? 'الأوراق ذات الإطار الأخضر تشكّل جزءاً من سيري أو بروك جاهز. انقر نقراً مزدوجاً لرمي الورقة عند دورك.'
              : 'Cards outlined in green belong to a ready Run or Set. Double-tap a card on your discard turn to discard it.'}
          </p>
        </div>

        {/* Round / Match Over */}
        {(state.phase === 'round_end' || state.phase === 'match_end') && (
          <div className="rounded-2xl bg-black/55 border border-amber-400/45 p-5 space-y-4">
            <h3 className="text-lg font-black text-amber-300 text-center">
              {isAr ? state.statusNoteAr : state.statusNoteEn}
            </h3>

            {state.winningMelds && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-emerald-300 text-center">
                  {isAr ? 'التركيبات الفائزة (14 ورقة):' : 'Winning 14-Card Melds:'}
                </div>
                <div className="flex flex-wrap justify-center gap-3" dir="ltr">
                  {state.winningMelds.map((m, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1 rounded-xl bg-white/5 border border-emerald-400/30 p-2"
                    >
                      {m.cards.map((c) => (
                        <PlayingCardView key={c.id} card={c} size="xs" />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {state.players.map((p, idx) => (
                <div key={p.seat} className="bg-white/5 border border-white/10 rounded-xl p-2.5 text-center">
                  <div className="font-bold text-white">{p.name}</div>
                  <div className={`font-mono font-bold ${state.lastDeltas[idx] < 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {state.lastDeltas[idx] > 0 ? `+${state.lastDeltas[idx]}` : state.lastDeltas[idx]}
                  </div>
                  <div className="text-amber-300 font-mono font-black mt-0.5">{p.score}</div>
                </div>
              ))}
            </div>

            <div className="flex justify-center">
              {state.phase === 'round_end' ? (
                <button
                  type="button"
                  onClick={() => {
                    cardAudio.playDeal();
                    onAction({type: 'next_round'});
                  }}
                  className="min-h-[44px] px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
                >
                  {isAr ? 'الجولة التالية' : 'Next Round'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onNewMatch}
                  className="min-h-[44px] px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  {isAr ? 'مباراة جديدة' : 'Play Again'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
