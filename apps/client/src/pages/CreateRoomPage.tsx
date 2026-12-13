import { FormEvent, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createRoom } from "../lib/api";
import { getNickname, saveNickname, saveParticipant, saveParticipantToken } from "../lib/session";

export default function CreateRoomPage() {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const [nickname, setNickname] = useState(getNickname());
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (nickname.trim().length < 2) {
      setError("Your nickname needs at least 2 characters.");
      return;
    }
    if (gameId !== "tic-tac-toe") {
      setError("This game is unavailable.");
      return;
    }

    setLoading(true);
    try {
      const result = await createRoom(gameId, nickname);
      saveNickname(nickname);
      saveParticipant(result.room.id, result.participantId);
      saveParticipantToken(result.room.id, result.participantToken);
      navigate(`/room/${result.room.id}`);
    } catch (caught) {
      setError(typeof caught === "object" && caught && "message" in caught
        ? String(caught.message)
        : "Could not create the room.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg px-5 py-16 sm:px-8">
      <div className="rounded-[2rem] border border-ink/10 bg-white p-7 shadow-[0_20px_60px_rgba(23,25,28,0.06)] sm:p-10">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Create room</p>
        <h1 className="mt-3 text-4xl font-black">Choose a nickname</h1>
        <form className="mt-8" onSubmit={submit}>
          <label className="text-sm font-bold" htmlFor="nickname">Nickname</label>
          <input
            id="nickname"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            maxLength={24}
            autoFocus
            className="mt-2 w-full rounded-xl border border-ink/20 px-4 py-3 outline-none transition focus:border-ink focus:ring-4 focus:ring-coral/15"
            placeholder="e.g. Aarav"
          />
          {error && <p className="mt-3 text-sm font-semibold text-red-700" role="alert">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full rounded-xl bg-ink px-5 py-4 font-bold text-white transition hover:bg-coral disabled:opacity-60"
          >
            {loading ? "Creating…" : "Create room"}
          </button>
        </form>
      </div>
    </main>
  );
}
