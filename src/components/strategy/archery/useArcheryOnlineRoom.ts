import {useCallback, useEffect, useRef, useState} from 'react';
import type {RealtimeChannel} from '@supabase/supabase-js';
import {supabase, supabaseConfigStatus} from '../../../lib/supabase';
import {
  generateRoomCode,
  getOrCreateClientId,
  loadPlayerName,
  savePlayerName,
} from '../strategyTypes';
import type {
  ArcheryMode,
  ArenaThemeId,
  ArrowSkinId,
  DartSkinId,
  DartsStartScore,
  OlympicDistance,
} from './archeryTypes';

export interface OnlinePeer {
  clientId: string;
  name: string;
  isHost: boolean;
  joinedAt: number;
}

export interface ArcheryOnlineShotPayload {
  kind: 'shot';
  senderSeat: number;
  mode: ArcheryMode;
  targetX: number;
  targetY: number;
  score: number;
  label: string;
  isBullseye: boolean;
  isDouble: boolean;
  isTreble: boolean;
  arrowSkin: ArrowSkinId;
  dartSkin: DartSkinId;
  distanceM: OlympicDistance;
}

export interface ArcheryOnlineStartPayload {
  kind: 'start_match';
  mode: ArcheryMode;
  theme: ArenaThemeId;
  distanceM: OlympicDistance;
  dartsStart: DartsStartScore;
  peers: OnlinePeer[];
  windVx: number;
  windVy: number;
}

export type ArcheryOnlineMessage =
  | ArcheryOnlineShotPayload
  | ArcheryOnlineStartPayload
  | {kind: 'timeout_skip'; senderSeat: number}
  | {kind: 'rematch'};

interface UseArcheryOnlineRoomOptions {
  isAr: boolean;
  onMessage: (msg: ArcheryOnlineMessage, senderId: string) => void;
}

export function useArcheryOnlineRoom({isAr, onMessage}: UseArcheryOnlineRoomOptions) {
  const clientIdRef = useRef<string>(getOrCreateClientId());
  const [playerName, setPlayerNameState] = useState<string>(() => loadPlayerName(isAr));
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [isHost, setIsHost] = useState<boolean>(false);
  const [peers, setPeers] = useState<OnlinePeer[]>([]);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'in_room' | 'error' | 'unavailable'>(
    supabaseConfigStatus.isConfigured ? 'idle' : 'unavailable'
  );
  const [error, setError] = useState<string | null>(null);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const onMessageRef = useRef(onMessage);
  const nameRef = useRef(playerName);
  const joinedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);
  useEffect(() => {
    nameRef.current = playerName;
  }, [playerName]);

  const setPlayerName = useCallback((next: string) => {
    const cleaned = next.trim().slice(0, 20);
    setPlayerNameState(cleaned);
    if (cleaned) savePlayerName(cleaned);
  }, []);

  const leaveRoom = useCallback(() => {
    const ch = channelRef.current;
    channelRef.current = null;
    if (ch && supabase) {
      void supabase.removeChannel(ch);
    }
    setRoomCode(null);
    setIsHost(false);
    setPeers([]);
    setError(null);
    setStatus(supabaseConfigStatus.isConfigured ? 'idle' : 'unavailable');
  }, []);

  const connectRoom = useCallback(
    (code: string, hostFlag: boolean) => {
      if (!supabase) {
        setStatus('unavailable');
        setError(
          isAr
            ? 'خدمة اللعب أونلاين غير مفعّلة في هذه البيئة حالياً.'
            : 'Supabase Realtime is not configured in this environment.'
        );
        return false;
      }

      if (channelRef.current) {
        void supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }

      joinedAtRef.current = Date.now();
      setRoomCode(code);
      setIsHost(hostFlag);
      setError(null);
      setStatus('connecting');

      const ch = supabase.channel(`juzoor:archery4:${code}`, {
        config: {
          broadcast: {self: false, ack: false},
          presence: {key: clientIdRef.current},
        },
      });

      ch.on('presence', {event: 'sync'}, () => {
        const state = ch.presenceState<OnlinePeer>();
        const all: OnlinePeer[] = [];
        Object.values(state).forEach((entries) => {
          entries.forEach((entry) => {
            if (entry?.clientId) all.push(entry);
          });
        });
        // Sort deterministically: host first, then join time, capped at 4 players
        all.sort((a, b) => {
          if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
          if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
          return a.clientId.localeCompare(b.clientId);
        });
        setPeers(all.slice(0, 4));
      });

      ch.on('broadcast', {event: 'archery_msg'}, ({payload}) => {
        const env = payload as {senderId?: string; msg?: ArcheryOnlineMessage};
        if (!env?.msg || env.senderId === clientIdRef.current) return;
        onMessageRef.current(env.msg, env.senderId || '');
      });

      ch.subscribe((sub) => {
        if (sub === 'SUBSCRIBED') {
          setStatus('in_room');
          void ch.track({
            clientId: clientIdRef.current,
            name: nameRef.current || (isAr ? 'لاعب' : 'Player'),
            isHost: hostFlag,
            joinedAt: joinedAtRef.current,
          } satisfies OnlinePeer);
        } else if (sub === 'CHANNEL_ERROR' || sub === 'TIMED_OUT') {
          setStatus('error');
          setError(
            isAr
              ? 'تعذر الاتصال بغرفة اللعب. تحقق من الإنترنت وحاول مجدداً.'
              : 'Could not connect to room channel. Check connection and try again.'
          );
        }
      });

      channelRef.current = ch;
      return true;
    },
    [isAr]
  );

  const createRoom = useCallback(() => {
    const code = generateRoomCode();
    connectRoom(code, true);
    return code;
  }, [connectRoom]);

  const joinRoom = useCallback(
    (rawCode: string) => {
      const cleaned = rawCode.replace(/\D/g, '').slice(0, 4);
      if (cleaned.length !== 4) {
        setError(isAr ? 'أدخل رمز غرفة من 4 أرقام.' : 'Please enter a 4-digit room code.');
        return false;
      }
      return connectRoom(cleaned, false);
    },
    [connectRoom, isAr]
  );

  const sendMessage = useCallback((msg: ArcheryOnlineMessage) => {
    const ch = channelRef.current;
    if (!ch) return;
    void ch.send({
      type: 'broadcast',
      event: 'archery_msg',
      payload: {senderId: clientIdRef.current, msg},
    });
  }, []);

  useEffect(() => {
    return () => {
      if (channelRef.current && supabase) {
        void supabase.removeChannel(channelRef.current);
      }
      channelRef.current = null;
    };
  }, []);

  const mySeat = peers.findIndex((p) => p.clientId === clientIdRef.current);

  return {
    clientId: clientIdRef.current,
    isSupabaseReady: supabaseConfigStatus.isConfigured,
    playerName,
    setPlayerName,
    roomCode,
    isHost,
    peers,
    mySeat: mySeat >= 0 ? mySeat : 0,
    status,
    error,
    createRoom,
    joinRoom,
    leaveRoom,
    sendMessage,
  };
}
