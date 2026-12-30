import React, {useEffect, useState} from 'react';
import {Coins, RotateCcw} from 'lucide-react';
import {cardAudio} from '../audio';
import {
  evaluateBestHoldemHand,
  type PokerAction,
  type PokerViewerState,
} from '../engines/pokerEngine';
import {PlayingCardView} from '../PlayingCardView';
import type {PlayingCard} from '../types';

interface PokerTableProps {
  state: PokerViewerState;
  viewerSeat: number;
  isAr: boolean;
  onAction: (action: PokerAction) => void;
}

export const PokerTable: React.FC<PokerTableProps> = ({
  state,
  viewerSeat,
  isAr,
  onAction,
}) => {
  const mySeat = state.seats[viewerSeat] ?? state.seats[0];
  const isMyTurn = state.phase !== 'showdown' && state.currentTurn === viewerSeat;
  const toCall = Math.max(0, state.highestBet - mySeat.currentBet);
  const maxBet = mySeat.currentBet + mySeat.chips;
  const minRaiseTo = Math.min(maxBet, state.highestBet + state.minRaiseDelta);
  const canRaise = maxBet > state.highestBet && mySeat.chips > toCall;

  const [raiseAmount, setRaiseAmount] = useState(minRaiseTo);

  useEffect(() => {
    setRaiseAmount(minRaiseTo);
  }, [minRaiseTo, state.phase, state.currentTurn]);

  const myLiveHole = mySeat.holeCards.filter((c): c is PlayingCard => !('hidden' in c));
  const myHandEval =
    myLiveHole.length === 2
      ? evaluateBestHoldemHand([...myLiveHole, ...state.communityCards])
      : null;

  return (
    <div className="space-y-4">
      {/* Free Chips Disclaimer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#151F32] border border-[#1E293B] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-slate-200 font-bold">
          <Coins className="w-4 h-4 text-[#F59E0B]" />
          <span>
            {isAr
              ? `جولة #${state.handNumber} · رقائق افتراضية مجانية (${state.smallBlind}/${state.bigBlind} بليند) — بدون أموال حقيقية`
              : `Hand #${state.handNumber} · Free Virtual Tournament Chips (Blinds ${state.smallBlind}/${state.bigBlind})`}
          </span>
        </div>
        <div className="text-[#F59E0B] font-black font-mono">
          {isAr ? `الوعاء: ${state.pot}` : `POT: ${state.pot}`}
        </div>
      </div>

      {/* Main Felt Arena */}
      <div className="rounded-3xl bg-gradient-to-b from-[#0B1120] via-[#102624] to-[#08161a] border border-[#1E293B] p-4 sm:p-6 shadow-2xl space-y-6">
        {/* Player Seats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {state.seats.map((seat) => {
            const isViewer = seat.seat === viewerSeat;
            const isTurn = state.phase !== 'showdown' && state.currentTurn === seat.seat;
            const isDealer = state.dealerSeat === seat.seat;
            const isWinner = state.winnerSeats.includes(seat.seat);
            return (
              <div
                key={seat.seat}
                className={`rounded-2xl p-3 border transition ${
                  isWinner
                    ? 'bg-[#F59E0B]/15 border-[#F59E0B] shadow-lg'
                    : isTurn
                      ? 'bg-sky-500/15 border-[#F59E0B]'
                      : isViewer
                        ? 'bg-[#151F32]/90 border-[#F59E0B]/40'
                        : 'bg-[#0B1120]/70 border-[#1E293B]'
                } ${seat.folded ? 'opacity-55' : ''}`}
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <div className="flex items-center gap-1.5 font-black text-white">
                    <span>
                      {seat.name} {isViewer ? `(${isAr ? 'أنت' : 'You'})` : ''}
                    </span>
                    {isDealer && (
                      <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center">
                        D
                      </span>
                    )}
                  </div>
                  <span className="font-mono font-bold text-amber-300">{seat.chips}</span>
                </div>

                <div className="flex items-center justify-center gap-1.5 my-2" dir="ltr">
                  {seat.holeCards.map((c) => (
                    <PlayingCardView key={c.id} card={c} size="sm" />
                  ))}
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>
                    {seat.folded
                      ? isAr
                        ? 'انسحب'
                        : 'Folded'
                      : seat.allIn
                        ? 'ALL-IN'
                        : seat.currentBet > 0
                          ? `${isAr ? 'الرهان' : 'Bet'}: ${seat.currentBet}`
                          : '—'}
                  </span>
                  {seat.bestHandNameEn && (
                    <span className="text-emerald-300 font-bold">
                      {isAr ? seat.bestHandNameAr : seat.bestHandNameEn}
                    </span>
                  )}
                  {seat.wonDelta !== undefined && seat.wonDelta !== 0 && (
                    <span className={`font-mono font-bold ${seat.wonDelta > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {seat.wonDelta > 0 ? `+${seat.wonDelta}` : seat.wonDelta}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Community Cards Board */}
        <div className="rounded-2xl bg-black/35 border border-emerald-400/20 p-4 sm:p-5 flex flex-col items-center space-y-3">
          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="text-emerald-300 uppercase tracking-widest">{state.phase}</span>
            <span className="text-slate-400">·</span>
            <span className="text-amber-300 font-mono text-sm">
              {isAr ? `الوعاء الكلي: ${state.pot}` : `Total Pot: ${state.pot}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 min-h-[104px]" dir="ltr">
            {[0, 1, 2, 3, 4].map((slot) => {
              const card = state.communityCards[slot];
              return card ? (
                <PlayingCardView key={card.id} card={card} size="md" />
              ) : (
                <div
                  key={slot}
                  className="w-[54px] h-[78px] sm:w-[68px] sm:h-[98px] rounded-xl border border-dashed border-white/15 bg-white/[0.02]"
                />
              );
            })}
          </div>

          {myHandEval && (
            <div className="text-xs font-bold text-slate-200">
              {isAr ? 'أقوى يد حالية لديك:' : 'Your Best Hand:'}{' '}
              <span className="text-[#F59E0B]">{isAr ? myHandEval.nameAr : myHandEval.nameEn}</span>
            </div>
          )}
        </div>

        {/* Status Bar */}
        <div className="text-center text-xs sm:text-sm font-bold text-amber-200 bg-black/30 border border-white/10 rounded-xl px-4 py-2">
          {isAr ? state.statusNoteAr : state.statusNoteEn}
        </div>

        {/* Betting Action Bar */}
        {isMyTurn && (
          <div className="rounded-2xl bg-black/40 border border-white/10 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  cardAudio.playWarn();
                  onAction({type: 'fold'});
                }}
                className="min-h-[44px] px-5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 font-bold text-sm"
              >
                {isAr ? 'انسحاب (Fold)' : 'Fold'}
              </button>

              {toCall === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    cardAudio.playBid();
                    onAction({type: 'check'});
                  }}
                  className="min-h-[44px] px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm"
                >
                  {isAr ? 'تمرير (Check)' : 'Check'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    cardAudio.playBid();
                    onAction({type: 'call'});
                  }}
                  className="min-h-[44px] px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm"
                >
                  {isAr
                    ? `مجاراة (${Math.min(toCall, mySeat.chips)})`
                    : `Call (${Math.min(toCall, mySeat.chips)})`}
                </button>
              )}

              {canRaise && (
                <button
                  type="button"
                  onClick={() => {
                    cardAudio.playBid();
                    onAction({type: 'raise', raiseTo: raiseAmount});
                  }}
                  className="min-h-[44px] px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
                >
                  {raiseAmount >= maxBet
                    ? isAr
                      ? `كل الرقائق (${maxBet})`
                      : `All-In (${maxBet})`
                    : isAr
                      ? `رفع إلى ${raiseAmount}`
                      : `Raise to ${raiseAmount}`}
                </button>
              )}
            </div>

            {canRaise && (
              <div className="flex flex-col sm:flex-row items-center gap-3 max-w-xl mx-auto pt-1">
                <input
                  type="range"
                  min={minRaiseTo}
                  max={maxBet}
                  step={10}
                  value={raiseAmount}
                  onChange={(e) => setRaiseAmount(Number(e.target.value))}
                  className="flex-1 w-full accent-amber-400"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setRaiseAmount(
                        Math.min(maxBet, Math.max(minRaiseTo, state.highestBet + Math.round(state.pot * 0.5)))
                      )
                    }
                    className="min-h-[34px] px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200"
                  >
                    ½ {isAr ? 'الوعاء' : 'Pot'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRaiseAmount(
                        Math.min(maxBet, Math.max(minRaiseTo, state.highestBet + state.pot))
                      )
                    }
                    className="min-h-[34px] px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200"
                  >
                    {isAr ? 'الوعاء' : 'Pot'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRaiseAmount(maxBet)}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#F59E0B]/20 hover:bg-[#F59E0B]/30 text-xs font-bold text-[#F59E0B]"
                  >
                    All-In
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {state.phase === 'showdown' && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                cardAudio.playDeal();
                onAction({type: 'next_hand'});
              }}
              className="min-h-[46px] px-7 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              {isAr ? 'اليد التالية' : 'Deal Next Hand'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
