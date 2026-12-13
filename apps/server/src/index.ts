import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import {
  REACTION_EMOJIS,
  type ApiError,
  type GameId,
  type GameReaction,
  type ReactionEmoji,
  type RoomView,
} from "@qissa/shared";
import { RoomManager } from "./room/roomManager.js";
import {
  applyTicTacToeMove,
  createInitialTicTacToeState,
  createTicTacToeRematchState,
} from "./games/ticTacToe.js";

const serverDirectory = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(serverDirectory, "../../../.env") });

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  },
});
const rooms = new RoomManager();
const clientBuildDirectory = resolve(serverDirectory, "../../client/dist");
const allowedReactionEmojis = new Set<string>(REACTION_EMOJIS);

function isReactionEmoji(emoji: unknown): emoji is ReactionEmoji {
  return typeof emoji === "string" && allowedReactionEmojis.has(emoji);
}

app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.post("/api/rooms", (request, response) => {
  const { gameId, nickname } = request.body as { gameId?: GameId; nickname?: string };
  if (!gameId || typeof nickname !== "string" || nickname.trim().length < 2) {
    response.status(400).json({
      code: "INVALID_REQUEST",
      message: "Choose a game and enter a nickname of at least 2 characters.",
    } satisfies ApiError);
    return;
  }

  const created = rooms.create(gameId, nickname.trim().slice(0, 24));
  if (!created) {
    response.status(404).json({ code: "GAME_NOT_FOUND", message: "That game is unavailable." } satisfies ApiError);
    return;
  }

  response.status(201).json({
    room: rooms.toView(created.room),
    participantId: created.participantId,
    participantToken: created.participantToken,
  });
});

app.post("/api/rooms/join", (request, response) => {
  const { code, gameId, nickname } = request.body as {
    code?: string;
    gameId?: GameId;
    nickname?: string;
  };
  if (
    typeof code !== "string" ||
    code.trim().length !== 6 ||
    !gameId ||
    typeof nickname !== "string" ||
    nickname.trim().length < 2
  ) {
    response.status(400).json({
      code: "INVALID_REQUEST",
      message: "Enter a valid room code and nickname.",
    } satisfies ApiError);
    return;
  }

  const found = rooms.findByCode(code);
  if (!found) {
    response.status(404).json({ code: "ROOM_NOT_FOUND", message: "No room uses that code." } satisfies ApiError);
    return;
  }

  if (found.gameId !== gameId) {
    response.status(409).json({
      code: "ROOM_INCOMPATIBLE",
      message: "This room belongs to a different game.",
    } satisfies ApiError);
    return;
  }

  const joined = rooms.join(found.id, gameId, nickname.trim().slice(0, 24));
  if (joined.type === "ROOM_FULL") {
    response.status(409).json({ code: "ROOM_FULL", message: "This room is already full." } satisfies ApiError);
    return;
  }
  if (joined.type !== "JOINED") {
    response.status(404).json({ code: "ROOM_NOT_FOUND", message: "This room is unavailable." } satisfies ApiError);
    return;
  }

  response.json({
    room: rooms.toView(joined.room),
    participantId: joined.participantId,
    participantToken: joined.participantToken,
  });
});

app.get("/api/rooms/:roomId", (request, response) => {
  const room = rooms.findById(request.params.roomId);
  if (!room) {
    response.status(404).json({ code: "ROOM_NOT_FOUND", message: "This room is unavailable." } satisfies ApiError);
    return;
  }
  response.json({ room: rooms.toView(room) });
});

app.use(express.static(clientBuildDirectory));
app.get("/{*path}", (request, response, next) => {
  if (
    request.path === "/api" ||
    request.path.startsWith("/api/") ||
    request.path === "/socket.io" ||
    request.path.startsWith("/socket.io/")
  ) {
    next();
    return;
  }
  response.sendFile(resolve(clientBuildDirectory, "index.html"));
});

io.use((socket, next) => {
  const auth = socket.handshake.auth as Record<string, unknown> | undefined;
  const { roomId, participantId, participantToken } = auth ?? {};
  if (
    typeof roomId !== "string" ||
    typeof participantId !== "string" ||
    typeof participantToken !== "string" ||
    !rooms.authenticate(roomId, participantId, participantToken)
  ) {
    next(new Error("Invalid participant credentials."));
    return;
  }

  socket.data.roomId = roomId;
  socket.data.participantId = participantId;
  next();
});

io.on("connection", (socket) => {
  const roomIdValue: unknown = socket.data.roomId;
  const participantIdValue: unknown = socket.data.participantId;
  if (typeof roomIdValue !== "string" || typeof participantIdValue !== "string") {
    socket.disconnect(true);
    return;
  }
  const roomId = roomIdValue;
  const participantId = participantIdValue;
  const room = rooms.attachSocket(roomId, participantId, socket.id);
  if (!room) {
    socket.disconnect(true);
    return;
  }
  socket.join(roomId);
  io.to(roomId).emit("room:update", rooms.toView(room));

  function getAuthorizedParticipant(payload: unknown) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
    const data = payload as Record<string, unknown>;
    if (data.roomId !== roomId || data.participantId !== participantId || !socket.rooms.has(roomId)) {
      return null;
    }

    const currentRoom = rooms.findById(roomId);
    const player = currentRoom?.players.find(
      (item) => item.id === participantId && item.socketId === socket.id,
    );
    if (!currentRoom || !player) return null;
    return { room: currentRoom, player, data };
  }

  socket.on("room:ready", (payload: unknown) => {
    const authorized = getAuthorizedParticipant(payload);
    if (!authorized || typeof authorized.data.ready !== "boolean") return;
    const updatedRoom = rooms.setReady(roomId, participantId, authorized.data.ready);
    if (updatedRoom) io.to(roomId).emit("room:update", rooms.toView(updatedRoom));
  });

  socket.on("room:start", (payload: unknown) => {
    const authorized = getAuthorizedParticipant(payload);
    if (!authorized || authorized.player.slot !== 1) return;
    const { room: currentRoom } = authorized;
    if (currentRoom.players.length !== 2 || currentRoom.players.some((item) => !item.connected || !item.ready)) return;

    currentRoom.status = "playing";
    currentRoom.interrupted = false;
    currentRoom.gameState = createInitialTicTacToeState();
    io.to(roomId).emit("room:update", rooms.toView(currentRoom));
  });

  socket.on("game:move", (payload: unknown) => {
    const authorized = getAuthorizedParticipant(payload);
    if (!authorized || typeof authorized.data.index !== "number") return;
    const { room: currentRoom, player } = authorized;
    if (
      currentRoom.status !== "playing" ||
      !currentRoom.gameState ||
      currentRoom.players.some((item) => !item.connected)
    ) return;

    const nextState = applyTicTacToeMove(
      currentRoom.gameState,
      player.slot,
      authorized.data.index,
    );
    if (!nextState) return;
    currentRoom.gameState = nextState;
    if (nextState.status !== "playing") currentRoom.status = "finished";
    io.to(roomId).emit("room:update", rooms.toView(currentRoom));
  });

  let lastReactionAt = 0;
  socket.on("game:reaction", (payload: unknown) => {
    const authorized = getAuthorizedParticipant(payload);
    if (!authorized || !isReactionEmoji(authorized.data.emoji)) return;
    const { room: currentRoom, player } = authorized;
    if (
      (currentRoom.status !== "playing" && currentRoom.status !== "finished") ||
      currentRoom.players.some((item) => !item.connected)
    ) return;

    const now = Date.now();
    if (now - lastReactionAt < 700) return;
    lastReactionAt = now;
    const reaction: GameReaction = {
      id: randomUUID(),
      playerId: player.id,
      nickname: player.nickname,
      emoji: authorized.data.emoji,
      createdAt: now,
    };
    io.to(roomId).emit("game:reaction", reaction);
  });

  socket.on("game:rematch", (payload: unknown) => {
    const authorized = getAuthorizedParticipant(payload);
    if (!authorized) return;
    const { room: currentRoom, player } = authorized;
    if (currentRoom.status !== "finished" || !currentRoom.gameState) return;
    if (currentRoom.gameState.rematchVotes.includes(player.slot)) return;
    currentRoom.gameState.rematchVotes.push(player.slot);

    if (currentRoom.gameState.rematchVotes.length === 2) {
      currentRoom.status = "playing";
      currentRoom.gameState = createTicTacToeRematchState(currentRoom.gameState);
    }
    io.to(roomId).emit("room:update", rooms.toView(currentRoom));
  });

  socket.on("disconnect", () => {
    const detachedRoom = rooms.detachSocket(socket.id);
    if (detachedRoom) io.to(detachedRoom.id).emit("room:update", rooms.toView(detachedRoom));
  });
});

setInterval(() => rooms.removeExpiredRooms(), 10 * 60 * 1000).unref();

const port = Number(process.env.PORT ?? 3011);
httpServer.listen(port, "0.0.0.0", () => {
  console.log(`Qissa server listening on 0.0.0.0:${port}`);
});
