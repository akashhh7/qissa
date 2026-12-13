import type { PlayerSlot, TicTacToeState } from "@qissa/shared";

const winningLines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function createInitialTicTacToeState(startingPlayer: PlayerSlot = 1): TicTacToeState {
  return {
    board: Array(9).fill(null),
    startingPlayer,
    turn: startingPlayer,
    status: "playing",
    winner: null,
    winningLine: null,
    rematchVotes: [],
  };
}

export function createTicTacToeRematchState(previousState: TicTacToeState): TicTacToeState {
  return createInitialTicTacToeState(previousState.startingPlayer === 1 ? 2 : 1);
}

export function applyTicTacToeMove(
  state: TicTacToeState,
  playerSlot: PlayerSlot,
  index: number,
): TicTacToeState | null {
  if (state.status !== "playing") return null;
  if (state.turn !== playerSlot) return null;
  if (!Number.isInteger(index) || index < 0 || index > 8) return null;
  if (state.board[index] !== null) return null;

  const symbol = playerSlot === 1 ? "X" : "O";
  const board = [...state.board];
  board[index] = symbol;

  for (const line of winningLines) {
    if (line.every((cell) => board[cell] === symbol)) {
      return {
        ...state,
        board,
        status: "won",
        winner: playerSlot,
        winningLine: line,
      };
    }
  }

  if (board.every((cell) => cell !== null)) {
    return { ...state, board, status: "draw", winner: null, winningLine: null };
  }

  return { ...state, board, turn: playerSlot === 1 ? 2 : 1 };
}
