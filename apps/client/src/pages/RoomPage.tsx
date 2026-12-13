import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { io, type Socket } from "socket.io-client";
import type { GameReaction, ReactionEmoji, RoomView } from "@qissa/shared";
import { getRoom } from "../lib/api";
import { enableGameAudio, playGameSound } from "../lib/gameSounds";
import { getParticipant, getParticipantToken } from "../lib/session";

export default function RoomPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState<RoomView | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [reactions, setReactions] = useState<GameReaction[]>([]);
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
    const reactionTimers = new Set<number>();
    socket.on("game:reaction", (reaction: GameReaction) => {
      setReactions((current) => [...current, reaction].slice(-8));
      const timer = window.setTimeout(() => {
        setReactions((current) => current.filter((item) => item.id !== reaction.id));
        reactionTimers.delete(timer);
      }, 3200);
      reactionTimers.add(timer);
    });
    socket.on("room:error", (caught: { message: string }) => setError(caught.message));
    socket.on("connect_error", (caught: Error) => setError(caught.message));
    socketRef.current = socket;

    return () => {
      socket?.disconnect();
      socketRef.current = null;
      for (const timer of reactionTimers) window.clearTimeout(timer);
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
        reactions={reactions}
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
  reactions,
}: {
  room: RoomView;
  participantId: string;
  emit: (event: string, payload?: Record<string, unknown>) => void;
  reactions: GameReaction[];
}) {
  const navigate = useNavigate();
  const [reactionPickerOpen, setReactionPickerOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const game = room.gameState;
  const me = room.players.find((player) => player.id === participantId);
  const previousGameRef = useRef(game);

  useEffect(() => {
    if (!game) {
      previousGameRef.current = game;
      return;
    }

    const previousGame = previousGameRef.current;
    if (soundEnabled && previousGame) {
      const movedIndex = game.board.findIndex((mark, index) => mark !== previousGame.board[index]);
      if (movedIndex >= 0) {
        const movedMark = game.board[movedIndex];
        const ownMark = me?.slot === 1 ? "X" : "O";
        if (movedMark !== ownMark) playGameSound("move");
      }

      if (previousGame.status === "playing" && game.status === "won") playGameSound("win");
      if (previousGame.status === "playing" && game.status === "draw") playGameSound("draw");
    }
    previousGameRef.current = game;
  }, [game, me?.slot, soundEnabled]);

  if (!game || !me) {
    return (
      <main className="mx-auto max-w-lg px-5 py-16 text-center">
        <h1 className="text-3xl font-black">Match unavailable</h1>
        <p className="mt-4 text-ink/60">
          The match state could not be restored. Your room is still here, but this round cannot continue.
        </p>
        <button
          onClick={() => navigate("/")}
          className="mt-6 rounded-xl bg-ink px-5 py-3 font-bold text-white"
        >
          Return to game library
        </button>
      </main>
    );
  }

  const opponent = room.players.find((player) => player.id !== participantId);
  const opponentConnected = opponent?.connected ?? false;
  const selfRequestedRematch = game.rematchVotes.includes(me.slot);
  const opponentRequestedRematch = opponent !== undefined && game.rematchVotes.includes(opponent.slot);
  const canReact = room.players.length === 2 && room.players.every((player) => player.connected);
  const winningLine = game.winningLine?.map((cell) => ({
    x: (cell % 3) + 0.5,
    y: Math.floor(cell / 3) + 0.5,
  }));
  const resultText =
    game.status === "draw"
      ? "It's a draw"
      : game.status === "won"
        ? `${room.players.find((player) => player.slot === game.winner)?.nickname ?? "Player"} wins`
        : room.interrupted
          ? "Opponent disconnected"
          : game.turn === me.slot
            ? "Your turn"
            : `${room.players.find((player) => player.slot === game.turn)?.nickname ?? "Opponent"} is thinking`;

  return (
    <>
      <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
      <div className="mb-5 flex items-center justify-between">
        <button onClick={() => navigate("/")} className="text-sm font-bold text-ink/55 hover:text-ink">
          ← Game library
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const nextEnabled = !soundEnabled;
              setSoundEnabled(nextEnabled);
              if (nextEnabled) enableGameAudio();
            }}
            aria-pressed={soundEnabled}
            className="rounded-full border border-ink/10 bg-white px-3 py-2 text-xs font-bold text-ink/70 transition hover:bg-paper"
          >
            {soundEnabled ? "Sound on" : "Sound off"}
          </button>
          <span className="rounded-full bg-white px-3 py-2 text-xs font-bold text-ink/55">Room {room.code}</span>
        </div>
      </div>

      <div className="grid items-center gap-8 rounded-[2.25rem] border border-ink/10 bg-white p-5 sm:p-8 md:grid-cols-[1fr_280px]">
        <div className="relative grid aspect-square grid-cols-3 overflow-hidden rounded-3xl border-4 border-ink bg-paper shadow-[8px_8px_0_#17191c]">
          {game.board.map((cell, index) => (
            <button
              key={index}
              onClick={() => {
                if (soundEnabled) playGameSound("move");
                emit("game:move", { index });
              }}
              disabled={
                game.status !== "playing" ||
                room.interrupted ||
                !opponentConnected ||
                game.turn !== me.slot ||
                cell !== null
              }
              className="grid place-items-center border border-ink/25 text-5xl font-black transition enabled:hover:bg-coral/10 sm:text-7xl"
            >
              <span className="ttt-mark">{cell}</span>
            </button>
          ))}
          {winningLine && (
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              viewBox="0 0 3 3"
              aria-hidden="true"
            >
              <line
                className="ttt-winning-line"
                x1={winningLine[0].x}
                y1={winningLine[0].y}
                x2={winningLine[2].x}
                y2={winningLine[2].y}
              />
            </svg>
          )}
        </div>

        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Game status</p>
          <h1 className="mt-3 text-3xl font-black" aria-live="polite">{resultText}</h1>
          <div className="mt-6 space-y-3">
            {room.players.map((player) => (
              <div key={player.id} className="flex items-center justify-between rounded-xl bg-paper px-4 py-3">
                <span className="font-bold">{player.nickname}</span>
                <span className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${player.connected ? "bg-mint" : "bg-coral"}`} />
                  <span className="text-lg font-black">{player.slot === 1 ? "X" : "O"}</span>
                </span>
              </div>
            ))}
          </div>

          {room.interrupted && (
            <div className="mt-5 rounded-2xl border border-coral/25 bg-coral/10 p-4" role="status" aria-live="polite">
              <p className="font-bold">{opponent?.nickname ?? "Your opponent"} left the match</p>
              <p className="mt-1 text-sm leading-6 text-ink/65">
                Your board is safe. Moves are paused until they reconnect.
              </p>
            </div>
          )}

          {room.status === "playing" && (
            <div className="relative mt-5">
              <button
                type="button"
                onClick={() => setReactionPickerOpen((open) => !open)}
                disabled={!canReact}
                aria-expanded={reactionPickerOpen}
                aria-label="Open emoji reactions"
                className="w-full rounded-xl border border-ink/15 px-4 py-3 text-left font-bold transition hover:bg-paper disabled:cursor-not-allowed disabled:opacity-45"
              >
                React to the game <span className="float-right" aria-hidden="true">😊</span>
              </button>
              {reactionPickerOpen && (
                <div
                  className="absolute bottom-full z-10 mb-2 flex w-full flex-wrap gap-2 rounded-2xl border border-ink/10 bg-white p-3 shadow-xl"
                  role="group"
                  aria-label="Choose a reaction"
                >
                  {reactionChoices.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        emit("game:reaction", { emoji });
                        setReactionPickerOpen(false);
                      }}
                      aria-label={`Send ${emoji} reaction`}
                      className="grid h-11 w-11 place-items-center rounded-xl text-2xl transition hover:-translate-y-1 hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {room.status === "finished" && (
            <div className="mt-5 rounded-2xl bg-paper p-4" role="status" aria-live="polite">
              <p className="font-bold">
                {selfRequestedRematch
                  ? `Rematch request sent. Waiting for ${opponent?.nickname ?? "your opponent"}.`
                  : opponentRequestedRematch
                    ? `${opponent?.nickname ?? "Your opponent"} wants a rematch!`
                    : "Ready for another round?"}
              </p>
              <button
                onClick={() => emit("game:rematch")}
                disabled={selfRequestedRematch}
                className="mt-3 w-full rounded-xl bg-ink px-5 py-4 font-bold text-white transition hover:bg-coral disabled:cursor-default disabled:bg-mint disabled:text-ink"
              >
                {selfRequestedRematch
                  ? "Request sent"
                  : opponentRequestedRematch
                    ? "Accept rematch"
                    : "Play rematch"}
              </button>
            </div>
          )}
        </div>
      </div>
      </main>
      <ReactionLayer reactions={reactions} />
    </>
  );
}

const reactionChoices: ReactionEmoji[] = ["😂", "🔥", "👏", "😮", "🤔", "💀", "❤️"];

function ReactionLayer({ reactions }: { reactions: GameReaction[] }) {
  return (
    <div className="qissa-reaction-layer" aria-live="polite" aria-label="Live game reactions">
      {reactions.map((reaction, index) => (
        <div
          key={reaction.id}
          className="qissa-reaction-burst"
          style={{ right: `${10 + (index % 4) * 20}%` }}
        >
          <span className="qissa-reaction-emoji" aria-hidden="true">{reaction.emoji}</span>
          <span className="qissa-reaction-name">{reaction.nickname}</span>
          <span className="sr-only"> reacted {reaction.emoji}</span>
        </div>
      ))}
    </div>
  );
}
