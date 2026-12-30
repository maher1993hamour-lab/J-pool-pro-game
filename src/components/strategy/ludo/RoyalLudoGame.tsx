import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Coins,
  Copy,
  Crown,
  Dices,
  Globe,
  HelpCircle,
  RotateCcw,
  Star,
  Store,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {Language} from '../../../types';
import {CopyInviteLinkButton} from '../../CopyInviteLinkButton';
import {useUnifiedFullscreen} from '../../../hooks/useUnifiedFullscreen';
import {DeepLinkShareButton} from '../../common/DeepLinkShareButton';
import {UnifiedFullscreenButton} from '../../common/UnifiedFullscreenButton';
import {trackGameOver} from '../../../utils/gtagEvents';
import {HowToPlayModal} from '../HowToPlayModal';
import {
  applyLudoMove,
  createLudoPlayers,
  getPawnGridCoord,
  getValidPawnIndices,
  LUDO_OUTER_TRACK,
  pickBestAiPawn,
} from './ludoEngine';
import {
  playArmoryUnlockSound,
  playCaptureSound,
  playDiceRollSound,
  playHomeGoalSound,
  playPawnHopSound,
  playRoyalSixSound,
  playSafeStarSound,
  playTimerTickSound,
  playVictoryFanfare,
} from './ludoAudio';
import {
  computeLudoLayout,
  hitTestSelectablePawn,
  renderLudoScene,
} from './ludoRenderer';
import type {LudoActiveHop, LudoBoardLayout, LudoParticle} from './ludoRenderer';
import {Ludo3DDie} from './Ludo3DDie';
import {LudoArmoryModal} from './LudoArmoryModal';
import {useLudoOnlineRoom} from './useLudoOnlineRoom';
import type {LudoOnlineMessage} from './useLudoOnlineRoom';
import {
  loadLudoProfile,
  loadLudoTournamentProgress,
  LUDO_BOARD_THEMES,
  LUDO_COLOR_META,
  LUDO_DICE_SKINS,
  LUDO_PAWN_SKINS,
  LUDO_PRESET_EMOTES,
  LUDO_TOURNAMENT_STAGES,
  saveLudoProfile,
  saveLudoTournamentProgress,
} from './ludoTypes';
import type {
  LudoBoardThemeId,
  LudoDiceSkinId,
  LudoDifficulty,
  LudoGameMode,
  LudoPawnSkinId,
  LudoPlayer,
  LudoProfile,
  LudoTournamentProgress,
} from './ludoTypes';

interface RoyalLudoGameProps {
  lang: Language;
  initialJoinRoom?: string | null;
  initialMode?: 'ai' | 'private' | 'live' | null;
}

interface FloatingBanner {
  id: number;
  title: string;
  subtitle?: string;
  accent: string;
}

const TURN_TIMER_SEC = 20;

function TurnRing({active, timeLeft, color}: {active: boolean; timeLeft: number; color: string}) {
  const r = 13;
  const circ = 2 * Math.PI * r;
  const pct = active ? Math.max(0, Math.min(1, timeLeft / TURN_TIMER_SEC)) : 1;
  const stroke = !active
    ? 'rgba(148,163,184,0.2)'
    : timeLeft <= 5
      ? '#EF4444'
      : timeLeft <= 8
        ? '#F59E0B'
        : color;

  return (
    <div className={`relative h-8 w-8 shrink-0 ${active && timeLeft <= 5 ? 'animate-pulse' : ''}`}>
      <svg viewBox="0 0 32 32" className="h-8 w-8 -rotate-90">
        <circle cx="16" cy="16" r={r} fill="rgba(2,6,23,0.8)" stroke="rgba(255,255,255,0.14)" strokeWidth="2.5" />
        <circle
          cx="16"
          cy="16"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - pct)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black tabular-nums text-white">
        {active ? timeLeft : ''}
      </span>
    </div>
  );
}

export function RoyalLudoGame({lang, initialJoinRoom, initialMode}: RoyalLudoGameProps) {
  const isAr = lang === 'ar';
  const hasInvite = Boolean(initialJoinRoom || initialMode === 'private' || initialMode === 'live');

  // Persistent Player Profile & Solo Tournament Progress
  const [profile, setProfile] = useState<LudoProfile>(() => loadLudoProfile());
  const [tournament, setTournament] = useState<LudoTournamentProgress>(() => loadLudoTournamentProgress());

  // Launch & Mode Selection
  const [showLaunch, setShowLaunch] = useState(!hasInvite);
  const [gameMode, setGameMode] = useState<LudoGameMode>(hasInvite ? 'online' : 'solo');
  const [localCount, setLocalCount] = useState<2 | 3 | 4>(4);
  const [stageNum, setStageNum] = useState<number>(() => loadLudoTournamentProgress().highestUnlocked);
  const [boardTheme, setBoardTheme] = useState<LudoBoardThemeId>(() => loadLudoProfile().equippedBoard);

  // UI & Modals
  const [fullscreen, setFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fs = useUnifiedFullscreen({
    targetRef: rootRef,
    isFullscreen: fullscreen,
    exitOnEscape: true,
    onChange: setFullscreen,
  });
  const [muted, setMuted] = useState(false);
  const [showArmory, setShowArmory] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showOnlineModal, setShowOnlineModal] = useState(hasInvite);
  const [roomInput, setRoomInput] = useState(initialJoinRoom || '');
  const [copiedCode, setCopiedCode] = useState(false);

  // Live Game State (default 4-player royal showcase so ALL 16 crown pawns gleam on load)
  const [players, setPlayers] = useState<LudoPlayer[]>(() =>
    createLudoPlayers(4, [0], 'easy', [
      isAr ? 'أنت' : 'You',
      isAr ? 'زمرد الملك' : 'Emerald AI',
      isAr ? 'الذهب الإمبراطوري' : 'Gold AI',
      isAr ? 'الياقوت الأزرق' : 'Sapphire AI',
    ])
  );
  const [activeSeat, setActiveSeat] = useState(0);
  const [diceValue, setDiceValue] = useState(6);
  const [rolling, setRolling] = useState(false);
  const [phase, setPhase] = useState<'roll' | 'move' | 'animating' | 'gameover'>('roll');
  const [validPawnIndices, setValidPawnIndices] = useState<number[]>([]);
  const [consecutiveSixes, setConsecutiveSixes] = useState(0);
  const [turnCount, setTurnCount] = useState(0);
  const [turnTimeLeft, setTurnTimeLeft] = useState(TURN_TIMER_SEC);
  const [winnerSeat, setWinnerSeat] = useState<number | null>(null);
  const [banner, setBanner] = useState<FloatingBanner | null>(null);
  const [emoteToast, setEmoteToast] = useState<{name: string; text: string; color: string} | null>(null);
  const [matchReward, setMatchReward] = useState<{coins: number; xp: number; stars?: 1 | 2 | 3} | null>(null);

  // Canvas & Animation Refs
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layoutRef = useRef<LudoBoardLayout>(computeLudoLayout(560, 560));
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef(0);
  const elapsedRef = useRef(0);
  const particlesRef = useRef<LudoParticle[]>([]);
  const activeHopRef = useRef<LudoActiveHop | null>(null);
  const pendingMoveRef = useRef<{
    nextPlayers: LudoPlayer[];
    seat: number;
    bonusTurn: boolean;
    capturedCount: number;
    reachedHome: boolean;
    landedSafeStar: boolean;
    playerFinishedAll: boolean;
    destTrackIdx: number | null;
    moverColor: LudoPlayer['color'];
    moverName: string;
  } | null>(null);
  const lastHopStepRef = useRef(-1);
  const shakeRef = useRef({mag: 0, time: 0});
  const bannerTimerRef = useRef<number | null>(null);
  const emoteTimerRef = useRef<number | null>(null);
  const bannerIdRef = useRef(0);
  const aiTimerRef = useRef<number | null>(null);
  const rollTimeoutRef = useRef<number | null>(null);

  // Mirror refs for loop/callbacks
  const playersRef = useRef(players);
  const activeSeatRef = useRef(activeSeat);
  const phaseRef = useRef(phase);
  const diceRef = useRef(diceValue);
  const validRef = useRef(validPawnIndices);
  const sixesRef = useRef(consecutiveSixes);
  const turnCountRef = useRef(turnCount);
  const gameModeRef = useRef(gameMode);
  const boardThemeRef = useRef(boardTheme);
  const profileRef = useRef(profile);
  const stageNumRef = useRef(stageNum);
  const mutedRef = useRef(muted);
  const isArRef = useRef(isAr);
  const onlineSeatRef = useRef(0);

  useEffect(() => { playersRef.current = players; }, [players]);
  useEffect(() => { activeSeatRef.current = activeSeat; }, [activeSeat]);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { diceRef.current = diceValue; }, [diceValue]);
  useEffect(() => { validRef.current = validPawnIndices; }, [validPawnIndices]);
  useEffect(() => { sixesRef.current = consecutiveSixes; }, [consecutiveSixes]);
  useEffect(() => { turnCountRef.current = turnCount; }, [turnCount]);
  useEffect(() => { gameModeRef.current = gameMode; }, [gameMode]);
  useEffect(() => { boardThemeRef.current = boardTheme; }, [boardTheme]);
  useEffect(() => { profileRef.current = profile; }, [profile]);
  useEffect(() => { stageNumRef.current = stageNum; }, [stageNum]);
  useEffect(() => { mutedRef.current = muted; }, [muted]);
  useEffect(() => { isArRef.current = isAr; }, [isAr]);

  const showBanner = useCallback((title: string, accent: string, subtitle?: string, ms = 1900) => {
    const id = ++bannerIdRef.current;
    setBanner({id, title, subtitle, accent});
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setBanner((prev) => (prev?.id === id ? null : prev));
    }, ms);
  }, []);

  const showEmote = useCallback((name: string, text: string, color: string) => {
    setEmoteToast({name, text, color});
    if (emoteTimerRef.current) window.clearTimeout(emoteTimerRef.current);
    emoteTimerRef.current = window.setTimeout(() => setEmoteToast(null), 2600);
  }, []);

  const grantProfileRewards = useCallback((coins: number, xp: number, winDelta = 0, captureDelta = 0) => {
    setProfile((prev) => {
      const next: LudoProfile = {
        ...prev,
        coins: prev.coins + coins,
        xp: prev.xp + xp,
        wins: prev.wins + winDelta,
        captures: prev.captures + captureDelta,
      };
      saveLudoProfile(next);
      return next;
    });
  }, []);

  const spawnBurstAtGrid = useCallback((col: number, row: number, color: string, count = 22, withRing = true) => {
    const nx = (col + 0.5) / 15 * 0.908 + 0.046;
    const ny = (row + 0.5) / 15 * 0.908 + 0.046;
    if (withRing) {
      particlesRef.current.push({
        x: nx,
        y: ny,
        vx: 0,
        vy: 0,
        size: 0.55,
        life: 0.65,
        maxLife: 0.65,
        color: '#FDE047',
        kind: 'ring',
      });
    }
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.08 + Math.random() * 0.24;
      particlesRef.current.push({
        x: nx,
        y: ny,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3 + Math.random() * 4.5,
        life: 0.55 + Math.random() * 0.5,
        maxLife: 1.05,
        color: i % 2 === 0 ? '#FDE047' : color,
        kind: 'spark',
      });
    }
  }, []);

  const spawnVictoryConfetti = useCallback(() => {
    const palette = ['#FDE047', '#F43F5E', '#10B981', '#38BDF8', '#FFFFFF', '#F59E0B'];
    for (let i = 0; i < 65; i++) {
      particlesRef.current.push({
        x: 0.2 + Math.random() * 0.6,
        y: 0.15 + Math.random() * 0.2,
        vx: (Math.random() - 0.5) * 0.42,
        vy: -0.18 - Math.random() * 0.26,
        size: 6 + Math.random() * 6,
        life: 2.0 + Math.random() * 1.4,
        maxLife: 3.4,
        color: palette[i % palette.length],
        kind: 'confetti',
      });
    }
  }, []);

  const advanceToNextPlayer = useCallback((list: LudoPlayer[], currentSeat: number) => {
    const len = list.length;
    for (let step = 1; step <= len; step++) {
      const candidate = (currentSeat + step) % len;
      if (list[candidate].finishedRank === null) {
        setActiveSeat(candidate);
        activeSeatRef.current = candidate;
        setConsecutiveSixes(0);
        sixesRef.current = 0;
        setValidPawnIndices([]);
        validRef.current = [];
        setPhase('roll');
        phaseRef.current = 'roll';
        setTurnTimeLeft(TURN_TIMER_SEC);
        setTurnCount((t) => t + 1);
        return;
      }
    }
  }, []);

  const completeMoveAfterHop = useCallback(() => {
    const pending = pendingMoveRef.current;
    pendingMoveRef.current = null;
    if (!pending) return;

    const {
      nextPlayers,
      seat,
      bonusTurn,
      capturedCount,
      reachedHome,
      landedSafeStar,
      destTrackIdx,
      moverColor,
      moverName,
    } = pending;

    setPlayers(nextPlayers);
    playersRef.current = nextPlayers;

    // Dramatic capture shockwave, sound & banner
    if (capturedCount > 0) {
      playCaptureSound(mutedRef.current);
      shakeRef.current = {mag: 10, time: 0.34};
      if (destTrackIdx !== null) {
        const c = LUDO_OUTER_TRACK[destTrackIdx];
        spawnBurstAtGrid(c.col, c.row, LUDO_COLOR_META[moverColor].primary, 32, true);
      }
      showBanner(
        isArRef.current ? '🔥 أكلت الخصم!' : '🔥 CAPTURED!',
        '#F97316',
        `${moverName} · ${isArRef.current ? 'دور إضافي!' : 'Bonus Roll!'}`
      );
      if (!nextPlayers[seat]?.isAi && (gameModeRef.current !== 'online' || seat === onlineSeatRef.current)) {
        grantProfileRewards(12 * capturedCount, 15 * capturedCount, 0, capturedCount);
      }
    } else if (reachedHome) {
      playHomeGoalSound(mutedRef.current);
      spawnBurstAtGrid(7, 7, '#FDE047', 34, true);
      showBanner(
        isArRef.current ? '👑 وصلت للتاج!' : '👑 HOME CROWN!',
        '#FDE047',
        moverName
      );
    } else if (landedSafeStar) {
      playSafeStarSound(mutedRef.current);
      if (destTrackIdx !== null) {
        const c = LUDO_OUTER_TRACK[destTrackIdx];
        spawnBurstAtGrid(c.col, c.row, '#FDE047', 16, true);
      }
      showBanner(
        isArRef.current ? '⭐ مربع أمان!' : '⭐ SAFE STAR!',
        '#FACC15',
        moverName,
        1300
      );
    }

    // Check overall match completion
    const activeRemaining = nextPlayers.filter((p) => p.finishedRank === null);
    const finishedFirst = nextPlayers.find((p) => p.finishedRank === 1);
    const humanWonFirst = finishedFirst && (
      (gameModeRef.current === 'solo' && finishedFirst.seat === 0) ||
      (gameModeRef.current === 'online' && finishedFirst.seat === onlineSeatRef.current) ||
      gameModeRef.current === 'local'
    );

    if (finishedFirst || activeRemaining.length <= 1) {
      const champSeat = finishedFirst ? finishedFirst.seat : (activeRemaining[0]?.seat ?? 0);
      setWinnerSeat(champSeat);
      trackGameOver('ludo');
      setPhase('gameover');
      phaseRef.current = 'gameover';
      setValidPawnIndices([]);
      validRef.current = [];
      playVictoryFanfare(mutedRef.current);
      spawnVictoryConfetti();
      showBanner(
        isArRef.current ? '👑 ملك اللودو!' : '👑 LUDO KING!',
        '#FDE047',
        nextPlayers[champSeat]?.name || '',
        3600
      );

      if (gameModeRef.current === 'solo') {
        const stCfg = LUDO_TOURNAMENT_STAGES[Math.max(0, Math.min(LUDO_TOURNAMENT_STAGES.length - 1, stageNumRef.current - 1))];
        if (champSeat === 0) {
          const stars: 1 | 2 | 3 =
            turnCountRef.current <= stCfg.parTurns
              ? 3
              : turnCountRef.current <= stCfg.parTurns + 12
                ? 2
                : 1;
          const coins = stCfg.rewardCoins + (stars === 3 ? 25 : 0);
          const xp = stCfg.rewardXp + (stars === 3 ? 30 : 0);
          setMatchReward({coins, xp, stars});
          grantProfileRewards(coins, xp, 1, 0);
          setTournament((prev) => {
            const prevStars = prev.starsByStage[stCfg.stage] ?? 0;
            const next: LudoTournamentProgress = {
              highestUnlocked: Math.min(LUDO_TOURNAMENT_STAGES.length, Math.max(prev.highestUnlocked, stCfg.stage + 1)),
              starsByStage: {
                ...prev.starsByStage,
                [stCfg.stage]: Math.max(prevStars, stars) as 1 | 2 | 3,
              },
            };
            saveLudoTournamentProgress(next);
            return next;
          });
        } else {
          setMatchReward({coins: 15, xp: 20});
          grantProfileRewards(15, 20, 0, 0);
        }
      } else if (humanWonFirst) {
        const coins = 50 + nextPlayers.length * 10;
        setMatchReward({coins, xp: 60});
        grantProfileRewards(coins, 60, 1, 0);
      } else {
        setMatchReward({coins: 20, xp: 25});
        grantProfileRewards(20, 25, 0, 0);
      }
      return;
    }

    if (bonusTurn) {
      setPhase('roll');
      phaseRef.current = 'roll';
      setValidPawnIndices([]);
      validRef.current = [];
      setTurnTimeLeft(TURN_TIMER_SEC);
    } else {
      advanceToNextPlayer(nextPlayers, seat);
    }
  }, [advanceToNextPlayer, grantProfileRewards, showBanner, spawnBurstAtGrid, spawnVictoryConfetti]);

  // Execute pawn move (local, AI, or received from online peer)
  const executeMove = useCallback(
    (seat: number, pawnIndex: number, roll: number, fromRemote = false) => {
      if (phaseRef.current === 'animating' || phaseRef.current === 'gameover') return;
      const curList = playersRef.current;
      const mover = curList[seat];
      if (!mover) return;
      const fromCoord = getPawnGridCoord(mover.pawns[pawnIndex]);
      const {nextPlayers, outcome} = applyLudoMove(curList, seat, pawnIndex, roll);

      if (!fromRemote && gameModeRef.current === 'online') {
        onlineSendRef.current({kind: 'move', senderSeat: seat, pawnIndex, roll});
      }

      setPhase('animating');
      phaseRef.current = 'animating';
      setValidPawnIndices([]);
      validRef.current = [];
      lastHopStepRef.current = -1;

      const destTrackIdx =
        outcome.toStep >= 0 && outcome.toStep <= 50
          ? (LUDO_COLOR_META[mover.color].startIndex + outcome.toStep) % 52
          : null;

      activeHopRef.current = {
        color: mover.color,
        pawnIndex,
        fromCoord,
        pathCoords: outcome.pathCoords,
        progress: 0,
        trailPoints: [],
      };
      pendingMoveRef.current = {
        nextPlayers,
        seat,
        bonusTurn: outcome.bonusTurn,
        capturedCount: outcome.captured.length,
        reachedHome: outcome.reachedHome,
        landedSafeStar: outcome.landedSafeStar,
        playerFinishedAll: outcome.playerFinishedAll,
        destTrackIdx,
        moverColor: mover.color,
        moverName: mover.name,
      };
    },
    []
  );

  // Trigger dice roll (local, AI, or online peer)
  const triggerRoll = useCallback(
    (forcedValue?: number, fromRemote = false) => {
      if (rolling || phaseRef.current !== 'roll') return;
      const seat = activeSeatRef.current;
      const val = forcedValue ?? (1 + Math.floor(Math.random() * 6));

      if (!fromRemote && gameModeRef.current === 'online') {
        onlineSendRef.current({kind: 'roll', senderSeat: seat, value: val});
      }

      playDiceRollSound(mutedRef.current);
      setRolling(true);
      setDiceValue(val);
      diceRef.current = val;
      setTurnTimeLeft(TURN_TIMER_SEC);

      if (rollTimeoutRef.current) window.clearTimeout(rollTimeoutRef.current);
      rollTimeoutRef.current = window.setTimeout(() => {
        setRolling(false);
        const curList = playersRef.current;
        const curPlayer = curList[seat];
        if (!curPlayer) return;

        // Track sixes & Triple-6 rule
        if (val === 6) {
          const nextSixes = sixesRef.current + 1;
          setConsecutiveSixes(nextSixes);
          sixesRef.current = nextSixes;

          const updated = curList.map((p, i) =>
            i === seat ? {...p, sixesRolled: p.sixesRolled + 1} : p
          );
          setPlayers(updated);
          playersRef.current = updated;

          if (nextSixes >= 3) {
            showBanner(
              isArRef.current ? '⚠️ 3 ستات متتالية — فات الدور!' : '⚠️ Triple 6 — Turn Lost!',
              '#F43F5E',
              curPlayer.name
            );
            if (!fromRemote && gameModeRef.current === 'online') {
              onlineSendRef.current({kind: 'skip', senderSeat: seat, reason: 'triple6'});
            }
            window.setTimeout(() => advanceToNextPlayer(playersRef.current, seat), 750);
            return;
          }

          playRoyalSixSound(mutedRef.current);
          spawnBurstAtGrid(7, 7, '#FDE047', 16, false);
          showBanner(
            isArRef.current ? '🎲 ستة ملكية!' : '🎲 ROYAL SIX!',
            '#FDE047',
            curPlayer.name,
            1350
          );
        }

        const valid = getValidPawnIndices(curPlayer, val);
        if (valid.length === 0) {
          if (!fromRemote && gameModeRef.current === 'online') {
            onlineSendRef.current({kind: 'skip', senderSeat: seat, reason: 'no_move'});
          }
          window.setTimeout(() => advanceToNextPlayer(playersRef.current, seat), 650);
          return;
        }

        setValidPawnIndices(valid);
        validRef.current = valid;
        setPhase('move');
        phaseRef.current = 'move';

        // Auto-move instantly if human only has 1 obvious move outside yard (feels super snappy!)
        if (!curPlayer.isAi && valid.length === 1 && (gameModeRef.current !== 'online' || seat === onlineSeatRef.current)) {
          window.setTimeout(() => {
            if (phaseRef.current === 'move' && activeSeatRef.current === seat && validRef.current.length === 1) {
              executeMove(seat, valid[0], val);
            }
          }, 340);
        }
      }, 590);
    },
    [advanceToNextPlayer, executeMove, rolling, showBanner, spawnBurstAtGrid]
  );

  // Start / Restart a match
  const startMatch = useCallback(
    (
      mode: LudoGameMode,
      opts?: {
        count?: 2 | 3 | 4;
        stage?: number;
        theme?: LudoBoardThemeId;
        onlineNames?: string[];
        difficulty?: LudoDifficulty;
      }
    ) => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
      if (rollTimeoutRef.current) window.clearTimeout(rollTimeoutRef.current);
      activeHopRef.current = null;
      pendingMoveRef.current = null;
      particlesRef.current = [];

      const stNumber = opts?.stage ?? stageNumRef.current;
      const stCfg = LUDO_TOURNAMENT_STAGES[Math.max(0, Math.min(LUDO_TOURNAMENT_STAGES.length - 1, stNumber - 1))];

      const count: 2 | 3 | 4 =
        mode === 'solo'
          ? stCfg.playerCount
          : mode === 'online'
            ? (Math.max(2, Math.min(4, opts?.onlineNames?.length || 2)) as 2 | 3 | 4)
            : (opts?.count ?? localCount);

      const diff: LudoDifficulty =
        mode === 'solo' ? stCfg.aiDifficulty : (opts?.difficulty ?? 'medium');

      const resolvedTheme: LudoBoardThemeId =
        opts?.theme ?? (mode === 'solo' ? profileRef.current.equippedBoard : boardThemeRef.current);

      const names: string[] =
        mode === 'online' && opts?.onlineNames?.length
          ? opts.onlineNames
          : mode === 'solo'
            ? Array.from({length: count}).map((_, i) =>
                i === 0 ? (isAr ? 'أنت' : 'You') : isAr ? `ذكاء ملكي ${i}` : `Royal AI ${i}`
              )
            : Array.from({length: count}).map((_, i) => (isAr ? `لاعب ${i + 1}` : `Player ${i + 1}`));

      const humanSeats =
        mode === 'solo' ? [0] : Array.from({length: count}).map((_, i) => i);

      const nextPlayers = createLudoPlayers(count, humanSeats, diff, names);
      setGameMode(mode);
      gameModeRef.current = mode;
      setStageNum(stNumber);
      stageNumRef.current = stNumber;
      setBoardTheme(resolvedTheme);
      boardThemeRef.current = resolvedTheme;
      setPlayers(nextPlayers);
      playersRef.current = nextPlayers;
      setActiveSeat(0);
      activeSeatRef.current = 0;
      setDiceValue(6);
      diceRef.current = 6;
      setRolling(false);
      setPhase('roll');
      phaseRef.current = 'roll';
      setValidPawnIndices([]);
      validRef.current = [];
      setConsecutiveSixes(0);
      sixesRef.current = 0;
      setTurnCount(0);
      turnCountRef.current = 0;
      setTurnTimeLeft(TURN_TIMER_SEC);
      setWinnerSeat(null);
      setMatchReward(null);
      setShowLaunch(false);
      setShowOnlineModal(false);
    },
    [isAr, localCount]
  );

  // Supabase Realtime Online Multiplayer Hook (2 to 4 players)
  const handleOnlineMsg = useCallback(
    (msg: LudoOnlineMessage) => {
      if (msg.kind === 'start_match') {
        const names = msg.peers.map((p) => p.name);
        startMatch('online', {onlineNames: names, theme: msg.theme});
        return;
      }
      if (msg.kind === 'roll') {
        if (msg.senderSeat === activeSeatRef.current && phaseRef.current === 'roll') {
          triggerRoll(msg.value, true);
        }
        return;
      }
      if (msg.kind === 'move') {
        if (msg.senderSeat === activeSeatRef.current) {
          executeMove(msg.senderSeat, msg.pawnIndex, msg.roll, true);
        }
        return;
      }
      if (msg.kind === 'skip') {
        advanceToNextPlayer(playersRef.current, msg.senderSeat);
        return;
      }
      if (msg.kind === 'emote') {
        const em = LUDO_PRESET_EMOTES.find((e) => e.id === msg.emoteId);
        if (em) {
          const p = playersRef.current[msg.senderSeat];
          showEmote(msg.senderName, isArRef.current ? em.ar : em.en, p ? LUDO_COLOR_META[p.color].primary : '#FDE047');
        }
        return;
      }
      if (msg.kind === 'rematch') {
        const names = playersRef.current.map((p) => p.name);
        startMatch('online', {onlineNames: names});
      }
    },
    [advanceToNextPlayer, executeMove, showEmote, startMatch, triggerRoll]
  );

  const online = useLudoOnlineRoom({isAr, onMessage: handleOnlineMsg});
  const onlineSendRef = useRef(online.sendMessage);
  useEffect(() => {
    onlineSendRef.current = online.sendMessage;
  }, [online.sendMessage]);
  useEffect(() => {
    onlineSeatRef.current = online.mySeat;
  }, [online.mySeat]);

  // Auto-join invite link room code
  useEffect(() => {
    if (initialJoinRoom && initialJoinRoom.length === 4 && online.status === 'idle') {
      online.joinRoom(initialJoinRoom);
    }
  }, [initialJoinRoom, online]);

  const activePlayer = players[activeSeat];
  const isMyTurn =
    Boolean(activePlayer) &&
    !activePlayer.isAi &&
    (gameMode !== 'online' || activeSeat === online.mySeat);

  // Smart AI Automated Turn Driver
  useEffect(() => {
    if (showLaunch || showOnlineModal || phase === 'gameover' || phase === 'animating' || rolling) return;
    if (!activePlayer || !activePlayer.isAi) return;

    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    if (phase === 'roll') {
      aiTimerRef.current = window.setTimeout(() => {
        triggerRoll();
      }, 720);
    } else if (phase === 'move') {
      aiTimerRef.current = window.setTimeout(() => {
        const chosen = pickBestAiPawn(playersRef.current, activeSeat, diceRef.current);
        executeMove(activeSeat, chosen, diceRef.current);
      }, 620);
    }
    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, [activePlayer, activeSeat, executeMove, phase, rolling, showLaunch, showOnlineModal, triggerRoll]);

  // 20-Second Competitive Turn Timer Ring + Auto-Action on Timeout
  useEffect(() => {
    if (showLaunch || showOnlineModal || phase === 'gameover' || phase === 'animating') return;
    const interval = window.setInterval(() => {
      setTurnTimeLeft((prev) => {
        if (prev <= 1) {
          if (isMyTurn) {
            if (phaseRef.current === 'roll') {
              triggerRoll();
            } else if (phaseRef.current === 'move' && validRef.current.length > 0) {
              const best = pickBestAiPawn(playersRef.current, activeSeatRef.current, diceRef.current);
              executeMove(activeSeatRef.current, best, diceRef.current);
            }
          }
          return TURN_TIMER_SEC;
        }
        const next = prev - 1;
        if (next <= 5 && isMyTurn) {
          playTimerTickSound(mutedRef.current);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [executeMove, isMyTurn, phase, showLaunch, showOnlineModal, triggerRoll]);

  // Silky 60fps Canvas Render & Hop Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(2, Math.floor(rect.width * dpr));
      canvas.height = Math.max(2, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const frame = (ts: number) => {
      const dt = lastTsRef.current ? Math.min(0.05, (ts - lastTsRef.current) / 1000) : 0.016;
      lastTsRef.current = ts;
      elapsedRef.current += dt;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      // Advance arc-hopping pawn animation
      const hop = activeHopRef.current;
      if (hop) {
        const speed = hop.pathCoords.length === 1 ? 3.2 : 5.4;
        hop.progress += dt * speed;
        const stepNow = Math.floor(hop.progress);
        if (stepNow !== lastHopStepRef.current && stepNow < hop.pathCoords.length) {
          lastHopStepRef.current = stepNow;
          playPawnHopSound(mutedRef.current, stepNow);
        }

        // Golden trail point
        const layoutNow = computeLudoLayout(w, h);
        const clamped = Math.max(0, Math.min(hop.pathCoords.length - 0.0001, hop.progress));
        const si = Math.floor(clamped);
        const t = clamped - si;
        const pA = si === 0 ? hop.fromCoord : hop.pathCoords[si - 1];
        const pB = hop.pathCoords[si];
        const ax = layoutNow.innerX + (pA.col + 0.5) * layoutNow.cell;
        const ay = layoutNow.innerY + (pA.row + 0.5) * layoutNow.cell;
        const bx = layoutNow.innerX + (pB.col + 0.5) * layoutNow.cell;
        const by = layoutNow.innerY + (pB.row + 0.5) * layoutNow.cell;
        hop.trailPoints.push({
          x: ax + (bx - ax) * t,
          y: ay + (by - ay) * t - Math.sin(t * Math.PI) * layoutNow.cell * 0.72,
          alpha: 1,
        });
        if (hop.trailPoints.length > 14) hop.trailPoints.shift();
        for (const tp of hop.trailPoints) tp.alpha *= 0.86;

        if (hop.progress >= hop.pathCoords.length) {
          activeHopRef.current = null;
          completeMoveAfterHop();
        }
      }

      // Advance particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const pt = particlesRef.current[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'confetti') {
          pt.vy += 0.45 * dt;
        }
      }

      // Camera shake decay
      let shakeX = 0;
      let shakeY = 0;
      if (shakeRef.current.time > 0) {
        shakeRef.current.time = Math.max(0, shakeRef.current.time - dt);
        const m = shakeRef.current.mag * (shakeRef.current.time / 0.34);
        shakeX = (Math.random() - 0.5) * m * 2;
        shakeY = (Math.random() - 0.5) * m * 2;
      }

      layoutRef.current = renderLudoScene(ctx, {
        width: w,
        height: h,
        dpr,
        themeId: boardThemeRef.current,
        pawnSkinId: profileRef.current.equippedPawn,
        players: playersRef.current,
        activeSeat: activeSeatRef.current,
        validPawnIndices: validRef.current,
        canSelectPawn:
          phaseRef.current === 'move' &&
          !playersRef.current[activeSeatRef.current]?.isAi &&
          (gameModeRef.current !== 'online' || activeSeatRef.current === onlineSeatRef.current),
        elapsedSec: elapsedRef.current,
        activeHop: activeHopRef.current,
        particles: particlesRef.current,
        shakeX,
        shakeY,
      });

      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, [completeMoveAfterHop]);

  // Handle tapping/clicking directly on any selectable pawn on the canvas
  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (phaseRef.current !== 'move' || !isMyTurn) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const idx = hitTestSelectablePawn(
        px,
        py,
        layoutRef.current,
        playersRef.current[activeSeatRef.current],
        validRef.current
      );
      if (idx !== null) {
        executeMove(activeSeatRef.current, idx, diceRef.current);
      }
    },
    [executeMove, isMyTurn]
  );

  // Unified fullscreen toggle (native API + honest in-page expanded fallback)
  const toggleFullscreen = useCallback(() => {
    void fs.toggle();
  }, [fs]);

  // Armory handlers
  const handleBuyOrEquipBoard = useCallback((id: LudoBoardThemeId) => {
    setProfile((prev) => {
      const owned = prev.ownedBoards.includes(id);
      const cost = LUDO_BOARD_THEMES[id].cost;
      if (!owned && prev.coins < cost) return prev;
      const next: LudoProfile = {
        ...prev,
        coins: owned ? prev.coins : prev.coins - cost,
        ownedBoards: owned ? prev.ownedBoards : [...prev.ownedBoards, id],
        equippedBoard: id,
      };
      saveLudoProfile(next);
      playArmoryUnlockSound(mutedRef.current);
      setBoardTheme(id);
      boardThemeRef.current = id;
      return next;
    });
  }, []);

  const handleBuyOrEquipDice = useCallback((id: LudoDiceSkinId) => {
    setProfile((prev) => {
      const owned = prev.ownedDice.includes(id);
      const cost = LUDO_DICE_SKINS[id].cost;
      if (!owned && prev.coins < cost) return prev;
      const next: LudoProfile = {
        ...prev,
        coins: owned ? prev.coins : prev.coins - cost,
        ownedDice: owned ? prev.ownedDice : [...prev.ownedDice, id],
        equippedDice: id,
      };
      saveLudoProfile(next);
      playArmoryUnlockSound(mutedRef.current);
      return next;
    });
  }, []);

  const handleBuyOrEquipPawn = useCallback((id: LudoPawnSkinId) => {
    setProfile((prev) => {
      const owned = prev.ownedPawns.includes(id);
      const cost = LUDO_PAWN_SKINS[id].cost;
      if (!owned && prev.coins < cost) return prev;
      const next: LudoProfile = {
        ...prev,
        coins: owned ? prev.coins : prev.coins - cost,
        ownedPawns: owned ? prev.ownedPawns : [...prev.ownedPawns, id],
        equippedPawn: id,
      };
      saveLudoProfile(next);
      playArmoryUnlockSound(mutedRef.current);
      return next;
    });
  }, []);

  const sendEmote = useCallback(
    (emoteId: string) => {
      const em = LUDO_PRESET_EMOTES.find((e) => e.id === emoteId);
      if (!em) return;
      const mySeat = gameMode === 'online' ? online.mySeat : activeSeat;
      const p = players[mySeat];
      showEmote(p?.name || (isAr ? 'أنت' : 'You'), isAr ? em.ar : em.en, p ? LUDO_COLOR_META[p.color].primary : '#FDE047');
      if (gameMode === 'online') {
        online.sendMessage({
          kind: 'emote',
          senderSeat: online.mySeat,
          senderName: online.playerName || p?.name || (isAr ? 'لاعب' : 'Player'),
          emoteId,
        });
      }
    },
    [activeSeat, gameMode, isAr, online, players, showEmote]
  );

  const clearedStagesCount = useMemo(
    () => Object.keys(tournament.starsByStage).length,
    [tournament.starsByStage]
  );

  const currentStageMeta = LUDO_TOURNAMENT_STAGES[Math.max(0, Math.min(LUDO_TOURNAMENT_STAGES.length - 1, stageNum - 1))];
  const winnerPlayer = winnerSeat !== null ? players[winnerSeat] : null;
  const activeColorMeta = activePlayer ? LUDO_COLOR_META[activePlayer.color] : LUDO_COLOR_META.red;

  const containerCls = fullscreen
    ? 'juzoor-fs-active juzoor-fs-safe-top juzoor-fs-safe-x juzoor-fs-safe-bottom flex flex-col overflow-hidden bg-[#090604]'
    : 'relative flex h-full min-h-[540px] w-full flex-col overflow-hidden rounded-3xl border border-amber-400/35 bg-[#090604] shadow-2xl';

  return (
    <div
      ref={rootRef}
      data-juzoor-fs-root="true"
      data-juzoor-fs-mode={fs.mode}
      className={containerCls}
    >
      {/* Compact Royal Header Bar */}
      <div className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-amber-400/20 bg-gradient-to-r from-[#1A0D06]/95 via-[#0B1221]/95 to-[#1A0D06]/95 px-2.5 py-2 backdrop-blur-md sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-400/45 bg-amber-500/15 text-amber-300">
            <Crown className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-xs font-black text-amber-50 sm:text-sm">
              {isAr ? 'لودو الملكي العالمي 3D' : 'Royal Ludo 4-Player Pro'}
            </h3>
            <p className="truncate text-[10px] font-medium text-amber-200/80">
              {gameMode === 'solo'
                ? isAr
                  ? `بطولة المرحلة ${stageNum} · ${currentStageMeta.titleAr}`
                  : `Stage ${stageNum} · ${currentStageMeta.titleEn}`
                : gameMode === 'online'
                  ? online.roomCode
                    ? isAr
                      ? `غرفة #${online.roomCode}`
                      : `Room #${online.roomCode}`
                    : isAr
                      ? 'تحدي أونلاين'
                      : 'Online Match'
                  : isAr
                    ? `${players.length} لاعبين · نفس الجهاز`
                    : `${players.length}P Pass & Play`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowArmory(true)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2 text-[11px] font-black tabular-nums text-amber-200 transition hover:bg-amber-500/25"
            title={isAr ? 'متجر النرد والقطع' : 'Royal Armory'}
          >
            <Coins className="h-3.5 w-3.5 text-amber-300" />
            <span>{profile.coins}</span>
            <Store className="h-3.5 w-3.5 text-amber-300" />
          </button>

          <button
            type="button"
            onClick={() => setShowLaunch(true)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 px-2 text-[11px] font-bold text-slate-200 hover:border-amber-400/40"
            title={isAr ? 'القائمة' : 'Menu'}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isAr ? 'الأوضاع' : 'Modes'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHowToPlay(true)}
            aria-label={isAr ? 'دليل اللعب' : 'How to play'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 text-slate-200 hover:border-amber-400/40"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={isAr ? 'كتم الصوت' : 'Toggle sound'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 text-slate-200 hover:border-amber-400/40"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>

          <DeepLinkShareButton
            lang={lang}
            gameId="ludo"
            roomCode={online.roomCode}
            compact
            variant="gold"
            className="h-8 w-8 rounded-lg"
          />

          <UnifiedFullscreenButton
            lang={lang}
            isFullscreen={fullscreen}
            mode={fs.mode}
            supportsNative={fs.supportsNative}
            onClick={toggleFullscreen}
            variant="gold"
            className="h-8 px-2.5 text-[11px]"
          />
        </div>
      </div>

      {/* Adaptive Portrait / Landscape Main Arena */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Players Status Strip (Compact top bar on portrait/mobile, crisp side panel on desktop/landscape) */}
        <div className="z-10 flex shrink-0 flex-row gap-1.5 overflow-x-auto border-b border-amber-400/15 bg-[#0A0F1A]/90 p-2 lg:w-60 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-e lg:p-3">
          {players.map((p) => {
            const meta = LUDO_COLOR_META[p.color];
            const active = p.seat === activeSeat && phase !== 'gameover';
            const doneCount = p.pawns.filter((pw) => pw.step === 56).length;
            return (
              <div
                key={p.seat}
                style={{
                  borderColor: active ? meta.light : 'rgba(148,163,184,0.18)',
                  boxShadow: active ? `0 0 16px -4px ${meta.glow}` : undefined,
                }}
                className={`flex min-w-[138px] shrink-0 items-center justify-between gap-2 rounded-2xl border p-2 transition lg:min-w-0 lg:p-2.5 ${
                  active ? 'bg-slate-900/95' : 'bg-slate-950/60 opacity-80'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <div
                    style={{
                      background: `radial-gradient(circle at 30% 30%, ${meta.light}, ${meta.primary}, ${meta.dark})`,
                    }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-200/80 shadow-md"
                  >
                    {p.isAi ? <Bot className="h-3.5 w-3.5 text-white" /> : <Crown className="h-3.5 w-3.5 text-white" />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-black text-slate-50">{p.name}</p>
                    <p className="text-[10px] font-semibold tabular-nums text-amber-200/85">
                      {p.finishedRank
                        ? isAr
                          ? `المركز #${p.finishedRank}`
                          : `Rank #${p.finishedRank}`
                        : `${doneCount}/4 👑`}
                    </p>
                  </div>
                </div>
                <TurnRing active={active} timeLeft={turnTimeLeft} color={meta.light} />
              </div>
            );
          })}

          {/* Quick Emotes Strip (Desktop sidebar) */}
          <div className="mt-auto hidden space-y-1.5 pt-3 lg:block">
            <p className="text-[10px] font-bold text-slate-400">
              {isAr ? 'رسائل سريعة' : 'Quick Emotes'}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {LUDO_PRESET_EMOTES.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => sendEmote(em.id)}
                  className="rounded-xl border border-slate-700/70 bg-slate-900/85 px-2 py-1.5 text-[10px] font-bold text-amber-100 transition hover:border-amber-400/50 hover:bg-slate-800"
                >
                  {isAr ? em.ar : em.en}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Board Area + Centered Elevated Floating Golden Dice Pedestal */}
        <div className="relative flex min-h-0 flex-1 flex-col items-center justify-between overflow-hidden pb-16 sm:pb-6">
          {/* Unobstructed 60fps 3D Mahogany Board Canvas */}
          <div ref={wrapRef} className="relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden">
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              className="h-full w-full touch-none select-none"
            />

            {/* Floating Dramatic Callout Banner */}
            {banner && (
              <div className="pointer-events-none absolute top-4 left-1/2 z-30 -translate-x-1/2">
                <div
                  style={{borderColor: banner.accent}}
                  className="rounded-2xl border-2 bg-slate-950/92 px-5 py-2.5 text-center shadow-[0_12px_40px_rgba(0,0,0,0.8)] backdrop-blur-md"
                >
                  <p style={{color: banner.accent}} className="text-base font-black tracking-tight sm:text-lg">
                    {banner.title}
                  </p>
                  {banner.subtitle && (
                    <p className="text-[11px] font-semibold text-slate-200">{banner.subtitle}</p>
                  )}
                </div>
              </div>
            )}

            {/* Floating Quick Emote Toast */}
            {emoteToast && (
              <div className="pointer-events-none absolute top-20 left-1/2 z-30 -translate-x-1/2">
                <div
                  style={{borderColor: emoteToast.color}}
                  className="inline-flex items-center gap-2 rounded-2xl border bg-slate-950/92 px-4 py-2 text-xs font-black text-white shadow-xl backdrop-blur-md"
                >
                  <span style={{color: emoteToast.color}}>{emoteToast.name}:</span>
                  <span>{emoteToast.text}</span>
                </div>
              </div>
            )}
          </div>

          {/* Centered Elevated Floating Golden Dice Pedestal (safely above mobile browser toolbars!) */}
          <div className="z-20 mt-1 flex shrink-0 justify-center px-3 pb-[env(safe-area-inset-bottom)]">
            <div className="flex items-center gap-3 rounded-3xl border-2 border-amber-300/80 bg-gradient-to-b from-[#331D08]/96 via-[#1B1006]/96 to-[#0D0804]/96 px-4 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.85),0_0_26px_rgba(251,191,36,0.32)] backdrop-blur-md sm:gap-5 sm:px-6 sm:py-2.5">
              <Ludo3DDie
                value={diceValue}
                rolling={rolling}
                skinId={profile.equippedDice}
                size={fullscreen ? 56 : 52}
                disabled={!isMyTurn || phase !== 'roll' || rolling}
                highlight={isMyTurn && phase === 'roll'}
                onClick={() => triggerRoll()}
                ariaLabel={isAr ? 'ارمي النرد' : 'Roll Dice'}
              />

              <div className="flex flex-col items-start gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    style={{backgroundColor: activeColorMeta.primary}}
                    className="h-2.5 w-2.5 rounded-full ring-2 ring-amber-200/80"
                  />
                  <span style={{color: activeColorMeta.light}} className="text-xs font-black">
                    {activePlayer?.name}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={!isMyTurn || phase !== 'roll' || rolling}
                  onClick={() => triggerRoll()}
                  className={`inline-flex h-10 items-center justify-center gap-2 rounded-2xl px-4 text-xs font-black shadow-lg transition sm:px-5 sm:text-sm ${
                    isMyTurn && phase === 'roll' && !rolling
                      ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 text-slate-950 shadow-amber-900/60 hover:brightness-110 active:scale-95'
                      : 'cursor-not-allowed border border-amber-400/25 bg-slate-900/80 text-slate-400'
                  }`}
                >
                  <Dices className="h-4 w-4" />
                  <span>
                    {rolling
                      ? isAr
                        ? 'جاري الرمي...'
                        : 'Rolling...'
                      : phase === 'move' && isMyTurn
                        ? isAr
                          ? 'اختر بيدقك'
                          : 'Pick Pawn'
                        : isAr
                          ? '🎲 ارمي النرد'
                          : '🎲 ROLL DICE'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Start / Mode Selector Overlay */}
      {showLaunch && (
        <div className="fixed inset-0 z-[115] flex items-center justify-center bg-[#0B1120]/90 p-3 backdrop-blur-md sm:p-5">
          <div className="max-h-[92dvh] w-full max-w-3xl space-y-4 overflow-y-auto rounded-3xl border border-[#1E293B] bg-[#0B1120] p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#1E293B] bg-[#151F32] text-[#F59E0B] shadow-lg">
                  <Crown className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-black tracking-tight text-amber-50 sm:text-2xl">
                    {isAr ? 'لودو الملكي العالمي 3D' : 'Royal Ludo 4-Player Pro'}
                  </h2>
                  <p className="text-xs text-amber-100/75">
                    {isAr
                      ? 'رقعة ماهوجني وذهب 3D · نرد ألماسي دوّار · 2 إلى 4 لاعبين أونلاين ومحلي · بطولة فردية'
                      : '3D Mahogany & Gold Board · Tumbling Diamond Die · 2–4P Online & Local · Solo Cup'}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <DeepLinkShareButton
                  lang={lang}
                  gameId="ludo"
                  roomCode={online.roomCode}
                  compact
                  variant="gold"
                  className="h-9 w-9"
                />
                <UnifiedFullscreenButton
                  lang={lang}
                  isFullscreen={fullscreen}
                  mode={fs.mode}
                  supportsNative={fs.supportsNative}
                  onClick={toggleFullscreen}
                  variant="subtle"
                  compact
                />
                <button
                  type="button"
                  onClick={() => setShowLaunch(false)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Prominent Solo Progressive Tournament Button */}
            <button
              type="button"
              onClick={() => startMatch('solo', {stage: stageNum})}
              className="group flex w-full flex-col items-start justify-between gap-3 rounded-2xl border border-[#F59E0B]/60 bg-[#151F32] p-4 text-start shadow-lg transition hover:border-[#F59E0B] sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <p className="text-base font-black text-amber-100 sm:text-lg">
                  {isAr
                    ? '🎯 البطولة الفردية الملكية (ضد ذكاء اصطناعي متدرّج)'
                    : '🎯 Solo Royal Tournament (Escalating Smart AI)'}
                </p>
                <p className="text-[11px] font-medium text-slate-300">
                  {isAr
                    ? `المرحلة ${stageNum}: ${currentStageMeta.titleAr} · ${currentStageMeta.playerCount} لاعبين · مكتمل ${clearedStagesCount}/${LUDO_TOURNAMENT_STAGES.length}`
                    : `Stage ${stageNum}: ${currentStageMeta.titleEn} · ${currentStageMeta.playerCount}P · ${clearedStagesCount}/${LUDO_TOURNAMENT_STAGES.length} Cleared`}
                </p>
              </div>
              <div className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#F59E0B] px-4 py-2.5 text-xs font-black text-[#0B1120] transition group-hover:bg-[#FBBF24]">
                <span>{isAr ? 'ابدأ البطولة' : 'Start Cup'}</span>
                {isAr ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
              </div>
            </button>

            {/* Local Pass & Play + Online Challenge Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#1E293B] bg-[#151F32] p-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <Users className="h-5 w-5" />
                    <h4 className="text-sm font-black">
                      {isAr ? 'لعب جماعي على نفس الجهاز' : 'Local Pass & Play'}
                    </h4>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    {isAr
                      ? 'العب مع عائلتك وأصدقائك على نفس الآيباد أو الجوال (2، 3، أو 4 لاعبين).'
                      : 'Play face-to-face on the same iPad or phone with 2, 3, or 4 players.'}
                  </p>
                  <div className="flex gap-1.5 pt-1">
                    {([2, 3, 4] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setLocalCount(cnt)}
                        className={`h-8 flex-1 rounded-xl border text-xs font-black transition ${
                          localCount === cnt
                            ? 'border-[#F59E0B] bg-[#F59E0B] text-[#0B1120]'
                            : 'border-[#1E293B] bg-[#0B1120] text-slate-300'
                        }`}
                      >
                        {cnt}P
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => startMatch('local', {count: localCount})}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#F59E0B] text-xs font-black text-[#0B1120] hover:bg-[#FBBF24]"
                >
                  <span>{isAr ? `ابدأ (${localCount} لاعبين)` : `Play (${localCount} Players)`}</span>
                </button>
              </div>

              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#1E293B] bg-[#151F32] p-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sky-300">
                    <Globe className="h-5 w-5" />
                    <h4 className="text-sm font-black">
                      {isAr ? 'غرفة تحدي أونلاين (2 – 4 لاعبين)' : 'Online Friend Room (2–4P)'}
                    </h4>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    {isAr
                      ? 'أنشئ غرفة برمز 4 أرقام أو انضم لصديقك مباشرة مع مؤقّت 20 ثانية ورسائل فورية.'
                      : 'Create or join a 4-digit invite room with live 20s turn timer and quick emotes.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowLaunch(false);
                    setShowOnlineModal(true);
                  }}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#0B1120] text-xs font-black text-[#F59E0B] hover:border-[#F59E0B]"
                >
                  <span>{isAr ? 'فتح غرف الأونلاين' : 'Open Online Lobby'}</span>
                </button>
              </div>
            </div>

            {/* Bottom Utility Row: Theme Quick Pick + Free Royal Armory */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#1E293B] bg-[#151F32] p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-400">
                  {isAr ? 'الرقعة:' : 'Board:'}
                </span>
                {(Object.keys(LUDO_BOARD_THEMES) as LudoBoardThemeId[]).map((tid) => {
                  const owned = profile.ownedBoards.includes(tid);
                  const active = boardTheme === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => {
                        if (owned) {
                          setBoardTheme(tid);
                          boardThemeRef.current = tid;
                        } else {
                          setShowArmory(true);
                        }
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                        active
                          ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      {isAr ? LUDO_BOARD_THEMES[tid].nameAr.split(' ')[0] : LUDO_BOARD_THEMES[tid].nameEn.split(' ')[0]}
                      {!owned ? ' 🔒' : ''}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setShowArmory(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/20 px-3 text-[11px] font-black text-amber-200 hover:bg-amber-500/30"
              >
                <Store className="h-3.5 w-3.5" />
                <span>{isAr ? 'متجر النرد والقطع' : 'Royal Armory'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Online 2-4 Player Room Lobby Modal */}
      {showOnlineModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0B1120]/90 p-4 backdrop-blur-md">
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-[#1E293B] bg-[#151F32] p-5 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-sky-100">
                {isAr ? 'غرف تحدي اللودو (2 – 4 لاعبين)' : 'Royal Ludo Online Lobby (2–4P)'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowOnlineModal(false);
                  setShowLaunch(true);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-300">
                {isAr ? 'اسمك في الغرفة' : 'Display Name'}
              </label>
              <input
                type="text"
                maxLength={20}
                value={online.playerName}
                onChange={(e) => online.setPlayerName(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>

            {!online.roomCode ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => online.createRoom()}
                  className="h-11 w-full rounded-xl bg-amber-400 text-xs font-black text-slate-950 hover:bg-amber-300"
                >
                  {isAr ? '✨ إنشاء غرفة جديدة (رمز 4 أرقام)' : '✨ Create Room (4-Digit Code)'}
                </button>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="1234"
                    value={roomInput}
                    onChange={(e) => setRoomInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="h-10 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 text-center font-mono text-sm tracking-widest text-white outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={() => online.joinRoom(roomInput)}
                    className="h-10 rounded-xl bg-sky-400 px-4 text-xs font-black text-slate-950 hover:bg-sky-300"
                  >
                    {isAr ? 'انضمام' : 'Join'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-sky-400/30 bg-slate-900/75 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold text-slate-400">
                      {isAr ? 'رمز الغرفة' : 'Room Code'}
                    </p>
                    <p className="font-mono text-2xl font-black tracking-widest text-amber-300">
                      {online.roomCode}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(online.roomCode || '');
                        setCopiedCode(true);
                        window.setTimeout(() => setCopiedCode(false), 1500);
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-2.5 text-[11px] font-bold text-slate-100"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copiedCode ? (isAr ? 'تم!' : 'Copied') : isAr ? 'نسخ' : 'Copy'}
                    </button>
                    <CopyInviteLinkButton lang={lang} gameId="ludo" roomCode={online.roomCode} compact />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-300">
                    {isAr ? `اللاعبون المتصلون (${online.peers.length}/4)` : `Connected Players (${online.peers.length}/4)`}
                  </p>
                  <div className="space-y-1">
                    {online.peers.map((peer, idx) => (
                      <div key={peer.clientId} className="flex items-center justify-between rounded-xl bg-slate-950/75 px-3 py-2 text-xs">
                        <span className="font-bold text-white">
                          {idx + 1}. {peer.name}
                        </span>
                        {peer.isHost && (
                          <span className="rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                            HOST
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => online.leaveRoom()}
                    className="h-10 flex-1 rounded-xl border border-slate-700 bg-slate-800 text-xs font-bold text-slate-200"
                  >
                    {isAr ? 'مغادرة' : 'Leave'}
                  </button>
                  {online.isHost && (
                    <button
                      type="button"
                      disabled={online.peers.length < 2}
                      onClick={() => {
                        online.sendMessage({
                          kind: 'start_match',
                          peers: online.peers,
                          theme: boardTheme,
                        });
                        startMatch('online', {
                          onlineNames: online.peers.map((p) => p.name),
                          theme: boardTheme,
                        });
                      }}
                      className={`h-10 flex-[1.5] rounded-xl text-xs font-black ${
                        online.peers.length >= 2
                          ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                          : 'cursor-not-allowed bg-slate-700 text-slate-400'
                      }`}
                    >
                      {isAr ? 'بدء المباراة الآن!' : 'Start Match Now!'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {online.error && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-[11px] font-semibold text-rose-200">
                {online.error}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Golden Victory & Tournament Celebration Overlay */}
      {phase === 'gameover' && winnerPlayer && (
        <div className="fixed inset-0 z-[125] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-sm space-y-4 rounded-3xl border border-amber-300/75 bg-gradient-to-b from-[#2A1C05] via-[#121826] to-[#080E1B] p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-300/60 bg-amber-400/20 text-amber-300 shadow-lg">
              <Trophy className="h-9 w-9" />
            </div>

            <div>
              <h3 className="text-2xl font-black text-amber-200">
                {isAr ? '👑 ملك اللودو!' : '👑 Ludo King!'}
              </h3>
              <p className="mt-1 text-sm font-bold text-white">{winnerPlayer.name}</p>
            </div>

            {matchReward?.stars && (
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`h-8 w-8 ${
                      s <= (matchReward.stars ?? 0)
                        ? 'fill-amber-400 text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.85)]'
                        : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
            )}

            {matchReward && (
              <div className="space-y-1.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs font-black tabular-nums">
                <div className="flex items-center justify-center gap-4">
                  <span className="text-amber-300">
                    +{matchReward.coins} {isAr ? 'عملة' : 'Coins'}
                  </span>
                  <span className="text-emerald-300">+{matchReward.xp} XP</span>
                </div>
                {gameMode === 'solo' && winnerSeat === 0 && (
                  <p className="text-[11px] font-medium text-emerald-200">
                    {isAr ? '✓ تم حفظ تقدّمك تلقائياً' : '✓ Progress saved automatically'}
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowArmory(true)}
                className="h-11 flex-1 rounded-xl border border-amber-400/40 bg-slate-900 text-xs font-bold text-amber-200 hover:bg-slate-800"
              >
                {isAr ? 'المتجر' : 'Armory'}
              </button>
              {gameMode === 'solo' && winnerSeat === 0 && stageNum < LUDO_TOURNAMENT_STAGES.length ? (
                <button
                  type="button"
                  onClick={() => startMatch('solo', {stage: stageNum + 1})}
                  className="h-11 flex-[1.6] rounded-xl bg-amber-400 text-xs font-black text-slate-950 hover:bg-amber-300"
                >
                  {isAr ? 'المرحلة التالية ⬅️' : 'Next Stage ➡️'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (gameMode === 'online') online.sendMessage({kind: 'rematch'});
                    startMatch(gameMode, {
                      count: players.length as 2 | 3 | 4,
                      stage: stageNum,
                      onlineNames: gameMode === 'online' ? players.map((p) => p.name) : undefined,
                    });
                  }}
                  className="h-11 flex-[1.6] rounded-xl bg-amber-400 text-xs font-black text-slate-950 hover:bg-amber-300"
                >
                  {isAr ? 'مباراة جديدة' : 'Play Again'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Free Royal Armory Modal */}
      <LudoArmoryModal
        open={showArmory}
        isAr={isAr}
        profile={profile}
        onClose={() => setShowArmory(false)}
        onBuyOrEquipBoard={handleBuyOrEquipBoard}
        onBuyOrEquipDice={handleBuyOrEquipDice}
        onBuyOrEquipPawn={handleBuyOrEquipPawn}
      />

      {/* How To Play Modal */}
      <HowToPlayModal
        open={showHowToPlay}
        gameId="ludo"
        lang={lang}
        onClose={() => setShowHowToPlay(false)}
      />
    </div>
  );
}
