import {useEffect, useState} from 'react';
import {
  Check,
  Copy,
  Link2,
  Loader2,
  MessageCircle,
  Swords,
  UserPlus,
  Users,
  WifiOff,
  X,
  Bot,
} from 'lucide-react';
import type {Language} from '../../types';
import {buildInviteUrl} from './strategyTypes';
import type {LobbyPlayer, OnlineStatus, StrategyGameId} from './strategyTypes';

interface MultiplayerLobbyModalProps {
  open: boolean;
  lang: Language;
  gameId: StrategyGameId;
  gameTitle: string;
  isSupabaseReady: boolean;
  playerName: string;
  onChangePlayerName: (name: string) => void;
  status: OnlineStatus;
  roomCode: string | null;
  opponentName: string;
  lobbyPlayers: LobbyPlayer[];
  searchSecondsLeft: number;
  errorMessage: string | null;
  initialTab?: 'private' | 'live';
  onOpenLobby: () => void;
  onCloseLobby: () => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => boolean;
  onChallengePlayer: (player: LobbyPlayer) => void;
  onStartQuickMatch: () => void;
  onPlayAiInstead: () => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export function MultiplayerLobbyModal({
  open,
  lang,
  gameId,
  gameTitle,
  isSupabaseReady,
  playerName,
  onChangePlayerName,
  status,
  roomCode,
  opponentName,
  lobbyPlayers,
  searchSecondsLeft,
  errorMessage,
  initialTab = 'private',
  onOpenLobby,
  onCloseLobby,
  onCreateRoom,
  onJoinRoom,
  onChallengePlayer,
  onStartQuickMatch,
  onPlayAiInstead,
  onLeaveRoom,
  onClose,
}: MultiplayerLobbyModalProps) {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<'private' | 'live'>(initialTab);
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open || !isSupabaseReady) return;
    onOpenLobby();
    return () => {
      if (status !== 'searching_quick' && status !== 'connected') {
        onCloseLobby();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isSupabaseReady]);

  if (!open) return null;

  const inviteUrl = roomCode ? buildInviteUrl(gameId, roomCode) : '';
  const whatsappText = isAr
    ? `تحدّيني الآن في لعبة "${gameTitle}" على JuzoorPlay!\nرمز الغرفة: ${roomCode}\n${inviteUrl}`
    : `Challenge me in "${gameTitle}" on JuzoorPlay!\nRoom Code: ${roomCode}\n${inviteUrl}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const handleCopy = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'اللعب أونلاين مع الآخرين' : 'Online Multiplayer'}
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-amber-400/35 bg-[#0B142C] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold text-slate-50">
              {isAr ? 'تحدّي أونلاين متعدد الأجهزة' : 'Cross-Device Multiplayer'}
            </h3>
            <p className="truncate text-xs text-slate-400">{gameTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Player display name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              {isAr ? 'اسمك الظاهر للمنافس' : 'Your Display Name'}
            </label>
            <input
              type="text"
              maxLength={20}
              value={playerName}
              onChange={(e) => onChangePlayerName(e.target.value)}
              placeholder={isAr ? 'اكتب اسمك…' : 'Enter your name…'}
              className="h-10 w-full rounded-xl border border-slate-700/60 bg-[#070D1F] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {!isSupabaseReady && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-200">
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div className="space-y-1">
                <p className="font-bold">
                  {isAr
                    ? 'اتصال Supabase Realtime غير مهيّأ في هذه البيئة'
                    : 'Supabase Realtime is not configured yet'}
                </p>
                <p className="leading-relaxed text-amber-100/80">
                  {isAr
                    ? 'يمكنك اللعب الآن فوراً ضد الذكاء الاصطناعي المتقدم أو مع صديق على نفس الجهاز.'
                    : 'You can play immediately against the Smart AI or local 2-player mode on the same device.'}
                </p>
              </div>
            </div>
          )}

          {/* Dual-Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#070D1F] p-1">
            <button
              type="button"
              onClick={() => setTab('private')}
              className={`flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-xs font-semibold transition ${
                tab === 'private'
                  ? 'bg-[#152242] text-amber-200'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Link2 className="h-3.5 w-3.5 shrink-0" />
              <span>{isAr ? 'دعوة صديق خاص' : 'Private Invite'}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('live')}
              className={`flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-xs font-semibold transition ${
                tab === 'live'
                  ? 'bg-[#152242] text-emerald-200'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Swords className="h-3.5 w-3.5 shrink-0" />
              <span>{isAr ? 'اللاعبون المتواجدون' : 'Live Lobby'}</span>
            </button>
          </div>

          {errorMessage && (
            <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {errorMessage}
            </p>
          )}

          {status === 'connected' && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/45 bg-emerald-500/10 p-4 text-center">
              <p className="text-sm font-bold text-emerald-200">
                {isAr
                  ? `تم الاتصال بالمنافس: ${opponentName}`
                  : `Connected to opponent: ${opponentName}`}
              </p>
              <p className="text-xs text-emerald-100/80">
                {isAr ? `رمز الغرفة: ${roomCode}` : `Room Code: ${roomCode}`}
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 rounded-lg bg-emerald-500 px-4 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  {isAr ? 'ابدأ اللعب الآن' : 'Return to Board'}
                </button>
                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="h-9 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  {isAr ? 'مغادرة الغرفة' : 'Leave Room'}
                </button>
              </div>
            </div>
          )}

          {status !== 'connected' && tab === 'private' && (
            <div className="space-y-4">
              {roomCode ? (
                <div className="space-y-3 rounded-2xl border border-amber-400/35 bg-[#070D1F] p-4 text-center">
                  <p className="text-xs text-slate-400">
                    {isAr
                      ? 'شارك هذا الرمز أو الرابط مع صديقك من أي هاتف أو حاسوب'
                      : 'Share this code or link with a friend on any phone or PC'}
                  </p>
                  <div className="font-mono text-3xl font-black tracking-[0.25em] text-amber-300 tabular-nums">
                    {roomCode}
                  </div>
                  <div className="flex items-center justify-center gap-2 text-xs text-sky-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>
                      {isAr ? 'بانتظار انضمام صديقك...' : 'Waiting for your friend to join...'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-100 hover:border-amber-400/60"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copied
                          ? isAr
                            ? 'تم النسخ!'
                            : 'Copied!'
                          : isAr
                            ? 'نسخ رابط الدعوة'
                            : 'Copy Invite Link'}
                      </span>
                    </button>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>{isAr ? 'إرسال واتساب' : 'WhatsApp'}</span>
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={onLeaveRoom}
                    className="text-xs font-medium text-slate-400 hover:text-rose-300"
                  >
                    {isAr ? 'إلغاء الغرفة' : 'Cancel Room'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!isSupabaseReady}
                  onClick={onCreateRoom}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{isAr ? 'إنشاء غرفة برمز 4 أرقام' : 'Create 4-Digit Private Room'}</span>
                </button>
              )}

              {/* Join existing room */}
              <div className="space-y-2 border-t border-slate-800 pt-4">
                <label className="block text-xs font-semibold text-slate-300">
                  {isAr ? 'لديك رمز دعوة من صديق؟' : 'Have a friend’s room code?'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    dir="ltr"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="1234"
                    className="h-10 flex-1 rounded-xl border border-slate-700/60 bg-[#070D1F] px-3 text-center font-mono text-base font-bold tracking-[0.25em] text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!isSupabaseReady || joinCode.length !== 4}
                    onClick={() => onJoinRoom(joinCode)}
                    className="h-10 whitespace-nowrap rounded-xl border border-sky-400/50 bg-sky-500/15 px-5 text-xs font-bold text-sky-200 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isAr ? 'انضمام' : 'Join'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {status !== 'connected' && tab === 'live' && (
            <div className="space-y-4">
              {status === 'searching_quick' ? (
                <div className="space-y-3 rounded-2xl border border-sky-400/35 bg-[#070D1F] p-5 text-center">
                  <Loader2 className="mx-auto h-7 w-7 animate-spin text-sky-300" />
                  <p className="text-sm font-bold text-slate-100">
                    {isAr
                      ? 'جارٍ البحث عن منافس متواجد أونلاين...'
                      : 'Searching for an online challenger...'}
                  </p>
                  <p className="font-mono text-xs tabular-nums text-amber-300">
                    {searchSecondsLeft > 0
                      ? isAr
                        ? `الوقت المتبقي للمطابقة السريعة: ${searchSecondsLeft} ثانية`
                        : `Quick match countdown: ${searchSecondsLeft}s`
                      : isAr
                        ? 'لا يوجد منافس بشري متاح الآن.'
                        : 'No human challenger joined yet.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onLeaveRoom();
                        onPlayAiInstead();
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-400 px-4 text-xs font-bold text-slate-950 hover:bg-amber-300"
                    >
                      <Bot className="h-3.5 w-3.5" />
                      <span>{isAr ? 'العب ضد الذكاء الاصطناعي فوراً' : 'Play Smart AI Now'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onLeaveRoom}
                      className="h-9 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300 hover:text-white"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!isSupabaseReady}
                  onClick={onStartQuickMatch}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Swords className="h-4 w-4" />
                  <span>{isAr ? 'ابحث عن منافس عشوائي' : 'Quick Match'}</span>
                </button>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
                    <Users className="h-3.5 w-3.5" />
                    <span>{isAr ? 'اللاعبون المتواجدون حالياً' : 'Active Online Challengers'}</span>
                  </span>
                  <span className="font-mono tabular-nums">{lobbyPlayers.length}</span>
                </div>

                {lobbyPlayers.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 bg-[#070D1F]/70 p-4 text-center text-xs text-slate-400">
                    {isAr
                      ? 'لا يوجد لاعبون آخرون في الصالة الآن. ادعُ صديقاً عبر رمز الغرفة أو العب ضد الذكاء الاصطناعي!'
                      : 'No other challengers online right now. Share a private room code or challenge the Smart AI!'}
                  </div>
                ) : (
                  <div className="max-h-44 space-y-2 overflow-y-auto">
                    {lobbyPlayers.map((p) => (
                      <div
                        key={p.clientId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#070D1F] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-100">{p.name}</p>
                          <p className="text-[11px] text-emerald-300">
                            {p.status === 'searching'
                              ? isAr
                                ? 'متواجد أونلاين — يبحث عن خصم'
                                : 'Online — looking for match'
                              : p.status === 'playing'
                                ? isAr
                                  ? 'في مباراة الآن'
                                  : 'Currently in a match'
                                : isAr
                                  ? 'متواجد أونلاين — بانتظار خصم'
                                  : 'Online — waiting for opponent'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={p.status === 'playing'}
                          onClick={() => onChallengePlayer(p)}
                          className="h-8 shrink-0 rounded-lg border border-amber-400/45 bg-amber-500/15 px-3 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-40"
                        >
                          {isAr ? 'تحدّي' : 'Challenge'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Easy fallback footer */}
          <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
            <button
              type="button"
              onClick={() => {
                onPlayAiInstead();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-sky-300 hover:text-sky-200"
            >
              <Bot className="h-3.5 w-3.5" />
              <span>{isAr ? 'العب ضد الذكاء الاصطناعي' : 'Play Against Smart AI'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="font-medium text-slate-400 hover:text-slate-200"
            >
              {isAr ? 'إغلاق' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
