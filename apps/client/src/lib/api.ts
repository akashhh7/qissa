import type { ApiError, CreateRoomResponse, JoinRoomResponse, RoomView } from "@qissa/shared";

async function readResponse<T>(response: Response): Promise<T> {
  const body = await response.json();
  if (!response.ok) throw body as ApiError;
  return body as T;
}

export async function createRoom(gameId: "tic-tac-toe", nickname: string) {
  const response = await fetch("/api/rooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gameId, nickname }),
  });
  return readResponse<CreateRoomResponse>(response);
}

export async function joinRoom(gameId: "tic-tac-toe", code: string, nickname: string) {
  const response = await fetch("/api/rooms/join", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gameId, code, nickname }),
  });
  return readResponse<JoinRoomResponse>(response);
}

export async function getRoom(roomId: string) {
  const response = await fetch(`/api/rooms/${roomId}`);
  return readResponse<{ room: RoomView }>(response);
}
