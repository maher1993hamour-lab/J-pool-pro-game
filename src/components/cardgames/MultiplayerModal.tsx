import React, {useEffect, useState} from 'react';
import {Check, Copy, Crown, Lock, Play, Users, Wifi, WifiOff, X} from 'lucide-react';
import {CARD_GAME_BY_ID, TARNEEB_VARIANT_BY_ID} from './catalog';
import type {MultiplayerCardGameId} from './engines/registry';
import type {BotDifficulty, TarneebVariant} from './types';
import type {CardRoomStatus, CardRoomSummary} from './useCardRoom';

interface MultiplayerModalProps {
  open: boolean;
  onClose: () => void;
  isAr: boolean;
  gameId: MultiplayerCardGameId;
  tarneebVariant: TarneebVariant;
  difficulty: BotDifficulty;
  initialJoinCode?: string | null;
  playerName: string;
  onChangePlayerName: (name: string) => void;
  backendReady: boolean | null;
  status: CardRoomStatus;
  room: CardRoomSummary | null;
  yourSeat: number;
  error: string | null;
  onCreateRoom: (opts: {
    gameId: MultiplayerCardGameId;
    tarneebVariant?: TarneebVariant;
    difficulty?: BotDifficulty;
    fillWithBots?: boolean;
    passcode?: string;
  }) => Promise<string | null>;
  onJoinRoom: (code: string, passcode?: string) => Promise<boolean>;
  onStartMatch: () => Promise<boolean>;
  onLeaveRoom: () => Promise<void>;
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  open,
  onClose,
  isAr,
  gameId,
  tarneebVariant,
  difficulty,
  initialJoinCode,
  playerName,
  onChangePlayerName,
  backendReady,
  status,
  room,
  yourSeat,
  error,
  onCreateRoom,
  onJoinRoom,
  onStartMatch,
  onLeaveRoom,
}) => {
  const [tab, setTab] = useState<'create' | 'join'>(initialJoinCode ? 'join' : 'create');
  const [joinCode, setJoinCode] = useState(initialJoinCode ?? '');
  const [passcode, setPasscode] = useState('');
  const [fillWithBots, setFillWithBots] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialJoinCode) {
      setJoinCode(initialJoinCode);
      setTab('join');
    }
  }, [initialJoinCode]);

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
  const isHost = Boolean(room?.seats[yourSeat]?.isHost);

  const handleCopyInvite = async () => {
    if (!room) return;
    const url = `${window.location.origin}${window.location.pathname}?portal=cards&game=${
      room.gameId === 'tarneeb' ? `tarneeb_${room.tarneebVariant}` : room.gameId
    }&room=${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#0b1727] border border-emerald-400/25 text-slate-100 shadow-2xl p-5 sm:p-6"
        dir={isAr ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">
                {isAr ? 'اللعب الجماعي عبر الإنترنت' : 'Online Multiplayer Room'}
              </h2>
              <p className="text-xs text-slate-400">
                {isAr ? game.titleAr : game.titleEn}
                {gameId === 'tarneeb' &&
                  ` · ${isAr ? TARNEEB_VARIANT_BY_ID[tarneebVariant].nameAr : TARNEEB_VARIANT_BY_ID[tarneebVariant].nameEn}`}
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

        {backendReady === false && (
          <div className="mt-4 rounded-xl bg-amber-500/12 border border-amber-400/30 p-3 text-xs text-amber-200 leading-relaxed">
            {isAr
              ? 'ملاحظة: خادم الغرف الحية غير نشط على الاستضافة الثابتة، ويمكنك اللعب فوراً ضد خصوم الذكاء الاصطناعي المحليين.'
              : 'Note: Live room server is inactive on static hosting — instant Smart AI play remains 100% available.'}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl bg-rose-500/15 border border-rose-400/35 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        {/* Active Lobby */}
        {room ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl bg-emerald-950/60 border border-emerald-400/35 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-emerald-300 font-bold">
                  {isAr ? 'رمز الغرفة الخاصة' : 'Private Room Code'}
                </div>
                <div className="text-2xl sm:text-3xl font-black tracking-widest text-white font-mono mt-0.5" dir="ltr">
                  {room.code}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied
                  ? isAr
                    ? 'تم النسخ'
                    : 'Copied'
                  : isAr
                    ? 'نسخ رابط الدعوة'
                    : 'Copy Invite'}
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-300">
                {isAr ? `اللاعبون المنضمون (${room.seats.length})` : `Joined Players (${room.seats.length})`}
              </div>
              {room.seats.map((s) => (
                <div
                  key={s.seat}
                  className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2">
                    {s.isHost ? (
                      <Crown className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Users className="w-4 h-4 text-slate-400" />
                    )}
                    <span className="font-bold text-white">{s.name}</span>
                    {s.seat === yourSeat && (
                      <span className="text-xs text-emerald-300">({isAr ? 'أنت' : 'You'})</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs">
                    {s.connected ? (
                      <span className="flex items-center gap-1 text-emerald-300">
                        <Wifi className="w-3.5 h-3.5" />
                        {isAr ? 'متصل' : 'Online'}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-amber-300">
                        <WifiOff className="w-3.5 h-3.5" />
                        {isAr ? 'إعادة اتصال...' : 'Reconnecting'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {room.fillWithBots && room.seats.length < 4 && (
                <p className="text-xs text-slate-400">
                  {isAr
                    ? 'ستُكمَل المقاعد الشاغرة تلقائياً بخصوم ذكاء اصطناعي عند بدء المباراة.'
                    : 'Empty seats will automatically be filled with Smart AI bots on match start.'}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              {room.phase === 'lobby' && isHost && (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await onStartMatch();
                    if (ok) onClose();
                  }}
                  className="flex-1 min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  {isAr ? 'ابدأ المباراة الآن' : 'Start Match'}
                </button>
              )}
              {room.phase === 'lobby' && !isHost && (
                <div className="flex-1 min-h-[44px] rounded-xl bg-white/5 border border-white/10 text-slate-300 text-xs flex items-center justify-center px-3">
                  {isAr ? 'بانتظار المضيف لبدء اللعب...' : 'Waiting for Host to start...'}
                </div>
              )}
              <button
                type="button"
                onClick={onLeaveRoom}
                className="min-h-[44px] px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 font-bold text-xs"
              >
                {isAr ? 'مغادرة الغرفة' : 'Leave Room'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {/* Player Name */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {isAr ? 'اسمك على الطاولة' : 'Your Table Name'}
              </label>
              <input
                type="text"
                maxLength={20}
                value={playerName}
                onChange={(e) => onChangePlayerName(e.target.value)}
                placeholder={isAr ? 'أدخل اسمك' : 'Enter display name'}
                className="w-full min-h-[44px] rounded-xl bg-white/5 border border-white/15 px-3.5 text-sm text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-white/5 border border-white/10">
              <button
                type="button"
                onClick={() => setTab('create')}
                className={`min-h-[40px] rounded-lg text-xs font-bold transition ${
                  tab === 'create'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {isAr ? 'إنشاء غرفة خاصة' : 'Create Private Room'}
              </button>
              <button
                type="button"
                onClick={() => setTab('join')}
                className={`min-h-[40px] rounded-lg text-xs font-bold transition ${
                  tab === 'join'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {isAr ? 'انضمام برمز غرفة' : 'Join by Room Code'}
              </button>
            </div>

            {tab === 'create' ? (
              <div className="space-y-3.5">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-300 mb-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-300" />
                    {isAr ? 'رمز مرور اختياري (حماية الغرفة)' : 'Optional Room Passcode'}
                  </label>
                  <input
                    type="password"
                    maxLength={12}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder={isAr ? 'اتركه فارغاً للدخول بالرابط مباشرة' : 'Leave blank for direct invite'}
                    className="w-full min-h-[44px] rounded-xl bg-white/5 border border-white/15 px-3.5 text-sm text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={fillWithBots}
                    onChange={(e) => setFillWithBots(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <span>
                    {isAr
                      ? 'إكمال المقاعد الفارغة بخصوم ذكاء اصطناعي عند البدء'
                      : 'Fill remaining open seats with Smart AI on start'}
                  </span>
                </label>

                <button
                  type="button"
                  disabled={status === 'connecting'}
                  onClick={() =>
                    void onCreateRoom({
                      gameId,
                      tarneebVariant,
                      difficulty,
                      fillWithBots,
                      passcode: passcode.trim() || undefined,
                    })
                  }
                  className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-sm"
                >
                  {status === 'connecting'
                    ? isAr
                      ? 'جارٍ إنشاء الغرفة...'
                      : 'Creating Room...'
                    : isAr
                      ? 'إنشاء الغرفة ومشاركة الرمز'
                      : 'Create Room & Get Code'}
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    {isAr ? 'رمز الغرفة (6 أرقام)' : 'Room Code (6 digits)'}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    dir="ltr"
                    className="w-full min-h-[46px] rounded-xl bg-white/5 border border-white/15 px-3.5 text-center text-lg font-mono tracking-widest text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    {isAr ? 'رمز المرور (إن وجد)' : 'Room Passcode (if set)'}
                  </label>
                  <input
                    type="password"
                    maxLength={12}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="••••"
                    className="w-full min-h-[44px] rounded-xl bg-white/5 border border-white/15 px-3.5 text-sm text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <button
                  type="button"
                  disabled={status === 'connecting' || joinCode.length < 4}
                  onClick={async () => {
                    await onJoinRoom(joinCode, passcode.trim() || undefined);
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-black text-sm"
                >
                  {status === 'connecting'
                    ? isAr
                      ? 'جارٍ الانضمام...'
                      : 'Joining...'
                    : isAr
                      ? 'انضمام إلى الطاولة'
                      : 'Join Table'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
