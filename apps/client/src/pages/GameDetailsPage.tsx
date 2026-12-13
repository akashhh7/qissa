import { Link, useParams } from "react-router-dom";
import { getGame } from "../data/games";

export default function GameDetailsPage() {
  const { gameId } = useParams();
  const game = getGame(gameId);

  if (!game) {
    return (
      <main className="mx-auto max-w-6xl px-5 py-20 text-center">
        <h1 className="text-3xl font-bold">Game not found</h1>
        <Link to="/" className="mt-6 inline-block font-semibold underline">Browse games</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <Link to="/" className="text-sm font-semibold text-ink/55 hover:text-ink">← All games</Link>
      <div className="mt-8 grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="grid min-h-80 place-items-center rounded-[2.25rem] bg-coral p-10">
          <div className="grid aspect-square w-full max-w-sm grid-cols-3 overflow-hidden rounded-3xl border-4 border-ink bg-paper shadow-[10px_10px_0_#17191c]">
            {Array.from({ length: 9 }).map((_, index) => (
              <div key={index} className="grid place-items-center border border-ink/30 text-5xl font-black">
                {index === 0 ? "X" : index === 4 ? "O" : index === 8 ? "X" : ""}
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">{game.category}</p>
          <h1 className="mt-3 text-5xl font-black tracking-tight">{game.name}</h1>
          <p className="mt-5 text-lg leading-8 text-ink/65">{game.objective}</p>

          <div className="mt-8 grid gap-7 border-t border-ink/10 pt-7 sm:grid-cols-2">
            <div>
              <h2 className="font-bold">How to play</h2>
              <ol className="mt-3 space-y-2 text-sm leading-6 text-ink/65">
                {game.instructions.map((item, index) => <li key={item}>{index + 1}. {item}</li>)}
              </ol>
            </div>
            <div>
              <h2 className="font-bold">Rules</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-ink/65">
                {game.rules.map((item) => <li key={item}>• {item}</li>)}
              </ul>
            </div>
          </div>
          <p className="mt-6 rounded-2xl bg-white p-4 text-sm font-semibold">
            Win condition: {game.winningCondition}
            <span className="ml-2 text-ink/45">· {game.players}</span>
          </p>
        </div>
      </div>

      <div className="mt-10 grid gap-3 rounded-[2rem] border border-ink/10 bg-white p-4 sm:grid-cols-2">
        <Link
          to={`/room/create/${game.id}`}
          className="rounded-2xl bg-ink px-6 py-5 text-center text-lg font-bold text-white transition hover:bg-coral"
        >
          Create room
        </Link>
        <Link
          to={`/room/join/${game.id}`}
          className="rounded-2xl border-2 border-ink px-6 py-5 text-center text-lg font-bold transition hover:bg-paper"
        >
          Join room
        </Link>
      </div>
    </main>
  );
}
