import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  BookOpen,
  Bot,
  Crown,
  Globe,
  RotateCcw,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {Language} from '../../../types';
import {useGameExit} from '../../campaign/GameExitContext';
import {useUnifiedFullscreen} from '../../../hooks/useUnifiedFullscreen';
import {UnifiedFullscreenButton} from '../../common/UnifiedFullscreenButton';
import {trackGameOver} from '../../../utils/gtagEvents';
import {CopyInviteLinkButton} from '../../CopyInviteLinkButton';
import {HowToPlayModal} from '../HowToPlayModal';
import {MultiplayerLobbyModal} from '../MultiplayerLobbyModal';
import {
  playChessCapture,
  playChessCheck,
  playChessMove,
  playDefeatTone,
  playMatchFound,
  playVictoryFanfare,
} from '../strategyAudio';
import type {AiDifficulty, OpponentMode, StrategyMoveEnvelope} from '../strategyTypes';
import {useStrategyMultiplayer} from '../useStrategyMultiplayer';
import {chooseBestChessMove} from './chessAI';
import {
  applyMove,
  createInitialChessState,
  findKing,
  getGameStatus,
  getLegalMoves,
  getMaterialScore,
} from './chessEngine';
import type {ChessMove, ChessState, SquareCoord} from './chessEngine';
import {StauntonPiece} from './chessPiecesSvg';
import type {PieceColor, PieceType} from './chessPiecesSvg';

type BoardTheme = 'walnut' | 'marble' | 'emerald';

const THEME_STYLES: Record<
  BoardTheme,
  {frame: string; light: string; dark: string; labelAr: string; labelEn: string}
> = {
  walnut: {
    frame: 'border-[#7C5329] bg-[#3E2712]',
    light: '#EED9B5',
    dark: '#9C6B43',
    labelAr: 'خشب ملكي',
    labelEn: 'Walnut',
  },
  marble: {
    frame: 'border-slate-500 bg-[#1E293B]',
    light: '#E5EAF0',
    dark: '#64748B',
    labelAr: 'رخام',
    labelEn: 'Marble',
  },
  emerald: {
    frame: 'border-emerald-800 bg-[#07261C]',
    light: '#E9F2E8',
    dark: '#2F6E56',
    labelAr: 'زمردي',
    labelEn: 'Emerald',
  },
};

interface ChessMovePayload {
  kind: 'move' | 'reset';
  move?: ChessMove;
}

interface RoyalChessGameProps {
  lang: Language;
  initialJoinRoom?: string | null;
  initialMode?: 'ai' | 'private' | 'live' | null;
}

interface SlidingPieceState {
  piece: {color: PieceColor; type: PieceType};
  from: SquareCoord;
  to: SquareCoord;
  isSliding: boolean;
}

export function RoyalChessGame({lang, initialJoinRoom, initialMode}: RoyalChessGameProps) {
  const isAr = lang === 'ar';
  const exitToGames = useGameExit();

  const [state, setState] = useState<ChessState>(() => createInitialChessState());
  const [history, setHistory] = useState<ChessState[]>([]);
  const [selected, setSelected] = useState<SquareCoord | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{from: SquareCoord; to: SquareCoord} | null>(null);
  const [opponentMode, setOpponentMode] = useState<OpponentMode>(
    initialMode === 'private' || initialMode === 'live' || initialJoinRoom ? 'online' : 'ai'
  );
  const [difficulty, setDifficulty] = useState<AiDifficulty>('medium');
  const [theme, setTheme] = useState<BoardTheme>('walnut');
  const [flipped, setFlipped] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fs = useUnifiedFullscreen({
    targetRef: rootRef,
    isFullscreen,
    exitOnEscape: true,
    onChange: setIsFullscreen,
  });
  const [howToOpen, setHowToOpen] = useState(false);
  const [lobbyOpen, setLobbyOpen] = useState(Boolean(initialJoinRoom || initialMode === 'private' || initialMode === 'live'));
  const [lobbyTab, setLobbyTab] = useState<'private' | 'live'>(initialMode === 'live' ? 'live' : 'private');
  const [aiThinking, setAiThinking] = useState(false);
  const [slidingPiece, setSlidingPiece] = useState<SlidingPieceState | null>(null);
  const [aiMoveHighlight, setAiMoveHighlight] = useState<{from: SquareCoord; to: SquareCoord} | null>(null);

  useEffect(() => {
    if (initialMode === 'private') {
      setOpponentMode('online');
      setLobbyTab('private');
      setLobbyOpen(true);
    } else if (initialMode === 'live') {
      setOpponentMode('online');
      setLobbyTab('live');
      setLobbyOpen(true);
    } else if (initialMode === 'ai') {
      setOpponentMode('ai');
      setLobbyOpen(false);
    }
  }, [initialMode]);

  const stateRef = useRef<ChessState>(state);
  const mutedRef = useRef<boolean>(muted);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const applyAndSound = useCallback((prev: ChessState, move: ChessMove): ChessState => {
    const next = applyMove(prev, move);
    const nextStatus = getGameStatus(next);
    if (nextStatus.kind === 'checkmate') {
      playVictoryFanfare(mutedRef.current);
    } else if (nextStatus.kind === 'playing' && nextStatus.inCheck) {
      playChessCheck(mutedRef.current);
    } else if (next.lastMove?.captured) {
      playChessCapture(mutedRef.current);
    } else {
      playChessMove(mutedRef.current);
    }
    return next;
  }, []);

  const handleRemoteMove = useCallback(
    (env: StrategyMoveEnvelope<ChessMovePayload>) => {
      if (env.payload.kind === 'reset') {
        setState(createInitialChessState());
        setHistory([]);
        setSelected(null);
        setPendingPromotion(null);
        return;
      }
      if (env.payload.kind === 'move' && env.payload.move) {
        const move = env.payload.move;
        setState((prev) => applyAndSound(prev, move));
        setSelected(null);
        setPendingPromotion(null);
      }
    },
    [applyAndSound]
  );

  const mp = useStrategyMultiplayer<ChessMovePayload>({
    gameId: 'chess',
    isAr,
    onRemoteMove: handleRemoteMove,
    onRequestStateSync: () => stateRef.current,
    onReceiveStateSync: (snapshot) => {
      if (snapshot && typeof snapshot === 'object' && 'board' in (snapshot as ChessState)) {
        setState(snapshot as ChessState);
      }
    },
    onMatchStarted: (role) => {
      playMatchFound(mutedRef.current);
      setOpponentMode('online');
      setState(createInitialChessState());
      setHistory([]);
      setSelected(null);
      setFlipped(role === 2);
      setLobbyOpen(false);
    },
  });

  // Auto-open lobby and join if ?room=XXXX arrived in URL
  const joinedUrlRoomRef = useRef(false);
  useEffect(() => {
    if (initialJoinRoom && !joinedUrlRoomRef.current && mp.isSupabaseReady) {
      joinedUrlRoomRef.current = true;
      setOpponentMode('online');
      setLobbyOpen(true);
      mp.joinPrivateRoom(initialJoinRoom);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialJoinRoom, mp.isSupabaseReady]);

  const myColor: PieceColor | null =
    opponentMode === 'online'
      ? mp.playerRole === 2
        ? 'b'
        : 'w'
      : opponentMode === 'ai'
        ? 'w'
        : null;

  const status = useMemo(() => getGameStatus(state), [state]);
  useEffect(() => {
    if (status.kind !== 'playing') {
      trackGameOver('chess');
    }
  }, [status.kind]);
  const legalMoves = useMemo(() => getLegalMoves(state, state.turn), [state]);
  const selectedMoves = useMemo(
    () =>
      selected
        ? legalMoves.filter((m) => m.from.r === selected.r && m.from.c === selected.c)
        : [],
    [legalMoves, selected]
  );

  const checkedKing = useMemo(() => {
    if (status.kind === 'playing' && status.inCheck) {
      return findKing(state.board, state.turn);
    }
    if (status.kind === 'checkmate') {
      return findKing(state.board, status.winner === 'w' ? 'b' : 'w');
    }
    return null;
  }, [state.board, state.turn, status]);

  // AI turn effect: 450ms natural pause -> 400ms smooth animated piece slide with clack sound -> persistent warm amber highlights
  useEffect(() => {
    if (opponentMode !== 'ai') return;
    if (status.kind !== 'playing' || state.turn !== 'b') return;

    setAiThinking(true);
    // 1. Natural 450ms thinking pause
    const thinkTimer = window.setTimeout(() => {
      const move = chooseBestChessMove(stateRef.current, difficulty);
      setAiThinking(false);
      if (!move) return;

      const movingPiece = stateRef.current.board[move.from.r][move.from.c];
      if (!movingPiece) {
        setState((prev) => applyAndSound(prev, move));
        return;
      }

      // 2. Setup sliding piece at origin
      setSlidingPiece({
        piece: movingPiece,
        from: move.from,
        to: move.to,
        isSliding: false,
      });

      // Next tick: trigger the 400ms CSS slide animation to destination square
      const animFrame = window.requestAnimationFrame(() => {
        setSlidingPiece({
          piece: movingPiece,
          from: move.from,
          to: move.to,
          isSliding: true,
        });
      });

      // 3. After 400ms animated slide: apply move, play realistic wooden clack sound, and persist glowing amber highlights
      const slideTimer = window.setTimeout(() => {
        setState((prev) => {
          const next = applyAndSound(prev, move);
          if (getGameStatus(next).kind === 'checkmate' && next.turn === 'w') {
            playDefeatTone(mutedRef.current);
          }
          return next;
        });
        setSlidingPiece(null);
        // Persist clear, glowing warm amber/gold highlight on BOTH origin (from) and destination (to)
        setAiMoveHighlight({from: move.from, to: move.to});
      }, 400);

      return () => {
        window.cancelAnimationFrame(animFrame);
        window.clearTimeout(slideTimer);
      };
    }, 450);

    return () => {
      window.clearTimeout(thinkTimer);
      setAiThinking(false);
    };
  }, [applyAndSound, difficulty, opponentMode, state.turn, status.kind]);

  const executePlayerMove = (move: ChessMove) => {
    setHistory((h) => [...h, state]);
    const next = applyAndSound(state, move);
    setState(next);
    setSelected(null);
    setPendingPromotion(null);
    setAiMoveHighlight(null); // Cleared as player makes their move!
    if (opponentMode === 'online' && mp.status === 'connected') {
      mp.sendMove('move', {kind: 'move', move});
    }
  };

  const handleSquareClick = (r: number, c: number) => {
    if (status.kind !== 'playing' || pendingPromotion || slidingPiece) return;
    if (opponentMode === 'ai' && (state.turn !== 'w' || aiThinking)) return;
    if (opponentMode === 'online') {
      if (mp.status !== 'connected' || myColor !== state.turn) return;
    }

    const clickedPiece = state.board[r][c];
    if (selected) {
      const match = selectedMoves.find((m) => m.to.r === r && m.to.c === c);
      if (match) {
        const piece = state.board[selected.r][selected.c];
        if (piece?.type === 'p' && (r === 0 || r === 7)) {
          setPendingPromotion({from: selected, to: {r, c}});
          return;
        }
        executePlayerMove(match);
        return;
      }
    }

    if (clickedPiece && clickedPiece.color === state.turn) {
      setSelected({r, c});
    } else {
      setSelected(null);
    }
  };

  const handlePromote = (type: PieceType) => {
    if (!pendingPromotion) return;
    const baseMove = selectedMoves.find(
      (m) => m.to.r === pendingPromotion.to.r && m.to.c === pendingPromotion.to.c
    );
    if (!baseMove) {
      setPendingPromotion(null);
      return;
    }
    executePlayerMove({...baseMove, promotion: type});
  };

  const handleReset = () => {
    setState(createInitialChessState());
    setHistory([]);
    setSelected(null);
    setPendingPromotion(null);
    if (opponentMode === 'ai') {
      setFlipped(false);
    }
    if (opponentMode === 'online' && mp.status === 'connected') {
      mp.sendMove('reset', {kind: 'reset'});
    }
  };

  const handleUndo = () => {
    if (opponentMode === 'online' || history.length === 0) return;
    const steps = opponentMode === 'ai' && history.length >= 2 && state.turn === 'w' ? 2 : 1;
    const targetIdx = Math.max(0, history.length - steps);
    setState(history[targetIdx]);
    setHistory((h) => h.slice(0, targetIdx));
    setSelected(null);
    setPendingPromotion(null);
  };

  const whiteScore = getMaterialScore(state.capturedByWhite);
  const blackScore = getMaterialScore(state.capturedByBlack);
  const materialDiff = whiteScore - blackScore;
  const activeTheme = THEME_STYLES[theme];

  const isMyTurn =
    status.kind === 'playing' &&
    (opponentMode === 'local' ||
      (opponentMode === 'ai' && state.turn === 'w') ||
      (opponentMode === 'online' && mp.status === 'connected' && myColor === state.turn));

  const turnLabel =
    status.kind === 'checkmate'
      ? isAr
        ? status.winner === 'w'
          ? 'كش ملك! فاز الأبيض'
          : 'كش ملك! فاز الأسود'
        : status.winner === 'w'
          ? 'Checkmate! White Wins'
          : 'Checkmate! Black Wins'
      : status.kind === 'stalemate'
        ? isAr
          ? 'تعادل (حصار ملك)'
          : 'Draw — Stalemate'
        : status.kind === 'draw_repetition'
          ? isAr
            ? 'تعادل (تكرار الوضعية ثلاث مرات)'
            : 'Draw — Threefold Repetition'
          : status.kind === 'draw_50' || status.kind === 'draw_insufficient'
            ? isAr
              ? 'تعادل'
              : 'Draw'
          : status.inCheck
            ? opponentMode === 'ai'
              ? state.turn === 'w'
                ? isAr
                  ? 'كش! دورك الآن - احمِ الملك الأبيض'
                  : 'Check! Your Turn - Protect the White King'
                : isAr
                  ? 'كش! دور الذكاء الاصطناعي...'
                  : 'Check! AI to Move...'
              : opponentMode === 'online' && mp.status === 'connected'
                ? myColor === state.turn
                  ? isAr
                    ? `كش! دورك الآن - احمِ الملك ${myColor === 'w' ? 'الأبيض' : 'الأسود'}`
                    : `Check! Your Turn - Protect the ${myColor === 'w' ? 'White' : 'Black'} King`
                  : isAr
                    ? `كش! بانتظار حركة الخصم (${mp.opponentName})`
                    : `Check! Waiting for ${mp.opponentName}`
                : isAr
                  ? state.turn === 'w'
                    ? 'كش! دور الأبيض - حرّك القطع البيضاء'
                    : 'كش! دور الأسود - حرّك القطع السوداء'
                  : state.turn === 'w'
                    ? 'Check! White to Move'
                    : 'Check! Black to Move'
            : aiThinking || (opponentMode === 'ai' && state.turn === 'b')
              ? isAr
                ? 'دور الذكاء الاصطناعي - جاري التفكير...'
                : 'AI Opponent Turn - Thinking...'
              : opponentMode === 'online'
                ? mp.status !== 'connected'
                  ? isAr
                    ? 'الوضع أونلاين - اختر خصماً أو أنشئ غرفة'
                    : 'Online Mode - Join or Create a Room'
                  : myColor === state.turn
                    ? isAr
                      ? `دورك الآن - حرّك القطع ${myColor === 'w' ? 'البيضاء' : 'السوداء'}`
                      : `Your Turn - Move ${myColor === 'w' ? 'White' : 'Black'} Pieces`
                    : isAr
                      ? `بانتظار حركة الخصم (${mp.opponentName})...`
                      : `Waiting for ${mp.opponentName}...`
                : opponentMode === 'ai'
                  ? isAr
                    ? 'دورك الآن - حرّك القطع البيضاء'
                    : 'Your Turn - Move White Pieces'
                  : isAr
                    ? state.turn === 'w'
                      ? 'دور اللاعب الأول - حرّك القطع البيضاء'
                      : 'دور اللاعب الثاني - حرّك القطع السوداء'
                    : state.turn === 'w'
                      ? 'Player 1 Turn - Move White Pieces'
                      : 'Player 2 Turn - Move Black Pieces';

  const turnHint =
    status.kind !== 'playing' || !isMyTurn
      ? null
      : selected
        ? selectedMoves.length === 0
          ? isAr
            ? 'لا توجد حركات متاحة لهذه القطعة حالياً — اختر قطعة أخرى'
            : 'No legal moves for this piece yet — pick another piece'
          : isAr
            ? `اضغط على أحد المربعات المضيئة للتحريك (${selectedMoves.length} خيار)`
            : `Tap a highlighted square to move (${selectedMoves.length} options)`
        : state.notationLog.length === 0 && opponentMode === 'ai'
          ? isAr
            ? 'قطعك البيضاء بالأسفل — اضغط على أي قطعة لرؤية الحركات المتاحة'
            : 'Your White pieces are at the bottom — tap any piece to see valid moves'
          : null;

  const bannerStyle =
    status.kind === 'checkmate'
      ? 'border-amber-400/65 bg-amber-500/20 text-amber-100'
      : status.kind === 'stalemate' ||
          status.kind === 'draw_50' ||
          status.kind === 'draw_insufficient' ||
          status.kind === 'draw_repetition'
        ? 'border-slate-500/50 bg-slate-800/70 text-slate-200'
        : status.inCheck
          ? 'border-rose-500/70 bg-rose-500/20 text-rose-100'
          : isMyTurn
            ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-100'
            : 'border-sky-400/35 bg-sky-500/10 text-sky-200';

  const ranks = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const files = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const fileLabels = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  const boardUi = (
    <div
      ref={rootRef}
      data-juzoor-fs-root="true"
      data-juzoor-fs-mode={fs.mode}
      className={`flex h-full flex-col gap-4 ${
        isFullscreen ? 'juzoor-fs-active juzoor-fs-safe-all overflow-y-auto bg-[#050A19] p-3 sm:p-5' : ''
      }`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-700/45 bg-[#0B142C]/90 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          {isFullscreen && (
            <button
              type="button"
              onClick={() => {
                setIsFullscreen(false);
                exitToGames?.();
              }}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
            >
              <X className="h-3.5 w-3.5" />
              <span>{isAr ? 'خروج' : 'Exit'}</span>
            </button>
          )}
          <Crown className="h-5 w-5 text-amber-300" />
          <span className="text-sm font-bold text-slate-50">
            {isAr ? 'الشطرنج الملكي' : 'Royal Staunton Chess'}
          </span>
          <span className="hidden text-xs text-amber-300 sm:inline">· {turnLabel}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <CopyInviteLinkButton lang={lang} gameId="chess" roomCode={mp.roomCode} compact />
          <button
            type="button"
            onClick={() => setHowToOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-sky-400/35 bg-sky-500/10 px-2.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{isAr ? 'تعلّم اللعبة' : 'How to Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => setLobbyOpen(true)}
            className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold ${
              mp.status === 'connected'
                ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-200'
                : 'border-amber-400/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>
              {mp.status === 'connected'
                ? isAr
                  ? `أونلاين (${mp.roomCode})`
                  : `Online (${mp.roomCode})`
                : isAr
                  ? 'العب أونلاين'
                  : 'Play Online'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={isAr ? 'كتم الصوت' : 'Toggle Sound'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/60 bg-slate-900 text-slate-200 hover:bg-slate-800"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-300" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-300" />}
          </button>
          <UnifiedFullscreenButton
            lang={lang}
            isFullscreen={isFullscreen}
            mode={fs.mode}
            supportsNative={fs.supportsNative}
            onClick={() => void fs.toggle()}
            variant="subtle"
            compact
            className="h-8 w-8 rounded-lg"
          />
        </div>
      </div>

      {/* Mode & Theme Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            {id: 'ai', icon: Bot, label: isAr ? 'ضد الذكاء' : 'Smart AI'},
            {id: 'local', icon: Users, label: isAr ? 'لاعبان (نفس الجهاز)' : '2P Local'},
          ] as const).map((m) => {
            const Icon = m.icon;
            const active = opponentMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  if (mp.status === 'connected') mp.leaveRoom();
                  setOpponentMode(m.id);
                  if (m.id === 'ai') {
                    setFlipped(false);
                  }
                }}
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 font-semibold transition ${
                  active
                    ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700/50 bg-[#0B142C] text-slate-400 hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}

          {opponentMode === 'ai' && (
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as AiDifficulty)}
              aria-label={isAr ? 'مستوى الصعوبة' : 'AI Difficulty'}
              className="h-8 rounded-lg border border-slate-700/60 bg-[#0B142C] px-2.5 text-xs font-semibold text-slate-200 focus:border-amber-400 focus:outline-none"
            >
              <option value="easy">{isAr ? 'سهل' : 'Easy'}</option>
              <option value="medium">{isAr ? 'متوسط' : 'Club'}</option>
              <option value="hard">{isAr ? 'محترف' : 'Master'}</option>
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['walnut', 'marble', 'emerald'] as BoardTheme[]).map((tKey) => (
            <button
              key={tKey}
              type="button"
              onClick={() => setTheme(tKey)}
              className={`h-8 rounded-lg border px-2.5 font-medium transition ${
                theme === tKey
                  ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                  : 'border-slate-700/50 bg-[#0B142C] text-slate-400 hover:text-slate-200'
              }`}
            >
              {isAr ? THEME_STYLES[tKey].labelAr : THEME_STYLES[tKey].labelEn}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="h-8 rounded-lg border border-slate-700/50 bg-[#0B142C] px-2.5 font-medium text-slate-300 hover:text-white"
          >
            {isAr ? 'قلب الرقعة' : 'Flip'}
          </button>
          {opponentMode !== 'online' && (
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleUndo}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700/50 bg-[#0B142C] px-2.5 font-medium text-slate-300 hover:text-white disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>{isAr ? 'تراجع' : 'Undo'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700/50 bg-[#0B142C] px-2.5 font-medium text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isAr ? 'جديد' : 'New'}</span>
          </button>
        </div>
      </div>

      {/* Main Board + Side Tray */}
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,560px)_1fr]">
        {/* Chessboard Column */}
        <div className="mx-auto flex w-full max-w-[560px] flex-col gap-2.5">
          {/* Clear Turn Indicator Banner above the board */}
          <div
            role="status"
            aria-live="polite"
            className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 shadow-lg transition-colors ${bannerStyle}`}
          >
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className={`h-5 w-5 shrink-0 rounded-full border-2 shadow-inner ${
                  state.turn === 'w'
                    ? 'border-amber-600/70 bg-gradient-to-br from-[#FFFDF7] via-[#F4E7CF] to-[#D7BFA0]'
                    : 'border-amber-300/80 bg-gradient-to-br from-slate-700 via-slate-900 to-black'
                }`}
              />
              <div className="flex flex-col">
                <span className="text-xs font-extrabold tracking-tight sm:text-sm">
                  {turnLabel}
                </span>
                {turnHint && (
                  <span className="text-[11px] font-medium opacity-85">
                    {turnHint}
                  </span>
                )}
              </div>
            </div>
            {isMyTurn && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200 ring-1 ring-emerald-300/40">
                <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.95)]" />
                <span>{isAr ? 'دورك' : 'Your Turn'}</span>
              </span>
            )}
          </div>

          <div className="relative w-full" dir="ltr">
            <div className={`rounded-2xl border-[6px] p-2 shadow-2xl ${activeTheme.frame}`}>
              <div className="relative grid aspect-square w-full grid-cols-8 overflow-hidden rounded-lg">
                {ranks.map((r) =>
                  files.map((c) => {
                    const piece = state.board[r][c];
                    const isLight = (r + c) % 2 === 0;
                    const isSelected = selected?.r === r && selected?.c === c;
                    const isLastFrom =
                      state.lastMove?.from.r === r && state.lastMove?.from.c === c;
                    const isLastTo = state.lastMove?.to.r === r && state.lastMove?.to.c === c;
                    const isAiOrigin = aiMoveHighlight && aiMoveHighlight.from.r === r && aiMoveHighlight.from.c === c;
                    const isAiDestination = aiMoveHighlight && aiMoveHighlight.to.r === r && aiMoveHighlight.to.c === c;
                    const isSlidingOrigin = slidingPiece && slidingPiece.from.r === r && slidingPiece.from.c === c;
                    const targetMove = selectedMoves.find((m) => m.to.r === r && m.to.c === c);
                    const isCheckedSq = checkedKing?.r === r && checkedKing?.c === c;
                    const canPickPiece = isMyTurn && !!piece && piece.color === state.turn && !slidingPiece && !aiThinking;

                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onClick={() => handleSquareClick(r, c)}
                        className={`relative flex aspect-square items-center justify-center p-[6%] transition-colors focus-visible:z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                          targetMove || canPickPiece ? 'cursor-pointer' : 'cursor-default'
                        }`}
                        style={{
                          backgroundColor: isLight ? activeTheme.light : activeTheme.dark,
                        }}
                      >
                        {(isLastFrom || isLastTo) && !isAiOrigin && !isAiDestination && (
                          <span className="pointer-events-none absolute inset-0 bg-amber-400/25" />
                        )}
                        {(isAiOrigin || isAiDestination) && (
                          <span className="pointer-events-none absolute inset-0 z-10 bg-amber-400/40 ring-2 ring-inset ring-amber-300 shadow-[inset_0_0_14px_rgba(251,191,36,0.65)]" />
                        )}
                        {targetMove && !piece && (
                          <span className="pointer-events-none absolute inset-0 bg-emerald-400/25 transition-opacity hover:bg-emerald-400/40" />
                        )}
                        {targetMove && piece && (
                          <span className="pointer-events-none absolute inset-0 bg-rose-500/28" />
                        )}
                        {isSelected && (
                          <span className="pointer-events-none absolute inset-0 bg-sky-400/50 ring-[3px] ring-inset ring-sky-200" />
                        )}
                        {isCheckedSq && (
                          <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,rgba(244,63,94,0.85)_0%,rgba(244,63,94,0.25)_75%)]" />
                        )}

                        {targetMove && !piece && (
                          <span className="pointer-events-none relative z-10 h-[34%] w-[34%] rounded-full bg-emerald-300 ring-2 ring-white shadow-[0_0_0_2px_rgba(6,78,59,0.75),0_0_12px_rgba(52,211,153,0.95)]" />
                        )}
                        {targetMove && piece && (
                          <span className="pointer-events-none absolute inset-[5%] z-20 rounded-full ring-[4px] ring-rose-500 shadow-[0_0_14px_rgba(244,63,94,0.9)]" />
                        )}

                        {piece && !isSlidingOrigin && (
                          <StauntonPiece
                            color={piece.color}
                            type={piece.type}
                            className={`relative z-10 h-full w-full transition-transform duration-150 ${
                              isSelected ? 'scale-110' : canPickPiece ? 'hover:scale-105' : ''
                            }`}
                          />
                        )}

                      {c === files[0] && (
                        <span
                          className="pointer-events-none absolute start-1 top-0.5 text-[9px] font-bold opacity-65"
                          style={{color: isLight ? '#5C4326' : '#F8FAFC'}}
                        >
                          {8 - r}
                        </span>
                      )}
                      {r === ranks[7] && (
                        <span
                          className="pointer-events-none absolute bottom-0.5 end-1 text-[9px] font-bold opacity-65"
                          style={{color: isLight ? '#5C4326' : '#F8FAFC'}}
                        >
                          {fileLabels[c]}
                        </span>
                      )}
                    </button>
                  );
                })
              )}

              {/* Smooth 400ms Animated Sliding Piece */}
              {slidingPiece && (
                <div
                  className="pointer-events-none absolute z-30 transition-transform duration-[400ms] ease-out"
                  style={{
                    width: '12.5%',
                    height: '12.5%',
                    left: `${(flipped ? 7 - slidingPiece.from.c : slidingPiece.from.c) * 12.5}%`,
                    top: `${(flipped ? 7 - slidingPiece.from.r : slidingPiece.from.r) * 12.5}%`,
                    transform: slidingPiece.isSliding
                      ? `translate(${
                          ((flipped ? 7 - slidingPiece.to.c : slidingPiece.to.c) -
                            (flipped ? 7 - slidingPiece.from.c : slidingPiece.from.c)) *
                          100
                        }%, ${
                          ((flipped ? 7 - slidingPiece.to.r : slidingPiece.to.r) -
                            (flipped ? 7 - slidingPiece.from.r : slidingPiece.from.r)) *
                          100
                        }%)`
                      : 'translate(0, 0)',
                  }}
                >
                  <div className="h-full w-full p-[6%] drop-shadow-[0_10px_20px_rgba(0,0,0,0.7)]">
                    <StauntonPiece
                      color={slidingPiece.piece.color}
                      type={slidingPiece.piece.type}
                      className="h-full w-full scale-105"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Promotion Modal */}
          {pendingPromotion && (
            <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-slate-950/80 backdrop-blur-sm">
              <div className="space-y-3 rounded-2xl border border-amber-400/50 bg-[#0B142C] p-5 text-center shadow-2xl">
                <p className="text-sm font-bold text-amber-200">
                  {isAr ? 'اختر قطعة الترقية' : 'Choose Promotion Piece'}
                </p>
                <div className="flex items-center gap-2">
                  {(['q', 'r', 'b', 'n'] as PieceType[]).map((pt) => (
                    <button
                      key={pt}
                      type="button"
                      onClick={() => handlePromote(pt)}
                      className="flex h-16 w-16 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/90 p-2 transition hover:border-amber-400 hover:bg-slate-800"
                    >
                      <StauntonPiece color={state.turn} type={pt} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          </div>
        </div>

        {/* Side Info Panel: Captured Pieces & Move Log */}
        <div className="space-y-4 rounded-2xl border border-slate-700/45 bg-[#0B142C]/80 p-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-300">
              {isAr ? 'حالة المباراة' : 'Match Status'}
            </p>
            <p className="text-sm font-bold text-amber-300">{turnLabel}</p>
            {opponentMode === 'online' && mp.status === 'connected' && (
              <p className="text-xs text-emerald-300">
                {isAr
                  ? `أنت تلعب بـ ${myColor === 'w' ? 'الأبيض' : 'الأسود'} ضد ${mp.opponentName}`
                  : `Playing ${myColor === 'w' ? 'White' : 'Black'} vs ${mp.opponentName}`}
              </p>
            )}
          </div>

          <div className="space-y-2 border-t border-slate-800 pt-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{isAr ? 'أسرى الأبيض' : 'Captured by White'}</span>
              {materialDiff > 0 && (
                <span className="font-mono font-bold text-emerald-300">+{materialDiff}</span>
              )}
            </div>
            <div className="flex min-h-[28px] flex-wrap gap-0.5">
              {state.capturedByWhite.map((p, i) => (
                <div key={i} className="h-6 w-6">
                  <StauntonPiece color={p.color} type={p.type} />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
              <span>{isAr ? 'أسرى الأسود' : 'Captured by Black'}</span>
              {materialDiff < 0 && (
                <span className="font-mono font-bold text-emerald-300">+{Math.abs(materialDiff)}</span>
              )}
            </div>
            <div className="flex min-h-[28px] flex-wrap gap-0.5">
              {state.capturedByBlack.map((p, i) => (
                <div key={i} className="h-6 w-6">
                  <StauntonPiece color={p.color} type={p.type} />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-800 pt-3">
            <p className="text-xs font-bold text-slate-300">
              {isAr ? 'سجل النقلات' : 'Move History'}
            </p>
            <div
              dir="ltr"
              className="grid max-h-48 grid-cols-2 gap-x-3 gap-y-1 overflow-y-auto rounded-xl bg-[#070D1F] p-3 font-mono text-xs text-slate-300 tabular-nums"
            >
              {state.notationLog.length === 0 ? (
                <span className="col-span-2 text-center text-slate-500">
                  {isAr ? 'ابدأ أول نقلة' : 'No moves yet'}
                </span>
              ) : (
                state.notationLog.map((n, i) => (
                  <span key={i}>
                    {i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : ''}
                    {n}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <HowToPlayModal
        open={howToOpen}
        gameId="chess"
        lang={lang}
        onClose={() => setHowToOpen(false)}
      />

      <MultiplayerLobbyModal
        open={lobbyOpen}
        lang={lang}
        gameId="chess"
        gameTitle={isAr ? 'الشطرنج الملكي الاحترافي' : 'Royal Staunton Chess'}
        isSupabaseReady={mp.isSupabaseReady}
        playerName={mp.playerName}
        onChangePlayerName={mp.setPlayerName}
        status={mp.status}
        roomCode={mp.roomCode}
        opponentName={mp.opponentName}
        lobbyPlayers={mp.lobbyPlayers}
        searchSecondsLeft={mp.searchSecondsLeft}
        errorMessage={mp.errorMessage}
        onOpenLobby={mp.openLobby}
        onCloseLobby={mp.closeLobby}
        onCreateRoom={mp.createPrivateRoom}
        onJoinRoom={mp.joinPrivateRoom}
        onChallengePlayer={mp.challengeLobbyPlayer}
        onStartQuickMatch={mp.startQuickMatch}
        onPlayAiInstead={() => {
          setOpponentMode('ai');
          setFlipped(false);
        }}
        onLeaveRoom={() => {
          mp.leaveRoom();
          setOpponentMode('ai');
          setFlipped(false);
        }}
        onClose={() => setLobbyOpen(false)}
      />
    </div>
  );

  return boardUi;
}
