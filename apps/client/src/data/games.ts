export interface GameMetadata {
  id: "tic-tac-toe";
  name: string;
  shortDescription: string;
  category: string;
  accent: "coral" | "mint" | "gold";
  objective: string;
  instructions: string[];
  rules: string[];
  winningCondition: string;
  players: string;
}

export const games: GameMetadata[] = [
  {
    id: "tic-tac-toe",
    name: "Tic-Tac-Toe",
    shortDescription: "Three in a row. One simple challenge.",
    category: "Classic",
    accent: "coral",
    objective: "Place three matching symbols in a row before your opponent.",
    instructions: [
      "Player 1 plays with X and Player 2 plays with O.",
      "Take turns choosing an empty square.",
      "The board is checked after every move.",
    ],
    rules: [
      "Only empty squares can be selected.",
      "Moves outside your turn are rejected.",
      "A filled board with no winner is a draw.",
    ],
    winningCondition: "Complete a horizontal, vertical or diagonal line of three.",
    players: "2 players",
  },
];

export function getGame(gameId: string | undefined) {
  return games.find((game) => game.id === gameId);
}
