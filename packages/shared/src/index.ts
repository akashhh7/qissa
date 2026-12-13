export type GameId = "tic-tac-toe";
export type RoomStatus = "waiting" | "playing" | "finished";
export type PlayerSlot = 1 | 2;

export interface PlayerIdentity {
  id: string;
  nickname: string;
  slot: PlayerSlot;
  connected: boolean;
  ready: boolean;
}

export interface TicTacToeState {
  board: Array<"X" | "O" | null>;
  startingPlayer: PlayerSlot;
  turn: PlayerSlot;
  status: "playing" | "won" | "draw";
  winner: PlayerSlot | null;
  winningLine: number[] | null;
  rematchVotes: PlayerSlot[];
}

export interface RoomView {
  id: string;
  code: string;
  gameId: GameId;
  status: RoomStatus;
  interrupted: boolean;
  players: PlayerIdentity[];
  gameState: TicTacToeState | null;
}

export const REACTION_EMOJIS = ["😂", "😁", "🐢", "🤩", "🤔", "😛", "❤️"] as const;
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

export interface GameReaction {
  id: string;
  playerId: string;
  nickname: string;
  emoji: ReactionEmoji;
  createdAt: number;
}

export interface CreateRoomResponse {
  room: RoomView;
  participantId: string;
  participantToken: string;
}

export interface JoinRoomResponse {
  room: RoomView;
  participantId: string;
  participantToken: string;
}

export interface ApiError {
  code:
    | "GAME_NOT_FOUND"
    | "ROOM_NOT_FOUND"
    | "ROOM_FULL"
    | "ROOM_INCOMPATIBLE"
    | "INVALID_REQUEST";
  message: string;
}
