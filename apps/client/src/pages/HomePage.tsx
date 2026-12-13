import GameCard from "../components/GameCard";
import { games } from "../data/games";

export default function HomePage() {
  return (
    <main>
      <section className="mx-auto max-w-6xl px-5 pb-10 pt-14 sm:px-8 sm:pt-20">
        <div className="flex items-end justify-between gap-8">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-coral">Play together</p>
            <h1 className="mt-4 max-w-3xl text-5xl font-black leading-[0.95] tracking-tight sm:text-7xl">
              Pick a game.
              <br />
              Invite a friend.
            </h1>
          </div>
          <p className="hidden max-w-xs text-base leading-7 text-ink/60 md:block">
            Quick games, shared moments. No account needed.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold">Available games</h2>
          <span className="text-sm text-ink/50">{games.length} ready to play</span>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>
    </main>
  );
}
