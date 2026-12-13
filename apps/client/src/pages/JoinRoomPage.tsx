import { FormEvent, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { joinRoom } from "../lib/api";
import { getNickname, saveNickname, saveParticipant, saveParticipantToken } from "../lib/session";

export default function JoinRoomPage() {
  const { gameId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [code, setCode] = useState(searchParams.get("code")?.toUpperCase() ?? "");
  const [nickname, setNickname] = useState(getNickname());
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (code.length !== 6) {
      setError("The room code must be 6 characters.");
      return;
    }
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
      const result = await joinRoom(gameId, code, nickname);
      saveNickname(nickname);
      saveParticipant(result.room.id, result.participantId);
      saveParticipantToken(result.room.id, result.participantToken);
      navigate(`/room/${result.room.id}`);
    } catch (caught) {
      setError(typeof caught === "object" && caught && "message" in caught
        ? String(caught.message)
        : "Could not join the room.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg px-5 py-16 sm:px-8">
      <div className="rounded-[2rem] border border-ink/10 bg-white p-7 sm:p-10">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Join room</p>
        <h1 className="mt-3 text-4xl font-black">Enter the room code</h1>
        <form className="mt-8" onSubmit={(event) => void submit(event)}>
          <label className="text-sm font-bold" htmlFor="code">Room code</label>
          <input
            id="code"
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            maxLength={6}
            className="mt-2 w-full rounded-xl border border-ink/20 px-4 py-3 text-center text-2xl font-black tracking-[0.28em] outline-none focus:border-ink"
            placeholder="ABC123"
          />
          <label className="mt-5 block text-sm font-bold" htmlFor="nickname">Nickname</label>
          <input
            id="nickname"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            maxLength={24}
            className="mt-2 w-full rounded-xl border border-ink/20 px-4 py-3 outline-none focus:border-ink"
            placeholder="e.g. Meera"
          />
          {error && <p className="mt-3 text-sm font-semibold text-red-700" role="alert">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full rounded-xl border-2 border-ink px-5 py-4 font-bold transition hover:bg-ink hover:text-white disabled:opacity-60"
          >
            {loading ? "Joining…" : "Join room"}
          </button>
        </form>
      </div>
    </main>
  );
}
