import crypto from 'node:crypto';
import type http from 'node:http';
import type {Express, Request, Response} from 'express';
import {WebSocket, WebSocketServer} from 'ws';
import {
  applyAuthoritativeAction,
  createAuthoritativeMatch,
  getPendingBotSeat,
  getRequiredSeatLimits,
  redactMatchForSeat,
  stepBotInMatch,
  updateMatchPlayerConnection,
  type AnyCardMatchState,
  type MultiplayerCardGameId,
} from '../src/components/cardgames/engines/registry.ts';
import type {BotDifficulty, CardSeatPlayer, TarneebVariant} from '../src/components/cardgames/types.ts';

interface RoomSeatSlot {
  seat: number;
  clientId: string;
  seatToken: string;
  name: string;
  connected: boolean;
  joinedAt: number;
  lastSeenAt: number;
  ws: WebSocket | null;
}

interface CardRoom {
  code: string;
  gameId: MultiplayerCardGameId;
  tarneebVariant: TarneebVariant;
  difficulty: BotDifficulty;
  fillWithBots: boolean;
  passcodeHash: string | null;
  passcodeSalt: string | null;
  hostClientId: string;
  phase: 'lobby' | 'playing';
  seats: RoomSeatSlot[];
  match: AnyCardMatchState | null;
  version: number;
  createdAt: number;
  updatedAt: number;
  botTimer: ReturnType<typeof setTimeout> | null;
}

export interface RoomPublicSummary {
  code: string;
  gameId: MultiplayerCardGameId;
  tarneebVariant: TarneebVariant;
  difficulty: BotDifficulty;
  fillWithBots: boolean;
  hasPasscode: boolean;
  phase: 'lobby' | 'playing';
  version: number;
  seats: Array<{
    seat: number;
    name: string;
    isHost: boolean;
    connected: boolean;
  }>;
}

const MAX_ROOMS = 400;
const ROOM_IDLE_TTL_MS = 45 * 60 * 1000;
const VALID_GAMES = new Set<MultiplayerCardGameId>([
  'tarneeb',
  'syrian_trex',
  'hearts',
  'blackjack',
  'poker',
  'crazy_eights',
  'hand',
]);
const VALID_VARIANTS = new Set<TarneebVariant>(['classic', 'syrian', 'egyptian', 'jordanian', 'saudi']);
const VALID_DIFF = new Set<BotDifficulty>(['easy', 'medium', 'hard']);

export class CardRoomsManager {
  private rooms = new Map<string, CardRoom>();
  private cleanupInterval: ReturnType<typeof setInterval>;

  constructor() {
    this.cleanupInterval = setInterval(() => this.pruneExpiredRooms(), 120_000);
    if (typeof this.cleanupInterval.unref === 'function') this.cleanupInterval.unref();
  }

  private pruneExpiredRooms(): void {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      if (now - room.updatedAt > ROOM_IDLE_TTL_MS) {
        if (room.botTimer) clearTimeout(room.botTimer);
        for (const s of room.seats) {
          try {
            s.ws?.close(1000, 'Room expired');
          } catch {
            // ignore
          }
        }
        this.rooms.delete(code);
      }
    }
  }

  private hashPasscode(pin: string, salt: string): string {
    return crypto.createHmac('sha256', salt).update(pin).digest('hex');
  }

  private verifyPasscode(room: CardRoom, rawPin?: string): boolean {
    if (!room.passcodeHash || !room.passcodeSalt) return true;
    const candidate = (rawPin ?? '').trim();
    if (!candidate) return false;
    const candidateHash = this.hashPasscode(candidate, room.passcodeSalt);
    try {
      return crypto.timingSafeEqual(
        Buffer.from(candidateHash, 'hex'),
        Buffer.from(room.passcodeHash, 'hex')
      );
    } catch {
      return false;
    }
  }

  private verifySeatToken(slot: RoomSeatSlot, token?: string): boolean {
    if (!token || typeof token !== 'string') return false;
    try {
      const a = Buffer.from(slot.seatToken, 'utf8');
      const b = Buffer.from(token, 'utf8');
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    } catch {
      return false;
    }
  }

  private sanitizeName(raw: unknown, fallback = 'Player'): string {
    const cleaned = typeof raw === 'string' ? raw.replace(/[\r\n\t<>]/g, '').trim() : '';
    return (cleaned || fallback).slice(0, 20);
  }

  private generateRoomCode(): string {
    for (let i = 0; i < 40; i++) {
      const code = String(Math.floor(100000 + Math.random() * 899999));
      if (!this.rooms.has(code)) return code;
    }
    return String(Date.now()).slice(-6);
  }

  private toSummary(room: CardRoom): RoomPublicSummary {
    return {
      code: room.code,
      gameId: room.gameId,
      tarneebVariant: room.tarneebVariant,
      difficulty: room.difficulty,
      fillWithBots: room.fillWithBots,
      hasPasscode: Boolean(room.passcodeHash),
      phase: room.phase,
      version: room.version,
      seats: room.seats.map((s) => ({
        seat: s.seat,
        name: s.name,
        isHost: s.clientId === room.hostClientId,
        connected: s.connected,
      })),
    };
  }

  private buildViewerPayload(room: CardRoom, viewerSeat: number) {
    return {
      type: 'room_state',
      room: this.toSummary(room),
      yourSeat: viewerSeat,
      match: room.match ? redactMatchForSeat(room.match, viewerSeat) : null,
    };
  }

  public broadcastRoom(room: CardRoom): void {
    for (const slot of room.seats) {
      if (slot.ws && slot.ws.readyState === WebSocket.OPEN) {
        try {
          slot.ws.send(JSON.stringify(this.buildViewerPayload(room, slot.seat)));
        } catch {
          // ignore transient send error
        }
      }
    }
  }

  private scheduleBotTurns(room: CardRoom): void {
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
    if (!room.match || room.phase !== 'playing') return;
    if (getPendingBotSeat(room.match) === null) return;

    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      if (!room.match || room.phase !== 'playing') return;
      const step = stepBotInMatch(room.match, room.difficulty);
      if (step.acted) {
        room.match = step.state;
        room.version += 1;
        room.updatedAt = Date.now();
        this.broadcastRoom(room);
        this.scheduleBotTurns(room);
      }
    }, 620);
  }

  public createRoom(params: {
    gameId: MultiplayerCardGameId;
    tarneebVariant?: TarneebVariant;
    difficulty?: BotDifficulty;
    fillWithBots?: boolean;
    passcode?: string;
    clientId: string;
    playerName: string;
  }): {ok: true; code: string; seat: number; seatToken: string; view: unknown} | {ok: false; error: string} {
    if (!VALID_GAMES.has(params.gameId)) {
      return {ok: false, error: 'Unsupported card game.'};
    }
    if (this.rooms.size >= MAX_ROOMS) {
      this.pruneExpiredRooms();
      if (this.rooms.size >= MAX_ROOMS) {
        return {ok: false, error: 'Room capacity temporarily full. Please retry shortly.'};
      }
    }
    const clientId = String(params.clientId || '').trim().slice(0, 64);
    if (clientId.length < 4) return {ok: false, error: 'Invalid client ID.'};

    const code = this.generateRoomCode();
    const rawPin = (params.passcode ?? '').trim().slice(0, 12);
    const salt = rawPin ? crypto.randomBytes(12).toString('hex') : null;
    const hash = rawPin && salt ? this.hashPasscode(rawPin, salt) : null;
    const seatToken = crypto.randomBytes(24).toString('hex');

    const hostSlot: RoomSeatSlot = {
      seat: 0,
      clientId,
      seatToken,
      name: this.sanitizeName(params.playerName, 'Host'),
      connected: true,
      joinedAt: Date.now(),
      lastSeenAt: Date.now(),
      ws: null,
    };

    const room: CardRoom = {
      code,
      gameId: params.gameId,
      tarneebVariant: VALID_VARIANTS.has(params.tarneebVariant ?? 'classic')
        ? (params.tarneebVariant ?? 'classic')
        : 'classic',
      difficulty: VALID_DIFF.has(params.difficulty ?? 'medium')
        ? (params.difficulty ?? 'medium')
        : 'medium',
      fillWithBots: params.fillWithBots !== false,
      passcodeHash: hash,
      passcodeSalt: salt,
      hostClientId: clientId,
      phase: 'lobby',
      seats: [hostSlot],
      match: null,
      version: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      botTimer: null,
    };

    this.rooms.set(code, room);
    return {
      ok: true,
      code,
      seat: 0,
      seatToken,
      view: this.buildViewerPayload(room, 0),
    };
  }

  public joinOrReconnectRoom(params: {
    code: string;
    passcode?: string;
    clientId: string;
    seatToken?: string;
    playerName: string;
  }): {ok: true; seat: number; seatToken: string; view: unknown} | {ok: false; code: string; error: string} {
    const cleanCode = String(params.code || '').replace(/\D/g, '').slice(0, 6);
    const room = this.rooms.get(cleanCode);
    if (!room) {
      return {ok: false, code: 'ROOM_NOT_FOUND', error: 'Room not found or expired.'};
    }

    const clientId = String(params.clientId || '').trim().slice(0, 64);
    if (clientId.length < 4) {
      return {ok: false, code: 'INVALID_CLIENT', error: 'Invalid client ID.'};
    }

    // 1. Reconnect existing seat
    const existing = room.seats.find((s) => s.clientId === clientId);
    if (existing) {
      const tokenOk = this.verifySeatToken(existing, params.seatToken);
      const pinOk = room.passcodeHash ? this.verifyPasscode(room, params.passcode) : false;
      if (!tokenOk && !pinOk) {
        return {
          ok: false,
          code: 'UNAUTHORIZED_SEAT',
          error: 'Seat verification failed for reconnection.',
        };
      }
      existing.connected = true;
      existing.lastSeenAt = Date.now();
      if (params.playerName) existing.name = this.sanitizeName(params.playerName, existing.name);
      if (room.match) {
        room.match = updateMatchPlayerConnection(room.match, existing.seat, true);
      }
      room.version += 1;
      room.updatedAt = Date.now();
      this.broadcastRoom(room);
      return {
        ok: true,
        seat: existing.seat,
        seatToken: existing.seatToken,
        view: this.buildViewerPayload(room, existing.seat),
      };
    }

    // 2. Join as new player (only in lobby!)
    if (room.phase !== 'lobby') {
      return {
        ok: false,
        code: 'MATCH_ALREADY_STARTED',
        error: 'Match already started; only existing players may reconnect.',
      };
    }
    if (!this.verifyPasscode(room, params.passcode)) {
      return {
        ok: false,
        code: 'INVALID_PASSCODE',
        error: 'Incorrect private room passcode.',
      };
    }
    const limits = getRequiredSeatLimits(room.gameId);
    if (room.seats.length >= limits.maxSeats) {
      return {ok: false, code: 'ROOM_FULL', error: 'Room is full.'};
    }

    const seatNum = room.seats.length;
    const seatToken = crypto.randomBytes(24).toString('hex');
    const slot: RoomSeatSlot = {
      seat: seatNum,
      clientId,
      seatToken,
      name: this.sanitizeName(params.playerName, `Player ${seatNum + 1}`),
      connected: true,
      joinedAt: Date.now(),
      lastSeenAt: Date.now(),
      ws: null,
    };
    room.seats.push(slot);
    room.version += 1;
    room.updatedAt = Date.now();
    this.broadcastRoom(room);

    return {
      ok: true,
      seat: seatNum,
      seatToken,
      view: this.buildViewerPayload(room, seatNum),
    };
  }

  public startRoomMatch(params: {
    code: string;
    clientId: string;
    seatToken: string;
  }): {ok: true; view: unknown} | {ok: false; error: string} {
    const room = this.rooms.get(params.code);
    if (!room) return {ok: false, error: 'Room not found.'};
    const slot = room.seats.find((s) => s.clientId === params.clientId);
    if (!slot || !this.verifySeatToken(slot, params.seatToken) || room.hostClientId !== params.clientId) {
      return {ok: false, error: 'Only the room host may start the match.'};
    }

    const limits = getRequiredSeatLimits(room.gameId);
    const botNames = ['الذكاء A', 'الذكاء B', 'الذكاء C', 'الذكاء D'];
    const players: CardSeatPlayer[] = room.seats.map((s) => ({
      seat: s.seat,
      name: s.name,
      isBot: false,
      connected: s.connected,
      score: 0,
      clientId: s.clientId,
    }));

    const targetCount =
      limits.fixedSeats !== null
        ? limits.fixedSeats
        : room.fillWithBots
          ? Math.max(2, room.seats.length === 1 ? (room.gameId === 'blackjack' ? 1 : 4) : room.seats.length)
          : room.seats.length;

    if (!room.fillWithBots && limits.fixedSeats !== null && players.length < limits.fixedSeats) {
      return {ok: false, error: `Requires ${limits.fixedSeats} players when bot fill is off.`};
    }

    if (!room.fillWithBots && players.length < limits.minHumans) {
      return {ok: false, error: 'Need more human players to start.'};
    }

    if (room.gameId !== 'blackjack' && players.length < 2 && !room.fillWithBots) {
      return {ok: false, error: 'Need at least 2 players or enable AI fill.'};
    }

    while (players.length < targetCount) {
      const idx = players.length;
      players.push({
        seat: idx,
        name: botNames[idx] ?? `Bot ${idx}`,
        isBot: true,
        connected: true,
        score: 0,
      });
    }

    room.match = createAuthoritativeMatch({
      gameId: room.gameId,
      tarneebVariant: room.tarneebVariant,
      difficulty: room.difficulty,
      players,
    });
    room.phase = 'playing';
    room.version += 1;
    room.updatedAt = Date.now();
    this.broadcastRoom(room);
    this.scheduleBotTurns(room);

    return {ok: true, view: this.buildViewerPayload(room, slot.seat)};
  }

  public performMove(params: {
    code: string;
    clientId: string;
    seatToken: string;
    action: unknown;
  }): {ok: true; view: unknown} | {ok: false; error: string} {
    const room = this.rooms.get(params.code);
    if (!room || !room.match || room.phase !== 'playing') {
      return {ok: false, error: 'Active match not found.'};
    }
    const slot = room.seats.find((s) => s.clientId === params.clientId);
    if (!slot || !this.verifySeatToken(slot, params.seatToken)) {
      return {ok: false, error: 'Unauthorized seat token.'};
    }

    slot.lastSeenAt = Date.now();
    const res = applyAuthoritativeAction(room.match, slot.seat, params.action);
    if (!res.ok) {
      return {ok: false, error: res.errorAr || res.errorEn || 'Illegal move.'};
    }

    room.match = res.state;
    room.version += 1;
    room.updatedAt = Date.now();
    this.broadcastRoom(room);
    this.scheduleBotTurns(room);

    return {ok: true, view: this.buildViewerPayload(room, slot.seat)};
  }

  public getRoomView(params: {
    code: string;
    clientId: string;
    seatToken: string;
  }): {ok: true; view: unknown} | {ok: false; error: string} {
    const room = this.rooms.get(params.code);
    if (!room) return {ok: false, error: 'Room not found.'};
    const slot = room.seats.find((s) => s.clientId === params.clientId);
    if (!slot || !this.verifySeatToken(slot, params.seatToken)) {
      return {ok: false, error: 'Unauthorized.'};
    }
    slot.lastSeenAt = Date.now();
    return {ok: true, view: this.buildViewerPayload(room, slot.seat)};
  }

  public leaveRoom(params: {code: string; clientId: string; seatToken: string}): boolean {
    const room = this.rooms.get(params.code);
    if (!room) return false;
    const slot = room.seats.find((s) => s.clientId === params.clientId);
    if (!slot || !this.verifySeatToken(slot, params.seatToken)) return false;

    if (room.phase === 'lobby') {
      room.seats = room.seats
        .filter((s) => s.clientId !== params.clientId)
        .map((s, idx) => ({...s, seat: idx}));
      if (room.seats.length === 0) {
        if (room.botTimer) clearTimeout(room.botTimer);
        this.rooms.delete(room.code);
        return true;
      }
      if (room.hostClientId === params.clientId) {
        room.hostClientId = room.seats[0].clientId;
      }
    } else {
      slot.connected = false;
      slot.ws = null;
      if (room.match) {
        room.match = updateMatchPlayerConnection(room.match, slot.seat, false);
      }
    }

    room.version += 1;
    room.updatedAt = Date.now();
    this.broadcastRoom(room);
    return true;
  }

  public attachSocket(params: {
    code: string;
    clientId: string;
    seatToken: string;
    ws: WebSocket;
  }): {ok: true; seat: number} | {ok: false; error: string} {
    const room = this.rooms.get(params.code);
    if (!room) return {ok: false, error: 'Room not found.'};
    const slot = room.seats.find((s) => s.clientId === params.clientId);
    if (!slot || !this.verifySeatToken(slot, params.seatToken)) {
      return {ok: false, error: 'Unauthorized socket.'};
    }

    if (slot.ws && slot.ws !== params.ws) {
      try {
        slot.ws.close(1000, 'Replaced by reconnecting session');
      } catch {
        // ignore
      }
    }
    slot.ws = params.ws;
    slot.connected = true;
    slot.lastSeenAt = Date.now();
    if (room.match) {
      room.match = updateMatchPlayerConnection(room.match, slot.seat, true);
    }

    this.broadcastRoom(room);
    return {ok: true, seat: slot.seat};
  }

  public handleSocketDisconnect(ws: WebSocket): void {
    for (const room of this.rooms.values()) {
      const slot = room.seats.find((s) => s.ws === ws);
      if (slot) {
        slot.ws = null;
        slot.connected = false;
        if (room.match) {
          room.match = updateMatchPlayerConnection(room.match, slot.seat, false);
        }
        room.version += 1;
        room.updatedAt = Date.now();
        this.broadcastRoom(room);
        break;
      }
    }
  }
}

export const cardRoomsManager = new CardRoomsManager();

export function registerCardRoomsRoutes(app: Express): void {
  app.get('/api/cards/health', (_req: Request, res: Response) => {
    res.json({ok: true, mode: 'authoritative_ws'});
  });

  app.post('/api/cards/rooms', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const result = cardRoomsManager.createRoom({
      gameId: body?.gameId as MultiplayerCardGameId,
      tarneebVariant: body?.tarneebVariant as TarneebVariant | undefined,
      difficulty: body?.difficulty as BotDifficulty | undefined,
      fillWithBots: body?.fillWithBots !== false,
      passcode: typeof body?.passcode === 'string' ? body.passcode : undefined,
      clientId: String(body?.clientId || ''),
      playerName: String(body?.playerName || ''),
    });
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  });

  app.post('/api/cards/rooms/:code/join', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const result = cardRoomsManager.joinOrReconnectRoom({
      code: req.params.code,
      passcode: typeof body?.passcode === 'string' ? body.passcode : undefined,
      clientId: String(body?.clientId || ''),
      seatToken: typeof body?.seatToken === 'string' ? body.seatToken : undefined,
      playerName: String(body?.playerName || ''),
    });
    if (!result.ok) {
      const status =
        result.code === 'ROOM_NOT_FOUND'
          ? 404
          : result.code === 'INVALID_PASSCODE' || result.code === 'UNAUTHORIZED_SEAT'
            ? 403
            : 400;
      res.status(status).json(result);
      return;
    }
    res.json(result);
  });

  app.post('/api/cards/rooms/:code/start', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const result = cardRoomsManager.startRoomMatch({
      code: req.params.code,
      clientId: String(body?.clientId || ''),
      seatToken: String(body?.seatToken || ''),
    });
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  });

  app.post('/api/cards/rooms/:code/move', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const result = cardRoomsManager.performMove({
      code: req.params.code,
      clientId: String(body?.clientId || ''),
      seatToken: String(body?.seatToken || ''),
      action: body?.action,
    });
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  });

  app.get('/api/cards/rooms/:code/state', (req: Request, res: Response) => {
    const clientId = String(req.query.clientId || '');
    const seatToken = String(req.get('x-card-seat-token') || req.query.seatToken || '');
    const result = cardRoomsManager.getRoomView({
      code: req.params.code,
      clientId,
      seatToken,
    });
    if (!result.ok) {
      res.status(403).json(result);
      return;
    }
    res.json(result);
  });

  app.post('/api/cards/rooms/:code/leave', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const ok = cardRoomsManager.leaveRoom({
      code: req.params.code,
      clientId: String(body?.clientId || ''),
      seatToken: String(body?.seatToken || ''),
    });
    res.json({ok});
  });
}

export function attachCardRoomsWebSocket(httpServer: http.Server): WebSocketServer {
  const wss = new WebSocketServer({noServer: true, maxPayload: 16 * 1024});

  httpServer.on('upgrade', (request, socket, head) => {
    try {
      const url = new URL(request.url || '/', 'http://localhost');
      if (url.pathname !== '/ws/cards') {
        return;
      }
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws: WebSocket) => {
    let authedRoomCode: string | null = null;
    let authedClientId: string | null = null;
    let authedSeatToken: string | null = null;

    ws.on('message', (rawData) => {
      try {
        const text = typeof rawData === 'string' ? rawData : rawData.toString('utf8');
        if (text.length > 16 * 1024) {
          ws.send(JSON.stringify({type: 'error', error: 'Payload too large'}));
          return;
        }
        const msg = JSON.parse(text) as {
          type?: string;
          code?: string;
          clientId?: string;
          seatToken?: string;
          action?: unknown;
        };

        if (msg.type === 'auth') {
          const code = String(msg.code || '');
          const clientId = String(msg.clientId || '');
          const seatToken = String(msg.seatToken || '');
          const res = cardRoomsManager.attachSocket({code, clientId, seatToken, ws});
          if (!res.ok) {
            ws.send(JSON.stringify({type: 'error', error: res.error}));
            return;
          }
          authedRoomCode = code;
          authedClientId = clientId;
          authedSeatToken = seatToken;
          return;
        }

        if (msg.type === 'ping') {
          ws.send(JSON.stringify({type: 'pong'}));
          return;
        }

        if (!authedRoomCode || !authedClientId || !authedSeatToken) {
          ws.send(JSON.stringify({type: 'error', error: 'Authenticate socket first.'}));
          return;
        }

        if (msg.type === 'start') {
          const res = cardRoomsManager.startRoomMatch({
            code: authedRoomCode,
            clientId: authedClientId,
            seatToken: authedSeatToken,
          });
          if (!res.ok) ws.send(JSON.stringify({type: 'error', error: res.error}));
          return;
        }

        if (msg.type === 'move') {
          const res = cardRoomsManager.performMove({
            code: authedRoomCode,
            clientId: authedClientId,
            seatToken: authedSeatToken,
            action: msg.action,
          });
          if (!res.ok) ws.send(JSON.stringify({type: 'error', error: res.error}));
        }
      } catch {
        ws.send(JSON.stringify({type: 'error', error: 'Malformed message.'}));
      }
    });

    ws.on('close', () => {
      cardRoomsManager.handleSocketDisconnect(ws);
    });
  });

  return wss;
}
