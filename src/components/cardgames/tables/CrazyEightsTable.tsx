import React from 'react';
import {ArrowRight, RotateCcw} from 'lucide-react';
import {cardAudio} from '../audio';
import {SUITS, SUIT_NAME_AR, SUIT_NAME_EN, SUIT_SYMBOL} from '../deck';
import type {CrazyEightsAction, CrazyEightsViewerState} from '../engines/crazyEightsEngine';
import {PlayingCardView} from '../PlayingCardView';
import type {PlayingCard, Suit} from '../types';

interface CrazyEightsTableProps {
  state: CrazyEightsViewerState;
  viewerSeat: number;
  isAr: boolean;
  onAction: (action: CrazyEightsAction) => void;
  onNewMatch: () => void;
}

export const CrazyEightsTable: React.FC<CrazyEightsTableProps> = ({
  state,
  viewerSeat,
  isAr,
  onAction,
  onNewMatch,
}) => {
  const myHand = (state.hands[viewerSeat] ?? []) as PlayingCard[];
  const isMyTurn = state.currentTurn === viewerSeat;
  const topCard = state.topDiscard;
  const legalIds = new Set(
    isMyTurn && state.phase === 'playing'
      ? myHand
          .filter((c) => c.rank === 8 || c.suit === state.activeSuit || c.rank === topCard.rank)
          .map((c) => c.id)
      : []
  );

  const otherSeats = state.players.filter((p) => p.seat !== viewerSeat);
  const suitIsRed = state.activeSuit === 'hearts' || state.activeSuit === 'diamonds';

  return (
    <div className="space-y-4">
      {/* Scoreboard Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#092136]/90 border border-sky-400/25 px-4 py-2.5 text-xs">
        <div className="font-bold text-sky-200">
          {isAr
            ? `الجولة ${state.roundNumber} · الهدف ${state.targetScore} نقطة`
            : `Round ${state.roundNumber} · Target ${state.targetScore} pts`}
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
      <div className="rounded-3xl bg-gradient-to-b from-[#0b344f] to-[#061e30] border border-sky-400/25 p-4 sm:p-6 shadow-2xl space-y-6">
        {/* Opponents Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {otherSeats.map((p) => {
            const count = state.hands[p.seat]?.length ?? 0;
            const active = state.currentTurn === p.seat && state.phase === 'playing';
            return (
              <div
                key={p.seat}
                className={`rounded-2xl p-3 border text-center ${
                  active
                    ? 'bg-sky-500/15 border-amber-400'
                    : 'bg-black/25 border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-bold text-white">{p.name}</span>
                  <span className="text-slate-400 font-mono">{count} {isAr ? 'ورقة' : 'cards'}</span>
                </div>
                <div className="flex justify-center -space-x-4" dir="ltr">
                  {Array.from({length: Math.min(count, 6)}).map((_, i) => (
                    <PlayingCardView
                      key={i}
                      card={{hidden: true, id: `c8o_${p.seat}_${i}`}}
                      size="xs"
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Center Stock + Discard + Active Suit */}
        <div className="flex flex-wrap items-center justify-center gap-6 py-4">
          {/* Stock */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              disabled={!isMyTurn || state.phase !== 'playing' || state.hasDrawnThisTurn}
              onClick={() => {
                cardAudio.playFlip();
                onAction({type: 'draw_card'});
              }}
              className="relative w-[68px] h-[98px] rounded-xl border border-amber-300/45 bg-[#0f2942] flex flex-col items-center justify-center hover:border-amber-300 disabled:opacity-60 transition shadow-lg"
            >
              <div className="w-5 h-5 rotate-45 border border-amber-300/70 bg-amber-400/20 mb-1" />
              <span className="text-xs font-bold text-amber-200">{state.stockCount}</span>
            </button>
            <span className="text-[11px] text-slate-300 font-bold">
              {isAr ? 'المخزون (اسحب)' : 'Stock (Draw)'}
            </span>
          </div>

          {/* Discard */}
          <div className="flex flex-col items-center gap-1.5">
            <PlayingCardView card={topCard} size="lg" />
            <span className="text-[11px] text-slate-300 font-bold">
              {isAr ? 'المكشوف' : 'Discard'}
            </span>
          </div>

          {/* Active Suit Callout */}
          <div className="rounded-2xl bg-black/35 border border-white/15 px-5 py-3 text-center">
            <div className="text-[11px] text-slate-400 font-bold mb-1">
              {isAr ? 'النوع المطلوب' : 'Active Suit'}
            </div>
            <div className={`text-3xl font-black ${suitIsRed ? 'text-rose-400' : 'text-white'}`}>
              {SUIT_SYMBOL[state.activeSuit]}
            </div>
            <div className="text-xs font-bold text-slate-200 mt-0.5">
              {isAr ? SUIT_NAME_AR[state.activeSuit] : SUIT_NAME_EN[state.activeSuit]}
            </div>
          </div>
        </div>

        {/* Status Bar */}
        <div className="text-center text-xs sm:text-sm font-bold text-amber-200 bg-black/30 border border-white/10 rounded-xl px-4 py-2">
          {isAr ? state.statusNoteAr : state.statusNoteEn}
        </div>

        {/* Wild 8 Suit Picker */}
        {state.phase === 'choose_suit' && isMyTurn && (
          <div className="rounded-2xl bg-amber-500/15 border border-amber-400/50 p-4 text-center space-y-3">
            <div className="text-sm font-black text-amber-200">
              {isAr ? 'لعبت 8 البرّية! اختر النوع الجديد:' : 'Wild 8 played! Choose the next Suit:'}
            </div>
            <div className="grid grid-cols-4 gap-2.5 max-w-md mx-auto" dir="ltr">
              {SUITS.map((suit: Suit) => {
                const red = suit === 'hearts' || suit === 'diamonds';
                return (
                  <button
                    key={suit}
                    type="button"
                    onClick={() => {
                      cardAudio.playBid();
                      onAction({type: 'choose_suit', suit});
                    }}
                    className="min-h-[52px] rounded-xl bg-white hover:bg-amber-50 border border-slate-300 font-black text-2xl flex flex-col items-center justify-center shadow"
                  >
                    <span className={red ? 'text-red-600' : 'text-slate-900'}>
                      {SUIT_SYMBOL[suit]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Draw / Pass Action Buttons */}
        {isMyTurn && state.phase === 'playing' && (
          <div className="flex flex-wrap justify-center gap-3">
            {!state.hasDrawnThisTurn ? (
              <button
                type="button"
                onClick={() => {
                  cardAudio.playFlip();
                  onAction({type: 'draw_card'});
                }}
                className="min-h-[44px] px-5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs sm:text-sm"
              >
                {isAr ? 'سحب ورقة من المخزون' : 'Draw Card'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  cardAudio.playFlip();
                  onAction({type: 'pass_turn'});
                }}
                className="min-h-[44px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-1.5"
              >
                <ArrowRight className="w-4 h-4" />
                {isAr ? 'تمرير الدور' : 'Pass Turn'}
              </button>
            )}
          </div>
        )}

        {/* Viewer Hand */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-bold">
              {isAr ? `أوراقك (${myHand.length})` : `Your Hand (${myHand.length})`}
            </span>
            {isMyTurn && state.phase === 'playing' && (
              <span className="text-emerald-300 font-bold">
                {isAr ? 'دورك الآن — اختر ورقة مطابقة' : 'Your Turn — Pick a legal card'}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-2" dir="ltr">
            {myHand.map((card) => {
              const legal = legalIds.has(card.id);
              return (
                <PlayingCardView
                  key={card.id}
                  card={card}
                  size="md"
                  playable={legal}
                  dimmed={isMyTurn && state.phase === 'playing' && !legal}
                  onClick={
                    isMyTurn && state.phase === 'playing'
                      ? () => {
                          if (!legal) {
                            cardAudio.playWarn();
                            return;
                          }
                          cardAudio.playCard();
                          onAction({type: 'play_card', cardId: card.id});
                        }
                      : undefined
                  }
                />
              );
            })}
          </div>
        </div>

        {/* Round / Match Over */}
        {(state.phase === 'round_end' || state.phase === 'match_end') && (
          <div className="rounded-2xl bg-black/50 border border-amber-400/40 p-5 text-center space-y-3">
            <h3 className="text-lg font-black text-amber-300">
              {isAr ? state.statusNoteAr : state.statusNoteEn}
            </h3>
            <div className="flex flex-wrap justify-center gap-4 text-xs text-slate-200">
              {state.players.map((p) => (
                <div key={p.seat} className="bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                  <span className="font-bold">{p.name}:</span>{' '}
                  <span className="font-mono text-amber-300">{p.score} pts</span>
                </div>
              ))}
            </div>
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
        )}
      </div>
    </div>
  );
};
