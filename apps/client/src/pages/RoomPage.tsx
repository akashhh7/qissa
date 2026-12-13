import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { io, type Socket } from "socket.io-client";
import type { RoomView } from "@qissa/shared";
import { getRoom } from "../lib/api";
import { getParticipant, getParticipantToken } from "../lib/session";

export default function RoomPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState<RoomView | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const participantId = roomId ? getParticipant(roomId) : "";
  const participantToken = roomId ? getParticipantToken(roomId) : "";

  useEffect(() => {
    if (!roomId || !participantId || !participantToken) {
      setError("This browser session does not have a player identity for this room.");
      return;
    }

    let socket: Socket | null = null;
    getRoom(roomId)
      .then(({ room: initialRoom }) => setRoom(initialRoom))
      .catch((caught) => setError(caught?.message ?? "This room is unavailable."));

    socket = io({
      transports: ["websocket", "polling"],
      auth: { roomId, participantId, participantToken },
    });
    socket.on("room:update", (updatedRoom: RoomView) => setRoom(updatedRoom));
    socket.on("room:error", (caught: { message: string }) => setError(caught.message));
    socket.on("connect_error", (caught: Error) => setError(caught.message));
    socketRef.current = socket;

    return () => {
      socket?.disconnect();
      socketRef.current = null;
    };
  }, [roomId, participantId, participantToken]);

  async function copyInvitation() {
    if (!room) return;
    const invitation = `${window.location.origin}/room/join/${room.gameId}?code=${room.code}`;
    await navigator.clipboard.writeText(invitation);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  if (error) {
    return (
      <main className="mx-auto max-w-lg px-5 py-16 text-center">
        <h1 className="text-3xl font-black">Room unavailable</h1>
        <p className="mt-4 text-ink/60">{error}</p>
        <button onClick={() => navigate("/")} className="mt-6 rounded-xl bg-ink px-5 py-3 font-bold text-white">
          Browse games
        </button>
      </main>
    );
  }

  if (!room) {
    return <main className="grid min-h-[60vh] place-items-center text-ink/50">Loading room…</main>;
  }

  const self = room.players.find((player) => player.id === participantId);
  const isCreator = self?.slot === 1;
  const emit = (event: string, payload: Record<string, unknown> = {}) => {
    socketRef.current?.emit(event, { roomId, participantId, ...payload });
  };

  if (room.status === "playing" || room.status === "finished") {
    return (
      <TicTacToeBoard
        room={room}
        participantId={participantId}
        emit={emit}
      />
    );
  }

  const canStart =
    isCreator &&
    room.players.length === 2 &&
    room.players.every((player) => player.connected && player.ready);

  return (
    <main className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
      <div className="rounded-[2.25rem] border border-ink/10 bg-white p-6 sm:p-9">
        <div className="flex flex-col justify-between gap-5 border-b border-ink/10 pb-7 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Waiting lobby</p>
            <h1 className="mt-2 text-3xl font-black">Tic-Tac-Toe</h1>
          </div>
          <div className="flex items-center gap-2">
            <code className="rounded-xl bg-paper px-4 py-3 text-xl font-black tracking-[0.2em]">{room.code}</code>
            <button
              onClick={() => void copyInvitation()}
              className="rounded-xl border border-ink/15 px-4 py-3 text-sm font-bold hover:bg-paper"
            >
              {copied ? "Copied!" : "Invite"}
            </button>
          </div>
        </div>

        <div className="grid gap-4 py-7 md:grid-cols-2">
          {[1, 2].map((slot) => {
            const player = room.players.find((item) => item.slot === slot);
            return (
              <div key={slot} className="rounded-2xl border border-ink/10 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-ink/45">Player {slot}</span>
                  {player?.connected
                    ? <span className="rounded-full bg-mint/20 px-2 py-1 text-xs font-bold text-emerald-800">Connected</span>
                    : <span className="rounded-full bg-ink/5 px-2 py-1 text-xs font-bold text-ink/45">Waiting</span>}
                </div>
                <p className="mt-4 text-xl font-black">{player?.nickname ?? "Waiting for a friend"}</p>
                {player && (
                  <p className="mt-2 text-sm font-semibold text-ink/50">
                    {player.ready ? "Ready" : "Not ready"}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            onClick={() => emit("room:ready", { ready: !self?.ready })}
            className="flex-1 rounded-xl border-2 border-ink px-5 py-4 font-bold hover:bg-paper"
          >
            {self?.ready ? "Cancel ready" : "I'm ready"}
          </button>
          {isCreator && (
            <button
              onClick={() => emit("room:start")}
              disabled={!canStart}
              className="flex-1 rounded-xl bg-ink px-5 py-4 font-bold text-white transition hover:bg-coral disabled:cursor-not-allowed disabled:opacity-40"
            >
              Start game
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

function TicTacToeBoard({
  room,
  participantId,
  emit,
}: {
  room: RoomView;
  participantId: string;
  emit: (event: string, payload?: Record<string, unknown>) => void;
}) {
  const navigate = useNavigate();
  const game = room.gameState;
  const me = room.players.find((player) => player.id === participantId);
  if (!game) return null;

  const resultText =
    game.status === "draw"
      ? "It's a draw"
      : game.status === "won"
        ? `${room.players.find((player) => player.slot === game.winner)?.nickname ?? "Player"} wins`
        : game.turn === me?.slot
          ? "Your turn"
          : `${room.players.find((player) => player.slot === game.turn)?.nickname ?? "Opponent"} is thinking`;

  return (
    <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
      <div className="mb-5 flex items-center justify-between">
        <button onClick={() => navigate("/")} className="text-sm font-bold text-ink/55 hover:text-ink">
          ← Game library
        </button>
        <span className="rounded-full bg-white px-3 py-2 text-xs font-bold text-ink/55">Room {room.code}</span>
      </div>

      <div className="grid items-center gap-8 rounded-[2.25rem] border border-ink/10 bg-white p-5 sm:p-8 md:grid-cols-[1fr_280px]">
        <div className="grid aspect-square grid-cols-3 overflow-hidden rounded-3xl border-4 border-ink bg-paper shadow-[8px_8px_0_#17191c]">
          {game.board.map((cell, index) => (
            <button
              key={index}
              onClick={() => emit("game:move", { index })}
              disabled={game.status !== "playing" || game.turn !== me?.slot || cell !== null}
              className="grid place-items-center border border-ink/25 text-5xl font-black transition enabled:hover:bg-coral/10 sm:text-7xl"
            >
              {cell}
            </button>
          ))}
        </div>

        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Game status</p>
          <h1 className="mt-3 text-3xl font-black">{resultText}</h1>
          <div className="mt-6 space-y-3">
            {room.players.map((player) => (
              <div key={player.id} className="flex items-center justify-between rounded-xl bg-paper px-4 py-3">
                <span className="font-bold">{player.nickname}</span>
                <span className="text-lg font-black">{player.slot === 1 ? "X" : "O"}</span>
              </div>
            ))}
          </div>

          {room.status === "finished" && (
            <button
              onClick={() => emit("game:rematch")}
              className="mt-5 w-full rounded-xl bg-ink px-5 py-4 font-bold text-white hover:bg-coral"
            >
              {game.rematchVotes.includes(me?.slot === 2 ? 2 : 1) ? "Waiting for rematch" : "Play rematch"}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
