import {useCallback, useEffect, useRef, useState} from 'react';
import type {RealtimeChannel} from '@supabase/supabase-js';
import {supabase, supabaseConfigStatus} from '../../lib/supabase';
import {
  generateRoomCode,
  getOrCreateClientId,
  loadPlayerName,
  savePlayerName,
} from './strategyTypes';
import type {
  LobbyPlayer,
  OnlineStatus,
  StrategyGameId,
  StrategyMoveEnvelope,
} from './strategyTypes';

interface UseStrategyMultiplayerOptions<TPayload> {
  gameId: StrategyGameId;
  isAr: boolean;
  onRemoteMove: (envelope: StrategyMoveEnvelope<TPayload>) => void;
  onRequestStateSync?: () => unknown;
  onReceiveStateSync?: (state: unknown) => void;
  onMatchStarted?: (role: 1 | 2, roomCode: string, opponentName: string) => void;
  onRemoteEmote?: (payload: {emoteId: string; senderName?: string}) => void;
  onRemoteAim?: (angle: number) => void;
  onQuickMatchTimeout?: () => void;
}

export function useStrategyMultiplayer<TPayload = unknown>({
  gameId,
  isAr,
  onRemoteMove,
  onRequestStateSync,
  onReceiveStateSync,
  onMatchStarted,
  onRemoteEmote,
  onRemoteAim,
  onQuickMatchTimeout,
}: UseStrategyMultiplayerOptions<TPayload>) {
  const clientIdRef = useRef<string>(getOrCreateClientId());
  const [playerName, setPlayerNameState] = useState<string>(() => loadPlayerName(isAr));
  const [status, setStatus] = useState<OnlineStatus>(
    supabaseConfigStatus.isConfigured ? 'idle' : 'unavailable'
  );
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [playerRole, setPlayerRole] = useState<1 | 2 | null>(null);
  const [opponentName, setOpponentName] = useState<string>('');
  const [lobbyPlayers, setLobbyPlayers] = useState<LobbyPlayer[]>([]);
  const [searchSecondsLeft, setSearchSecondsLeft] = useState<number>(15);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const roomChannelRef = useRef<RealtimeChannel | null>(null);
  const lobbyChannelRef = useRef<RealtimeChannel | null>(null);
  const seqRef = useRef<number>(0);
  const seenSeqsRef = useRef<Set<string>>(new Set());
  const searchTimerRef = useRef<number | null>(null);
  const lastAimEmitRef = useRef<number>(0);
  const isSearchingRef = useRef<boolean>(false);
  const queuedRoomCodeRef = useRef<string | null>(null);
  const roleRef = useRef<1 | 2 | null>(null);
  const nameRef = useRef<string>(playerName);
  const statusRef = useRef<OnlineStatus>(status);

  // Keep latest callbacks in refs to avoid stale closures inside Realtime subscriptions
  const onRemoteMoveRef = useRef(onRemoteMove);
  const onRequestStateSyncRef = useRef(onRequestStateSync);
  const onReceiveStateSyncRef = useRef(onReceiveStateSync);
  const onMatchStartedRef = useRef(onMatchStarted);
  const onRemoteEmoteRef = useRef(onRemoteEmote);
  const onRemoteAimRef = useRef(onRemoteAim);
  const onQuickMatchTimeoutRef = useRef(onQuickMatchTimeout);

  useEffect(() => {
    onRemoteMoveRef.current = onRemoteMove;
  }, [onRemoteMove]);
  useEffect(() => {
    onRequestStateSyncRef.current = onRequestStateSync;
  }, [onRequestStateSync]);
  useEffect(() => {
    onReceiveStateSyncRef.current = onReceiveStateSync;
  }, [onReceiveStateSync]);
  useEffect(() => {
    onMatchStartedRef.current = onMatchStarted;
  }, [onMatchStarted]);
  useEffect(() => {
    onRemoteEmoteRef.current = onRemoteEmote;
  }, [onRemoteEmote]);
  useEffect(() => {
    onRemoteAimRef.current = onRemoteAim;
  }, [onRemoteAim]);
  useEffect(() => {
    onQuickMatchTimeoutRef.current = onQuickMatchTimeout;
  }, [onQuickMatchTimeout]);
  useEffect(() => {
    roleRef.current = playerRole;
  }, [playerRole]);
  useEffect(() => {
    nameRef.current = playerName;
  }, [playerName]);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const setPlayerName = useCallback((nextName: string) => {
    const cleaned = nextName.trim().slice(0, 20);
    setPlayerNameState(cleaned);
    if (cleaned) savePlayerName(cleaned);
  }, []);

  const clearSearchTimer = useCallback(() => {
    if (searchTimerRef.current !== null) {
      window.clearInterval(searchTimerRef.current);
      searchTimerRef.current = null;
    }
  }, []);

  const cleanupQueueEntry = useCallback(async () => {
    const hadQueueRow = queuedRoomCodeRef.current !== null;
    queuedRoomCodeRef.current = null;
    if (!supabase || !hadQueueRow) return;
    try {
      await supabase
        .from('matchmaking_queue')
        .delete()
        .eq('client_id', clientIdRef.current);
    } catch {
      // Ignore missing table / RLS / network cleanup failures
    }
  }, []);

  const trackLobbyPresence = useCallback(
    async (nextStatus: 'waiting' | 'searching' | 'playing', code?: string) => {
      const ch = lobbyChannelRef.current;
      if (!ch) return;
      try {
        await ch.track({
          clientId: clientIdRef.current,
          name: nameRef.current || (isAr ? 'لاعب' : 'Player'),
          gameId,
          status: nextStatus,
          roomCode: code,
          updatedAt: Date.now(),
        } satisfies LobbyPlayer);
      } catch {
        // ignore presence errors
      }
    },
    [gameId, isAr]
  );

  const leaveRoom = useCallback(() => {
    const hadActive =
      roomChannelRef.current !== null ||
      isSearchingRef.current ||
      queuedRoomCodeRef.current !== null ||
      searchTimerRef.current !== null ||
      statusRef.current !== (supabaseConfigStatus.isConfigured ? 'idle' : 'unavailable');
    if (!hadActive) return;
    isSearchingRef.current = false;
    clearSearchTimer();
    void cleanupQueueEntry();
    const ch = roomChannelRef.current;
    roomChannelRef.current = null;
    if (ch && supabase) {
      void supabase.removeChannel(ch);
    }
    seenSeqsRef.current.clear();
    seqRef.current = 0;
    lastAimEmitRef.current = 0;
    setRoomCode(null);
    setPlayerRole(null);
    roleRef.current = null;
    setOpponentName('');
    setSearchSecondsLeft(15);
    setErrorMessage(null);
    setStatus(supabaseConfigStatus.isConfigured ? 'idle' : 'unavailable');
    if (lobbyChannelRef.current) {
      void trackLobbyPresence('waiting');
    }
  }, [cleanupQueueEntry, clearSearchTimer, trackLobbyPresence]);

  const joinRoomChannel = useCallback(
    (
      code: string,
      intendedRole: 1 | 2,
      knownOpponentName = '',
      opts?: {preserveSearching?: boolean}
    ) => {
      if (!supabase) {
        setStatus('unavailable');
        setErrorMessage(
          isAr
            ? 'خدمة اللعب أونلاين غير مفعّلة حالياً في هذه النسخة.'
            : 'Supabase Realtime is not configured in this environment.'
        );
        return;
      }

      if (!opts?.preserveSearching) {
        isSearchingRef.current = false;
        clearSearchTimer();
      }
      if (roomChannelRef.current) {
        void supabase.removeChannel(roomChannelRef.current);
        roomChannelRef.current = null;
      }

      seenSeqsRef.current.clear();
      seqRef.current = 0;
      lastAimEmitRef.current = 0;
      setErrorMessage(null);
      setRoomCode(code);
      setPlayerRole(intendedRole);
      roleRef.current = intendedRole;
      if (!opts?.preserveSearching) {
        setStatus(intendedRole === 1 ? 'waiting_friend' : 'connecting');
      }
      if (knownOpponentName) setOpponentName(knownOpponentName);

      const channelName = `juzoor:room:${gameId}:${code}`;
      const channel = supabase.channel(channelName, {
        config: {
          broadcast: {self: false, ack: false},
          presence: {key: clientIdRef.current},
        },
      });

      channel.on('presence', {event: 'sync'}, () => {
        const state = channel.presenceState<{clientId: string; name: string; role: 1 | 2}>();
        const others: Array<{clientId: string; name: string; role: 1 | 2}> = [];
        Object.values(state).forEach((entries) => {
          entries.forEach((entry) => {
            if (entry.clientId !== clientIdRef.current) {
              others.push(entry);
            }
          });
        });

        if (others.length > 0) {
          const peer = others[0];
          isSearchingRef.current = false;
          clearSearchTimer();
          void cleanupQueueEntry();
          setOpponentName(peer.name || (isAr ? 'منافس' : 'Challenger'));
          if (statusRef.current !== 'connected') {
            setStatus('connected');
            void trackLobbyPresence('playing', code);
            onMatchStartedRef.current?.(
              roleRef.current ?? intendedRole,
              code,
              peer.name || (isAr ? 'منافس' : 'Challenger')
            );
            // Guest asks host for current state on join/reconnect
            if ((roleRef.current ?? intendedRole) === 2) {
              void channel.send({
                type: 'broadcast',
                event: 'state_request',
                payload: {senderId: clientIdRef.current},
              });
            }
          }
        } else if (statusRef.current === 'connected') {
          setStatus('opponent_left');
        }
      });

      channel.on('broadcast', {event: 'game_move'}, ({payload}) => {
        const env = payload as StrategyMoveEnvelope<TPayload>;
        if (!env || env.senderId === clientIdRef.current) return;
        const key = `${env.senderId}:${env.seq}`;
        if (seenSeqsRef.current.has(key)) return;
        seenSeqsRef.current.add(key);
        onRemoteMoveRef.current(env);
      });

      channel.on('broadcast', {event: 'state_request'}, ({payload}) => {
        if ((payload as {senderId?: string})?.senderId === clientIdRef.current) return;
        if (roleRef.current === 1 && onRequestStateSyncRef.current) {
          const snapshot = onRequestStateSyncRef.current();
          if (snapshot !== undefined && snapshot !== null) {
            void channel.send({
              type: 'broadcast',
              event: 'state_sync',
              payload: {senderId: clientIdRef.current, state: snapshot},
            });
          }
        }
      });

      channel.on('broadcast', {event: 'state_sync'}, ({payload}) => {
        const data = payload as {senderId?: string; state?: unknown};
        if (!data || data.senderId === clientIdRef.current) return;
        onReceiveStateSyncRef.current?.(data.state);
      });

      channel.on('broadcast', {event: 'pool_emote'}, ({payload}) => {
        const data = payload as {senderId?: string; emoteId?: string; senderName?: string};
        if (!data || data.senderId === clientIdRef.current || !data.emoteId) return;
        onRemoteEmoteRef.current?.({emoteId: data.emoteId, senderName: data.senderName});
      });

      channel.on('broadcast', {event: 'pool_aim'}, ({payload}) => {
        const data = payload as {senderId?: string; angle?: number};
        if (
          !data ||
          data.senderId === clientIdRef.current ||
          typeof data.angle !== 'number' ||
          !Number.isFinite(data.angle)
        ) {
          return;
        }
        onRemoteAimRef.current?.(data.angle);
      });

      channel.subscribe((subStatus) => {
        if (subStatus === 'SUBSCRIBED') {
          void channel.track({
            clientId: clientIdRef.current,
            name: nameRef.current || (isAr ? 'لاعب' : 'Player'),
            role: intendedRole,
          });
        } else if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT') {
          setStatus('error');
          setErrorMessage(
            isAr
              ? 'تعذر الاتصال بخادم الغرفة. تحقق من الإنترنت وحاول مجدداً.'
              : 'Could not connect to room channel. Check your connection and retry.'
          );
        }
      });

      roomChannelRef.current = channel;
    },
    [cleanupQueueEntry, clearSearchTimer, gameId, isAr, trackLobbyPresence]
  );

  // Connect to Live Lobby channel for real online presence & Quick Match pairing
  const openLobby = useCallback(() => {
    if (!supabase || lobbyChannelRef.current) return;
    const ch = supabase.channel(`juzoor:lobby:${gameId}`, {
      config: {
        broadcast: {self: false},
        presence: {key: clientIdRef.current},
      },
    });

    ch.on('presence', {event: 'sync'}, () => {
      const state = ch.presenceState<LobbyPlayer>();
      const list: LobbyPlayer[] = [];
      Object.values(state).forEach((entries) => {
        entries.forEach((p) => {
          if (p.clientId && p.clientId !== clientIdRef.current) {
            list.push(p);
          }
        });
      });
      setLobbyPlayers(list);
    });

    ch.on('broadcast', {event: 'match_invite'}, ({payload}) => {
      const msg = payload as {
        targetClientId?: string;
        fromClientId?: string;
        fromName?: string;
        roomCode?: string;
      };
      if (!msg || msg.targetClientId !== clientIdRef.current || !msg.roomCode) return;
      // Only auto-accept if searching for quick match or waiting in lobby
      if (statusRef.current === 'searching_quick') {
        clearSearchTimer();
        joinRoomChannel(msg.roomCode, 2, msg.fromName || (isAr ? 'منافس' : 'Challenger'));
      }
    });

    ch.subscribe((subStatus) => {
      if (subStatus === 'SUBSCRIBED') {
        void ch.track({
          clientId: clientIdRef.current,
          name: nameRef.current || (isAr ? 'لاعب' : 'Player'),
          gameId,
          status: 'waiting',
          updatedAt: Date.now(),
        } satisfies LobbyPlayer);
      }
    });

    lobbyChannelRef.current = ch;
  }, [clearSearchTimer, gameId, isAr, joinRoomChannel]);

  const closeLobby = useCallback(() => {
    const ch = lobbyChannelRef.current;
    if (!ch) return;
    lobbyChannelRef.current = null;
    if (supabase) {
      void supabase.removeChannel(ch);
    }
    setLobbyPlayers([]);
  }, []);

  const createPrivateRoom = useCallback(() => {
    const code = generateRoomCode();
    joinRoomChannel(code, 1);
    return code;
  }, [joinRoomChannel]);

  const joinPrivateRoom = useCallback(
    (rawCode: string) => {
      const cleaned = rawCode.replace(/\D/g, '').slice(0, 4);
      if (cleaned.length !== 4) {
        setErrorMessage(
          isAr ? 'أدخل رمز غرفة مكون من 4 أرقام.' : 'Please enter a valid 4-digit room code.'
        );
        return false;
      }
      joinRoomChannel(cleaned, 2);
      return true;
    },
    [isAr, joinRoomChannel]
  );

  const challengeLobbyPlayer = useCallback(
    (target: LobbyPlayer) => {
      if (!lobbyChannelRef.current) return;
      const code = generateRoomCode();
      joinRoomChannel(code, 1, target.name);
      void lobbyChannelRef.current.send({
        type: 'broadcast',
        event: 'match_invite',
        payload: {
          targetClientId: target.clientId,
          fromClientId: clientIdRef.current,
          fromName: nameRef.current || (isAr ? 'لاعب' : 'Player'),
          roomCode: code,
        },
      });
    },
    [isAr, joinRoomChannel]
  );

  const startQuickMatch = useCallback(() => {
    if (!supabase) {
      setStatus('unavailable');
      return;
    }
    const sb = supabase;
    openLobby();
    clearSearchTimer();
    isSearchingRef.current = true;
    setErrorMessage(null);
    setSearchSecondsLeft(15);
    setStatus('searching_quick');
    void trackLobbyPresence('searching');

    // Start the 15-second countdown immediately so the player always gets instant feedback
    let remaining = 15;
    searchTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      setSearchSecondsLeft(Math.max(0, remaining));
      if (remaining <= 0) {
        clearSearchTimer();
        if (!isSearchingRef.current || statusRef.current === 'connected') return;
        isSearchingRef.current = false;
        void cleanupQueueEntry();
        const waitingCh = roomChannelRef.current;
        roomChannelRef.current = null;
        if (waitingCh) {
          void sb.removeChannel(waitingCh);
        }
        const lobbyCh = lobbyChannelRef.current;
        lobbyChannelRef.current = null;
        if (lobbyCh) {
          void sb.removeChannel(lobbyCh);
        }
        setLobbyPlayers([]);
        setRoomCode(null);
        setPlayerRole(null);
        roleRef.current = null;
        setStatus('idle');
        onQuickMatchTimeoutRef.current?.();
      }
    }, 1000);

    // Check if another player is already searching in Realtime lobby presence
    const existingSearcher = lobbyPlayers.find(
      (p) => p.status === 'searching' && p.clientId !== clientIdRef.current
    );
    if (existingSearcher && lobbyChannelRef.current) {
      isSearchingRef.current = false;
      clearSearchTimer();
      challengeLobbyPlayer(existingSearcher);
      return;
    }

    // Attempt Supabase matchmaking_queue pairing (gracefully falls back to Realtime lobby + 15s AI)
    void (async () => {
      const isAborted = () => !isSearchingRef.current || statusRef.current === 'connected';
      try {
        const {data: waitingRows, error: selectErr} = await sb
          .from('matchmaking_queue')
          .select('id, client_id, player_name, room_code, created_at')
          .eq('game_id', gameId)
          .eq('status', 'waiting')
          .neq('client_id', clientIdRef.current)
          .order('created_at', {ascending: true})
          .limit(1);

        if (isAborted()) return;

        if (!selectErr && waitingRows && waitingRows.length > 0) {
          const candidate = waitingRows[0] as {
            id: string | number;
            client_id: string;
            player_name?: string | null;
            room_code?: string | null;
          };
          const {data: claimedRows, error: claimErr} = await sb
            .from('matchmaking_queue')
            .delete()
            .eq('id', candidate.id)
            .eq('status', 'waiting')
            .select('id');

          if (isAborted()) return;

          if (!claimErr && claimedRows && claimedRows.length > 0 && candidate.room_code) {
            isSearchingRef.current = false;
            clearSearchTimer();
            joinRoomChannel(
              candidate.room_code,
              2,
              candidate.player_name || (isAr ? 'منافس' : 'Challenger')
            );
            return;
          }
        }

        if (!selectErr) {
          const code = generateRoomCode();
          const {error: insertErr} = await sb.from('matchmaking_queue').insert({
            game_id: gameId,
            client_id: clientIdRef.current,
            player_name: nameRef.current || (isAr ? 'لاعب' : 'Player'),
            room_code: code,
            status: 'waiting',
            created_at: new Date().toISOString(),
          });

          if (isAborted()) {
            if (!insertErr) {
              try {
                await sb
                  .from('matchmaking_queue')
                  .delete()
                  .eq('client_id', clientIdRef.current);
              } catch {
                // ignore cleanup failure
              }
            }
            return;
          }

          if (!insertErr) {
            queuedRoomCodeRef.current = code;
            joinRoomChannel(code, 1, '', {preserveSearching: true});
          }
        }
      } catch {
        // Table missing / offline — Realtime lobby presence + 15s AI auto-start stays active
      }
    })();
  }, [
    challengeLobbyPlayer,
    cleanupQueueEntry,
    clearSearchTimer,
    gameId,
    isAr,
    joinRoomChannel,
    lobbyPlayers,
    openLobby,
    trackLobbyPresence,
  ]);

  const sendMove = useCallback((type: string, payload: TPayload) => {
    const ch = roomChannelRef.current;
    if (!ch) return;
    seqRef.current += 1;
    const envelope: StrategyMoveEnvelope<TPayload> = {
      seq: seqRef.current,
      senderId: clientIdRef.current,
      type,
      payload,
      timestamp: Date.now(),
    };
    void ch.send({
      type: 'broadcast',
      event: 'game_move',
      payload: envelope,
    });
  }, []);

  const broadcastStateSync = useCallback((state: unknown) => {
    const ch = roomChannelRef.current;
    if (!ch) return;
    void ch.send({
      type: 'broadcast',
      event: 'state_sync',
      payload: {senderId: clientIdRef.current, state},
    });
  }, []);

  const sendEmote = useCallback((emoteId: string) => {
    const ch = roomChannelRef.current;
    if (!ch) return;
    void ch.send({
      type: 'broadcast',
      event: 'pool_emote',
      payload: {
        senderId: clientIdRef.current,
        senderName: nameRef.current || '',
        emoteId,
        timestamp: Date.now(),
      },
    });
  }, []);

  // Throttled aim broadcast (max 10Hz / 100ms) to keep Realtime light & smooth at 60 FPS
  const sendAimAngle = useCallback((angle: number) => {
    if (!Number.isFinite(angle)) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastAimEmitRef.current < 100) return;
    const ch = roomChannelRef.current;
    if (!ch) return;
    lastAimEmitRef.current = now;
    void ch.send({
      type: 'broadcast',
      event: 'pool_aim',
      payload: {
        senderId: clientIdRef.current,
        angle,
      },
    });
  }, []);

  // Cleanup all channels & queue entries on unmount
  useEffect(() => {
    return () => {
      isSearchingRef.current = false;
      clearSearchTimer();
      void cleanupQueueEntry();
      if (supabase) {
        if (roomChannelRef.current) void supabase.removeChannel(roomChannelRef.current);
        if (lobbyChannelRef.current) void supabase.removeChannel(lobbyChannelRef.current);
      }
      roomChannelRef.current = null;
      lobbyChannelRef.current = null;
    };
  }, [cleanupQueueEntry, clearSearchTimer]);

  return {
    clientId: clientIdRef.current,
    isSupabaseReady: supabaseConfigStatus.isConfigured,
    playerName,
    setPlayerName,
    status,
    roomCode,
    playerRole,
    opponentName,
    lobbyPlayers,
    searchSecondsLeft,
    errorMessage,
    openLobby,
    closeLobby,
    createPrivateRoom,
    joinPrivateRoom,
    challengeLobbyPlayer,
    startQuickMatch,
    leaveRoom,
    sendMove,
    broadcastStateSync,
    sendEmote,
    sendAimAngle,
  };
}
