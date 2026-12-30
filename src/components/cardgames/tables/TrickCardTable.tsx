import React, {useEffect, useState} from 'react';
import {Crown, RotateCcw, Send, ShieldAlert, Trophy, Wifi, WifiOff} from 'lucide-react';
import {cardAudio} from '../audio';
import {SYRIAN_TREX_CONTRACTS, TARNEEB_VARIANT_BY_ID} from '../catalog';
import {formatRank, SUITS, SUIT_NAME_AR, SUIT_NAME_EN, SUIT_SYMBOL} from '../deck';
import {
  getLegalHeartsCards,
  type HeartsAction,
  type HeartsState,
  type HeartsViewerState,
} from '../engines/heartsEngine';
import {
  getAvailableContractsForKing,
  getDoublableCardsForSeat,
  getLegalSyrianTrickCards,
  getLegalTrexShedCards,
  type SyrianTrexAction,
  type SyrianTrexState,
  type SyrianTrexViewerState,
} from '../engines/syrianTrexEngine';
import {
  getLegalTarneebBids,
  getLegalTarneebCards,
  type TarneebAction,
  type TarneebState,
  type TarneebViewerState,
} from '../engines/tarneebEngine';
import {PlayingCardView} from '../PlayingCardView';
import type {CardSeatPlayer, PlayingCard, Suit, TrickPlay} from '../types';

type TrickTablePayload =
  | {kind: 'tarneeb'; state: TarneebViewerState; onAction: (a: TarneebAction) => void}
  | {kind: 'syrian_trex'; state: SyrianTrexViewerState; onAction: (a: SyrianTrexAction) => void}
  | {kind: 'hearts'; state: HeartsViewerState; onAction: (a: HeartsAction) => void};

type TrickCardTableProps = TrickTablePayload & {
  viewerSeat: number;
  isAr: boolean;
  isOnline: boolean;
  onNewMatch: () => void;
};

export const TrickCardTable: React.FC<TrickCardTableProps> = (props) => {
  const {kind, state, viewerSeat, isAr, isOnline, onNewMatch} = props;
  const [heartsPassPick, setHeartsPassPick] = useState<string[]>([]);

  // Reset hearts pass picks on phase/round transition
  useEffect(() => {
    if (kind === 'hearts' && state.phase !== 'passing') {
      setHeartsPassPick([]);
    }
  }, [kind, state.phase]);

  const players = state.players;
  const leftSeat = (viewerSeat + 1) % 4;
  const topSeat = (viewerSeat + 2) % 4;
  const rightSeat = (viewerSeat + 3) % 4;

  const isMyTurn = state.currentTurn === viewerSeat;
  const viewerHand = (state.hands[viewerSeat] ?? []) as PlayingCard[];

  // Compute legal cards for viewer
  const legalCardIds = new Set<string>();
  if (kind === 'tarneeb') {
    for (const c of getLegalTarneebCards(state as unknown as TarneebState, viewerSeat)) {
      legalCardIds.add(c.id);
    }
  } else if (kind === 'syrian_trex') {
    const list =
      state.activeContract === 'trex'
        ? getLegalTrexShedCards(state as unknown as SyrianTrexState, viewerSeat)
        : getLegalSyrianTrickCards(state as unknown as SyrianTrexState, viewerSeat);
    for (const c of list) legalCardIds.add(c.id);
  } else if (kind === 'hearts') {
    for (const c of getLegalHeartsCards(state as unknown as HeartsState, viewerSeat)) {
      legalCardIds.add(c.id);
    }
  }

  const tarneebProfile = kind === 'tarneeb' ? TARNEEB_VARIANT_BY_ID[state.variant] : null;
  const tarneebLegalBids =
    kind === 'tarneeb' ? getLegalTarneebBids(state as unknown as TarneebState, viewerSeat) : [];

  const syrianContracts =
    kind === 'syrian_trex' ? getAvailableContractsForKing(state as unknown as SyrianTrexState) : [];
  const syrianDoublable =
    kind === 'syrian_trex' ? getDoublableCardsForSeat(state as unknown as SyrianTrexState, viewerSeat) : [];

  const renderSeatCard = (p: CardSeatPlayer, compact = false) => {
    const count = state.hands[p.seat]?.length ?? 0;
    const active = state.currentTurn === p.seat && state.phase !== 'round_end' && state.phase !== 'match_end' && !(kind === 'syrian_trex' && state.phase === 'hand_end');
    const isKing = kind === 'syrian_trex' && state.kingSeat === p.seat;
    const isBidder = kind === 'tarneeb' && state.highestBidder === p.seat;

    return (
      <div
        className={`rounded-2xl p-2.5 sm:p-3 border transition ${
          active
            ? 'bg-emerald-900/75 border-amber-400 shadow-lg shadow-amber-500/10'
            : 'bg-black/30 border-white/10'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-white truncate">
            {isKing && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
            <span className="truncate">{p.name}</span>
            {p.seat === viewerSeat && (
              <span className="text-[11px] text-emerald-300">({isAr ? 'أنت' : 'You'})</span>
            )}
            {isOnline && !p.isBot && (
              p.connected ? (
                <Wifi className="w-3 h-3 text-emerald-400 shrink-0" />
              ) : (
                <WifiOff className="w-3 h-3 text-amber-400 shrink-0" />
              )
            )}
          </div>
          <span className="font-mono font-black text-amber-300 shrink-0">
            {p.score}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 mt-1 text-[11px] text-slate-300">
          {kind === 'tarneeb' && (
            <span>
              {state.bids[p.seat] !== null
                ? `${isAr ? 'طلب' : 'Bid'}: ${state.bids[p.seat]}`
                : state.passed[p.seat]
                  ? isAr
                    ? 'بس'
                    : 'Pass'
                  : '—'}
              {isBidder && ` · ★`}
            </span>
          )}
          {kind === 'syrian_trex' && (
            <span>
              {state.activeContract === 'trex'
                ? state.trexFinishOrder.includes(p.seat)
                  ? `#${state.trexFinishOrder.indexOf(p.seat) + 1}`
                  : `${count} ${isAr ? 'ورقة' : 'cards'}`
                : `${isAr ? 'لطوش' : 'Tricks'}: ${state.capturedCounts[p.seat]}`}
            </span>
          )}
          {kind === 'hearts' && (
            <span>
              {isAr ? `نقاط الجولة: ${state.roundPoints[p.seat]}` : `Round: ${state.roundPoints[p.seat]}`}
            </span>
          )}
          {kind === 'tarneeb' && (
            <span className="font-mono">
              {isAr ? `لطوش: ${state.tricksWon[p.seat]}` : `Tricks: ${state.tricksWon[p.seat]}`}
            </span>
          )}
        </div>

        {!compact && p.seat !== viewerSeat && (
          <div className="flex justify-center -space-x-6 mt-2" dir="ltr">
            {Array.from({length: Math.min(count, 7)}).map((_, i) => (
              <PlayingCardView
                key={i}
                card={{hidden: true, id: `opp_${p.seat}_${i}`}}
                size="xs"
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  const findTrickPlayForSeat = (s: number): TrickPlay | undefined => {
    if (!('currentTrick' in state)) return undefined;
    return state.currentTrick.find((p) => p.seat === s);
  };

  return (
    <div className="space-y-4">
      {/* Top Info Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#072619]/90 border border-emerald-400/20 px-4 py-2.5 text-xs">
        {kind === 'tarneeb' && tarneebProfile && (
          <>
            <div className="flex flex-wrap items-center gap-2 font-bold text-amber-200">
              <span>{isAr ? tarneebProfile.nameAr : tarneebProfile.nameEn}</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-300">
                {isAr ? `الجولة ${state.roundNumber} · الهدف ${tarneebProfile.targetScore}` : `Round ${state.roundNumber} · Target ${tarneebProfile.targetScore}`}
              </span>
              {state.trumpSuit && (
                <>
                  <span className="text-slate-400">·</span>
                  <span className="text-white font-black">
                    {isAr ? 'الطرنيب:' : 'Trump:'} {SUIT_SYMBOL[state.trumpSuit]}
                  </span>
                </>
              )}
              {state.multiplier > 1 && (
                <span className="px-2 py-0.5 rounded bg-rose-500/25 border border-rose-400/40 text-rose-200 font-black">
                  ×{state.multiplier}
                </span>
              )}
            </div>
            {tarneebProfile.biddingType === 'team_7_13' && (
              <div className="font-bold text-slate-200">
                {isAr ? 'فريقكم:' : 'Your Team:'}{' '}
                <span className="text-emerald-300 font-mono">{state.teamScores[0]}</span>
                {' · '}
                {isAr ? 'المنافس:' : 'Opponents:'}{' '}
                <span className="text-rose-300 font-mono">{state.teamScores[1]}</span>
              </div>
            )}
          </>
        )}

        {kind === 'syrian_trex' && (
          <>
            <div className="flex flex-wrap items-center gap-2 font-bold text-rose-200">
              <span>
                {isAr
                  ? `المملكة ${state.kingdomIndex + 1}/4 · العقد ${state.handIndexInKingdom + 1}/5`
                  : `Kingdom ${state.kingdomIndex + 1}/4 · Hand ${state.handIndexInKingdom + 1}/5`}
              </span>
              {state.activeContract && (
                <>
                  <span className="text-slate-400">·</span>
                  <span className="text-amber-300 font-black">
                    {
                      SYRIAN_TREX_CONTRACTS.find((c) => c.id === state.activeContract)?.[
                        isAr ? 'nameAr' : 'nameEn'
                      ]
                    }
                  </span>
                </>
              )}
              {state.doubledCards.length > 0 && (
                <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 font-black">
                  {isAr ? `تدبيل (${state.doubledCards.length})` : `Doubled (${state.doubledCards.length})`}
                </span>
              )}
            </div>
            <div className="text-slate-300 font-bold">
              {isAr ? `الملك: ${players[state.kingSeat].name}` : `King: ${players[state.kingSeat].name}`}
            </div>
          </>
        )}

        {kind === 'hearts' && (
          <>
            <div className="flex items-center gap-2 font-bold text-rose-200">
              <span>
                {isAr
                  ? `القلوب · الجولة ${state.roundNumber} · الهدف ${state.targetScore}`
                  : `Hearts · Round ${state.roundNumber} · Target ${state.targetScore}`}
              </span>
              <span className="text-slate-400">·</span>
              <span className={state.heartsBroken ? 'text-rose-400 font-black' : 'text-slate-300'}>
                {state.heartsBroken
                  ? isAr
                    ? 'القلوب مكسورة ♥'
                    : 'Hearts Broken ♥'
                  : isAr
                    ? 'القلوب مغلقة'
                    : 'Hearts Intact'}
              </span>
            </div>
            <span className="text-slate-300">
              {isAr ? `اللطشة ${state.trickNumber}/13` : `Trick ${state.trickNumber}/13`}
            </span>
          </>
        )}
      </div>

      {/* Main Felt Arena */}
      <div className="rounded-3xl bg-gradient-to-b from-[#0b3b24] to-[#062214] border border-emerald-400/25 p-3.5 sm:p-5 shadow-2xl space-y-5">
        {/* Top Opponent */}
        <div className="max-w-xs mx-auto">{renderSeatCard(players[topSeat])}</div>

        {/* Middle Row: Left Opponent — Center Arena — Right Opponent */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-3">{renderSeatCard(players[leftSeat])}</div>

          {/* Center Play Zone */}
          <div className="lg:col-span-6 rounded-2xl bg-black/30 border border-white/10 p-4 min-h-[210px] flex flex-col items-center justify-center">
            {kind === 'syrian_trex' && state.activeContract === 'trex' ? (
              <div className="w-full space-y-2.5">
                <div className="text-center text-xs font-bold text-amber-300 mb-2">
                  {isAr ? 'طاولة تنزيل التركس (J ثم الصعود إلى A والنزول إلى 2)' : 'Trex Shedding Board (Open J → Build 2..A)'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" dir="ltr">
                  {SUITS.map((suit: Suit) => {
                    const lane = state.trexBoard[suit];
                    const red = suit === 'hearts' || suit === 'diamonds';
                    return (
                      <div
                        key={suit}
                        className="rounded-xl bg-black/40 border border-white/15 p-2.5 text-center space-y-1"
                      >
                        <div className={`text-xl font-black ${red ? 'text-rose-400' : 'text-white'}`}>
                          {SUIT_SYMBOL[suit]}
                        </div>
                        {lane.low === null ? (
                          <div className="text-[11px] text-slate-400 font-bold">
                            {isAr ? 'بانتظار J' : 'Needs J'}
                          </div>
                        ) : (
                          <div className="text-xs font-mono font-black text-emerald-300">
                            {formatRank(lane.low)} — {formatRank(lane.high!)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* 4-Compass Trick Zone */
              <div className="grid grid-cols-3 grid-rows-3 gap-2 items-center justify-items-center w-full max-w-[300px]">
                <div />
                <div className="flex flex-col items-center">
                  {findTrickPlayForSeat(topSeat) ? (
                    <PlayingCardView card={findTrickPlayForSeat(topSeat)!.card} size="sm" />
                  ) : (
                    <div className="w-12 h-[68px] rounded-lg border border-dashed border-white/15" />
                  )}
                </div>
                <div />

                <div className="flex flex-col items-center">
                  {findTrickPlayForSeat(leftSeat) ? (
                    <PlayingCardView card={findTrickPlayForSeat(leftSeat)!.card} size="sm" />
                  ) : (
                    <div className="w-12 h-[68px] rounded-lg border border-dashed border-white/15" />
                  )}
                </div>

                <div className="text-center px-2">
                  {kind === 'tarneeb' && state.trumpSuit ? (
                    <div className="text-2xl font-black text-amber-300">
                      {SUIT_SYMBOL[state.trumpSuit]}
                    </div>
                  ) : (
                    <div className="w-3 h-3 rounded-full bg-amber-400/40 mx-auto" />
                  )}
                </div>

                <div className="flex flex-col items-center">
                  {findTrickPlayForSeat(rightSeat) ? (
                    <PlayingCardView card={findTrickPlayForSeat(rightSeat)!.card} size="sm" />
                  ) : (
                    <div className="w-12 h-[68px] rounded-lg border border-dashed border-white/15" />
                  )}
                </div>

                <div />
                <div className="flex flex-col items-center">
                  {findTrickPlayForSeat(viewerSeat) ? (
                    <PlayingCardView card={findTrickPlayForSeat(viewerSeat)!.card} size="sm" />
                  ) : (
                    <div className="w-12 h-[68px] rounded-lg border border-dashed border-white/15" />
                  )}
                </div>
                <div />
              </div>
            )}
          </div>

          <div className="lg:col-span-3">{renderSeatCard(players[rightSeat])}</div>
        </div>

        {/* Status Bar */}
        <div className="text-center text-xs sm:text-sm font-bold text-amber-200 bg-black/35 border border-white/10 rounded-xl px-4 py-2">
          {isAr ? state.statusNoteAr : state.statusNoteEn}
        </div>

        {/* Context Action Controls */}
        {/* 1. Tarneeb Bidding */}
        {kind === 'tarneeb' && state.phase === 'bidding' && isMyTurn && (
          <div className="rounded-2xl bg-black/40 border border-amber-400/35 p-4 space-y-2.5 text-center">
            <div className="text-xs font-black text-amber-200">
              {tarneebProfile?.biddingType === 'individual_41'
                ? isAr
                  ? 'طرنيب سوري 41: اختر عدد اللطوش التي تتعهد بأخذها (2–13)'
                  : 'Syrian 41: Choose your personal trick bid (2–13)'
                : isAr
                  ? 'اختر طلبك (أو بس للتمرير)'
                  : 'Place your Bid (or Pass)'}
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {tarneebLegalBids.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    cardAudio.playBid();
                    props.onAction({type: 'bid', amount: amt});
                  }}
                  className={`min-h-[42px] px-4 rounded-xl font-black text-sm ${
                    amt === 0
                      ? 'bg-slate-700 hover:bg-slate-600 text-white'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  {amt === 0 ? (isAr ? 'بس (Pass)' : 'Pass') : amt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 2. Tarneeb Choose Trump */}
        {kind === 'tarneeb' && state.phase === 'choose_trump' && isMyTurn && (
          <div className="rounded-2xl bg-black/45 border border-amber-400/45 p-4 text-center space-y-3">
            <div className="text-sm font-black text-amber-200">
              {isAr ? 'فزت بالطلب! اختر نوع الطرنيب (الحكم):' : 'You won the bid! Select Trump Suit:'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-lg mx-auto" dir="ltr">
              {SUITS.map((suit: Suit) => {
                const red = suit === 'hearts' || suit === 'diamonds';
                return (
                  <button
                    key={suit}
                    type="button"
                    onClick={() => {
                      cardAudio.playBid();
                      props.onAction({type: 'choose_trump', suit});
                    }}
                    className="min-h-[52px] rounded-xl bg-white hover:bg-amber-50 border border-slate-300 font-black flex items-center justify-center gap-2 px-3 shadow"
                  >
                    <span className={`text-2xl ${red ? 'text-red-600' : 'text-slate-900'}`}>
                      {SUIT_SYMBOL[suit]}
                    </span>
                    <span className="text-xs text-slate-800">
                      {isAr ? SUIT_NAME_AR[suit].split(' ')[0] : SUIT_NAME_EN[suit]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Tarneeb Double / Contre / Redouble */}
        {kind === 'tarneeb' && state.phase === 'double_phase' && isMyTurn && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/45 p-4 text-center space-y-3">
            <div className="text-sm font-black text-white">
              {state.doublePromptStep === 'defense'
                ? isAr
                  ? 'هل تعلن الكونترا / التدبيل (×2)؟'
                  : 'Declare Double / Contre (×2)?'
                : isAr
                  ? 'تمت الكونترا! هل تردّ بـ ريكو (×4)؟'
                  : 'Doubled! Reply with Redouble (×4)?'}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  cardAudio.playBid();
                  props.onAction({
                    type: 'double_decision',
                    decision: state.doublePromptStep === 'defense' ? 'double' : 'redouble',
                  });
                }}
                className="min-h-[44px] px-6 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-sm"
              >
                {state.doublePromptStep === 'defense'
                  ? isAr
                    ? 'تدبيل ×2 (كونترا)'
                    : 'Double (×2)'
                  : isAr
                    ? 'ريكو ×4'
                    : 'Redouble (×4)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  cardAudio.playFlip();
                  props.onAction({type: 'double_decision', decision: 'pass'});
                }}
                className="min-h-[44px] px-6 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm"
              >
                {isAr ? 'تخطي وبدء اللعب' : 'Pass & Play'}
              </button>
            </div>
          </div>
        )}

        {/* 4. Syrian Trex Choose Contract */}
        {kind === 'syrian_trex' && state.phase === 'choose_contract' && isMyTurn && (
          <div className="rounded-2xl bg-black/45 border border-amber-400/45 p-4 space-y-3">
            <div className="text-sm font-black text-amber-200 text-center">
              {isAr ? 'أنت الملك الآن — اختر أحد العقود الخمسة:' : 'You are King — Choose one unused contract:'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {SYRIAN_TREX_CONTRACTS.map((c) => {
                const available = syrianContracts.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={!available}
                    onClick={() => {
                      cardAudio.playBid();
                      props.onAction({type: 'choose_contract', contract: c.id});
                    }}
                    className={`rounded-xl p-3 border text-center transition ${
                      available
                        ? 'bg-amber-400/15 hover:bg-amber-400/25 border-amber-300/50 text-white'
                        : 'bg-white/[0.02] border-white/5 text-slate-500 opacity-45 line-through'
                    }`}
                  >
                    <div className="font-black text-sm">{isAr ? c.nameAr : c.nameEn}</div>
                    <div className="text-[11px] text-amber-300 mt-1">
                      {isAr ? c.pointsLabelAr : c.pointsLabelEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 5. Syrian Trex Double Queens / King of Hearts */}
        {kind === 'syrian_trex' && state.phase === 'double_cards' && isMyTurn && (
          <div className="rounded-2xl bg-amber-500/15 border border-amber-400/45 p-4 text-center space-y-3">
            <div className="text-xs sm:text-sm font-black text-amber-200 flex items-center justify-center gap-2">
              <ShieldAlert className="w-4 h-4" />
              {syrianDoublable.length > 0
                ? isAr
                  ? 'يمكنك تدبيل هذه الأوراق لزيادة الرهان أو التخطي:'
                  : 'You may Double any held card below or Pass:'
                : isAr
                  ? 'لا تملك أوراقاً للتدبيل — اضغط متابعة:'
                  : 'No doublable cards held — continue:'}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5" dir="ltr">
              {syrianDoublable.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    cardAudio.playBid();
                    props.onAction({type: 'double_card', cardId: c.id});
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-xs"
                >
                  {isAr ? `تدبيل ${formatRank(c.rank)}${SUIT_SYMBOL[c.suit]} (×2)` : `Double ${formatRank(c.rank)}${SUIT_SYMBOL[c.suit]}`}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  cardAudio.playFlip();
                  props.onAction({type: 'double_card', cardId: null});
                }}
                className="min-h-[42px] px-5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs"
              >
                {isAr ? 'متابعة / بدون تدبيل' : 'Continue / Pass'}
              </button>
            </div>
          </div>
        )}

        {/* 6. Syrian Trex Pass when no shedding card playable */}
        {kind === 'syrian_trex' &&
          state.phase === 'playing' &&
          state.activeContract === 'trex' &&
          isMyTurn &&
          legalCardIds.size === 0 && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => {
                  cardAudio.playWarn();
                  props.onAction({type: 'pass_trex'});
                }}
                className="min-h-[44px] px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
              >
                {isAr ? 'لا توجد ورقة متاحة — تمرير الدور' : 'No Playable Card — Pass'}
              </button>
            </div>
          )}

        {/* 7. Hearts 3-Card Passing */}
        {kind === 'hearts' && state.phase === 'passing' && state.passDirection !== 'hold' && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/40 p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-bold text-rose-100">
              {state.passedFlags[viewerSeat]
                ? isAr
                  ? 'تم إرسال أوراقك الـ 3 — بانتظار البقية...'
                  : 'Passed 3 cards — waiting for other players...'
                : isAr
                  ? `اختر 3 أوراق للتمرير (${heartsPassPick.length}/3)`
                  : `Select 3 cards to pass ${state.passDirection} (${heartsPassPick.length}/3)`}
            </div>
            {!state.passedFlags[viewerSeat] && (
              <button
                type="button"
                disabled={heartsPassPick.length !== 3}
                onClick={() => {
                  cardAudio.playDeal();
                  props.onAction({type: 'pass_cards', cardIds: heartsPassPick});
                }}
                className="min-h-[42px] px-5 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white font-black text-xs flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                {isAr ? 'تمرير الـ 3 أوراق' : 'Pass 3 Cards'}
              </button>
            )}
          </div>
        )}

        {/* Viewer Seat Summary + Interactive Hand */}
        <div className="space-y-2">
          <div className="max-w-md mx-auto">{renderSeatCard(players[viewerSeat], true)}</div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-2" dir="ltr">
            {viewerHand.map((card) => {
              const inPassing = kind === 'hearts' && state.phase === 'passing' && !state.passedFlags[viewerSeat];
              const isPassPicked = inPassing && heartsPassPick.includes(card.id);
              const legal = state.phase === 'playing' && isMyTurn && legalCardIds.has(card.id);
              const doubledBadge =
                kind === 'syrian_trex' && state.doubledCards.includes(card.id) ? '×2' : undefined;

              return (
                <PlayingCardView
                  key={card.id}
                  card={card}
                  size="md"
                  selected={isPassPicked}
                  playable={inPassing || legal}
                  dimmed={state.phase === 'playing' && isMyTurn && !legal}
                  badge={doubledBadge}
                  onClick={
                    inPassing
                      ? () => {
                          setHeartsPassPick((prev) =>
                            prev.includes(card.id)
                              ? prev.filter((id) => id !== card.id)
                              : prev.length < 3
                                ? [...prev, card.id]
                                : prev
                          );
                          cardAudio.playFlip();
                        }
                      : state.phase === 'playing' && isMyTurn
                        ? () => {
                            if (!legal) {
                              cardAudio.playWarn();
                              return;
                            }
                            cardAudio.playCard();
                            if (kind === 'tarneeb') props.onAction({type: 'play_card', cardId: card.id});
                            else if (kind === 'syrian_trex') props.onAction({type: 'play_card', cardId: card.id});
                            else if (kind === 'hearts') props.onAction({type: 'play_card', cardId: card.id});
                          }
                        : undefined
                  }
                />
              );
            })}
          </div>
        </div>

        {/* Round / Hand / Match Summary Overlay */}
        {(state.phase === 'round_end' ||
          state.phase === 'match_end' ||
          (kind === 'syrian_trex' && state.phase === 'hand_end')) && (
          <div className="rounded-2xl bg-black/60 border border-amber-400/50 p-5 text-center space-y-4">
            <div className="flex items-center justify-center gap-2 text-amber-300 font-black text-lg">
              <Trophy className="w-5 h-5" />
              <span>{isAr ? state.statusNoteAr : state.statusNoteEn}</span>
            </div>

            {kind === 'tarneeb' && state.lastSummary && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {players.map((p, idx) => (
                  <div key={p.seat} className="bg-white/5 border border-white/10 rounded-xl p-2.5">
                    <div className="font-bold text-white">{p.name}</div>
                    <div className="text-slate-300">
                      {isAr ? `أكلات: ${state.lastSummary!.playerTricks[idx]}` : `Tricks: ${state.lastSummary!.playerTricks[idx]}`}
                    </div>
                    <div className="font-mono font-black text-amber-300 mt-0.5">{p.score}</div>
                  </div>
                ))}
              </div>
            )}

            {kind === 'syrian_trex' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {players.map((p, idx) => (
                  <div key={p.seat} className="bg-white/5 border border-white/10 rounded-xl p-2.5">
                    <div className="font-bold text-white">{p.name}</div>
                    <div className={`font-mono font-bold ${state.lastDeltas[idx] >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {state.lastDeltas[idx] >= 0 ? `+${state.lastDeltas[idx]}` : state.lastDeltas[idx]}
                    </div>
                    <div className="font-mono font-black text-amber-300 mt-0.5">{p.score}</div>
                  </div>
                ))}
              </div>
            )}

            {kind === 'hearts' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {players.map((p, idx) => (
                  <div key={p.seat} className="bg-white/5 border border-white/10 rounded-xl p-2.5">
                    <div className="font-bold text-white">{p.name}</div>
                    <div className="text-rose-300 font-mono">+{state.roundPoints[idx]}</div>
                    <div className="font-mono font-black text-amber-300 mt-0.5">{p.score}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-center">
              {state.phase === 'match_end' ? (
                <button
                  type="button"
                  onClick={onNewMatch}
                  className="min-h-[46px] px-7 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  {isAr ? 'مباراة جديدة' : 'New Match'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    cardAudio.playDeal();
                    if (kind === 'syrian_trex') props.onAction({type: 'next_hand'});
                    else if (kind === 'tarneeb') props.onAction({type: 'next_round'});
                    else if (kind === 'hearts') props.onAction({type: 'next_round'});
                  }}
                  className="min-h-[46px] px-7 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
                >
                  {isAr ? 'الجولة التالية' : 'Next Round'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
