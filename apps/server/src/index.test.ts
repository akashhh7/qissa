import { describe, expect, it } from "vitest";
import {
  applyTicTacToeMove,
  createInitialTicTacToeState,
  createTicTacToeRematchState,
} from "./games/ticTacToe.js";
import { RoomManager } from "./room/roomManager.js";

describe("Tic-Tac-Toe engine", () => {
  it("alternates the opening player after each rematch", () => {
    const firstGame = createInitialTicTacToeState();
    const secondGame = createTicTacToeRematchState(firstGame);
    const thirdGame = createTicTacToeRematchState(secondGame);

    expect(firstGame.turn).toBe(1);
    expect(secondGame.turn).toBe(2);
    expect(thirdGame.turn).toBe(1);
  });

  it("alternates turns and rejects moves out of turn", () => {
    const initial = createInitialTicTacToeState();
    const firstMove = applyTicTacToeMove(initial, 1, 0);
    expect(firstMove?.board[0]).toBe("X");
    expect(firstMove?.turn).toBe(2);
    expect(applyTicTacToeMove(firstMove!, 1, 1)).toBeNull();
  });

  it("detects wins and rejects moves after completion", () => {
    let state = createInitialTicTacToeState();
    const moves: Array<[1 | 2, number]> = [
      [1, 0], [2, 3], [1, 1], [2, 4], [1, 2],
    ];
    for (const [slot, index] of moves) {
      const next = applyTicTacToeMove(state, slot, index);
      expect(next).not.toBeNull();
      state = next!;
    }
    expect(state.status).toBe("won");
    expect(state.winner).toBe(1);
    expect(state.winningLine).toEqual([0, 1, 2]);
    expect(applyTicTacToeMove(state, 2, 8)).toBeNull();
  });

  it.each([
    {
      name: "vertical",
      moves: [[1, 0], [2, 1], [1, 3], [2, 2], [1, 6]] as Array<[1 | 2, number]>,
      winningLine: [0, 3, 6],
    },
    {
      name: "diagonal",
      moves: [[1, 0], [2, 1], [1, 4], [2, 2], [1, 8]] as Array<[1 | 2, number]>,
      winningLine: [0, 4, 8],
    },
  ])("returns the winning line for a $name win", ({ moves, winningLine }) => {
    let state = createInitialTicTacToeState();
    for (const [slot, index] of moves) {
      state = applyTicTacToeMove(state, slot, index)!;
    }
    expect(state.winningLine).toEqual(winningLine);
  });

  it("detects a draw", () => {
    let state = createInitialTicTacToeState();
    const moves: Array<[1 | 2, number]> = [
      [1, 0], [2, 1], [1, 2], [2, 4], [1, 3], [2, 5], [1, 7], [2, 6], [1, 8],
    ];
    for (const [slot, index] of moves) {
      state = applyTicTacToeMove(state, slot, index)!;
    }
    expect(state.status).toBe("draw");
  });
});

describe("RoomManager", () => {
  it("creates, joins, and exposes a single room", () => {
    const rooms = new RoomManager();
    const created = rooms.create("tic-tac-toe", "Aarav");
    expect(created).not.toBeNull();

    const joined = rooms.join(created!.room.id, "tic-tac-toe", "Meera");
    expect(joined.type).toBe("JOINED");
    expect(joined.room?.players).toHaveLength(2);
  });

  it("authenticates participant tokens without exposing their hashes", () => {
    const rooms = new RoomManager();
    const created = rooms.create("tic-tac-toe", "Aarav")!;

    expect(rooms.authenticate(created.room.id, created.participantId, created.participantToken)).toBe(true);
    expect(rooms.authenticate(created.room.id, created.participantId, "wrong-token")).toBe(false);
    expect(rooms.toView(created.room).players[0]).not.toHaveProperty("tokenHash");
  });

  it("allows only one active socket for a participant", () => {
    const rooms = new RoomManager();
    const created = rooms.create("tic-tac-toe", "Aarav")!;

    expect(rooms.attachSocket(created.room.id, created.participantId, "socket-1")).not.toBeNull();
    expect(rooms.attachSocket(created.room.id, created.participantId, "socket-2")).toBeNull();
  });

  it("preserves an in-progress match when a player disconnects and reconnects", () => {
    const rooms = new RoomManager();
    const created = rooms.create("tic-tac-toe", "Aarav")!;
    const joined = rooms.join(created.room.id, "tic-tac-toe", "Meera");
    if (joined.type !== "JOINED") throw new Error("Expected second player to join");

    rooms.attachSocket(created.room.id, created.participantId, "socket-1");
    rooms.attachSocket(created.room.id, joined.participantId, "socket-2");
    const room = rooms.findById(created.room.id)!;
    room.status = "playing";
    room.gameState = createInitialTicTacToeState();
    room.gameState.board[0] = "X";

    const interrupted = rooms.detachSocket("socket-2");
    expect(interrupted?.interrupted).toBe(true);
    expect(interrupted?.status).toBe("playing");
    expect(interrupted?.gameState?.board[0]).toBe("X");

    const resumed = rooms.attachSocket(created.room.id, joined.participantId, "socket-3");
    expect(resumed?.interrupted).toBe(false);
    expect(resumed?.gameState?.board[0]).toBe("X");
  });

  it("rejects a third player from a full room", () => {
    const rooms = new RoomManager();
    const created = rooms.create("tic-tac-toe", "Aarav")!;
    rooms.join(created.room.id, "tic-tac-toe", "Meera");
    expect(rooms.join(created.room.id, "tic-tac-toe", "Third")).toEqual({
      type: "ROOM_FULL",
    });
  });
});
