import React, {useCallback, useEffect, useState} from 'react';
import {Lightbulb, RotateCcw, Sparkles, Undo2} from 'lucide-react';
import {cardAudio} from '../audio';
import {SUIT_SYMBOL} from '../deck';
import {
  canAutoCompleteSolitaire,
  createSolitaireGame,
  drawFromStock,
  findSolitaireHint,
  FOUNDATION_SUITS,
  moveSolitaireCards,
  stepAutoCompleteSolitaire,
  tryAutoMoveCard,
  type SolitaireDrawCount,
  type SolitaireHint,
  type SolitairePileRef,
  type SolitaireState,
} from '../engines/solitaireEngine';
import {PlayingCardView} from '../PlayingCardView';

interface SolitaireTableProps {
  isAr: boolean;
  onSolitaireWin: (score: number) => void;
}

export const SolitaireTable: React.FC<SolitaireTableProps> = ({isAr, onSolitaireWin}) => {
  const [drawMode, setDrawMode] = useState<SolitaireDrawCount>(1);
  const [state, setState] = useState<SolitaireState>(() => createSolitaireGame(1));
  const [history, setHistory] = useState<SolitaireState[]>([]);
  const [selected, setSelected] = useState<SolitairePileRef | null>(null);
  const [hint, setHint] = useState<SolitaireHint | null>(null);
  const [autoRunning, setAutoRunning] = useState(false);
  const [reportedWin, setReportedWin] = useState(false);

  const commitState = useCallback((next: SolitaireState) => {
    setState((prev) => {
      setHistory((h) => [...h.slice(-24), prev]);
      return next;
    });
    setSelected(null);
    setHint(null);
  }, []);

  const handleNewGame = (mode: SolitaireDrawCount = drawMode) => {
    setDrawMode(mode);
    setState(createSolitaireGame(mode));
    setHistory([]);
    setSelected(null);
    setHint(null);
    setAutoRunning(false);
    setReportedWin(false);
    cardAudio.playDeal();
  };

  useEffect(() => {
    if (state.won && !reportedWin) {
      setReportedWin(true);
      setAutoRunning(false);
      cardAudio.playVictory();
      onSolitaireWin(state.score);
    }
  }, [state.won, state.score, reportedWin, onSolitaireWin]);

  useEffect(() => {
    if (!autoRunning || state.won) return;
    const timer = window.setTimeout(() => {
      const step = stepAutoCompleteSolitaire(state);
      if (step.moved) {
        setState(step.state);
        cardAudio.playCard();
      } else {
        setAutoRunning(false);
      }
    }, 110);
    return () => window.clearTimeout(timer);
  }, [autoRunning, state]);

  const handleUndo = () => {
    if (history.length === 0 || autoRunning) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setState(prev);
    setSelected(null);
    setHint(null);
    cardAudio.playFlip();
  };

  const handleStockClick = () => {
    if (autoRunning) return;
    const next = drawFromStock(state);
    if (next !== state) {
      commitState(next);
      cardAudio.playFlip();
    }
  };

  const handleAutoMove = (from: SolitairePileRef) => {
    if (autoRunning) return;
    const res = tryAutoMoveCard(state, from);
    if (res.ok) {
      commitState(res.state);
      cardAudio.playCard();
    } else {
      cardAudio.playWarn();
    }
  };

  const handlePileTarget = (target: SolitairePileRef) => {
    if (autoRunning) return;
    if (!selected) {
      if (target.zone === 'waste' && state.waste.length > 0) {
        setSelected(target);
      } else if (target.zone === 'foundation' && state.foundations[target.index].length > 0) {
        setSelected(target);
      } else if (target.zone === 'tableau' && state.tableau[target.index].length > 0) {
        const col = state.tableau[target.index];
        const idx = target.cardIndex ?? col.length - 1;
        if (col[idx]?.faceUp) setSelected({zone: 'tableau', index: target.index, cardIndex: idx});
      }
      return;
    }

    // Same card clicked twice -> try auto-move
    const sameWaste = selected.zone === 'waste' && target.zone === 'waste';
    const sameTab =
      selected.zone === 'tableau' &&
      target.zone === 'tableau' &&
      selected.index === target.index &&
      (selected.cardIndex ?? state.tableau[target.index].length - 1) ===
        (target.cardIndex ?? state.tableau[target.index].length - 1);

    if (sameWaste || sameTab) {
      handleAutoMove(selected);
      return;
    }

    const res = moveSolitaireCards(state, selected, target);
    if (res.ok) {
      commitState(res.state);
      cardAudio.playCard();
    } else {
      // Switch selection cleanly if clicking a valid draggable source instead
      if (
        (target.zone === 'waste' && state.waste.length > 0) ||
        (target.zone === 'tableau' &&
          target.cardIndex !== undefined &&
          state.tableau[target.index][target.cardIndex]?.faceUp)
      ) {
        setSelected(target);
      } else {
        setSelected(null);
        cardAudio.playWarn();
      }
    }
  };

  const canAutoComplete = canAutoCompleteSolitaire(state);
  const wastePreview = state.waste.slice(-Math.min(state.drawCount === 3 ? 3 : 1, state.waste.length));

  const isSourceHighlighted = (ref: SolitairePileRef): boolean => {
    if (!hint) return false;
    if (hint.from.zone !== ref.zone) return false;
    if (ref.zone === 'waste') return true;
    return 'index' in hint.from && 'index' in ref && hint.from.index === ref.index;
  };

  return (
    <div className="space-y-4">
      {/* Controls & HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-[#072619]/90 border border-emerald-400/20 px-3.5 py-2.5 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-black/30 p-1 border border-white/10">
            <button
              type="button"
              onClick={() => handleNewGame(1)}
              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold ${
                drawMode === 1 ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {isAr ? 'سحب 1' : 'Draw 1'}
            </button>
            <button
              type="button"
              onClick={() => handleNewGame(3)}
              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold ${
                drawMode === 3 ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {isAr ? 'سحب 3' : 'Draw 3'}
            </button>
          </div>
          <span className="text-slate-300 font-bold">
            {isAr ? `النقاط: ${state.score}` : `Score: ${state.score}`}
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-300">
            {isAr ? `الحركات: ${state.moves}` : `Moves: ${state.moves}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canAutoComplete && !autoRunning && (
            <button
              type="button"
              onClick={() => setAutoRunning(true)}
              className="min-h-[36px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isAr ? 'إكمال تلقائي' : 'Auto-Complete'}
            </button>
          )}
          <button
            type="button"
            disabled={history.length === 0 || autoRunning}
            onClick={handleUndo}
            className="min-h-[36px] px-3 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-40 border border-white/10 text-slate-200 font-bold text-xs flex items-center gap-1.5"
          >
            <Undo2 className="w-3.5 h-3.5" />
            {isAr ? 'تراجع' : 'Undo'}
          </button>
          <button
            type="button"
            onClick={() => setHint(findSolitaireHint(state))}
            className="min-h-[36px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-amber-300 font-bold text-xs flex items-center gap-1.5"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            {isAr ? 'تلميح' : 'Hint'}
          </button>
          <button
            type="button"
            onClick={() => handleNewGame(drawMode)}
            className="min-h-[36px] px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 font-bold text-xs flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {isAr ? 'توزيعة جديدة' : 'New Deal'}
          </button>
        </div>
      </div>

      {hint && (
        <div className="rounded-xl bg-amber-500/15 border border-amber-400/35 px-3.5 py-2 text-xs text-amber-200">
          💡 {isAr ? hint.descriptionAr : hint.descriptionEn}
        </div>
      )}

      {/* Main Felt Arena */}
      <div className="rounded-3xl bg-gradient-to-b from-[#0b3b24] to-[#062315] border border-emerald-400/25 p-3 sm:p-5 shadow-2xl space-y-6">
        {/* Top Row: Stock + Waste + 4 Foundations */}
        <div className="flex flex-wrap items-start justify-between gap-4" dir="ltr">
          {/* Stock + Waste */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleStockClick}
              aria-label={isAr ? 'سحب من المخزون' : 'Draw from stock'}
              className="relative w-[54px] h-[78px] sm:w-[68px] sm:h-[98px] rounded-xl border border-amber-300/40 bg-[#0d2840] flex flex-col items-center justify-center hover:border-amber-300 active:scale-95 transition"
            >
              {state.stock.length > 0 ? (
                <>
                  <div className="w-5 h-5 rotate-45 border border-amber-300/70 bg-amber-400/20 mb-1" />
                  <span className="text-[10px] font-bold text-amber-200">{state.stock.length}</span>
                </>
              ) : (
                <RotateCcw className="w-5 h-5 text-emerald-300" />
              )}
            </button>

            <div className="flex items-center min-w-[68px] h-[78px] sm:h-[98px]">
              {wastePreview.length === 0 ? (
                <div className="w-[54px] h-[78px] sm:w-[68px] sm:h-[98px] rounded-xl border border-dashed border-white/15 bg-black/15" />
              ) : (
                <div className="flex items-center">
                  {wastePreview.map((card, i) => {
                    const isTop = i === wastePreview.length - 1;
                    return (
                      <div key={card.id} className={i > 0 ? '-ml-8 sm:-ml-10' : ''}>
                        <PlayingCardView
                          card={card}
                          size="md"
                          selected={isTop && selected?.zone === 'waste'}
                          highlighted={isTop && isSourceHighlighted({zone: 'waste'})}
                          playable={isTop}
                          onClick={isTop ? () => handlePileTarget({zone: 'waste'}) : undefined}
                          onDoubleClick={isTop ? () => handleAutoMove({zone: 'waste'}) : undefined}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 4 Foundations */}
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {state.foundations.map((pile, idx) => {
              const top = pile[pile.length - 1];
              const isHintTarget = hint?.to.zone === 'foundation' && hint.to.index === idx;
              return top ? (
                <PlayingCardView
                  key={top.id}
                  card={top}
                  size="md"
                  selected={selected?.zone === 'foundation' && selected.index === idx}
                  highlighted={isHintTarget}
                  onClick={() => handlePileTarget({zone: 'foundation', index: idx})}
                />
              ) : (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handlePileTarget({zone: 'foundation', index: idx})}
                  className={`w-[54px] h-[78px] sm:w-[68px] sm:h-[98px] rounded-xl border border-dashed flex flex-col items-center justify-center text-xl font-bold transition ${
                    isHintTarget
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/20 bg-black/20 text-white/30 hover:border-amber-300/50'
                  }`}
                >
                  <span>{SUIT_SYMBOL[FOUNDATION_SUITS[idx]]}</span>
                  <span className="text-[10px] font-bold">A</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 7 Tableau Columns */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-3 overflow-x-auto pb-2" dir="ltr">
          {state.tableau.map((col, colIdx) => {
            const isHintTarget = hint?.to.zone === 'tableau' && hint.to.index === colIdx;
            return (
              <div key={colIdx} className="flex flex-col items-center min-h-[200px] sm:min-h-[260px]">
                {col.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => handlePileTarget({zone: 'tableau', index: colIdx})}
                    className={`w-[54px] h-[78px] sm:w-[68px] sm:h-[98px] rounded-xl border border-dashed flex items-center justify-center text-sm font-bold ${
                      isHintTarget
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/15 bg-black/15 text-white/25 hover:border-amber-300/40'
                    }`}
                  >
                    K
                  </button>
                ) : (
                  <div className="flex flex-col items-center">
                    {col.map((card, cardIdx) => {
                      const isSelected =
                        selected?.zone === 'tableau' &&
                        selected.index === colIdx &&
                        selected.cardIndex !== undefined &&
                        cardIdx >= selected.cardIndex;
                      const isHintFrom =
                        hint?.from.zone === 'tableau' &&
                        hint.from.index === colIdx &&
                        cardIdx >= (hint.from.cardIndex ?? col.length - 1);
                      return (
                        <div
                          key={card.id}
                          className={cardIdx > 0 ? '-mt-[52px] sm:-mt-[66px]' : ''}
                        >
                          <PlayingCardView
                            card={card}
                            size="md"
                            selected={isSelected}
                            highlighted={isHintFrom || (isHintTarget && cardIdx === col.length - 1)}
                            playable={Boolean(card.faceUp)}
                            onClick={
                              card.faceUp
                                ? () =>
                                    handlePileTarget({
                                      zone: 'tableau',
                                      index: colIdx,
                                      cardIndex: cardIdx,
                                    })
                                : undefined
                            }
                            onDoubleClick={
                              card.faceUp && cardIdx === col.length - 1
                                ? () =>
                                    handleAutoMove({
                                      zone: 'tableau',
                                      index: colIdx,
                                      cardIndex: cardIdx,
                                    })
                                : undefined
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-center text-xs text-emerald-200/75">
          {isAr
            ? 'نصيحة: انقر نقراً مزدوجاً على أي ورقة لنقلها تلقائياً إلى الأساس أو العمود المناسب، أو انقر لاختيار الورقة ثم انقر على وجهتها.'
            : 'Tip: Double-tap any top card to auto-move it to a Foundation or Tableau pile, or tap source then destination.'}
        </p>
      </div>

      {/* Victory Banner */}
      {state.won && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-emerald-500/20 to-amber-500/20 border border-amber-400/50 p-5 text-center space-y-3">
          <h3 className="text-xl font-black text-amber-300">
            {isAr ? 'أحسنت! اكتملت جميع الأعمدة بنجاح!' : 'Victory! All Four Foundations Complete!'}
          </h3>
          <p className="text-sm text-slate-200">
            {isAr
              ? `النتيجة: ${state.score} نقطة في ${state.moves} حركة.`
              : `Final Score: ${state.score} points in ${state.moves} moves.`}
          </p>
          <button
            type="button"
            onClick={() => handleNewGame(drawMode)}
            className="min-h-[44px] px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
          >
            {isAr ? 'العب توزيعة جديدة' : 'Play New Deal'}
          </button>
        </div>
      )}
    </div>
  );
};
