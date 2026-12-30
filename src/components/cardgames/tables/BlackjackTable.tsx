import React, {useEffect, useState} from 'react';
import {Coins, PlusCircle, RotateCcw} from 'lucide-react';
import {cardAudio} from '../audio';
import {
  canSeatDouble,
  canSeatSplit,
  evaluateBlackjackHand,
  type BlackjackAction,
  type BlackjackViewerState,
} from '../engines/blackjackEngine';
import {PlayingCardView} from '../PlayingCardView';
import type {PlayingCard} from '../types';

interface BlackjackTableProps {
  state: BlackjackViewerState;
  viewerSeat: number;
  isAr: boolean;
  onAction: (action: BlackjackAction) => void;
}

const STAKES = [10, 25, 50, 100, 250];

export const BlackjackTable: React.FC<BlackjackTableProps> = ({
  state,
  viewerSeat,
  isAr,
  onAction,
}) => {
  const [selectedStake, setSelectedStake] = useState(50);
  const mySeat = state.seats[viewerSeat] ?? state.seats[0];
  const isMyTurn = state.phase === 'player_turns' && state.currentTurn === viewerSeat;

  // Keyboard shortcuts H/S/D/P during active turn
  useEffect(() => {
    if (!isMyTurn) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (k === 'h') onAction({type: 'hit'});
      else if (k === 's') onAction({type: 'stand'});
      else if (k === 'd') onAction({type: 'double'});
      else if (k === 'p') onAction({type: 'split'});
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMyTurn, onAction]);

  const outcomeLabel = (outcome?: 'blackjack' | 'win' | 'loss' | 'push') => {
    if (!outcome) return null;
    if (outcome === 'blackjack') return isAr ? 'بلاك جاك 3:2!' : 'BLACKJACK 3:2!';
    if (outcome === 'win') return isAr ? 'فوز' : 'WIN';
    if (outcome === 'push') return isAr ? 'تعادل' : 'PUSH';
    return isAr ? 'خسارة' : 'LOSS';
  };

  return (
    <div className="space-y-4">
      {/* Free Practice Points Disclaimer */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#072619]/90 border border-cyan-400/25 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-cyan-200 font-bold">
          <Coins className="w-4 h-4 text-amber-300" />
          <span>
            {isAr
              ? `رصيدك التدريبي: ${mySeat.chips} نقطة (للتسلية فقط — دون أي أموال حقيقية)`
              : `Practice Balance: ${mySeat.chips} pts (100% Free Virtual Points — No Real Money)`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-400">
            {isAr ? `الحذاء: ${state.shoeRemaining} ورقة` : `Shoe: ${state.shoeRemaining} cards`}
          </span>
          {mySeat.chips < 200 && (
            <button
              type="button"
              onClick={() => {
                cardAudio.playBid();
                onAction({type: 'refill_points'});
              }}
              className="min-h-[34px] px-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200 font-bold flex items-center gap-1"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              {isAr ? 'شحن مجاني' : 'Free Refill'}
            </button>
          )}
        </div>
      </div>

      {/* Main Felt Arena */}
      <div className="rounded-3xl bg-gradient-to-b from-[#0b3b24] to-[#062214] border border-emerald-400/25 p-4 sm:p-6 shadow-2xl space-y-6">
        {/* Dealer Zone */}
        <div className="flex flex-col items-center space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <span className="uppercase tracking-wider">{isAr ? 'الموزّع' : 'DEALER'}</span>
            {state.dealerCards.length > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-black/40 border border-white/15 text-amber-300 font-mono">
                {state.dealerVisibleScore}
              </span>
            )}
          </div>
          <div className="flex items-center justify-center gap-2 min-h-[92px]">
            {state.dealerCards.length === 0 ? (
              <div className="text-xs text-emerald-200/60 border border-dashed border-white/15 rounded-xl px-5 py-7">
                {isAr ? 'في انتظار التوزيع' : 'Waiting for Deal'}
              </div>
            ) : (
              state.dealerCards.map((c) => <PlayingCardView key={c.id} card={c} size="md" />)
            )}
          </div>
        </div>

        {/* Status Note */}
        <div className="text-center text-xs sm:text-sm font-bold text-amber-200 bg-black/30 border border-white/10 rounded-xl px-4 py-2">
          {isAr ? state.statusNoteAr : state.statusNoteEn}
        </div>

        {/* Player Seats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {state.seats.map((seat) => {
            const isViewer = seat.seat === viewerSeat;
            const activeSeat = state.phase === 'player_turns' && state.currentTurn === seat.seat;
            return (
              <div
                key={seat.seat}
                className={`rounded-2xl p-3.5 border transition ${
                  activeSeat
                    ? 'bg-emerald-950/80 border-amber-400 shadow-lg shadow-amber-500/10'
                    : isViewer
                      ? 'bg-black/30 border-emerald-400/35'
                      : 'bg-black/25 border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="font-black text-white">
                    {seat.name} {isViewer ? `(${isAr ? 'أنت' : 'You'})` : ''}
                  </span>
                  <span className="text-amber-300 font-bold font-mono">{seat.chips} pts</span>
                </div>

                {seat.hands.length === 0 ? (
                  <div className="text-xs text-slate-400 py-5 text-center border border-dashed border-white/10 rounded-xl">
                    {seat.betLocked
                      ? isAr
                        ? 'تم تأكيد نقاط الجولة'
                        : 'Stake locked'
                      : isAr
                        ? 'اختر نقاط الجولة'
                        : 'Select round points'}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {seat.hands.map((hand, hi) => {
                      const ev = evaluateBlackjackHand(hand.cards as PlayingCard[]);
                      const isActiveBox = activeSeat && seat.activeHandIndex === hi;
                      return (
                        <div
                          key={hi}
                          className={`flex-1 min-w-[140px] rounded-xl p-2.5 border ${
                            isActiveBox
                              ? 'border-amber-300 bg-amber-400/10'
                              : 'border-white/10 bg-black/25'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] mb-2">
                            <span className="text-slate-300">
                              {isAr ? `الرهان: ${hand.stake}` : `Stake: ${hand.stake}`}
                            </span>
                            <span
                              className={`font-black font-mono ${
                                ev.isBusted
                                  ? 'text-rose-400'
                                  : hand.isBlackjack
                                    ? 'text-amber-300'
                                    : 'text-emerald-300'
                              }`}
                            >
                              {ev.isBusted ? 'BUST' : `${ev.total}${ev.isSoft ? ' (S)' : ''}`}
                            </span>
                          </div>
                          <div className="flex items-center flex-wrap gap-1.5" dir="ltr">
                            {hand.cards.map((c) => (
                              <PlayingCardView key={c.id} card={c} size="sm" />
                            ))}
                          </div>
                          {hand.outcome && (
                            <div
                              className={`mt-2 text-xs font-black ${
                                hand.outcome === 'loss'
                                  ? 'text-rose-300'
                                  : hand.outcome === 'push'
                                    ? 'text-slate-300'
                                    : 'text-emerald-300'
                              }`}
                            >
                              {outcomeLabel(hand.outcome)}{' '}
                              {hand.payoutDelta !== undefined
                                ? `(${hand.payoutDelta >= 0 ? `+${hand.payoutDelta}` : hand.payoutDelta})`
                                : ''}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Action Controls */}
        {state.phase === 'betting' && !mySeat.betLocked && (
          <div className="rounded-2xl bg-black/35 border border-white/10 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {STAKES.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={amt > mySeat.chips}
                  onClick={() => {
                    setSelectedStake(amt);
                    cardAudio.playFlip();
                  }}
                  className={`min-h-[42px] px-3.5 rounded-xl font-black text-xs border transition ${
                    selectedStake === amt
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-white/5 text-slate-200 border-white/15 hover:bg-white/10 disabled:opacity-35'
                  }`}
                >
                  {amt}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={selectedStake > mySeat.chips}
              onClick={() => {
                cardAudio.playDeal();
                onAction({type: 'place_stake', stake: Math.min(selectedStake, mySeat.chips)});
              }}
              className="w-full sm:w-auto min-h-[44px] px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-sm"
            >
              {isAr ? `توزيع الأوراق (${selectedStake} نقطة)` : `Deal Cards (${selectedStake} pts)`}
            </button>
          </div>
        )}

        {isMyTurn && (
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                cardAudio.playCard();
                onAction({type: 'hit'});
              }}
              className="min-h-[46px] px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm"
            >
              {isAr ? 'سحب (Hit)' : 'Hit [H]'}
            </button>
            <button
              type="button"
              onClick={() => {
                cardAudio.playBid();
                onAction({type: 'stand'});
              }}
              className="min-h-[46px] px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
            >
              {isAr ? 'توقّف (Stand)' : 'Stand [S]'}
            </button>
            <button
              type="button"
              disabled={!canSeatDouble(state as never, viewerSeat)}
              onClick={() => {
                cardAudio.playCard();
                onAction({type: 'double'});
              }}
              className="min-h-[46px] px-5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-35 border border-cyan-400/40 text-cyan-200 font-bold text-sm"
            >
              {isAr ? 'مضاعفة ×2' : 'Double [D]'}
            </button>
            <button
              type="button"
              disabled={!canSeatSplit(state as never, viewerSeat)}
              onClick={() => {
                cardAudio.playDeal();
                onAction({type: 'split'});
              }}
              className="min-h-[46px] px-5 rounded-xl bg-[#151F32] hover:bg-[#1E293B] disabled:opacity-35 border border-[#F59E0B]/40 text-[#F59E0B] font-bold text-sm"
            >
              {isAr ? 'تقسيم الزوج' : 'Split [P]'}
            </button>
          </div>
        )}

        {state.phase === 'round_end' && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                cardAudio.playDeal();
                onAction({type: 'next_round'});
              }}
              className="min-h-[46px] px-7 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              {isAr ? 'جولة جديدة' : 'Next Hand'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
