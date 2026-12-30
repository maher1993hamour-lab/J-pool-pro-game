import {useCallback, useEffect, useRef, useState} from 'react';
import {getOrCreateClientId, loadPlayerName, savePlayerName} from '../strategy/strategyTypes';
import type {AnyCardMatchState, MultiplayerCardGameId} from './engines/registry';
import type {BotDifficulty, TarneebVariant} from './types';

export interface CardRoomSeatSummary {
  seat: number;
  name: string;
  isHost: boolean;
  connected: boolean;
}

export interface CardRoomSummary {
  code: string;
  gameId: MultiplayerCardGameId;
  tarneebVariant: TarneebVariant;
  difficulty: BotDifficulty;
  fillWithBots: boolean;
  hasPasscode: boolean;
  phase: 'lobby' | 'playing';
  version: number;
  seats: CardRoomSeatSummary[];
}

export interface CardRoomViewPayload {
  type: 'room_state';
  room: CardRoomSummary;
  yourSeat: number;
  match: AnyCardMatchState | null;
}

export type CardRoomStatus =
  | 'idle'
  | 'connecting'
  | 'lobby'
  | 'playing'
  | 'reconnecting'
  | 'unavailable'
  | 'error';

const SESSION_KEY_PREFIX = 'juzoor_card_room_session_v1_';

function saveRoomToken(code: string, seatToken: string): void {
  try {
    window.sessionStorage.setItem(`${SESSION_KEY_PREFIX}${code}`, seatToken);
  } catch {
    // ignore storage limits
  }
}

function loadRoomToken(code: string): string | undefined {
  try {
    return window.sessionStorage.getItem(`${SESSION_KEY_PREFIX}${code}`) ?? undefined;
  } catch {
    return undefined;
  }
}

function clearRoomToken(code: string): void {
  try {
    window.sessionStorage.removeItem(`${SESSION_KEY_PREFIX}${code}`);
  } catch {
    // ignore
  }
}

export function useCardRoom(isAr: boolean) {
  const clientIdRef = useRef<string>(getOrCreateClientId());
  const [playerName, setPlayerNameState] = useState<string>(() => loadPlayerName(isAr));
  const [status, setStatus] = useState<CardRoomStatus>('idle');
  const [room, setRoom] = useState<CardRoomSummary | null>(null);
  const [yourSeat, setYourSeat] = useState<number>(0);
  const [match, setMatch] = useState<AnyCardMatchState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [backendReady, setBackendReady] = useState<boolean | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const seatTokenRef = useRef<string | null>(null);
  const roomCodeRef = useRef<string | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);

  const setPlayerName = useCallback((next: string) => {
    const cleaned = next.trim().slice(0, 20);
    setPlayerNameState(cleaned);
    if (cleaned) savePlayerName(cleaned);
  }, []);

  // Check authoritative backend availability on mount
  useEffect(() => {
    let active = true;
    fetch('/api/cards/health')
      .then((r) => r.json())
      .then((data: {ok?: boolean}) => {
        if (active) setBackendReady(Boolean(data?.ok));
      })
      .catch(() => {
        if (active) setBackendReady(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stopTimersAndSocket = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close(1000, 'Leave');
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
  }, []);

  const applyView = useCallback((view: CardRoomViewPayload) => {
    if (!view?.room) return;
    setRoom(view.room);
    setYourSeat(view.yourSeat);
    setMatch(view.match);
    setStatus(view.room.phase === 'playing' ? 'playing' : 'lobby');
    setError(null);
  }, []);

  const fetchLatestState = useCallback(
    async (code: string, seatToken: string) => {
      try {
        const res = await fetch(
          `/api/cards/rooms/${encodeURIComponent(code)}/state?clientId=${encodeURIComponent(clientIdRef.current)}`,
          {headers: {'X-Card-Seat-Token': seatToken}}
        );
        if (!res.ok) return;
        const data = (await res.json()) as {ok?: boolean; view?: CardRoomViewPayload};
        if (data.ok && data.view) applyView(data.view);
      } catch {
        // ignore transient poll error
      }
    },
    [applyView]
  );

  const openSocketConnection = useCallback(
    (code: string, seatToken: string) => {
      if (unmountedRef.current) return;
      stopTimersAndSocket();

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/ws/cards`;

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: 'auth',
              code,
              clientId: clientIdRef.current,
              seatToken,
            })
          );
        };

        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(String(evt.data)) as CardRoomViewPayload | {type: 'error'; error: string};
            if (msg.type === 'room_state') {
              applyView(msg);
            } else if (msg.type === 'error') {
              setError(msg.error);
            }
          } catch {
            // ignore malformed frame
          }
        };

        ws.onclose = () => {
          wsRef.current = null;
          if (!unmountedRef.current && roomCodeRef.current === code && seatTokenRef.current === seatToken) {
            setStatus('reconnecting');
            // Start lightweight HTTP fallback poll + schedule WS reconnect
            pollTimerRef.current = window.setInterval(() => {
              void fetchLatestState(code, seatToken);
            }, 2200);
            reconnectTimerRef.current = window.setTimeout(() => {
              openSocketConnection(code, seatToken);
            }, 2000);
          }
        };

        ws.onerror = () => {
          // Handled cleanly by onclose HTTP fallback
        };
      } catch {
        // HTTP polling fallback if WebSocket blocked by environment
        pollTimerRef.current = window.setInterval(() => {
          void fetchLatestState(code, seatToken);
        }, 1600);
      }
    },
    [applyView, fetchLatestState, stopTimersAndSocket]
  );

  const createRoom = useCallback(
    async (opts: {
      gameId: MultiplayerCardGameId;
      tarneebVariant?: TarneebVariant;
      difficulty?: BotDifficulty;
      fillWithBots?: boolean;
      passcode?: string;
    }): Promise<string | null> => {
      setStatus('connecting');
      setError(null);
      try {
        const res = await fetch('/api/cards/rooms', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            ...opts,
            clientId: clientIdRef.current,
            playerName: playerName || (isAr ? 'مضيف' : 'Host'),
          }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          code?: string;
          seatToken?: string;
          view?: CardRoomViewPayload;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.code || !data.seatToken || !data.view) {
          setStatus('error');
          setError(data.error || (isAr ? 'تعذر إنشاء الغرفة.' : 'Could not create room.'));
          return null;
        }
        roomCodeRef.current = data.code;
        seatTokenRef.current = data.seatToken;
        saveRoomToken(data.code, data.seatToken);
        applyView(data.view);
        openSocketConnection(data.code, data.seatToken);
        return data.code;
      } catch {
        setStatus('unavailable');
        setError(
          isAr
            ? 'خادم الغرف الجماعية غير متاح في الاستضافة الثابتة — يمكنك اللعب ضد الكمبيوتر فوراً.'
            : 'Multiplayer room server is unavailable on static hosting — play vs Smart AI instantly.'
        );
        return null;
      }
    },
    [applyView, isAr, openSocketConnection, playerName]
  );

  const joinRoom = useCallback(
    async (rawCode: string, passcode?: string): Promise<boolean> => {
      const code = rawCode.replace(/\D/g, '').slice(0, 6);
      if (code.length < 4) {
        setError(isAr ? 'أدخل رمز غرفة صحيح من 6 أرقام.' : 'Enter a valid 6-digit room code.');
        return false;
      }
      setStatus('connecting');
      setError(null);
      try {
        const savedToken = loadRoomToken(code);
        const res = await fetch(`/api/cards/rooms/${encodeURIComponent(code)}/join`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            clientId: clientIdRef.current,
            seatToken: savedToken,
            passcode,
            playerName: playerName || (isAr ? 'لاعب' : 'Player'),
          }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          seatToken?: string;
          view?: CardRoomViewPayload;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.seatToken || !data.view) {
          setStatus('error');
          setError(data.error || (isAr ? 'تعذر الانضمام للغرفة.' : 'Failed to join room.'));
          return false;
        }
        roomCodeRef.current = code;
        seatTokenRef.current = data.seatToken;
        saveRoomToken(code, data.seatToken);
        applyView(data.view);
        openSocketConnection(code, data.seatToken);
        return true;
      } catch {
        setStatus('unavailable');
        setError(isAr ? 'تعذر الاتصال بخادم الغرفة.' : 'Could not reach room server.');
        return false;
      }
    },
    [applyView, isAr, openSocketConnection, playerName]
  );

  const startRoomMatch = useCallback(async (): Promise<boolean> => {
    const code = roomCodeRef.current;
    const token = seatTokenRef.current;
    if (!code || !token) return false;
    try {
      const res = await fetch(`/api/cards/rooms/${encodeURIComponent(code)}/start`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({clientId: clientIdRef.current, seatToken: token}),
      });
      const data = (await res.json()) as {ok: boolean; view?: CardRoomViewPayload; error?: string};
      if (!res.ok || !data.ok) {
        setError(data.error || (isAr ? 'تعذر بدء المباراة.' : 'Could not start match.'));
        return false;
      }
      if (data.view) applyView(data.view);
      return true;
    } catch {
      setError(isAr ? 'خطأ في بدء المباراة.' : 'Failed to start match.');
      return false;
    }
  }, [applyView, isAr]);

  const sendAction = useCallback(
    async (action: unknown): Promise<{ok: boolean; error?: string}> => {
      const code = roomCodeRef.current;
      const token = seatTokenRef.current;
      if (!code || !token) return {ok: false, error: 'Not in room'};

      // Use HTTP POST so every move always receives authoritative confirmation/rejection synchronously
      try {
        const res = await fetch(`/api/cards/rooms/${encodeURIComponent(code)}/move`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({clientId: clientIdRef.current, seatToken: token, action}),
        });
        const data = (await res.json()) as {ok: boolean; view?: CardRoomViewPayload; error?: string};
        if (!res.ok || !data.ok) {
          const msg = data.error || (isAr ? 'حركة غير مسموحة.' : 'Illegal move.');
          setError(msg);
          return {ok: false, error: msg};
        }
        if (data.view) applyView(data.view);
        return {ok: true};
      } catch {
        return {ok: false, error: isAr ? 'تعذر إرسال الحركة.' : 'Network error sending move.'};
      }
    },
    [applyView, isAr]
  );

  const leaveRoom = useCallback(async () => {
    const code = roomCodeRef.current;
    const token = seatTokenRef.current;
    roomCodeRef.current = null;
    seatTokenRef.current = null;
    stopTimersAndSocket();
    if (code && token) {
      clearRoomToken(code);
      try {
        await fetch(`/api/cards/rooms/${encodeURIComponent(code)}/leave`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({clientId: clientIdRef.current, seatToken: token}),
        });
      } catch {
        // ignore leave network error
      }
    }
    setRoom(null);
    setMatch(null);
    setError(null);
    setStatus('idle');
  }, [stopTimersAndSocket]);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      stopTimersAndSocket();
    };
  }, [stopTimersAndSocket]);

  return {
    clientId: clientIdRef.current,
    backendReady,
    playerName,
    setPlayerName,
    status,
    room,
    yourSeat,
    match,
    error,
    setError,
    createRoom,
    joinRoom,
    startRoomMatch,
    sendAction,
    leaveRoom,
  };
}
