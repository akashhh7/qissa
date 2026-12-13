import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type { GameId, PlayerIdentity, RoomStatus, RoomView, TicTacToeState } from "@qissa/shared";

interface RoomPlayer extends PlayerIdentity {
  socketId?: string;
  tokenHash: Buffer;
}

export interface Room {
  id: string;
  code: string;
  gameId: GameId;
  status: RoomStatus;
  interrupted: boolean;
  players: RoomPlayer[];
  gameState: TicTacToeState | null;
  expiresAt: number;
}

export class RoomManager {
  private rooms = new Map<string, Room>();

  create(gameId: GameId, nickname: string) {
    if (gameId !== "tic-tac-toe") {
      return null;
    }

    const participantId = randomUUID();
    const participantToken = randomBytes(32).toString("base64url");
    const room: Room = {
      id: randomUUID(),
      code: this.generateCode(),
      gameId,
      status: "waiting",
      interrupted: false,
      players: [{
        id: participantId,
        nickname,
        slot: 1,
        connected: false,
        ready: false,
        tokenHash: this.hashToken(participantToken),
      }],
      gameState: null,
      expiresAt: Date.now() + 2 * 60 * 60 * 1000,
    };

    this.rooms.set(room.id, room);
    return { room, participantId, participantToken };
  }

  findById(roomId: string) {
    return this.rooms.get(roomId);
  }

  findByCode(code: string) {
    const normalized = code.trim().toUpperCase();
    return [...this.rooms.values()].find((room) => room.code === normalized);
  }

  join(roomId: string, gameId: GameId, nickname: string) {
    const room = this.findById(roomId);
    if (!room || room.status !== "waiting") return { type: "ROOM_NOT_FOUND" as const };
    if (room.gameId !== gameId) return { type: "ROOM_INCOMPATIBLE" as const };
    if (room.players.length >= 2) return { type: "ROOM_FULL" as const };

    const participantId = randomUUID();
    const participantToken = randomBytes(32).toString("base64url");
    room.players.push({
      id: participantId,
      nickname,
      slot: 2,
      connected: false,
      ready: false,
      tokenHash: this.hashToken(participantToken),
    });
    return { type: "JOINED" as const, room, participantId, participantToken };
  }

  authenticate(roomId: string, participantId: string, participantToken: string) {
    const player = this.findById(roomId)?.players.find((item) => item.id === participantId);
    if (!player) return false;
    const tokenHash = this.hashToken(participantToken);
    return timingSafeEqual(player.tokenHash, tokenHash);
  }

  attachSocket(roomId: string, participantId: string, socketId: string) {
    const room = this.findById(roomId);
    if (!room) return null;
    const player = room.players.find((item) => item.id === participantId);
    if (!player) return null;
    if (player.socketId && player.socketId !== socketId) return null;
    if (room.players.some((item) => item.socketId === socketId && item.id !== participantId)) return null;

    player.socketId = socketId;
    player.connected = true;
    if (room.players.length === 2 && room.players.every((item) => item.connected)) {
      room.interrupted = false;
    }
    return room;
  }

  detachSocket(socketId: string) {
    for (const room of this.rooms.values()) {
      const player = room.players.find((item) => item.socketId === socketId);
      if (player) {
        player.connected = false;
        player.socketId = undefined;
        if (room.status === "playing" || room.status === "finished") {
          room.interrupted = true;
        }
        return room;
      }
    }
    return null;
  }

  setReady(roomId: string, participantId: string, ready: boolean) {
    const room = this.findById(roomId);
    if (!room) return null;
    const player = room.players.find((item) => item.id === participantId);
    if (!player) return null;
    player.ready = ready;
    return room;
  }

  updateGameState(roomId: string, gameState: TicTacToeState) {
    const room = this.findById(roomId);
    if (!room) return null;
    room.gameState = gameState;
    return room;
  }

  setStatus(roomId: string, status: RoomStatus) {
    const room = this.findById(roomId);
    if (!room) return null;
    room.status = status;
    return room;
  }

  removeExpiredRooms() {
    const now = Date.now();
    for (const [roomId, room] of this.rooms) {
      if (room.expiresAt <= now) this.rooms.delete(roomId);
    }
  }

  toView(room: Room): RoomView {
    return {
      id: room.id,
      code: room.code,
      gameId: room.gameId,
      status: room.status,
      interrupted: room.interrupted,
      players: room.players.map(({ socketId: _socketId, tokenHash: _tokenHash, ...player }) => player),
      gameState: room.gameState,
    };
  }

  private hashToken(token: string) {
    return createHash("sha256").update(token).digest();
  }

  private generateCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    do {
      code = "";
      for (let index = 0; index < 6; index += 1) {
        code += alphabet[randomBytes(1)[0] % alphabet.length];
      }
    } while (this.findByCode(code));
    return code;
  }
}
